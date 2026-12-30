import { searchKey } from '../../shared/domain/normalize'
import type { Brand, Category, CategoryCount, Compat, Model, MotoOption, ProductDetail, ProductListItem } from '../../shared/schemas/catalog'

// Consultas del catálogo (spec 003). Todas preparadas con valores enlazados (P10, TM1); las piezas
// variables del SQL son fragmentos fijos de este archivo. Solo productos activos y columnas
// explícitas, sin costo ni cantidades (TM3). En producción se excluyen los datos de prueba (TM6).

export const PAGE_SIZE = 24

export type Visibility = { includeDemo: boolean }
export type Page<T> = { items: T[]; total: number; pageCount: number }
// Los tipos de las filas viven en los esquemas compartidos (P19); se reexportan para las páginas.
export type { Brand, Category, CategoryCount, Model }

/** Moto elegida: modelo y año. */
export type Moto = { modelId: string; year: number }

export type ListOptions = Visibility & {
  page: number
  categoryId?: string
  brandId?: string
  moto?: Moto
  /** Solo los universales: moto sin piezas específicas (/review R5). */
  universalOnly?: boolean
}

type ListRow = {
  id: string
  slug: string
  name: string
  part_number: string
  price_cents: number
  is_universal: number
  image_path: string | null
  image_alt: string | null
  category_name: string
  category_drawing: string
  available: number
}

/** Existencia de una pieza: la suma de sus movimientos (P12). El panel la muestra; la tienda solo sabe si hay (TM3). */
export const STOCK = '(SELECT COALESCE(SUM(im.quantity), 0) FROM inventory_movements im WHERE im.product_id = p.id)'
const AVAILABLE = `${STOCK} > 0`
const LIST_COLUMNS = [
  'p.id, p.slug, p.name, p.part_number, p.price_cents, p.is_universal, p.image_path, p.image_alt,',
  'c.name AS category_name, c.drawing AS category_drawing,',
  `${AVAILABLE} AS available`,
].join(' ')
const FROM = 'FROM products p JOIN categories c ON c.id = p.category_id'
const VISIBLE = 'p.active = 1 AND (? = 1 OR p.is_demo = 0)'
/** Piezas registradas para la moto en ese año. */
const REGISTERED_FOR_MOTO =
  'EXISTS (SELECT 1 FROM product_compat pc WHERE pc.product_id = p.id AND pc.model_id = ? AND ? BETWEEN pc.year_from AND pc.year_to)'
/** Lo que le queda a la moto: sus piezas y las universales. Lo usan el listado y la búsqueda. */
const FITS_MOTO = `(p.is_universal = 1 OR ${REGISTERED_FOR_MOTO})`

/**
 * D1 limita un patrón de `LIKE` a 50 bytes ("pattern too complex"). Ningún nº de parte ni nombre
 * normalizado se acerca a ese largo, así que el texto se recorta antes de armar el patrón.
 */
const LIKE_MAX_BYTES = 50

/** Escapa los comodines de `LIKE` (con `ESCAPE '\'`) y recorta a `max` bytes sin partir un escape ni un carácter. */
function likeEscaped(key: string, max: number): string {
  const enc = new TextEncoder()
  let out = ''
  for (const ch of key) {
    const piece = /[\\%_]/.test(ch) ? `\\${ch}` : ch
    if (enc.encode(out + piece).length > max) break
    out += piece
  }
  return out
}

/** `%texto%`: el texto en cualquier parte. */
function likeContains(key: string): string {
  return `%${likeEscaped(key, LIKE_MAX_BYTES - 2)}%`
}

/** `texto%`: empieza por el texto. */
function likePrefix(key: string): string {
  return `${likeEscaped(key, LIKE_MAX_BYTES - 1)}%`
}

const placeholders = (n: number) => Array.from({ length: n }, () => '?').join(', ')

async function compatOf(db: D1Database, ids: string[]): Promise<Map<string, Compat[]>> {
  const out = new Map<string, Compat[]>()
  if (ids.length === 0) return out
  const sql = [
    'SELECT pc.product_id, b.name AS brand, m.name AS model, pc.year_from, pc.year_to',
    'FROM product_compat pc JOIN moto_models m ON m.id = pc.model_id JOIN moto_brands b ON b.id = m.brand_id',
    `WHERE pc.product_id IN (${placeholders(ids.length)})`,
    'ORDER BY pc.rowid',
  ].join(' ')
  const { results } = await db
    .prepare(sql)
    .bind(...ids)
    .all<{ product_id: string; brand: string; model: string; year_from: number; year_to: number }>()
  for (const r of results) {
    const list = out.get(r.product_id) ?? []
    list.push({ brand: r.brand, model: r.model, yearFrom: r.year_from, yearTo: r.year_to })
    out.set(r.product_id, list)
  }
  return out
}

function toItem(r: ListRow, compat: Map<string, Compat[]>): ProductListItem {
  return {
    slug: r.slug,
    name: r.name,
    partNumber: r.part_number,
    priceCents: r.price_cents,
    available: r.available === 1,
    universal: r.is_universal === 1,
    image: r.image_path,
    imageAlt: r.image_alt,
    categoryName: r.category_name,
    categoryDrawing: r.category_drawing,
    compat: compat.get(r.id) ?? [],
  }
}

async function page(
  db: D1Database,
  where: string[],
  binds: unknown[],
  order: { sql: string; binds: unknown[] },
  pageNumber: number,
): Promise<Page<ProductListItem>> {
  const whereSql = `WHERE ${where.join(' AND ')}`
  const countSql = ['SELECT COUNT(*) AS n', FROM, whereSql].join(' ')
  const listSql = ['SELECT', LIST_COLUMNS, FROM, whereSql, 'ORDER BY', order.sql, 'LIMIT ? OFFSET ?'].join(' ')
  const [count, list] = await db.batch<{ n: number } | ListRow>([
    db.prepare(countSql).bind(...binds),
    db.prepare(listSql).bind(...binds, ...order.binds, PAGE_SIZE, (pageNumber - 1) * PAGE_SIZE),
  ])
  const total = Number((count?.results[0] as { n: number } | undefined)?.n ?? 0)
  const rows = (list?.results ?? []) as ListRow[]
  const compat = await compatOf(
    db,
    rows.map((r) => r.id),
  )
  return { items: rows.map((r) => toItem(r, compat)), total, pageCount: Math.ceil(total / PAGE_SIZE) }
}

/** Listado (CA1), por categoría o marca (CA4), por moto con los universales o solo universales (CA2). */
export function listCatalog(db: D1Database, opts: ListOptions): Promise<Page<ProductListItem>> {
  const where = [VISIBLE]
  const binds: unknown[] = [opts.includeDemo ? 1 : 0]
  if (opts.categoryId !== undefined) {
    where.push('p.category_id = ?')
    binds.push(opts.categoryId)
  }
  if (opts.brandId !== undefined) {
    where.push(
      'EXISTS (SELECT 1 FROM product_compat pc JOIN moto_models m ON m.id = pc.model_id WHERE pc.product_id = p.id AND m.brand_id = ?)',
    )
    binds.push(opts.brandId)
  }
  if (opts.moto !== undefined) {
    where.push(FITS_MOTO)
    binds.push(opts.moto.modelId, opts.moto.year)
  }
  if (opts.universalOnly === true) where.push('p.is_universal = 1')
  return page(db, where, binds, { sql: 'available DESC, p.name_key, p.id', binds: [] }, opts.page)
}

/** Cantidad de piezas registradas (sin universales) para una moto en un año. */
export async function countForMoto(db: D1Database, moto: Moto, vis: Visibility): Promise<number> {
  const sql = [
    'SELECT COUNT(*) AS n FROM products p',
    `WHERE ${VISIBLE} AND p.is_universal = 0`,
    `AND ${REGISTERED_FOR_MOTO}`,
  ].join(' ')
  const row = await db
    .prepare(sql)
    .bind(vis.includeDemo ? 1 : 0, moto.modelId, moto.year)
    .first<{ n: number }>()
  return Number(row?.n ?? 0)
}

/** Condición de una palabra de la búsqueda, con su patrón dos veces: en el nº de parte o en el nombre. */
export const MATCHES_WORD = "(p.part_key LIKE ? ESCAPE '\\' OR p.name_key LIKE ? ESCAPE '\\')"

/** Lo que se busca, igual en la tienda y en el panel (007 CA2); `null` si no queda ninguna letra ni número que buscar. */
export function textSearch(q: string): { patterns: string[]; order: { sql: string; binds: string[] } } | null {
  const words = q
    .split(/\s+/)
    .map(searchKey)
    .filter((w) => w !== '')
    .slice(0, 8)
  if (words.length === 0) return null
  const full = searchKey(q)
  return {
    patterns: words.map(likeContains),
    order: { sql: "CASE WHEN p.part_key = ? THEN 0 WHEN p.part_key LIKE ? ESCAPE '\\' THEN 1 ELSE 2 END", binds: [full, likePrefix(full)] },
  }
}

/**
 * Búsqueda (CA3): cada palabra, normalizada, debe aparecer en el nº de parte o en el nombre.
 * Con moto, solo lo que le queda (002 CA3). Orden: nº de parte exacto, nº de parte que empieza por el texto, el resto; luego disponibilidad y nombre.
 */
export function searchCatalog(db: D1Database, opts: Visibility & { q: string; page: number; moto?: Moto }): Promise<Page<ProductListItem>> {
  const search = textSearch(opts.q)
  if (search === null) return Promise.resolve({ items: [], total: 0, pageCount: 0 })
  const where = [VISIBLE]
  const binds: unknown[] = [opts.includeDemo ? 1 : 0]
  for (const pattern of search.patterns) {
    where.push(MATCHES_WORD)
    binds.push(pattern, pattern)
  }
  if (opts.moto !== undefined) {
    where.push(FITS_MOTO)
    binds.push(opts.moto.modelId, opts.moto.year)
  }
  const order = { sql: [search.order.sql, 'available DESC, p.name_key, p.id'].join(', '), binds: search.order.binds }
  return page(db, where, binds, order, opts.page)
}

/** Ficha (CA5): `null` si no existe, está inactivo o es de prueba en producción. */
export async function findProduct(db: D1Database, slug: string, vis: Visibility): Promise<ProductDetail | null> {
  const sql = ['SELECT', LIST_COLUMNS, ', p.description, p.part_brand, p.is_demo, c.slug AS category_slug', FROM, `WHERE ${VISIBLE} AND p.slug = ?`].join(' ')
  const row = await db
    .prepare(sql)
    .bind(vis.includeDemo ? 1 : 0, slug)
    .first<ListRow & { description: string | null; part_brand: string | null; is_demo: number; category_slug: string }>()
  if (!row) return null
  const compat = await compatOf(db, [row.id])
  return {
    ...toItem(row, compat),
    description: row.description,
    partBrand: row.part_brand,
    category: { slug: row.category_slug, name: row.category_name },
    demo: row.is_demo === 1,
  }
}

/** Productos de "Lo que más se pide" (002 CA4). */
const TOP_LIMIT = 6
const TOP_DAYS = 30

/**
 * Los más pedidos (002 CA4): unidades netas de los últimos 30 días (ventas menos cancelaciones y
 * devoluciones) y, si faltan, los destacados en su orden. Solo disponibles. Lo vendido se queda en
 * la consulta: el resultado no dice cuánto (TM3). Busca los movimientos por índice (TM5).
 */
export async function topProducts(db: D1Database, opts: Visibility & { featured: string[]; now: Date }): Promise<ProductListItem[]> {
  const since = new Date(opts.now.getTime() - TOP_DAYS * 86_400_000).toISOString()
  const demo = opts.includeDemo ? 1 : 0
  const soldSql = [
    'SELECT',
    LIST_COLUMNS,
    "FROM (SELECT im.product_id, -SUM(im.quantity) AS units FROM inventory_movements im WHERE im.kind IN ('venta', 'cancelacion', 'devolucion')",
    'AND im.created_at BETWEEN ? AND ? GROUP BY im.product_id HAVING -SUM(im.quantity) > 0) v',
    'JOIN products p ON p.id = v.product_id JOIN categories c ON c.id = p.category_id',
    `WHERE ${VISIBLE} AND ${AVAILABLE}`,
    'ORDER BY v.units DESC, p.name_key, p.id LIMIT ?',
  ].join(' ')
  // Sin destacados la lista queda en `IN (NULL)`: no coincide con nada y el número de consultas no cambia.
  const featuredSql = ['SELECT', LIST_COLUMNS, FROM, `WHERE p.slug IN (${placeholders(Math.max(opts.featured.length, 1))}) AND ${VISIBLE} AND ${AVAILABLE}`].join(' ')
  const [sold, featured] = await db.batch<ListRow>([
    db.prepare(soldSql).bind(since, opts.now.toISOString(), demo, TOP_LIMIT),
    db.prepare(featuredSql).bind(...(opts.featured.length > 0 ? opts.featured : [null]), demo),
  ])
  const rows = [...(sold?.results ?? [])]
  const bySlug = new Map((featured?.results ?? []).map((r) => [r.slug, r]))
  for (const slug of opts.featured) {
    const row = bySlug.get(slug)
    if (row !== undefined && !rows.some((r) => r.id === row.id)) rows.push(row)
  }
  const top = rows.slice(0, TOP_LIMIT)
  const compat = await compatOf(
    db,
    top.map((r) => r.id),
  )
  return top.map((r) => toItem(r, compat))
}

export function findCategory(db: D1Database, slug: string): Promise<Category | null> {
  return db.prepare('SELECT id, slug, name, title, drawing FROM categories WHERE slug = ?').bind(slug).first<Category>()
}

/** Categorías con la cantidad de productos visibles, para el índice "Por tipo de pieza". */
export async function listCategories(db: D1Database, vis: Visibility): Promise<CategoryCount[]> {
  const sql = [
    'SELECT c.slug, c.name, c.title, COUNT(p.id) AS count FROM categories c',
    'LEFT JOIN products p ON p.category_id = c.id AND p.active = 1 AND (? = 1 OR p.is_demo = 0)',
    'GROUP BY c.id ORDER BY c.sort, c.name',
  ].join(' ')
  const { results } = await db
    .prepare(sql)
    .bind(vis.includeDemo ? 1 : 0)
    .all<CategoryCount>()
  return results
}

export function findBrand(db: D1Database, slug: string): Promise<Brand | null> {
  return db.prepare('SELECT id, slug, name FROM moto_brands WHERE slug = ?').bind(slug).first<Brand>()
}

export function findModel(db: D1Database, brandId: string, slug: string): Promise<Model | null> {
  return db
    .prepare('SELECT id, slug, name, year_from AS yearFrom, year_to AS yearTo FROM moto_models WHERE brand_id = ? AND slug = ?')
    .bind(brandId, slug)
    .first<Model>()
}

/** Marcas con sus modelos, para el filtro por moto. */
export async function motoOptions(db: D1Database): Promise<MotoOption[]> {
  const sql = [
    'SELECT b.slug AS brand_slug, b.name AS brand_name, m.slug, m.name, m.year_from, m.year_to',
    'FROM moto_brands b LEFT JOIN moto_models m ON m.brand_id = b.id',
    'ORDER BY b.name, m.name',
  ].join(' ')
  const { results } = await db.prepare(sql).all<{
    brand_slug: string
    brand_name: string
    slug: string | null
    name: string | null
    year_from: number | null
    year_to: number | null
  }>()
  const brands = new Map<string, MotoOption>()
  for (const r of results) {
    const brand = brands.get(r.brand_slug) ?? { slug: r.brand_slug, name: r.brand_name, models: [] }
    if (r.slug !== null && r.name !== null && r.year_from !== null && r.year_to !== null) {
      brand.models.push({ slug: r.slug, name: r.name, yearFrom: r.year_from, yearTo: r.year_to })
    }
    brands.set(r.brand_slug, brand)
  }
  return [...brands.values()]
}

/** Rutas del sitemap (CA9, TM8): solo categorías, marcas y productos activos visibles. */
export async function sitemapEntries(db: D1Database, vis: Visibility): Promise<{ categories: string[]; brands: string[]; products: string[] }> {
  const [cats, brands, products] = await db.batch<{ slug: string }>([
    db.prepare('SELECT slug FROM categories ORDER BY sort, slug'),
    db.prepare('SELECT slug FROM moto_brands ORDER BY slug'),
    db.prepare(['SELECT p.slug FROM products p WHERE', VISIBLE, 'ORDER BY p.slug'].join(' ')).bind(vis.includeDemo ? 1 : 0),
  ])
  const slugs = (r: D1Result<{ slug: string }> | undefined) => (r?.results ?? []).map((x) => x.slug)
  return { categories: slugs(cats), brands: slugs(brands), products: slugs(products) }
}
