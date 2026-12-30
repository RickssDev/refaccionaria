import { uuidv7 } from '../../shared/domain/id'
import { type PanelDetail, PanelDetail as PanelDetailRow, PanelMoto, PanelProduct } from '../../shared/schemas/products'
import { type PieceEvent, auditPieceStatement } from '../audit/events'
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
