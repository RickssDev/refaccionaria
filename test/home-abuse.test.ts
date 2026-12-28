import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NEGOCIO } from '../src/shared/config/negocio'
import { formatMxn } from '../src/shared/domain/money'
import { EXTRA, MARKUP, PROD, addMarkupFixture, addSales, attr, demoProduct, get, h1s, loadCatalogFixture, tags, tarjetas, text } from './helpers/catalog-fixture'

// Casos de abuso de la portada (spec 002, CA8, CA9; TM1, TM3, TM6).
const VENDIDAS = 7319

beforeAll(async () => {
  await loadCatalogFixture()
  await addMarkupFixture()
  await addSales([
    { slug: MARKUP.slug, units: VENDIDAS },
    { slug: 'balatas-delanteras-ft150', units: 4127 },
    { slug: EXTRA.inactive.slug, units: 9000 },
    { slug: 'kit-arrastre-ft150', units: 9000 },
  ])
})
afterEach(() => vi.restoreAllMocks())

describe('marcado en los datos de una pieza (CA8, TM1)', () => {
  it('nombre, nº de parte y compatibilidad salen como texto y no crean etiquetas', async () => {
    const { html } = await get('/')
    const fila = tarjetas(html)[0] ?? ''
    for (const s of [MARKUP.name, MARKUP.part, MARKUP.model]) expect(text(fila)).toContain(s)
    expect(html).not.toMatch(/<script>|<img src=x|<b onclick/i)
    expect(tags(html, 'img').filter((t) => / on\w+=/i.test(t))).toEqual([])
    expect(tags(fila, 'a').map((a) => attr(a, 'href'))).toEqual([`/producto/${MARKUP.slug}`])
  })

  it('ni los datos estructurados ni la vista previa llevan el marcado', async () => {
    const { html } = await get('/')
    const head = html.slice(0, html.indexOf('</head>'))
    expect(head).not.toMatch(/alert\(|onerror|onclick/)
    const ld = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? ''
    expect(() => JSON.parse(ld) as unknown).not.toThrow()
    expect(ld).not.toContain('<')
  })

  it('un dato del negocio con marcado tampoco cierra el JSON-LD', async () => {
    vi.spyOn(NEGOCIO, 'descripcion', 'get').mockReturnValue('Taller </script><script>alert(9)</script>')
    vi.spyOn(NEGOCIO, 'lema', 'get').mockReturnValue('Lema </script><script>alert(9)</script>')
    const { html } = await get('/')
    expect(html).not.toContain('<script>alert(9)')
    expect(html).toContain('Taller \\u003c/script\\u003e')
    expect(text(html)).toContain('Lema </script><script>alert(9)</script>')
  })
})

describe('direcciones manipuladas (CA9, TM6)', () => {
  const base = async () => (await get('/', PROD)).html

  it.each(['/?x=1', '/?busqueda=%3Cscript%3Ealert(77)%3C/script%3E', '/?busqueda=otra&busqueda=vacia', '/?busqueda=VACIA', '/?anio=abc&pagina=-1'])(
    '%s: la misma portada, sin error, sin reflejar el parámetro y con noindex',
    async (path) => {
      const { res, html } = await get(path, PROD)
      expect(res.status).toBe(200)
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
      expect(html).not.toMatch(/alert\(77\)|role="alert"/)
      expect(html.slice(html.indexOf('<body'))).toBe((await base()).slice((await base()).indexOf('<body')))
    },
  )

  it.each(['/index.html', '/INICIO', '//', '/inicio', '/portada'])('%s no es otra portada', async (path) => {
    const { res, html } = await get(path, PROD)
    expect(res.status).toBe(404)
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(h1s(html)).toHaveLength(1)
    expect(h1s(html)).not.toEqual(h1s(await base()))
  })

  it('la portada sí es indexable (control de los casos anteriores)', async () => {
    const { res, html } = await get('/', PROD)
    expect(res.headers.get('X-Robots-Tag')).toBeNull()
    expect(h1s(html)).toEqual(['Refacciones para tu moto y cuatrimoto'])
  })
})

describe('datos internos (CA9, TM3)', () => {
  it('ni inactivos, ni agotados, ni cuánto se vendió, ni cuánto queda, ni costos', async () => {
    for (const path of ['/', '/?incluir=inactivos&stock=1&costo=1']) {
      const { html } = await get(path)
      expect(tarjetas(html).length).toBeGreaterThan(1)
      expect(html).not.toContain(EXTRA.inactive.slug)
      expect(html).not.toContain('kit-arrastre-ft150')
      expect(html).not.toMatch(/Agotado/)
      expect(html).not.toMatch(/7319|7,319|4127|4,127/)
      for (const slug of NEGOCIO.destacados) expect(html, slug).not.toContain(formatMxn(demoProduct(slug).costCents ?? 0))
      expect(html).not.toMatch(/cost_|costCents|stock|existencia|vendid|unidades/i)
    }
  })
})
