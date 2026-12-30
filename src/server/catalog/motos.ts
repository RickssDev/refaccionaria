import { uuidv7 } from '../../shared/domain/id'
import { motoSlug } from '../../shared/domain/slug'
import { MAX_MOTOS, type MotoPick, type NewMotoForm, type PanelMoto, type PieceMoto } from '../../shared/schemas/products'
import { auditNewMotoStatement } from '../audit/events'
import type { Actor } from '../auth/users'

// Motos para el formulario de una pieza (spec 007, CA8 y CA9).

/** Modelo con su marca y sus años. */
export type MotoModel = { id: string; brand: string; name: string; from: number; to: number }

export const motoModels = async (db: D1Database): Promise<MotoModel[]> =>
  (
    await db
      .prepare('SELECT m.id, b.name AS brand, m.name, m.year_from AS "from", m.year_to AS "to" FROM moto_models m JOIN moto_brands b ON b.id = m.brand_id ORDER BY b.name, m.name')
      .all<MotoModel>()
  ).results

export const withModel = (m: MotoModel, from: number, to: number): PanelMoto => ({ modelId: m.id, brand: m.brand, model: m.name, yearFrom: from, yearTo: to, modelFrom: m.from, modelTo: m.to })
export const toPieceMoto = (m: PanelMoto): PieceMoto => ({ modelId: m.modelId, from: m.yearFrom, to: m.yearTo })

type Checked<T> = { ok: true; value: T } | { ok: false; errors: Record<string, string> }
const fail = (errors: Record<string, string>) => ({ ok: false as const, errors })
const INVERTED = 'El último año no puede ser antes del primero.'
const years = (from: number, to: number) => (from === to ? `de ${from}` : `de ${from} a ${to}`)

/**
 * Motos que ya venían elegidas en el formulario, con su nombre. Es entrada externa: el modelo existe, los años son suyos y no se
 * enciman. Lo que la pieza ya tenía guardado (`saved`) se respeta, aunque el modelo haya cambiado de años.
 */
export function resolveMotos(chosen: readonly PieceMoto[], models: readonly MotoModel[], saved: readonly PanelMoto[] = []): Checked<PanelMoto[]> {
  const value: PanelMoto[] = []
  const wasSaved = (m: PieceMoto) => saved.some((s) => s.modelId === m.modelId && s.yearFrom === m.from && s.yearTo === m.to)
  for (const m of chosen) {
    const model = models.find((x) => x.id === m.modelId)
    const known = wasSaved(m)
    const valid = model !== undefined && (known || (m.from >= model.from && m.to <= model.to && !chosen.some((o) => o !== m && overlaps(o, m))))
    if (!valid || value.some((v) => v.modelId === m.modelId && v.yearFrom === m.from)) return fail({ elegidas: 'No entendimos la lista de motos. Vuelve a elegirlas.' })
    value.push(withModel(model, m.from, m.to))
  }
  return { ok: true, value }
}
const overlaps = (a: PieceMoto, b: PieceMoto) => a.modelId === b.modelId && a.from <= b.to && b.from <= a.to

/** Agrega una moto a las elegidas; sin años, todos los del modelo (CA8). */
export function pickMoto(chosen: readonly PanelMoto[], pick: MotoPick, models: readonly MotoModel[]): Checked<PanelMoto> {
  const model = models.find((m) => m.id === pick.moto)
  if (model === undefined) return fail({ moto: 'Elige la moto.' })
  const [from, to] = [pick.desde ?? model.from, pick.hasta ?? model.to]
  const errors: Record<string, string> = {}
  const range = `Este modelo va ${years(model.from, model.to)}.`
  if (from < model.from || from > model.to) errors.desde = range
  if (to < model.from || to > model.to) errors.hasta = range
  else if (from > to && errors.desde === undefined) errors.hasta = INVERTED
  if (Object.keys(errors).length > 0) return fail(errors)
  if (chosen.length >= MAX_MOTOS) return fail({ moto: `Elige hasta ${MAX_MOTOS} motos.` })
  const same = chosen.find((c) => overlaps(toPieceMoto(c), { modelId: model.id, from, to }))
  if (same !== undefined) return fail({ moto: `Ya elegiste ${model.brand} ${model.name} ${years(same.yearFrom, same.yearTo)}. Quítala primero o usa otros años.` })
  return { ok: true, value: withModel(model, from, to) }
}

export type NewMotoResult = { kind: 'done'; model: MotoModel } | { kind: 'exists'; model: MotoModel } | { kind: 'conflict' }

/**
 * Agrega un modelo, y su marca si falta, en una transacción (CA9). Marca y modelo se comparan solo por letras y números; que no
 * exista todavía es condición de la auditoría: de dos altas a la vez, la segunda recibe `exists`.
 */
export async function addMoto(db: D1Database, actor: Actor, form: NewMotoForm): Promise<NewMotoResult> {
  const [brandName, modelName] = [form.marca_nueva, form.modelo_nuevo].map((n) => n.replace(/\s+/g, ' ')) as [string, string]
  const [brandKey, modelKey] = [motoSlug(brandName), motoSlug(modelName)]
  const [auditId, brandId, modelId] = [uuidv7(actor.now), uuidv7(actor.now), uuidv7(actor.now)]
  const { desde_nueva: from, hasta_nueva: to } = form
  const [audited] = await db.batch([
    auditNewMotoStatement(
      db,
      { id: auditId, actorId: actor.id, requestId: actor.requestId, action: 'moto.created', resourceId: modelId, before: null, after: { brand: brandName, model: modelName, year_from: from, year_to: to }, now: actor.now },
      { tokenHash: actor.tokenHash, brandKey, modelKey },
    ),
    db
      .prepare(
        `INSERT INTO moto_brands (id, slug, name) SELECT ?, ?, ?
         WHERE EXISTS (SELECT 1 FROM audit_events WHERE id = ?) AND NOT EXISTS (SELECT 1 FROM moto_brands WHERE REPLACE(slug, '-', '') = ?)`,
      )
      .bind(brandId, brandKey, brandName, auditId, brandKey),
    db
      .prepare(
        `INSERT INTO moto_models (id, brand_id, slug, name, year_from, year_to) SELECT ?, b.id, ?, ?, ?, ? FROM moto_brands b
         WHERE REPLACE(b.slug, '-', '') = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?) ORDER BY b.id LIMIT 1`,
      )
      .bind(modelId, modelKey, modelName, from, to, brandKey, auditId),
  ])
  const done = audited?.meta.changes === 1
  const model = await db
    .prepare(
      `SELECT m.id, b.name AS brand, m.name, m.year_from AS "from", m.year_to AS "to" FROM moto_models m JOIN moto_brands b ON b.id = m.brand_id
       WHERE REPLACE(b.slug, '-', '') = ? AND REPLACE(m.slug, '-', '') = ? ORDER BY b.id LIMIT 1`,
    )
    .bind(brandKey, modelKey)
    .first<MotoModel>()
  return model === null ? { kind: 'conflict' } : { kind: done ? 'done' : 'exists', model }
}
