import { beforeAll, describe, expect, it } from 'vitest'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { EXTRA, PROD, SITE, get, loadCatalogFixture, markAllReal } from './helpers/catalog-fixture'

beforeAll(async () => {
  await loadCatalogFixture()
  await markAllReal()
})

describe('robots.txt (CA9, TM8)', () => {
  it('en producción permite lo público, bloquea lo privado y la búsqueda, y enlaza el sitemap', async () => {
    const { res, html: body } = await get('/robots.txt', PROD)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^text\/plain/)
    const lines = body.split('\n').map((l) => l.trim())
    expect(lines).toContain('User-agent: *')
    expect(lines).toContain('Allow: /')
    expect(lines).toContain('Disallow: /api/')
    expect(lines).toContain('Disallow: /buscar')
    expect(lines).toContain(`Sitemap: ${SITE}/sitemap.xml`)
    expect(lines).not.toContain('Disallow: /')
  })

  it.each([
    { ENVIRONMENT: 'local', SITE_URL: SITE },
    { ENVIRONMENT: 'staging', SITE_URL: SITE },
    { ENVIRONMENT: 'production', SITE_URL: '' },
    { ENVIRONMENT: 'production', SITE_URL: 'no-es-url' },
  ])('fuera de producción o sin URL del sitio no permite indexar nada (%o)', async (vars) => {
    const { res, html: body } = await get('/robots.txt', vars)
    expect(res.status).toBe(200)
    const lines = body.split('\n').map((l) => l.trim())
    expect(lines).toContain('User-agent: *')
    expect(lines).toContain('Disallow: /')
    expect(body).not.toMatch(/Allow: \/\s*$/m)
    expect(body).not.toContain('Sitemap:')
  })
})

describe('sitemap.xml (CA9, TM8)', () => {
  it('lista con URL absolutas la portada, el catálogo, cada categoría, marca y ficha activa', async () => {
    const { res, html: xml } = await get('/sitemap.xml', PROD)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^application\/xml/)
    expect(xml).toMatch(/^<\?xml version="1\.0" encoding="UTF-8"\?>/)
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1] ?? '')
    const expected = [
      `${SITE}/`,
      `${SITE}/catalogo`,
      ...catalogoDemo.categories.map((c) => `${SITE}/catalogo/${c.slug}`),
      ...catalogoDemo.brands.map((b) => `${SITE}/catalogo/marca/${b.slug}`),
      ...catalogoDemo.products.filter((p) => p.active).map((p) => `${SITE}/producto/${p.slug}`),
      `${SITE}/producto/${EXTRA.real.slug}`,
      `${SITE}/producto/${EXTRA.xss.slug}`,
    ]
    expect(locs.sort()).toEqual(expected.sort())
  })

  it('no lista productos inactivos, la búsqueda ni rutas privadas', async () => {
    const { html: xml } = await get('/sitemap.xml', PROD)
    expect(xml).not.toContain(EXTRA.inactive.slug)
    expect(xml).not.toContain('/buscar')
    expect(xml).not.toContain('/api/')
  })
})
