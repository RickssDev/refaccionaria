import { type PanelDetail, PanelDetail as PanelDetailRow, PanelMoto, PanelProduct } from '../../shared/schemas/products'
import { MATCHES_WORD, type Page, STOCK, type Visibility, textSearch } from './repository'

// Piezas para el panel (spec 007). Aparte de las consultas de la tienda: estas leen costo y existencia (TM3).
// Valores siempre enlazados (P10); lo variable del SQL son fragmentos fijos de este archivo y de `repository.ts`.

export const PANEL_PAGE_SIZE = 50

export type PieceType = { id: string; slug: string; name: string }
/** Tipos de pieza, para el filtro y el formulario. */
export const pieceTypes = async (db: D1Database): Promise<PieceType[]> => (await db.prepare('SELECT id, slug, name FROM categories ORDER BY sort, name').all<PieceType>()).results

const COLUMNS = [
  'p.id, p.slug, p.name, p.part_number AS partNumber, p.price_cents AS priceCents, p.cost_cents AS costCents,',
  `${STOCK} AS stock,`,
  'p.active, p.version, p.image_path AS image, c.drawing',
].join(' ')
const FROM = 'FROM products p JOIN categories c ON c.id = p.category_id'
/** Las piezas de prueba solo salen fuera de producción (003 CA10). */
const ALLOWED = '(? = 1 OR p.is_demo = 0)'

export type PanelList = Page<PanelProduct> & { page: number }

/** Lista por nombre; al buscar, primero lo que coincide con el nº de parte. Una página de más es la última (CA1, CA2). */
export async function listPieces(db: D1Database, opts: Visibility & { q: string; typeId?: string; hidden: boolean; page: number }): Promise<PanelList> {
  const where = ['p.active = ?', ALLOWED]
  const binds: unknown[] = [opts.hidden ? 0 : 1, opts.includeDemo ? 1 : 0]
  const search = opts.q === '' ? undefined : textSearch(opts.q)
  if (search === null) return { items: [], total: 0, pageCount: 0, page: 1 }
  if (opts.typeId !== undefined) {
    where.push('p.category_id = ?')
    binds.push(opts.typeId)
  }
  if (search !== undefined) {
    for (const pattern of search.patterns) {
      where.push(MATCHES_WORD)
      binds.push(pattern, pattern)
    }
  }
  const whereSql = `WHERE ${where.join(' AND ')}`
  const count = await db
    .prepare(['SELECT COUNT(*) AS n FROM products p', whereSql].join(' '))
    .bind(...binds)
    .first<{ n: number }>()
  const total = count?.n ?? 0
  const pageCount = Math.ceil(total / PANEL_PAGE_SIZE)
  const page = Math.max(1, Math.min(opts.page, pageCount))
  if (total === 0) return { items: [], total, pageCount, page }
  const orderSql = search === undefined ? 'p.name_key, p.id' : [search.order.sql, 'p.name_key, p.id'].join(', ')
  const { results } = await db
    .prepare(['SELECT', COLUMNS, FROM, whereSql, 'ORDER BY', orderSql, 'LIMIT ? OFFSET ?'].join(' '))
    .bind(...binds, ...(search?.order.binds ?? []), PANEL_PAGE_SIZE, (page - 1) * PANEL_PAGE_SIZE)
    .all()
  return { items: results.map((r) => PanelProduct.parse(r)), total, pageCount, page }
}

/** Una pieza con sus motos, activa u oculta (CA3); `null` si no existe o es de prueba en producción. */
export async function pieceBySlug(db: D1Database, slug: string, vis: Visibility): Promise<PanelDetail | null> {
  const [piece, motos] = await db.batch([
    db
      .prepare(['SELECT', COLUMNS, ', p.part_brand AS partBrand, p.description, p.is_universal AS universal, c.slug AS categorySlug, c.name AS categoryName', FROM, `WHERE p.slug = ? AND ${ALLOWED}`].join(' '))
      .bind(slug, vis.includeDemo ? 1 : 0),
    db
      .prepare(
        `SELECT pc.model_id AS modelId, b.name AS brand, m.name AS model, pc.year_from AS yearFrom, pc.year_to AS yearTo, m.year_from AS modelFrom, m.year_to AS modelTo
         FROM products p JOIN product_compat pc ON pc.product_id = p.id JOIN moto_models m ON m.id = pc.model_id JOIN moto_brands b ON b.id = m.brand_id
         WHERE p.slug = ? ORDER BY b.name, m.name, pc.year_from`,
      )
      .bind(slug),
  ])
  const row = piece?.results[0]
  return row === undefined ? null : { ...PanelDetailRow.parse(row), motos: (motos?.results ?? []).map((m) => PanelMoto.parse(m)) }
}
