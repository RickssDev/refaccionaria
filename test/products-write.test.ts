import { beforeAll, describe, expect, it } from 'vitest'
import { attr, loadCatalogFixture, tags, text } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, auditOf, hrefs, main, pieceOf, productsSite } from './helpers/products'

// Spec 007, CA10 y CA11 (TM8): ocultar, mostrar y dos personas a la vez.

let site: ProductsSite
beforeAll(async () => {
  await loadCatalogFixture()
  site = await productsSite()
})
const estado = (slug: string, activa: '0' | '1', version = '1') => site.send(`/productos/${slug}/estado`, { activa, version })
const campo = (html: string, name: string) => attr(tags(main(html), 'input').find((i) => attr(i, 'name') === name) ?? '', 'value')

describe('ocultar y mostrar (CA10)', () => {
  it('pregunta antes, diciendo qué pasa; cancelar vuelve a la pieza', async () => {
    await addPiece({ slug: 'por-ocultar', stock: 4 })
    const ficha = (await site.page('/productos/por-ocultar')).html
    expect(hrefs(ficha)).toContain('/productos/por-ocultar?ocultar=1')
    expect(ficha).not.toContain('¿Ocultar esta pieza?')
    const { html } = await site.page('/productos/por-ocultar?ocultar=1')
    expect(text(main(html))).toMatch(/¿Ocultar esta pieza\? Deja de verse en la tienda.*4 piezas.*volver a mostrarla/)
    expect(hrefs(main(html))).toContain('/productos/por-ocultar')
    expect([campo(html, 'activa'), campo(html, 'version')]).toEqual(['0', '1'])
    expect((await pieceOf('por-ocultar'))?.active).toBe(1)
    expect((await site.page('/productos/por-ocultar?ocultar=1', 'empleado')).html).not.toContain('¿Ocultar')
  })

  it('oculta sin perder nada, y la vuelve a mostrar', async () => {
    await addPiece({ slug: 'va-y-viene', stock: 4, cost: 700, description: 'Texto', motos: [{ model: 'ft150', from: 2019, to: 2024 }] })
    const antes = await pieceOf('va-y-viene')
    const { res } = await estado('va-y-viene', '0')
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/productos/va-y-viene'])
    expect(res.headers.getSetCookie().join()).toContain('__Host-aviso=')
    expect(await pieceOf('va-y-viene')).toEqual({ ...antes, active: 0, version: 2, updated_at: site.clock.now().toISOString() })
    const { html } = await site.page('/productos/va-y-viene')
    expect(text(main(html))).toMatch(/Oculta.*4 piezas.*Italika FT150/)
    expect(text(main(html))).toContain('Volver a mostrar')
    expect([campo(html, 'activa'), campo(html, 'version')]).toEqual(['1', '2'])
    expect((await estado('va-y-viene', '1', '2')).res.status).toBe(303)
    expect(await pieceOf('va-y-viene')).toMatchObject({ active: 1, version: 3 })
  })

  it('lo que no se entiende no cambia nada', async () => {
    await addPiece({ slug: 'mal-estado' })
    for (const fields of [{}, { activa: '2', version: '1' }, { activa: '0', version: 'x' }]) expect((await site.send('/productos/mal-estado/estado', fields as Record<string, string>)).res.status).toBe(422)
    expect((await pieceOf('mal-estado'))?.version).toBe(1)
    expect((await estado('no-existe', '0')).res.status).toBe(404)
  })
})

describe('dos personas a la vez (CA11, TM8)', () => {
  it('el precio de quien llega tarde no pisa el otro: ve el actual y conserva lo suyo', async () => {
    const id = await addPiece({ slug: 'dos-precios', price: 10_000 })
    await site.send('/productos/dos-precios/precio', { precio: '120', version: '1' })
    const { res, html } = await site.send('/productos/dos-precios/precio', { precio: '130', version: '1' })
    expect(res.status).toBe(409)
    expect(text(main(html))).toContain('El precio ahora es $120.00; tú escribiste $130.00.')
    expect([campo(html, 'precio'), campo(html, 'version')]).toEqual(['130', '2'])
    expect(await pieceOf('dos-precios')).toMatchObject({ price_cents: 12_000, version: 2 })
    expect(await auditOf(id)).toHaveLength(1)
    // Con la versión nueva ya decidió con el dato a la vista.
    expect((await site.send('/productos/dos-precios/precio', { precio: '130', version: '2' })).res.status).toBe(303)
  })

  it('un importe inválido no esconde el cambio de la otra persona', async () => {
    await addPiece({ slug: 'error-y-cambio', price: 10_000 })
    await site.send('/productos/error-y-cambio/precio', { precio: '120', version: '1' })
    const { html } = await site.send('/productos/error-y-cambio/precio', { precio: '13x', version: '1' })
    expect(campo(html, 'version')).toBe('1')
    expect((await site.send('/productos/error-y-cambio/precio', { precio: '130', version: campo(html, 'version') ?? '' })).res.status).toBe(409)
  })

  it('ocultar una pieza que cambió: 409 con lo actual', async () => {
    await addPiece({ slug: 'cambio-antes', price: 10_000 })
    await site.send('/productos/cambio-antes/precio', { precio: '120', version: '1' })
    const { res, html } = await estado('cambio-antes', '0')
    expect(res.status).toBe(409)
    expect(text(main(html))).toContain('La pieza cambió mientras tanto.')
    expect(text(main(html))).toContain('$120.00')
    expect((await pieceOf('cambio-antes'))?.active).toBe(1)
  })

  it('dos envíos juntos hacen un solo cambio', async () => {
    const a = await addPiece({ slug: 'doble-precio', price: 10_000 })
    const b = await addPiece({ slug: 'doble-oculta' })
    const precio = () => site.send('/productos/doble-precio/precio', { precio: '120', version: '1' })
    const results = await Promise.all([precio(), precio(), estado('doble-oculta', '0'), estado('doble-oculta', '0')])
    for (const { res } of results) expect([303, 409]).toContain(res.status)
    expect(await pieceOf('doble-precio')).toMatchObject({ price_cents: 12_000, version: 2 })
    expect(await pieceOf('doble-oculta')).toMatchObject({ active: 0, version: 2 })
    expect([(await auditOf(a)).length, (await auditOf(b)).length]).toEqual([1, 1])
  })
})
