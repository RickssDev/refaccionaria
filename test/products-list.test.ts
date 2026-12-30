import { beforeAll, describe, expect, it } from 'vitest'
import { EXTRA, demoProduct, demoStock, h1s, loadCatalogFixture, markAllReal, options, PROD, get, tarjetas, text } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, filas, hrefs, main, productsSite } from './helpers/products'
import { formatMxn } from '../src/shared/domain/money'

// Spec 007, CA1 a CA3: qué ven el admin y el empleado al consultar.

let site: ProductsSite
beforeAll(async () => {
  site = await productsSite()
})
const nombres = (html: string) => filas(html).map((f) => f.text)
const ANTES = 60

describe('sin piezas', () => {
  it('lo dice, sin tabla vacía', async () => {
    const { res, html } = await site.page('/productos')
    expect(res.status).toBe(200)
    expect(text(main(html))).toContain('Agrega tu primera pieza')
    const empleado = text(main((await site.page('/productos', 'empleado')).html))
    expect(empleado).toContain('Todavía no hay piezas')
    expect(empleado).not.toMatch(/agrega|oculta/i)
  })
})

describe('con piezas', () => {
  beforeAll(async () => {
    await loadCatalogFixture()
    for (let i = 0; i < ANTES; i++) await addPiece({ slug: `aaa-${i}`, name: `AAA ${String(i).padStart(2, '0')}`, part: `ZZ-${i}`, category: 'cables', stock: i === 0 ? 1 : 0 })
    await addPiece({ slug: 'oculta-de-cable', name: 'Oculta de cable', category: 'cables', active: false, stock: 3 })
    await addPiece({ slug: 'filtro-universal', name: 'Zzz filtro universal', category: 'filtros', universal: true, cost: 0, stock: 1200, brand: 'Marca X', description: 'Primer dato.\nSegundo dato.' })
    await addPiece({ slug: 'sin-motos', name: 'Zzz sin motos', category: 'filtros' })
  })

  describe('lista (CA1)', () => {
    it('50 por página, por nombre, y sigue en la siguiente', async () => {
      const uno = (await site.page('/productos')).html
      expect(nombres(uno)).toHaveLength(50)
      expect(nombres(uno).slice(0, 2).map((t) => t.slice(0, 6))).toEqual(['AAA 00', 'AAA 01'])
      expect(text(main(uno))).toContain('Página 1 de 2')
      expect(hrefs(uno)).toContain('/productos?pagina=2')
      const dos = (await site.page('/productos?pagina=2')).html
      expect(nombres(dos)[0]).toMatch(/^AAA 50/)
      expect(nombres(dos).at(-1)).toMatch(/^Zzz sin motos/)
      expect(filas(uno).length + filas(dos).length).toBe(ANTES + 2 + 34 + 2)
      expect(text(main(uno))).toContain(`${ANTES + 38} piezas en la tienda`)
      // Las ocultas no se mezclan.
      expect(uno + dos).not.toMatch(/Pieza retirada|Oculta de cable/)
    })

    it('una página de más lleva a la última', async () => {
      expect((await site.page('/productos?pagina=999')).html).toContain('Página 2 de 2')
    })

    it('cada pieza dice nombre, nº de parte, existencia, costo y precio, y lleva a la suya', async () => {
      const { html } = await site.page('/productos?q=BD-FT150')
      const p = demoProduct('balatas-delanteras-ft150')
      const fila = filas(html).find((f) => f.href === `/productos/${p.slug}`)
      expect(fila?.text).toContain(`${p.name} ${p.partNumber}`)
      expect(fila?.text).toContain(`${demoStock(p.slug)} piezas Costo ${formatMxn(p.costCents ?? 0)}`)
      expect(fila?.text).toContain(formatMxn(p.priceCents))
    })

    it('"1 pieza", "Agotado", "Sin costo" y un costo de cero', async () => {
      const { html } = await site.page('/productos?q=AAA')
      expect(nombres(html)[0]).toContain('1 pieza Sin costo')
      expect(nombres(html)[1]).toContain('Agotado Sin costo')
      expect(nombres((await site.page('/productos?q=filtro+universal')).html)[0]).toContain('1,200 piezas Costo $0.00')
    })
  })

  describe('búsqueda y filtros (CA2)', () => {
    it.each(['bd-ft150', 'BD FT150', 'bujia', 'BUJÍA', 'balero 6204', 'cgl', 'de', '---'])('"%s" encuentra lo mismo que la tienda', async (q) => {
      const panel = filas((await site.page(`/productos?q=${encodeURIComponent(q)}`)).html).map((f) => f.href?.replace('/productos/', ''))
      const tienda: (string | undefined)[] = []
      for (let p = 1; p < 5; p++) {
        const found = tarjetas((await get(`/buscar?q=${encodeURIComponent(q)}&pagina=${p}`)).html).map((t) => /\/producto\/([a-z0-9-]+)/.exec(t)?.[1])
        if (found.length === 0) break
        tienda.push(...found)
      }
      expect(panel.sort()).toEqual(tienda.sort())
      if (q !== '---') expect(panel.length).toBeGreaterThan(0)
    })

    it('se combina con el tipo y con las ocultas, y conserva lo buscado', async () => {
      const { html } = await site.page('/productos?q=ft150&tipo=cables')
      expect(filas(html).map((f) => f.href)).toEqual(['/productos/cable-clutch-ft150'])
      expect(text(main(html))).toContain('1 pieza con «ft150» en Cables')
      expect(html).toMatch(/<option value="cables" selected/)
      expect(html).toMatch(/<input[^>]*name="q"[^>]*value="ft150"/)
      expect(options(html, 'tipo')).toHaveLength(8)
      const ocultas = (await site.page('/productos?ver=ocultas')).html
      expect(filas(ocultas).map((f) => f.href)).toEqual(['/productos/oculta-de-cable', `/productos/${EXTRA.inactive.slug}`])
      expect(text(main(ocultas))).toContain('2 piezas ocultas')
      expect(ocultas).toMatch(/<input type="hidden" name="ver" value="ocultas"/)
      expect(filas((await site.page('/productos?ver=ocultas&tipo=cables&q=cable')).html)).toHaveLength(1)
    })

    it('la página siguiente conserva los filtros', async () => {
      expect(hrefs((await site.page('/productos?tipo=cables&q=AAA')).html)).toContain('/productos?q=AAA&tipo=cables&pagina=2')
    })

    it('lo que no vale se ignora', async () => {
      const { res, html } = await site.page('/productos?tipo=no-existe&pagina=abc&ver=todas&precio=../x')
      expect(res.status).toBe(200)
      expect(filas(html)).toHaveLength(50)
    })

    it('sin resultados lo dice y ofrece quitar la búsqueda; al empleado no se le habla de ocultas', async () => {
      const { html } = await site.page('/productos?q=carburador')
      expect(text(main(html))).toContain('No hay piezas con «carburador»')
      expect(main(html)).toMatch(/href="\/productos"[^>]*>Quitar la búsqueda</)
      expect(text(main(html))).toContain('También puede estar entre las ocultas')
      const empleado = (await site.page('/productos?q=carburador', 'empleado')).html
      expect(text(main(empleado))).toContain('No hay piezas con «carburador»')
      expect(text(main(empleado))).not.toMatch(/oculta/i)
    })
  })

  describe('una pieza (CA3)', () => {
    it('todos sus datos, sus motos con años y su página en la tienda', async () => {
      const p = demoProduct('balatas-delanteras-ft150')
      const { res, html } = await site.page(`/productos/${p.slug}`)
      expect(res.status).toBe(200)
      expect(h1s(html)).toEqual([p.name])
      const t = text(main(html))
      for (const dato of [p.partNumber, p.partBrand, formatMxn(p.priceCents), formatMxn(p.costCents ?? 0), `${demoStock(p.slug)} piezas`, 'En la tienda', 'Balatas', p.description]) expect(t).toContain(dato)
      expect(t).toMatch(/Italika FT125 2018 a 2023 Italika FT150 2019 a 2024 Vento Workman 150 2020 a 2024/)
      expect(hrefs(html)).toContain(`/producto/${p.slug}`)
      expect(text(main((await site.page('/productos/filtro-aire-cgl125')).html))).toContain('Todos sus años, 2012 a 2024')
    })

    it('universal, sin motos, sin costo y sin datos opcionales', async () => {
      const universal = (await site.page('/productos/filtro-universal')).html
      expect(text(main(universal))).toContain('Le queda a cualquier moto')
      expect(main(universal)).toContain('Primer dato.\nSegundo dato.')
      const sinMotos = text(main((await site.page('/productos/sin-motos')).html))
      expect(sinMotos).toContain('Todavía no dice a qué motos le queda')
      expect(sinMotos).toContain('Sin costo')
      expect(sinMotos).toContain('Agotado')
      expect(sinMotos).not.toMatch(/null|undefined/)
    })

    it('oculta: lo dice y no enlaza a la tienda', async () => {
      const { res, html } = await site.page(`/productos/${EXTRA.inactive.slug}`)
      expect(res.status).toBe(200)
      expect(text(main(html))).toContain('Oculta')
      expect(text(main(html))).not.toContain('En la tienda')
      expect(hrefs(html)).not.toContain(`/producto/${EXTRA.inactive.slug}`)
    })

    it.each(['/productos/no-existe', '/productos/NO%20VALE', `/productos/${'x'.repeat(200)}`])('%s → 404', async (path) => {
      expect((await site.page(path)).res.status).toBe(404)
    })
  })

  describe('el empleado consulta (CA3, CA12)', () => {
    it('ve los mismos datos y ninguna acción para cambiarlos', async () => {
      const p = demoProduct('balatas-delanteras-ft150')
      const lista = main((await site.page('/productos?q=bd-ft150', 'empleado')).html)
      const pieza = main((await site.page(`/productos/${p.slug}`, 'empleado')).html)
      expect(text(lista)).toContain(`Costo ${formatMxn(p.costCents ?? 0)}`)
      expect(text(pieza)).toContain(`${demoStock(p.slug)} piezas`)
      for (const html of [lista, pieza]) {
        expect(html).not.toMatch(/method="post"/i)
        expect(text(html)).not.toMatch(/agregar|editar|cambiar|ocultar|ocultas/i)
        for (const href of hrefs(html)) expect(href).toMatch(/^\/(productos(\/[a-z0-9-]+)?|producto\/[a-z0-9-]+)$/)
      }
    })

    it('llega desde su inicio', async () => {
      expect(hrefs(main((await site.page('/empleado', 'empleado')).html))).toContain('/productos')
    })
  })

  it('en producción no salen las piezas de prueba', async () => {
    const prod = await productsSite({ bindings: PROD })
    const { html } = await prod.page('/productos?q=balata')
    expect(filas(html).map((f) => f.href)).toEqual([`/productos/${EXTRA.real.slug}`])
    expect((await prod.page('/productos/balatas-delanteras-ft150')).res.status).toBe(404)
    await markAllReal()
    expect((await prod.page('/productos/balatas-delanteras-ft150')).res.status).toBe(200)
  })
})
