import type { Context, Hono } from 'hono'
import { sitemapEntries } from '../catalog/repository'
import type { AppEnv } from '../env'
import { siteUrl } from '../middleware/robots'
import { showsDemo } from '../pages/layout'

// Archivos para buscadores (spec 003, CA9, TM8): solo en producción con `SITE_URL` válida se permite
// indexar; en cualquier otro caso `robots.txt` lo prohíbe todo y no anuncia el sitemap.

type Ctx = Context<AppEnv>

/** Base absoluta para buscadores, o `null` fuera de producción o sin `SITE_URL` válida. */
function indexableBase(c: Ctx): string | null {
  return c.env.ENVIRONMENT === 'production' ? siteUrl(c.env.SITE_URL) : null
}

/** `GET /robots.txt`. */
export function robotsTxt(c: Ctx): Response {
  const base = indexableBase(c)
  const lines =
    base === null
      ? ['User-agent: *', 'Disallow: /']
      : ['User-agent: *', 'Allow: /', 'Disallow: /api/', 'Disallow: /buscar', '', `Sitemap: ${base}/sitemap.xml`]
  return c.text(`${lines.join('\n')}\n`)
}

const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** `GET /sitemap.xml`: portada, catálogo, categorías, marcas y fichas activas, con URL absolutas. */
export async function sitemapXml(c: Ctx): Promise<Response> {
  const base = siteUrl(c.env.SITE_URL) ?? new URL(c.req.url).origin
  let entries: Awaited<ReturnType<typeof sitemapEntries>>
  try {
    entries = await sitemapEntries(c.env.DB, { includeDemo: showsDemo(c.env) })
  } catch (err) {
    c.get('log').error('catalog.unavailable', { route: '/sitemap.xml', error_name: err instanceof Error ? err.name : 'unknown' })
    c.header('Retry-After', '60')
    return c.text('Sitemap no disponible por el momento.\n', 503)
  }
  const paths = [
    '/',
    '/catalogo',
    ...entries.categories.map((s) => `/catalogo/${s}`),
    ...entries.brands.map((s) => `/catalogo/marca/${s}`),
    ...entries.products.map((s) => `/producto/${s}`),
  ]
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((p) => `  <url><loc>${xmlEscape(`${base}${p}`)}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')
  return c.body(body, 200, { 'Content-Type': 'application/xml; charset=utf-8' })
}

/** Registra los archivos para buscadores; declarados en `public-routes.ts` (P9). */
export function seoFileRoutes(app: Hono<AppEnv>): void {
  app.get('/robots.txt', robotsTxt)
  app.get('/sitemap.xml', sitemapXml)
}
