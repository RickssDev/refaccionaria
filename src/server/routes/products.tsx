import type { Context } from 'hono'
import { formatMxn, priceValue } from '../../shared/domain/money'
import { CatalogSlug } from '../../shared/schemas/catalog'
import { type PanelDetail, PriceForm, ProductQuery, StateForm, Version } from '../../shared/schemas/products'
import { setPieceNotice, takePieceNotice } from '../auth/notice'
import { changePiece, listPieces, pieceBySlug, pieceTypes } from '../catalog/products'
import type { AppEnv } from '../env'
import { type PrivateHandler, readForm, requirePermission } from '../middleware/access'
import { Aviso } from '../pages/acceso/campos'
import { tooLargePage } from '../pages/acceso/no-disponible'
import { showsDemo } from '../pages/layout'
import { notFoundPage } from '../pages/no-encontrado'
import { AvisoPieza } from '../pages/panel/productos/avisos'
import { ListaPage, type ListaProps, listaHref } from '../pages/panel/productos/lista'
import { PiezaPage, type PiezaProps } from '../pages/panel/productos/pieza'
import { actorOf, isSessionOpen, requireSession } from './account'

// "Productos" (spec 007): la lista y la pieza. Las ven admin y empleado; lo que cambia algo es solo del admin.

type Ctx = Context<AppEnv>
export const visibility = (c: Ctx) => ({ includeDemo: showsDemo(c.env) })

/** Aviso de lo que se acaba de guardar, si lo hay. */
function savedNotice(c: Ctx) {
  const aviso = takePieceNotice(c)
  return aviso === null ? undefined : <AvisoPieza aviso={aviso} />
}

async function showList(c: Ctx, query: ProductQuery, extra: Pick<ListaProps, 'abierto' | 'aviso'>, status: 200 | 409 | 422 = 200) {
  const tipos = await pieceTypes(c.env.DB)
  const tipo = tipos.find((t) => t.slug === query.tipo)
  const lista = await listPieces(c.env.DB, { ...visibility(c), q: query.q, typeId: tipo?.id, hidden: query.ver === 'ocultas', page: query.pagina })
  return c.html(<ListaPage env={c.env} url={c.req.url} account={requireSession(c).account} lista={lista} tipos={tipos} filtros={{ q: query.q, tipo, ver: query.ver }} {...extra} />, status)
}

async function list(c: Ctx) {
  const query = ProductQuery.parse(c.req.query())
  // Las ocultas y el precio abierto son del admin, aunque la lista la vean los dos (TM2).
  if (query.ver === 'ocultas' || query.precio !== undefined) requirePermission(c, 'productos:administrar')
  const pieza = query.precio === undefined ? null : await pieceBySlug(c.env.DB, query.precio, visibility(c))
  return showList(c, query, { abierto: pieza === null ? undefined : { pieza, valor: priceValue(pieza.priceCents) }, aviso: savedNotice(c) })
}

/** Pieza de la ruta; `null` si no existe. Una oculta solo la ve el admin (TM2). */
export async function pieceOf(c: Ctx): Promise<PanelDetail | null> {
  const slug = CatalogSlug.safeParse(c.req.param('slug'))
  const pieza = slug.success ? await pieceBySlug(c.env.DB, slug.data, visibility(c)) : null
  if (pieza !== null && !pieza.active) requirePermission(c, 'productos:administrar')
  return pieza
}

const showPiece = (c: Ctx, pieza: PanelDetail, extra: Pick<PiezaProps, 'ocultar' | 'aviso'>, status: 200 | 409 | 422 = 200) =>
  c.html(<PiezaPage env={c.env} url={c.req.url} account={requireSession(c).account} pieza={pieza} {...extra} />, status)

async function show(c: Ctx) {
  const pieza = await pieceOf(c)
  return pieza === null ? notFoundPage(c) : showPiece(c, pieza, { ocultar: c.req.query('ocultar') === '1', aviso: savedNotice(c) })
}

export const INVALID = (
  <Aviso tono="mal" titulo="No entendimos la operación.">
    No cambió nada. Vuelve a intentarlo.
  </Aviso>
)

/** Precio que ya se avisó por debajo de su costo: con otro precio u otro costo se avisa de nuevo (CA6). */
export const seen = (cents: number, cost: number) => `bajo-${cents}-${cost}`

/** Cambia el precio desde la lista y vuelve a ella con sus filtros (CA6, CA7, CA11). */
async function changePrice(c: Ctx) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const pieza = await pieceOf(c)
  if (pieza === null) return notFoundPage(c)
  const query = ProductQuery.parse(form)
  const valor = form.precio ?? ''
  const parsed = PriceForm.safeParse(form)
  if (!parsed.success) {
    const error = parsed.error.issues.find((i) => i.path[0] === 'precio')?.message
    return showList(c, query, { abierto: { pieza, valor, version: Version.safeParse(form.version).data, errores: error === undefined ? {} : { precio: error } }, aviso: error === undefined ? INVALID : undefined }, 422)
  }
  const { precio, version } = parsed.data
  const current = version === pieza.version
  if (current && pieza.costCents !== null && precio < pieza.costCents && precio !== pieza.priceCents) {
    const vistos = seen(precio, pieza.costCents)
    if (form.vistos !== vistos) return showList(c, query, { abierto: { pieza, valor, vistos } })
  }
  const result = await changePiece(c.env.DB, actorOf(c), pieza, version, { kind: 'price', cents: precio })
  if (result === 'conflict') {
    if (!(await isSessionOpen(c))) return c.redirect('/login', 303)
    const ahora = (await pieceOf(c)) ?? pieza
    const aviso = (
      <Aviso tono="ojo" titulo="Alguien cambió esta pieza mientras la editabas.">
        El precio ahora es {formatMxn(ahora.priceCents)}; tú escribiste {formatMxn(precio)}. Revisa y guarda otra vez si quieres dejar el tuyo.
      </Aviso>
    )
    return showList(c, query, { abierto: { pieza: ahora, valor }, aviso }, 409)
  }
  setPieceNotice(c, result === 'done' ? { kind: 'precio', name: pieza.name, before: pieza.priceCents, after: precio } : { kind: 'igual', name: pieza.name })
  const tipo = (await pieceTypes(c.env.DB)).find((t) => t.slug === query.tipo)
  return c.redirect(listaHref({ q: query.q, tipo, ver: query.ver }, query.pagina), 303)
}

/** Oculta una pieza o la vuelve a mostrar (CA10, CA11). */
async function changeState(c: Ctx) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const pieza = await pieceOf(c)
  if (pieza === null) return notFoundPage(c)
  const parsed = StateForm.safeParse(form)
  if (!parsed.success) return showPiece(c, pieza, { aviso: INVALID }, 422)
  const { activa, version } = parsed.data
  const result = await changePiece(c.env.DB, actorOf(c), pieza, version, { kind: 'active', active: activa })
  if (result === 'conflict') {
    if (!(await isSessionOpen(c))) return c.redirect('/login', 303)
    const aviso = (
      <Aviso tono="ojo" titulo="La pieza cambió mientras tanto.">
        No se guardó nada. Revisa cómo quedó y vuelve a intentar.
      </Aviso>
    )
    return showPiece(c, (await pieceOf(c)) ?? pieza, { ocultar: !activa, aviso }, 409)
  }
  setPieceNotice(c, { kind: result === 'same' ? 'igual' : activa ? 'visible' : 'oculta', name: pieza.name })
  return c.redirect(`/productos/${pieza.slug}`, 303)
}

export const productHandlers: Record<string, PrivateHandler> = {
  'GET /productos': list,
  'GET /productos/:slug': show,
  'POST /productos/:slug/precio': changePrice,
  'POST /productos/:slug/estado': changeState,
}
