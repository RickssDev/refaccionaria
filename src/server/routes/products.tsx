import type { Context } from 'hono'
import { CatalogSlug } from '../../shared/schemas/catalog'
import { type PanelDetail, ProductQuery } from '../../shared/schemas/products'
import { listPieces, pieceBySlug, pieceTypes } from '../catalog/products'
import type { AppEnv } from '../env'
import { type PrivateHandler, requirePermission } from '../middleware/access'
import { showsDemo } from '../pages/layout'
import { notFoundPage } from '../pages/no-encontrado'
import { ListaPage } from '../pages/panel/productos/lista'
import { PiezaPage } from '../pages/panel/productos/pieza'
import { requireSession } from './account'

// "Productos" (spec 007): la lista y la pieza. Las ven admin y empleado; lo que cambia algo es solo del admin.

const visibility = (c: Context<AppEnv>) => ({ includeDemo: showsDemo(c.env) })

async function list(c: Context<AppEnv>) {
  const query = ProductQuery.parse(c.req.query())
  // Las ocultas y el precio abierto son del admin, aunque la lista la vean los dos (TM2).
  if (query.ver === 'ocultas' || query.precio !== undefined) requirePermission(c, 'productos:administrar')
  const tipos = await pieceTypes(c.env.DB)
  const tipo = tipos.find((t) => t.slug === query.tipo)
  const lista = await listPieces(c.env.DB, { ...visibility(c), q: query.q, typeId: tipo?.id, hidden: query.ver === 'ocultas', page: query.pagina })
  return c.html(<ListaPage env={c.env} url={c.req.url} account={requireSession(c).account} lista={lista} tipos={tipos} filtros={{ q: query.q, tipo, ver: query.ver }} />)
}

/** Pieza de la ruta; `null` si no existe. Una oculta solo la ve el admin (TM2). */
async function pieceOf(c: Context<AppEnv>): Promise<PanelDetail | null> {
  const slug = CatalogSlug.safeParse(c.req.param('slug'))
  const pieza = slug.success ? await pieceBySlug(c.env.DB, slug.data, visibility(c)) : null
  if (pieza !== null && !pieza.active) requirePermission(c, 'productos:administrar')
  return pieza
}

async function show(c: Context<AppEnv>) {
  const pieza = await pieceOf(c)
  if (pieza === null) return notFoundPage(c)
  return c.html(<PiezaPage env={c.env} url={c.req.url} account={requireSession(c).account} pieza={pieza} />)
}

export const productHandlers: Record<string, PrivateHandler> = {
  'GET /productos': list,
  'GET /productos/:slug': show,
}
