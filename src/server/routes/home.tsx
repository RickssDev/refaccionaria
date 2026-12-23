import type { Context } from 'hono'
import { NEGOCIO } from '../../shared/config/negocio'
import { type MotoOption, type ProductListItem, parseHomeQuery } from '../../shared/schemas/catalog'
import { homeCategories, motoOptions, topProducts } from '../catalog/repository'
import type { AppEnv } from '../env'
import { pageSeo, showsDemo, siteOrigin } from '../pages/layout'
import { PORTADA_IMAGE, PortadaPage, negocioJsonLd } from '../pages/portada'

/** Lo más que la portada espera a la base antes de salir sin ella (002 CA10, TM4). */
const READ_LIMIT_MS = 2000

type HomeData = { brands: MotoOption[]; categories: string[] | null; products: ProductListItem[] }

/** Lo que hay sin base: selector vacío, anaquel de la configuración y sin productos. */
const WITHOUT_DB: HomeData = { brands: [], categories: null, products: [] }

async function readHome(db: D1Database, includeDemo: boolean): Promise<HomeData> {
  const [brands, categories, products] = await Promise.all([
    motoOptions(db),
    homeCategories(db),
    topProducts(db, { includeDemo, featured: NEGOCIO.destacados, now: new Date() }),
  ])
  return { brands, categories, products }
}

/** Rechaza con `TimeoutError` si `work` no termina a tiempo. */
async function withLimit<T>(work: Promise<T>, ms: number): Promise<T> {
  let cancel = () => {}
  const limit = new Promise<never>((_, reject) => {
    const timer = setTimeout(() => reject(Object.assign(new Error('límite de lectura'), { name: 'TimeoutError' })), ms)
    cancel = () => clearTimeout(timer)
  })
  try {
    return await Promise.race([work, limit])
  } finally {
    cancel()
  }
}

/**
 * `GET /` (spec 002). Siempre 200: si la base falla o tarda, la portada sale sin productos y queda una
 * línea `catalog.unavailable` con la ruta y el tipo de error, sin parámetros ni mensajes (CA10, P14).
 */
export async function home(c: Context<AppEnv>): Promise<Response> {
  const { busqueda } = parseHomeQuery(new URL(c.req.url).searchParams)
  const demo = showsDemo(c.env)
  let data = WITHOUT_DB
  try {
    data = await withLimit(readHome(c.env.DB, demo), READ_LIMIT_MS)
  } catch (err) {
    c.get('log').error('catalog.unavailable', { route: '/', error_name: err instanceof Error ? err.name : 'unknown' })
  }
  const seo = pageSeo(c.env, c.req.url, {
    title: `${NEGOCIO.nombre} · Refacciones para tu moto`,
    description: 'Refacciones para moto y cuatrimoto con su precio y las motos en las que entran. Busca por tu moto o por nº de parte, o pregúntanos por WhatsApp.',
    basePath: '/',
    imagePath: PORTADA_IMAGE,
    imageAlt: `${NEGOCIO.nombre}: ${NEGOCIO.descripcion}`,
    jsonLd: negocioJsonLd(siteOrigin(c.env, c.req.url)),
  })
  return c.html(<PortadaPage seo={seo} demo={demo} vacia={busqueda === 'vacia'} {...data} />)
}
