import { beforeAll, describe, expect, it } from 'vitest'
import {
  EXTRA,
  PROD,
  SITE,
  canonical,
  get,
  h1s,
  loadCatalogFixture,
  markAllReal,
  meta,
  title,
} from './helpers/catalog-fixture'

// Producción con URL del sitio: los productos se marcan como reales para que se vean.
beforeAll(async () => {
  await loadCatalogFixture()
  await markAllReal()
})

const NOINDEX = /<meta name="robots" content="noindex">/

function jsonLd(html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (m) => JSON.parse(m[1] ?? 'null') as Record<string, unknown>,
  )
}

const INDEXABLES = [
  ['/catalogo', 'Catálogo de refacciones para moto · Refaccionaria', `${SITE}/og/catalogo.png`],
  ['/catalogo/llantas', 'Llantas para moto · Refaccionaria', `${SITE}/og/catalogo.png`],
  ['/catalogo/marca/italika', 'Refacciones para Italika · Refaccionaria', `${SITE}/og/catalogo.png`],
  // /review R4 (decisión del usuario): un producto real usa la tarjeta del catálogo; el build solo dibuja
  // las de los productos de prueba.
  ['/producto/balatas-delanteras-ft150', 'Balatas delanteras BD-FT150 · Refaccionaria', `${SITE}/og/catalogo.png`],
] as const

describe('páginas indexables en producción (CA8, P22)', () => {
  it.each(INDEXABLES)('%s: título, descripción, canónica, un h1 y vista previa', async (path, expectedTitle, image) => {
    const { res, html } = await get(path, PROD)
    expect(res.status).toBe(200)
    expect(res.headers.get('X-Robots-Tag')).toBeNull()
    expect(html).not.toMatch(NOINDEX)
    expect(title(html)).toBe(expectedTitle)
    expect(meta(html, 'description')?.length).toBeGreaterThan(40)
    expect(canonical(html)).toBe(`${SITE}${path}`)
    expect(h1s(html)).toHaveLength(1)
    expect(meta(html, 'og:title')).toBe(expectedTitle)
    expect(meta(html, 'og:description')).toBe(meta(html, 'description'))
    expect(meta(html, 'og:url')).toBe(`${SITE}${path}`)
    expect(meta(html, 'og:image')).toBe(image)
    expect(meta(html, 'og:image:alt')).toBeTruthy()
    expect(meta(html, 'og:locale')).toBe('es_MX')
  })

  // /review R12: docs/seo.md → Exclusiones deliberadas, "Sin etiquetas twitter:*" (decisión del usuario).
  it('ninguna página lleva etiquetas twitter:*', async () => {
    for (const path of [...INDEXABLES.map(([p]) => p), '/buscar?q=balatas', '/no-existe']) {
      const { html } = await get(path, PROD)
      expect(html, path).not.toMatch(/<meta[^>]+(name|property)="twitter:/i)
    }
  })

  it('cada página tiene título y descripción únicos', async () => {
    const pages = await Promise.all(INDEXABLES.map(([path]) => get(path, PROD)))
    expect(new Set(pages.map((p) => title(p.html))).size).toBe(INDEXABLES.length)
    expect(new Set(pages.map((p) => meta(p.html, 'description'))).size).toBe(INDEXABLES.length)
  })

  it('la ficha lleva datos estructurados de producto con precio en MXN, disponibilidad, marca y nº de parte', async () => {
    const { html } = await get('/producto/balatas-delanteras-ft150', PROD)
    const product = jsonLd(html).find((x) => x['@type'] === 'Product')
    expect(product).toMatchObject({
      '@context': 'https://schema.org',
      name: 'Balatas delanteras',
      mpn: 'BD-FT150',
      sku: 'BD-FT150',
      url: `${SITE}/producto/balatas-delanteras-ft150`,
      offers: {
        '@type': 'Offer',
        price: '185.00',
        priceCurrency: 'MXN',
        availability: 'https://schema.org/InStock',
      },
    })
    expect((product?.brand as { name?: string } | undefined)?.name).toBeTruthy()
    const agotado = jsonLd((await get('/producto/kit-arrastre-ft150', PROD)).html).find((x) => x['@type'] === 'Product')
    expect((agotado?.offers as { availability?: string }).availability).toBe('https://schema.org/OutOfStock')
  })
})

describe('direcciones que no se indexan (CA8, TM7)', () => {
  it.each([
    ['/catalogo?marca=italika&modelo=ft150&anio=2020', '/catalogo'],
    ['/catalogo?marca=italika', '/catalogo'],
    ['/catalogo?marca=italika&modelo=ft150', '/catalogo'],
    ['/catalogo?pagina=2', '/catalogo'],
    ['/catalogo/balatas?pagina=1&utm_source=x', '/catalogo/balatas'],
    ['/catalogo/marca/italika?pagina=1', '/catalogo/marca/italika'],
    ['/buscar?q=balatas', '/catalogo'],
  ])('%s → noindex y canónica a %s', async (path, base) => {
    const { res, html } = await get(path, PROD)
    expect(res.status).toBe(200)
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(html).toMatch(NOINDEX)
    expect(canonical(html)).toBe(`${SITE}${base}`)
  })

  it('la búsqueda lleva la imagen general al compartir', async () => {
    const { html } = await get('/buscar?q=balatas', PROD)
    expect(meta(html, 'og:image')).toBe(`${SITE}/og/catalogo.png`)
    expect(title(html)).toBe('Resultados para «balatas» · Refaccionaria')
  })

  it.each(['local', 'staging'])('fuera de producción (%s) todo es noindex y sin canónica', async (ENVIRONMENT) => {
    for (const path of ['/catalogo', '/catalogo/llantas', '/catalogo/marca/italika', `/producto/${EXTRA.real.slug}`]) {
      const { res, html } = await get(path, { ENVIRONMENT, SITE_URL: SITE })
      expect(res.headers.get('X-Robots-Tag'), path).toBe('noindex')
      expect(html, path).toMatch(NOINDEX)
      expect(canonical(html), path).toBeNull()
    }
  })

  it('en producción sin URL del sitio, noindex', async () => {
    const { res } = await get('/catalogo', { ENVIRONMENT: 'production', SITE_URL: '' })
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
  })
})
