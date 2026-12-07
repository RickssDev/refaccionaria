import type { MiddlewareHandler } from 'hono'
import type { Bindings, AppEnv } from '../env'

/** Rutas que pueden indexarse en producción (P22, docs/seo.md). */
export const INDEXABLE_ROUTES: readonly string[] = ['/']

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

/** Indexable solo en producción, con `SITE_URL` válida y si la ruta está en la lista. */
export function isIndexable(env: Pick<Bindings, 'ENVIRONMENT' | 'SITE_URL'>, path: string): boolean {
  return env.ENVIRONMENT === 'production' && siteUrl(env.SITE_URL) !== null && INDEXABLE_ROUTES.includes(path)
}

/** URL canónica absoluta de una ruta indexable. */
export function canonicalUrl(env: Pick<Bindings, 'SITE_URL'>, path: string): string {
  return `${siteUrl(env.SITE_URL) ?? ''}${path}`
}

/** Toda respuesta no indexable lleva `X-Robots-Tag: noindex`. */
export const robots: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next()
  if (!isIndexable(c.env, new URL(c.req.url).pathname)) c.res.headers.set('X-Robots-Tag', 'noindex')
}
