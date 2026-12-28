import { beforeAll, describe, expect, it } from 'vitest'
import { formatMxn } from '../src/shared/domain/money'
import { EXTRA, attr, demoProduct, demoStock, get, h1s, loadCatalogFixture, meta, tags, tarjetas, text } from './helpers/catalog-fixture'

beforeAll(loadCatalogFixture)

const XSS = '<img src=x onerror=alert(1)>'

/** Ningún HTML expone costos, cantidades ni detalles internos (TM3, TM5). */
function expectClean(html: string, label: string) {
  expect(html, label).not.toContain('$777.77')
  expect(html, label).not.toMatch(/SQLITE|D1_ERROR|stack|at \w+ \(|cost_cents|is_demo|inventory_movements/i)
}

describe('entradas maliciosas en la búsqueda y los filtros (CA11, TM1, TM2)', () => {
  it.each(["' OR 1=1 --", '%', '_', '\\', '%%', '" OR ""="'])('q=%s → página normal sin todo el catálogo', async (q) => {
    const { res, html } = await get(`/buscar?q=${encodeURIComponent(q)}`)
    expect(res.status, q).toBe(200)
    expect(tarjetas(html), q).toHaveLength(0)
    expect(h1s(html)[0], q).toBe(`No encontramos «${q}»`)
    expectClean(html, q)
  })

  it('el marcado en q se muestra literal y nunca se ejecuta', async () => {
    const { res, html } = await get(`/buscar?q=${encodeURIComponent(XSS)}`)
    expect(res.status).toBe(200)
    expect(html).not.toContain(XSS)
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;')
    expect(h1s(html)[0]).toBe(`No encontramos «${XSS}»`)
  })

  // 006 TM1: el filtro de resultados repite el texto en un campo oculto.
  it('un texto con marcado y con resultados no sale del campo oculto del filtro', async () => {
    const { html } = await get(`/buscar?q=${encodeURIComponent('Balata </script><script>alert(1)')}`)
    expect(tarjetas(html).length).toBeGreaterThan(0)
    const hidden = tags(html, 'input').filter((i) => attr(i, 'name') === 'q' && attr(i, 'type') === 'hidden')
    expect(hidden).toHaveLength(1)
    expect(hidden[0]).toContain('value="Balata &lt;/script&gt;&lt;script&gt;alert(1)"')
  })

  it('un texto de más de 100 caracteres se recorta', async () => {
    const long = 'x'.repeat(250)
    const { res, html } = await get(`/buscar?q=${long}`)
    expect(res.status).toBe(200)
    expect(html).toContain('x'.repeat(100))
    expect(html).not.toContain('x'.repeat(101))
  })

  it('parámetros repetidos: se toma el primero', async () => {
    const { res, html } = await get('/buscar?q=valero&q=balatas')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['No encontramos «valero»'])
  })

  it.each([
    "/catalogo?marca=italika'--",
    '/catalogo?marca=%25&modelo=_',
    `/catalogo?marca=${encodeURIComponent(XSS)}`,
    '/catalogo?anio=2020%20OR%201=1',
    '/catalogo?marca=italika&modelo=ft150&anio=abc',
  ])('filtro manipulado %s → 404 propia, nunca 500', async (path) => {
    const { res, html } = await get(path)
    expect(res.status, path).toBe(404)
    expect(text(html), path).toContain('Ver el catálogo')
    expect(html, path).not.toContain(XSS)
    expectClean(html, path)
  })

  it('un nombre de producto con marcado aparece literal en el HTML, los datos estructurados y la vista previa', async () => {
    const { res, html } = await get(`/producto/${EXTRA.xss.slug}`)
    expect(res.status).toBe(200)
    expect(html).not.toContain('<script>alert(1)')
    expect(html.match(/<\/script>/g)?.length).toBe(tags(html, 'script').length)
    expect(h1s(html)).toEqual([EXTRA.xss.name])
    expect(meta(html, 'og:title') ?? '').toContain(EXTRA.xss.name)
    const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? ''
    expect(ld).not.toMatch(/<\/?script/i)
    expect((JSON.parse(ld) as { name: string }).name).toBe(EXTRA.xss.name)
    const listed = (await get('/catalogo/balatas')).html
    expect(listed).not.toContain('<script>alert(1)')
    const card = tarjetas(listed).find((r) => r.includes(`/producto/${EXTRA.xss.slug}`)) ?? ''
    expect(card).toContain('Balata &lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(tags(card, 'script')).toHaveLength(0)
  })
})

describe('direcciones manipuladas (CA12, TM1, TM3, TM4)', () => {
  it.each([
    `/producto/${EXTRA.inactive.slug}`,
    '/producto/no-existe',
    '/catalogo?pagina=99',
    '/catalogo?pagina=-1',
    '/catalogo?pagina=0',
    '/catalogo?pagina=dos',
    '/catalogo/llantas?pagina=50',
    '/buscar?q=balatas&pagina=40',
    '/catalogo/no-existe',
    '/catalogo/marca/no-existe',
    '/catalogo?marca=italika&modelo=no-existe&anio=2020',
    // /review R3: fuera de rango también con una moto sin piezas específicas o con año incoherente.
    '/catalogo?marca=bajaj&modelo=pulsar-ns200&anio=2020&pagina=99',
    '/catalogo?marca=italika&modelo=ft150&anio=1990&pagina=2',
    '/catalogo?marca=honda&modelo=ft150&anio=2020&pagina=99',
  ])('%s → 404 propia', async (path) => {
    const { res, html } = await get(path)
    expect(res.status, path).toBe(404)
    expect(res.headers.get('Content-Type'), path).toMatch(/text\/html/)
    expect(text(html), path).toContain('Ver el catálogo')
    expect(html, path).not.toContain(EXTRA.inactive.name)
    expectClean(html, path)
  })

  it.each([
    "/producto/balatas'",
    '/producto/bal%25atas',
    '/producto/a_b',
    `/producto/${encodeURIComponent('<script>')}`,
    '/producto/..%2F..%2Fetc',
    `/producto/${'a'.repeat(81)}`,
    '/producto/BALATAS-DELANTERAS-FT150',
    "/catalogo/llantas'",
    '/catalogo/%25',
    '/catalogo/a_b',
    `/catalogo/${'a'.repeat(81)}`,
    "/catalogo/marca/italika'",
    '/catalogo/marca/%25',
    `/catalogo/marca/${encodeURIComponent('<b>')}`,
  ])('parámetro de ruta manipulado %s → 404 propia, nunca 500', async (path) => {
    const { res, html } = await get(path)
    expect(res.status, path).toBe(404)
    expect(text(html), path).toContain('Ver el catálogo')
    expectClean(html, path)
  })

  it('los parámetros ajenos se ignoran', async () => {
    const { res, html } = await get('/catalogo?orden=precio&utm_source=x&debug=1')
    expect(res.status).toBe(200)
    expect(tarjetas(html)).toHaveLength(24)
  })

  it('ninguna página del catálogo contiene costos ni existencias exactas', async () => {
    for (const path of ['/catalogo', '/catalogo?pagina=2', '/catalogo/balatas', '/producto/balatas-delanteras-ft150', '/buscar?q=balatas']) {
      const { html } = await get(path)
      expectClean(html, path)
      expect(text(html), path).not.toMatch(/existencia/i)
    }
  })

  // /review R8: el costo y la existencia de los productos que la página sí muestra.
  it('la ficha no muestra el costo ni la existencia exacta de su producto (TM3)', async () => {
    for (const slug of ['balatas-delanteras-ft150', 'balero-rueda-6204', 'aceite-20w50-1l']) {
      const p = demoProduct(slug)
      const { html } = await get(`/producto/${slug}`)
      const t = text(html)
      expect(t, slug).toContain(formatMxn(p.priceCents))
      expect(t, slug).not.toContain(formatMxn(p.costCents ?? 0))
      const stock = demoStock(slug)
      expect(t, slug).not.toMatch(new RegExp(`(^|[^\\d.,×-])${stock}\\s*(piezas?|unidades?|disponibles?|en existencia|en stock)`, 'i'))
      expect(t, slug).not.toMatch(new RegExp(`(quedan|hay|existencia|stock)\\W{0,3}${stock}(?!\\d)`, 'i'))
    }
  })

  it('ninguna tarjeta del listado muestra el costo de su producto (TM3)', async () => {
    for (const path of ['/catalogo', '/catalogo?pagina=2']) {
      const cards = tarjetas((await get(path)).html)
      expect(cards.length, path).toBeGreaterThan(0)
      for (const r of cards) {
        const slug = r.match(/href="\/producto\/([a-z0-9-]+)"/)?.[1] ?? ''
        if (slug === EXTRA.xss.slug || slug === EXTRA.real.slug) continue // sin costo en el fixture
        const p = demoProduct(slug)
        expect(text(r), slug).not.toContain(formatMxn(p.costCents ?? 0))
      }
    }
  })

  it('el enlace de cada tarjeta apunta solo a fichas del sitio', async () => {
    const { html } = await get('/catalogo')
    expect(tarjetas(html)).toHaveLength(24)
    for (const r of tarjetas(html)) {
      for (const a of tags(r, 'a')) expect(attr(a, 'href'), a).toMatch(/^\/producto\/[a-z0-9-]+$/)
    }
  })
})
