import { uuidv7 } from '../../shared/domain/id'
import { searchKey } from '../../shared/domain/normalize'
import { freeSlug, productSlug } from '../../shared/domain/slug'
import { type PanelDetail, PanelDetail as PanelDetailRow, PanelMoto, PanelProduct, type PieceMoto, serializeMotos } from '../../shared/schemas/products'
import { type PieceEvent, type Values, auditNewPieceStatement, auditPieceStatement } from '../audit/events'
import type { Actor } from '../auth/users'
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

export type PieceChange = { kind: 'price'; cents: number } | { kind: 'active'; active: boolean }
/** `same`: ya tenía ese valor, no se escribe nada. `conflict`: la pieza, o quien actúa, cambió mientras tanto. */
export type PieceResult = 'done' | 'same' | 'conflict'

const describeChange = (piece: PanelProduct, change: PieceChange): Pick<PieceEvent, 'action' | 'before' | 'after'> =>
  change.kind === 'price'
    ? { action: 'product.price_changed', before: { price_cents: piece.priceCents }, after: { price_cents: change.cents } }
    : { action: change.active ? 'product.shown' : 'product.hidden', before: { active: piece.active }, after: { active: change.active } }

/**
 * Cambia el precio de una pieza, o la oculta o muestra, en una transacción (CA6, CA10, CA11, CA14). La condición va en la
 * auditoría y el cambio depende de que se haya anexado: sin evento no hay cambio. `version`: la que vio quien actúa.
 */
export async function changePiece(db: D1Database, actor: Actor, piece: PanelProduct, version: number, change: PieceChange): Promise<PieceResult> {
  if (change.kind === 'price' ? change.cents === piece.priceCents : change.active === piece.active) return 'same'
  const [id, at] = [uuidv7(actor.now), actor.now.toISOString()]
  const [audited] = await db.batch([
    auditPieceStatement(db, { id, actorId: actor.id, requestId: actor.requestId, resourceId: piece.id, now: actor.now, ...describeChange(piece, change) }, { tokenHash: actor.tokenHash, version }),
    change.kind === 'price'
      ? db.prepare('UPDATE products SET price_cents = ?, version = version + 1, updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)').bind(change.cents, at, piece.id, id)
      : db.prepare('UPDATE products SET active = ?, version = version + 1, updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)').bind(change.active ? 1 : 0, at, piece.id, id),
  ])
  return audited?.meta.changes === 1 ? 'done' : 'conflict'
}

/** Lo que se captura de una pieza, ya validado. */
export type PieceData = {
  name: string
  partNumber: string
  /** Dirección del tipo. */
  category: string
  priceCents: number
  costCents: number | null
  partBrand: string | null
  description: string | null
  universal: boolean
  motos: PieceMoto[]
}

/** Las motos en un orden fijo: elegirlas en otro no es un cambio. */
const motosText = (motos: readonly PieceMoto[]) => serializeMotos([...motos].sort((a, b) => a.modelId.localeCompare(b.modelId) || a.from - b.from))
/** Datos de la pieza como quedan en la auditoría. */
const facts = (d: PieceData) => ({
  name: d.name,
  part_number: d.partNumber,
  category: d.category,
  part_brand: d.partBrand,
  description: d.description,
  universal: d.universal,
  motos: motosText(d.motos),
})
const amounts = (d: PieceData) => ({ price_cents: d.priceCents, cost_cents: d.costCents })

/** Datos guardados de una pieza, para compararlos con lo que se captura. */
export const dataOf = (p: PanelDetail): PieceData => ({
  name: p.name,
  partNumber: p.partNumber,
  category: p.categorySlug,
  priceCents: p.priceCents,
  costCents: p.costCents,
  partBrand: p.partBrand,
  description: p.description,
  universal: p.universal,
  motos: p.motos.map((m) => ({ modelId: m.modelId, from: m.yearFrom, to: m.yearTo })),
})

/** Solo los campos que cambian; `null` si ninguno. */
function changed(before: Values, after: Values): { before: Values; after: Values } | null {
  const keys = Object.keys(after).filter((k) => before[k] !== after[k])
  const pick = (v: Values) => Object.fromEntries(keys.map((k) => [k, v[k] ?? null]))
  return keys.length === 0 ? null : { before: pick(before), after: pick(after) }
}
export const samePiece = (a: PieceData, b: PieceData) => changed(facts(a), facts(b)) === null && changed(amounts(a), amounts(b)) === null

/** Sentencia que guarda las motos de una pieza: una sola, con cualquier cantidad (límites de D1). */
const insertMotos = (db: D1Database, productId: string, motos: readonly PieceMoto[], auditId: string) =>
  db
    .prepare(
      `INSERT INTO product_compat (product_id, model_id, year_from, year_to)
       SELECT ?, json_extract(value, '$.modelId'), json_extract(value, '$.from'), json_extract(value, '$.to') FROM json_each(?)
       WHERE EXISTS (SELECT 1 FROM audit_events WHERE id = ?)`,
    )
    .bind(productId, JSON.stringify(motos), auditId)

/** Otra pieza con ese nº de parte, activa u oculta (CA7). */
export const pieceWithPart = (db: D1Database, partNumber: string, exceptId: string, vis: Visibility) =>
  db
    .prepare(['SELECT p.slug, p.name FROM products p WHERE p.part_key = ? AND p.id <> ? AND', ALLOWED, 'ORDER BY p.active DESC, p.name_key, p.id LIMIT 1'].join(' '))
    .bind(searchKey(partNumber), exceptId, vis.includeDemo ? 1 : 0)
    .first<{ slug: string; name: string }>()

const SLUG_TRIES = 5
export type NewPieceResult = { kind: 'done' | 'exists'; slug: string } | { kind: 'conflict' }

/**
 * Agrega una pieza con sus motos en una transacción (CA4, CA11, CA14). `id` nace con el formulario: enviado dos veces, el segundo
 * encuentra la pieza (`exists`). Si otra persona ocupa la dirección justo antes, toma la siguiente.
 */
export async function createPiece(db: D1Database, actor: Actor, id: string, data: PieceData): Promise<NewPieceResult> {
  const at = actor.now.toISOString()
  const base = productSlug(data.name, data.partNumber)
  // Con el final recortado: al numerar una dirección larga se acorta. Después de `z` no hay más signos en una dirección.
  const prefix = base.slice(0, 70)
  let tried = ''
  for (let n = 0; n < SLUG_TRIES; n++) {
    const [own, near] = await db.batch<{ slug: string }>([
      db.prepare('SELECT slug FROM products WHERE id = ?').bind(id),
      db.prepare("SELECT slug FROM products WHERE slug >= ? AND slug < ? || '~'").bind(prefix, prefix),
    ])
    const saved = own?.results[0]
    if (saved !== undefined) return { kind: 'exists', slug: saved.slug }
    const taken = (near?.results ?? []).map((r) => r.slug)
    const slug = freeSlug(base, taken)
    // La misma dirección sigue libre: no se guardó por quien actúa, y repetirlo no cambia nada.
    if (slug === tried) break
    tried = slug
    const auditId = uuidv7(actor.now)
    const [audited] = await db.batch([
      auditNewPieceStatement(
        db,
        { id: auditId, actorId: actor.id, requestId: actor.requestId, action: 'product.created', resourceId: id, before: null, after: { slug, ...facts(data), ...amounts(data) }, now: actor.now },
        { tokenHash: actor.tokenHash, slug },
      ),
      db
        .prepare(
          `INSERT INTO products (id, slug, name, name_key, part_number, part_key, part_brand, category_id, price_cents, cost_cents, description, is_universal, created_at, updated_at)
           SELECT ?, ?, ?, ?, ?, ?, ?, c.id, ?, ?, ?, ?, ?, ? FROM categories c WHERE c.slug = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)`,
        )
        .bind(
          ...[id, slug, data.name, searchKey(data.name), data.partNumber, searchKey(data.partNumber), data.partBrand],
          ...[data.priceCents, data.costCents, data.description, data.universal ? 1 : 0, at, at, data.category, auditId],
        ),
      insertMotos(db, id, data.motos, auditId),
    ])
    if (audited?.meta.changes === 1) return { kind: 'done', slug }
  }
  return { kind: 'conflict' }
}

/** Guarda los cambios de una pieza y de sus motos en una transacción (CA5, CA6, CA11, CA14). La dirección nunca cambia. */
export async function updatePiece(db: D1Database, actor: Actor, piece: PanelDetail, version: number, data: PieceData): Promise<PieceResult> {
  const saved = dataOf(piece)
  const [updated, priced] = [changed(facts(saved), facts(data)), changed(amounts(saved), amounts(data))]
  if (updated === null && priced === null) return 'same'
  const event = { actorId: actor.id, requestId: actor.requestId, resourceId: piece.id, now: actor.now }
  const only = { tokenHash: actor.tokenHash, version }
  const events: PieceEvent[] = []
  if (updated !== null) events.push({ id: uuidv7(actor.now), action: 'product.updated', ...event, ...updated })
  if (priced !== null) events.push({ id: uuidv7(actor.now), action: 'product.price_changed', ...event, ...priced })
  // Los dos eventos tienen la misma condición y van antes del cambio: se anexan los dos o ninguno.
  const auditId = events[0]?.id ?? ''
  const newMotos = motosText(saved.motos) !== motosText(data.motos)
  const [audited] = await db.batch([
    ...events.map((e) => auditPieceStatement(db, e, only)),
    db
      .prepare(
        `UPDATE products SET name = ?, name_key = ?, part_number = ?, part_key = ?, part_brand = ?, category_id = (SELECT id FROM categories WHERE slug = ?), price_cents = ?,
           cost_cents = ?, description = ?, is_universal = ?, version = version + 1, updated_at = ?
         WHERE id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)`,
      )
      .bind(
        ...[data.name, searchKey(data.name), data.partNumber, searchKey(data.partNumber), data.partBrand, data.category, data.priceCents],
        ...[data.costCents, data.description, data.universal ? 1 : 0, actor.now.toISOString(), piece.id, auditId],
      ),
    ...(newMotos
      ? [db.prepare('DELETE FROM product_compat WHERE product_id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)').bind(piece.id, auditId), insertMotos(db, piece.id, data.motos, auditId)]
      : []),
  ])
  return audited?.meta.changes === 1 ? 'done' : 'conflict'
}
