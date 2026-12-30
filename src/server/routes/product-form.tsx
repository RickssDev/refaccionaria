import type { Context } from 'hono'
import type { ZodError } from 'zod'
import { formatMxn, priceValue } from '../../shared/domain/money'
import { uuidv7 } from '../../shared/domain/id'
import { searchKey } from '../../shared/domain/normalize'
import { ChosenMotos, FormAction, MAX_MOTOS, MotoPick, NewProductId, type NewMotoForm, type PanelDetail, type PanelMoto, ProductForm, Version, newMotoForm } from '../../shared/schemas/products'
import { setPieceNotice } from '../auth/notice'
import { type MotoModel, addMoto, motoModels, pickMoto, resolveMotos, toPieceMoto, withModel } from '../catalog/motos'
import { type PieceData, createPiece, dataOf, pieceBySlug, pieceTypes, pieceWithPart, samePiece, updatePiece } from '../catalog/products'
import type { AppEnv } from '../env'
import { type PrivateHandler, readForm } from '../middleware/access'
import { Aviso } from '../pages/acceso/campos'
import { tooLargePage } from '../pages/acceso/no-disponible'
import { notFoundPage } from '../pages/no-encontrado'
import { type Avisos, FormularioPage, type FormularioProps } from '../pages/panel/productos/formulario'
import { CAMPOS_MOTO_NUEVA, type Escrito } from '../pages/panel/productos/motos'
import { actorOf, isSessionOpen, requireSession } from './account'
import { INVALID, pieceOf, seen, visibility } from './products'

// Agregar y editar una pieza con sus motos (spec 007, CA4 a CA9 y CA11). Sin JavaScript: cada botón envía todo el formulario.

type Ctx = Context<AppEnv>
/** Aquí caben 60 motos y 1,000 caracteres de descripción, con sus signos codificados (TM11). */
const MAX_BYTES = 32_768
type Errors = Record<string, string>

/** Primer mensaje de cada campo. */
function errorsOf(error: ZodError | undefined): Errors {
  const out: Errors = {}
  for (const i of error?.issues ?? []) out[String(i.path[0])] ??= i.message
  return out
}

/** Formulario enviado, mientras se atiende. */
type Draft = { piece: PanelDetail | null; values: Record<string, string>; motos: PanelMoto[]; models: MotoModel[] }
type Extra = Pick<FormularioProps, 'errores' | 'avisos' | 'aviso' | 'cambio'>

async function render(c: Ctx, { piece, values, motos, models }: Draft, extra: Extra = {}, status: 200 | 409 | 422 = 200) {
  const tipos = await pieceTypes(c.env.DB)
  return c.html(<FormularioPage env={c.env} url={c.req.url} account={requireSession(c).account} slug={piece?.slug} tipos={tipos} models={models} valores={values} motos={motos} {...extra} />, status)
}

const valuesOf = (p: PanelDetail): Escrito => ({
  nombre: p.name,
  parte: p.partNumber,
  tipo: p.categorySlug,
  precio: priceValue(p.priceCents),
  costo: p.costCents === null ? '' : priceValue(p.costCents),
  marca: p.partBrand ?? '',
  descripcion: p.description ?? '',
  universal: p.universal ? '1' : '0',
  version: String(p.version),
})

const showNew = async (c: Ctx) => render(c, { piece: null, values: { clave: uuidv7(c.get('now')()) }, motos: [], models: await motoModels(c.env.DB) })
async function showEdit(c: Ctx) {
  const piece = await pieceOf(c)
  if (piece === null) return notFoundPage(c)
  return render(c, { piece, values: { ...valuesOf(piece) }, motos: piece.motos, models: await motoModels(c.env.DB) })
}

const motoName = (m: Pick<PanelMoto, 'brand' | 'model'>) => `${m.brand} ${m.model}`
const clear = (values: Record<string, string>, names: readonly string[]) => names.forEach((n) => (values[n] = ''))
const ALREADY = (m: MotoModel) => ({ modelo_nuevo: `${m.brand} ${m.name} ya está en la lista. Elígela arriba.` })

/** Moto elegida en la lista y todavía sin agregar: pasa a las elegidas, o devuelve sus errores. */
function takePick(draft: Draft): Errors | PanelMoto {
  const parsed = MotoPick.safeParse(draft.values)
  if (!parsed.success) return errorsOf(parsed.error)
  const picked = pickMoto(draft.motos, parsed.data, draft.models)
  if (!picked.ok) return picked.errors
  draft.motos = [...draft.motos, picked.value]
  clear(draft.values, ['moto', 'desde', 'hasta'])
  return picked.value
}
const isMoto = (v: Errors | PanelMoto): v is PanelMoto => 'modelId' in v

/** Crea la moto nueva y la deja elegida. `null`: quien actúa ya no puede. */
async function takeNew(c: Ctx, draft: Draft, form: NewMotoForm): Promise<Errors | PanelMoto | null> {
  const result = await addMoto(c.env.DB, actorOf(c), form)
  if (result.kind === 'conflict') return null
  if (result.kind === 'exists') return ALREADY(result.model)
  const moto = withModel(result.model, result.model.from, result.model.to)
  draft.models = await motoModels(c.env.DB)
  draft.motos = [...draft.motos, moto]
  clear(draft.values, CAMPOS_MOTO_NUEVA)
  return moto
}
const parseNew = (c: Ctx, values: Escrito) => newMotoForm(c.get('now')().getUTCFullYear()).safeParse(values)

/** Quien actúa cambió a medio camino: a entrar si su sesión se cerró; si no, no se guardó nada. */
const rejected = async (c: Ctx, draft: Draft) => ((await isSessionOpen(c)) ? render(c, draft, { aviso: INVALID }, 409) : c.redirect('/login', 303))

/** Agregar o quitar una moto: vuelve el formulario con todo lo escrito, sin guardar la pieza (CA8, CA9). */
async function changeMotos(c: Ctx, draft: Draft, action: Exclude<FormAction, { kind: 'guardar' }>) {
  if (action.kind === 'quitar') {
    const removed = draft.motos[action.index]
    draft.motos = draft.motos.filter((m) => m !== removed)
    return render(c, draft, { cambio: removed && `Quitaste ${motoName(removed)}.` })
  }
  let added: Errors | PanelMoto | null
  if (action.kind === 'agregar') added = takePick(draft)
  else {
    const parsed = parseNew(c, draft.values)
    if (!parsed.success) return render(c, draft, { errores: errorsOf(parsed.error) }, 422)
    if (draft.motos.length >= MAX_MOTOS) return render(c, draft, { errores: { modelo_nuevo: `Elige hasta ${MAX_MOTOS} motos.` } }, 422)
    added = await takeNew(c, draft, parsed.data)
  }
  if (added === null) return rejected(c, draft)
  if (!isMoto(added)) return render(c, draft, { errores: added }, 422)
  // Elegir una moto es decir que le queda solo a algunas.
  draft.values.universal = '0'
  return render(c, draft, { cambio: `Agregaste ${motoName(added)}.${action.kind === 'agregar-nueva' ? ' Ya está en la lista para otras piezas.' : ''}` })
}

/** Qué dice ahora la pieza, junto a lo que se escribió (CA11). */
function Cambio({ ahora, data }: { ahora: PanelDetail; data: PieceData }) {
  const now = dataOf(ahora)
  const pesos = (cents: number | null) => (cents === null ? 'sin anotar' : formatMxn(cents))
  const lines: string[] = []
  if (now.priceCents !== data.priceCents) lines.push(`El precio ahora es ${pesos(now.priceCents)}; tú escribiste ${pesos(data.priceCents)}.`)
  if (now.costCents !== data.costCents) lines.push(`El costo ahora es ${pesos(now.costCents)}; tú escribiste ${pesos(data.costCents)}.`)
  if (now.name !== data.name) lines.push(`El nombre ahora es «${now.name}».`)
  if (now.partNumber !== data.partNumber) lines.push(`El nº de parte ahora es «${now.partNumber}».`)
  if (now.category !== data.category) lines.push(`El tipo ahora es ${ahora.categoryName}.`)
  if (now.partBrand !== data.partBrand) lines.push(now.partBrand === null ? 'Ahora no tiene marca.' : `La marca ahora es «${now.partBrand}».`)
  if (now.description !== data.description) lines.push(now.description === null ? 'Ahora no tiene descripción.' : `La descripción ahora es «${now.description}».`)
  if (!samePiece({ ...now, universal: data.universal, motos: data.motos }, now)) {
    lines.push(now.universal ? 'Ahora le queda a cualquier moto.' : ahora.motos.length === 0 ? 'Ahora no tiene motos.' : `Ahora le queda a ${ahora.motos.map((m) => `${motoName(m)} (${m.yearFrom} a ${m.yearTo})`).join(', ')}.`)
  }
  return (
    <Aviso tono="ojo" titulo="Alguien cambió esta pieza mientras la editabas.">
      {lines.join(' ')} Revisa y guarda otra vez si quieres dejar lo tuyo.
    </Aviso>
  )
}

/** Avisos que dejan guardar y no se han visto con este mismo dato. Lo que la pieza ya tenía no se avisa. */
async function pendingNotices(c: Ctx, id: string, piece: PanelDetail | null, data: PieceData, vistos: string): Promise<{ avisos: Avisos; vistos: string } | null> {
  const known = vistos.split(',')
  const avisos: Avisos = {}
  const all: string[] = []
  const part = `parte-${encodeURIComponent(searchKey(data.partNumber))}`
  if (piece === null || searchKey(piece.partNumber) !== searchKey(data.partNumber)) {
    const other = await pieceWithPart(c.env.DB, data.partNumber, id, visibility(c))
    if (other !== null) {
      all.push(part)
      if (!known.includes(part)) avisos.parte = other
    }
  }
  const sameAmounts = piece?.priceCents === data.priceCents && piece.costCents === data.costCents
  if (data.costCents !== null && data.priceCents < data.costCents && !sameAmounts) {
    const low = seen(data.priceCents, data.costCents)
    all.push(low)
    if (!known.includes(low)) avisos.costo = data.costCents
  }
  return Object.keys(avisos).length === 0 ? null : { avisos, vistos: all.join(',') }
}

async function save(c: Ctx, draft: Draft, id: string) {
  const { values, piece } = draft
  const parsed = ProductForm.safeParse({ ...values, elegidas: '' })
  const errors = errorsOf(parsed.error)
  if (errors.tipo === undefined && !(await pieceTypes(c.env.DB)).some((t) => t.slug === values.tipo)) errors.tipo = 'Elige el tipo de pieza.'
  const universal = values.universal === '1'
  // Lo escrito se conserva tal cual si algo falla: la moto pendiente pasa a las elegidas al final.
  const pending: Draft = { ...draft, values: { ...values } }
  if (!universal && ['moto', 'desde', 'hasta'].some((n) => (values[n] ?? '') !== '')) {
    const picked = takePick(pending)
    if (!isMoto(picked)) Object.assign(errors, picked)
  }
  const nueva = !universal && CAMPOS_MOTO_NUEVA.some((n) => (values[n] ?? '').trim() !== '') ? parseNew(c, values) : undefined
  Object.assign(errors, errorsOf(nueva?.error))
  if (nueva?.success && pending.motos.length >= MAX_MOTOS) errors.modelo_nuevo = `Elige hasta ${MAX_MOTOS} motos.`
  if (!parsed.success || Object.keys(errors).length > 0) return render(c, draft, { errores: errors }, 422)

  const form = parsed.data
  const dataWith = (motos: PanelMoto[]): PieceData => ({
    name: form.nombre,
    partNumber: form.parte,
    category: form.tipo,
    priceCents: form.precio,
    costCents: form.costo,
    partBrand: form.marca,
    description: form.descripcion,
    universal,
    motos: universal ? [] : motos.map(toPieceMoto),
  })
  const version = Version.safeParse(values.version).data
  if (piece !== null && version === undefined) return render(c, draft, { aviso: INVALID }, 422)
  const conflict = async (d: Draft) => {
    const ahora = (await pieceOf(c)) ?? d.piece
    if (ahora === null) return notFoundPage(c)
    return render(c, { ...d, piece: ahora, values: { ...d.values, version: String(ahora.version) } }, { aviso: <Cambio ahora={ahora} data={dataWith(d.motos)} /> }, 409)
  }
  // Con una versión vieja se dice antes que nada: ni avisos de otros datos ni una moto nueva a medias.
  if (piece !== null && version !== piece.version && (nueva !== undefined || !samePiece(dataOf(piece), dataWith(pending.motos)))) return conflict(draft)
  const notices = await pendingNotices(c, id, piece, dataWith(pending.motos), values.vistos ?? '')
  if (notices !== null) return render(c, { ...draft, values: { ...values, vistos: notices.vistos } }, { avisos: notices.avisos })

  if (nueva?.success) {
    const added = await takeNew(c, pending, nueva.data)
    if (added === null) return rejected(c, draft)
    if (!isMoto(added)) return render(c, draft, { errores: added }, 422)
  }
  const data = dataWith(pending.motos)
  const db = c.env.DB
  if (piece === null) {
    const result = await createPiece(db, actorOf(c), id, data)
    if (result.kind === 'conflict') return rejected(c, pending)
    // Enviada dos veces: la misma pieza, o una que ya se guardó con otros datos (CA11).
    const saved = result.kind === 'exists' ? await pieceBySlug(db, result.slug, visibility(c)) : null
    setPieceNotice(c, { kind: saved !== null && !samePiece(dataOf(saved), data) ? 'repetida' : 'alta', name: data.name })
    return c.redirect(`/productos/${result.slug}`, 303)
  }
  const result = await updatePiece(db, actorOf(c), piece, version ?? piece.version, data)
  if (result === 'conflict') return (await isSessionOpen(c)) ? conflict(pending) : c.redirect('/login', 303)
  setPieceNotice(
    c,
    result === 'done' && data.priceCents !== piece.priceCents
      ? { kind: 'precio', name: data.name, before: piece.priceCents, after: data.priceCents }
      : { kind: result === 'done' ? 'guardada' : 'igual', name: data.name },
  )
  return c.redirect(`/productos/${piece.slug}`, 303)
}

/** Formulario enviado con cualquiera de sus botones. `editing`: es de una pieza que ya existe. */
async function submit(c: Ctx, editing: boolean) {
  const form = await readForm(c, MAX_BYTES)
  if (form === null) return tooLargePage(c)
  const piece = editing ? await pieceOf(c) : null
  if (editing && piece === null) return notFoundPage(c)
  const models = await motoModels(c.env.DB)
  const draft: Draft = { piece, values: { ...form }, motos: [], models }

  const clave = NewProductId.safeParse(form.clave).data
  const id = piece?.id ?? clave
  if (!editing && clave === undefined) draft.values.clave = uuidv7(c.get('now')())

  const chosen = ChosenMotos.safeParse(form.elegidas)
  const motos = chosen.success ? resolveMotos(chosen.data, models, piece?.motos) : { ok: false as const, errors: { elegidas: chosen.error.issues[0]?.message ?? '' } }
  if (!motos.ok) return render(c, draft, { errores: motos.errors }, 422)
  draft.motos = motos.value

  const action = FormAction.safeParse(form.accion)
  if (!action.success || id === undefined) return render(c, draft, { aviso: INVALID }, 422)
  return action.data.kind === 'guardar' ? save(c, draft, id) : changeMotos(c, draft, action.data)
}

export const productFormHandlers: Record<string, PrivateHandler> = {
  'GET /productos/nueva': showNew,
  'POST /productos/nueva': (c) => submit(c, false),
  'GET /productos/:slug/editar': showEdit,
  'POST /productos/:slug/editar': (c) => submit(c, true),
}
