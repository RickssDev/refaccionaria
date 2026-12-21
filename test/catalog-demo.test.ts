import { beforeAll, describe, expect, it } from 'vitest'
import { EXTRA, PROD, SITE, get, h1s, loadCatalogFixture, renglones, text } from './helpers/catalog-fixture'

// /review R10: los datos de prueba nunca aparecen en producción (CA10, TM6), comprobado por HTTP y sin
// marcar antes los productos como reales. Con `ENVIRONMENT` vacío o desconocido tampoco: solo `local`
// y `staging` los muestran.
beforeAll(loadCatalogFixture)

const DEMO_SLUG = 'balatas-delanteras-ft150'
const slugs = (html: string) => renglones(html).map((r) => r.match(/href="\/producto\/([a-z0-9-]+)"/)?.[1])

const SIN_DATOS_DE_PRUEBA = [
  ['producción', PROD],
  ['ENVIRONMENT vacío', { ENVIRONMENT: '' }],
  ['ENVIRONMENT desconocido', { ENVIRONMENT: 'prod' }],
] as const

describe.each(SIN_DATOS_DE_PRUEBA)('%s: sin datos de prueba (CA10, TM6)', (_label, vars) => {
  it('el catálogo y la búsqueda solo traen productos reales', async () => {
    const catalogo = await get('/catalogo', vars)
    expect(catalogo.res.status).toBe(200)
    expect(slugs(catalogo.html)).toEqual([EXTRA.real.slug])
    expect(text(catalogo.html)).not.toContain('Datos de prueba')
    const busqueda = await get('/buscar?q=balata', vars)
    expect(slugs(busqueda.html)).toEqual([EXTRA.real.slug])
  })

  it('la ficha de un producto de prueba responde la 404 propia', async () => {
    const { res, html } = await get(`/producto/${DEMO_SLUG}`, vars)
    expect(res.status).toBe(404)
    expect(h1s(html)).toHaveLength(1)
    expect(html).not.toContain('Balatas delanteras')
  })

  it('el sitemap no lista productos de prueba', async () => {
    const { res, html } = await get('/sitemap.xml', vars)
    expect(res.status).toBe(200)
    const productos = [...html.matchAll(/<loc>[^<]*\/producto\/([a-z0-9-]+)<\/loc>/g)].map((m) => m[1])
    expect(productos).toEqual([EXTRA.real.slug])
  })
})

describe.each([
  ['local', { ENVIRONMENT: 'local' }],
  ['staging', { ENVIRONMENT: 'staging', SITE_URL: SITE }],
] as const)('%s: con datos de prueba rotulados (CA10)', (_label, vars) => {
  it('muestra los productos de prueba y el rótulo', async () => {
    const { html } = await get('/catalogo', vars)
    expect(slugs(html)).toContain(DEMO_SLUG)
    expect(text(html)).toContain('Datos de prueba')
    expect((await get(`/producto/${DEMO_SLUG}`, vars)).res.status).toBe(200)
  })
})
