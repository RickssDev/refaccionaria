import type { MiddlewareHandler } from 'hono'
import type { Bindings, AppEnv } from '../env'

/** Rutas fijas que pueden indexarse en producción (P22, docs/seo.md). */
export const INDEXABLE_ROUTES: readonly string[] = ['/', '/catalogo']

/** Rutas con parámetro que pueden indexarse: categoría, marca y ficha (spec 003, docs/seo.md). */
export const INDEXABLE_PATTERNS: readonly RegExp[] = [
  /^\/catalogo\/[a-z0-9-]{1,80}$/,
  /^\/catalogo\/marca\/[a-z0-9-]{1,80}$/,
  /^\/producto\/[a-z0-9-]{1,80}$/,
]

/** `SITE_URL` válida: URL absoluta http(s) con host; sin barra final. `null` si no lo es. */
export function siteUrl(raw: string | undefined): string | null {
  if (!raw) return null
  try {
    const url = new URL(raw)
    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !url.hostname) return null
    return url.origin + url.pathname.replace(/\/+$/, '')
  } catch {
    return null
  }
}

/**
 * Indexable solo en producción, con `SITE_URL` válida, sin parámetros de consulta (filtros,
 * búsqueda, paginación: TM7) y si la ruta está en la lista o coincide con un patrón.
 */
export function isIndexable(env: Pick<Bindings, 'ENVIRONMENT' | 'SITE_URL'>, path: string, search = ''): boolean {
  return (
    env.ENVIRONMENT === 'production' &&
    siteUrl(env.SITE_URL) !== null &&
    search === '' &&
    (INDEXABLE_ROUTES.includes(path) || INDEXABLE_PATTERNS.some((re) => re.test(path)))
  )
}

/** Canónica de una página: en producción con `SITE_URL`, la ruta base absoluta; si no, ninguna. */
export function canonicalFor(env: Pick<Bindings, 'ENVIRONMENT' | 'SITE_URL'>, basePath: string): string | null {
  return env.ENVIRONMENT === 'production' && siteUrl(env.SITE_URL) !== null ? canonicalUrl(env, basePath) : null
}

/** URL canónica absoluta de una ruta indexable. */
export function canonicalUrl(env: Pick<Bindings, 'SITE_URL'>, path: string): string {
  return `${siteUrl(env.SITE_URL) ?? ''}${path}`
}

/** Métodos cuya respuesta puede indexarse; el resto (POST, DELETE…) nunca. */
const READ_METHODS = ['GET', 'HEAD']

/** Toda respuesta no indexable lleva `X-Robots-Tag: noindex`, también los errores y los métodos de escritura (R10). */
export const robots: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next()
  const url = new URL(c.req.url)
  const indexable = READ_METHODS.includes(c.req.method) && c.res.status < 400 && isIndexable(c.env, url.pathname, url.search)
  if (!indexable) c.res.headers.set('X-Robots-Tag', 'noindex')
}
