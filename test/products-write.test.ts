import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { attr, loadCatalogFixture, tags, text } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, auditOf, compatOf, hrefs, interruptedDb, main, modelo, pieceOf, piecePages, productsSite } from './helpers/products'
import { recordingDb } from './helpers/medir'
import { serializeMotos } from '../src/shared/schemas/products'

// Spec 007, CA10 y CA11 (TM8): ocultar, mostrar y dos personas a la vez.

let site: ProductsSite
let pieza: ReturnType<typeof piecePages>
beforeAll(async () => {
  await loadCatalogFixture()
  site = await productsSite()
  pieza = piecePages(site)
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

describe('agregar una pieza (CA4)', () => {
  it('con lo mínimo: queda en la tienda como agotada y ofrece agregar otra', async () => {
    const { res } = await pieza.add({ nombre: 'Bujía de Ágata', parte: 'AG-1' })
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/productos/bujia-de-agata'])
    const cookie = `${site.cookies.admin}; ${res.headers.getSetCookie().find((c) => c.startsWith('__Host-aviso='))?.split(';')[0]}`
    const html = await (await site.get('/productos/bujia-de-agata', { cookie })).text()
    expect(text(main(html))).toContain('Pieza guardada. Ya está en la tienda como Agotado hasta que registres su existencia. Agregar otra')
    expect(hrefs(main(html))).toContain('/productos/nueva')
    expect(await pieceOf('bujia-de-agata')).toMatchObject({
      name: 'Bujía de Ágata', name_key: 'bujiadeagata', part_number: 'AG-1', part_key: 'ag1', part_brand: null, price_cents: 10_000, cost_cents: null,
      description: null, is_universal: 0, active: 1, is_demo: 0, version: 1, updated_at: site.clock.now().toISOString(),
    })
  })

  it('completa, con sus motos', async () => {
    const [ft, ybr] = [await modelo('ft150'), await modelo('ybr-125')]
    const elegidas = serializeMotos([{ modelId: ybr.id, from: 2012, to: 2014 }, { modelId: ft.id, from: ft.year_from, to: ft.year_to }, { modelId: ybr.id, from: 2016, to: 2018 }])
    await pieza.add({ nombre: 'Pieza completa', precio: '$1,234.50', costo: '900', marca: 'NGK', descripcion: 'Uno\r\nDos', elegidas })
    const row = await pieceOf('pieza-completa')
    expect(row).toMatchObject({ price_cents: 123_450, cost_cents: 90_000, part_brand: 'NGK', description: 'Uno\nDos' })
    expect(await compatOf(row?.id ?? '')).toEqual([`ft150:${ft.year_from}-${ft.year_to}`, 'ybr-125:2012-2014', 'ybr-125:2016-2018'])
  })

  it('la dirección ocupada toma el siguiente número, y `nueva` no se usa', async () => {
    const slugs: (string | null)[] = []
    for (let i = 0; i < 3; i++) slugs.push((await pieza.add({ nombre: 'Mismo nombre', parte: `MN-${i}` })).res.headers.get('Location'))
    slugs.push((await pieza.add({ nombre: 'Nueva', parte: 'NV-1' })).res.headers.get('Location'))
    expect(slugs).toEqual(['/productos/mismo-nombre', '/productos/mismo-nombre-2', '/productos/mismo-nombre-3', '/productos/pieza-nueva'])
  })

  it('dos piezas distintas con el mismo nombre a la vez quedan las dos', async () => {
    const [a, b] = [await pieza.open(), await pieza.open()]
    const datos = { nombre: 'A la vez', tipo: 'balatas', precio: '10' }
    const both = await Promise.all([pieza.submit({ ...a, ...datos, parte: 'AV-1' }), pieza.submit({ ...b, ...datos, parte: 'AV-2' })])
    expect(both.map((r) => r.res.headers.get('Location')).sort()).toEqual(['/productos/a-la-vez', '/productos/a-la-vez-2'])
  })

  it('alguien ocupa la dirección justo antes de guardar: usa la siguiente', async () => {
    let veces = 0
    const otro = await productsSite({ bindings: { DB: interruptedDb(async () => veces++ === 0 && addPiece({ slug: 'ganada', name: 'Ganada' })) } })
    const { res } = await piecePages(otro).add({ nombre: 'Ganada', parte: 'GA-2' })
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/productos/ganada-2'])
  })

  it('enviada dos veces crea una sola; con otros datos, lo dice', async () => {
    const form: Record<string, string> = { ...(await pieza.open()), nombre: 'Doble alta', parte: 'DA-1', tipo: 'balatas', precio: '10' }
    const both = await Promise.all([pieza.submit(form), pieza.submit(form)])
    expect(both.map((r) => [r.res.status, r.res.headers.get('Location')])).toEqual([[303, '/productos/doble-alta'], [303, '/productos/doble-alta']])
    const otra = await pieza.submit({ ...form, precio: '99' })
    expect(otra.res.headers.get('Location')).toBe('/productos/doble-alta')
    expect(decodeURIComponent(otra.res.headers.getSetCookie().join())).toContain('"repetida"')
    const { results } = await env.DB.prepare("SELECT price_cents FROM products WHERE part_key = 'da1'").all()
    expect(results).toEqual([{ price_cents: 1000 }])
    expect(await auditOf(form.clave ?? '')).toHaveLength(1)
  })

  it('el segundo envío llega a medio guardar el primero, con otro nombre: no es una caída', async () => {
    const form: Record<string, string> = { ...(await pieza.open()), nombre: 'Primer envío', parte: 'PE-1', tipo: 'balatas', precio: '10' }
    let veces = 0
    const otro = await productsSite({ bindings: { DB: interruptedDb(async () => veces++ === 0 && pieza.submit(form)) } })
    const { res } = await piecePages(otro).submit({ ...form, nombre: 'Segundo envío' })
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/productos/primer-envio'])
    expect(decodeURIComponent(res.headers.getSetCookie().join())).toContain('"repetida"')
    expect(await pieceOf('segundo-envio')).toBeNull()
  })
})

describe('editar una pieza (CA5)', () => {
  it('cambia sus datos; la dirección, la existencia y el estado siguen iguales', async () => {
    const id = await addPiece({ slug: 'por-editar', name: 'Por editar', stock: 7, price: 5000, cost: 1000, active: false, motos: [{ model: 'ft150', from: 2019, to: 2020 }] })
    const { res } = await pieza.edit('por-editar', { nombre: 'Nombre cambiado', parte: 'NC-9', tipo: 'cables', costo: '', marca: 'X', descripcion: 'Texto', universal: '1' })
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/productos/por-editar'])
    const { id: tipo } = (await env.DB.prepare("SELECT id FROM categories WHERE slug = 'cables'").first<{ id: string }>()) ?? { id: '' }
    expect(await pieceOf('por-editar')).toMatchObject({
      id, name: 'Nombre cambiado', name_key: 'nombrecambiado', part_number: 'NC-9', part_key: 'nc9', category_id: tipo, price_cents: 5000, cost_cents: null,
      part_brand: 'X', description: 'Texto', is_universal: 1, active: 0, version: 2,
    })
    // Universal: sin motos.
    expect(await compatOf(id)).toEqual([])
    expect((await env.DB.prepare('SELECT SUM(quantity) AS n FROM inventory_movements WHERE product_id = ?').bind(id).first<{ n: number }>())?.n).toBe(7)
  })

  it('con otro precio, dice el de antes y el nuevo (CA6)', async () => {
    await addPiece({ slug: 'otro-precio', name: 'Otro precio', price: 5000 })
    const { res } = await pieza.edit('otro-precio', { precio: '60' })
    expect(JSON.parse(decodeURIComponent(res.headers.getSetCookie().find((c) => c.startsWith('__Host-aviso='))?.split(/[=;]/)[1] ?? ''))).toEqual({ kind: 'precio', name: 'Otro precio', before: 5000, after: 6000 })
  })

  it('guardar igual no escribe nada, tampoco con descripción de varias líneas', async () => {
    const id = await addPiece({ slug: 'igualita', price: 5000, cost: 10, brand: 'Z', description: 'Uno\nDos', motos: [{ model: 'ybr-125', from: 2012, to: 2013 }, { model: 'ft150', from: 2019, to: 2020 }] })
    const antes = await pieceOf('igualita')
    const { res } = await pieza.edit('igualita', { descripcion: 'Uno\r\nDos' })
    expect(res.status).toBe(303)
    expect(decodeURIComponent(res.headers.getSetCookie().join())).toContain('"igual"')
    expect(await pieceOf('igualita')).toEqual(antes)
    expect(await auditOf(id)).toEqual([])
  })

  it('con versión vieja: 409, lo actual a la vista y lo escrito en su lugar (CA11)', async () => {
    const id = await addPiece({ slug: 'dos-editan', name: 'Dos editan', price: 10_000 })
    const form = await pieza.open('/productos/dos-editan/editar')
    await pieza.edit('dos-editan', { precio: '120', nombre: 'Lo cambió otra persona' })
    const tarde = await pieza.submit({ ...form, precio: '130', marca: 'Mía' }, '/productos/dos-editan/editar')
    expect(tarde.res.status).toBe(409)
    expect(tarde.text).toContain('Alguien cambió esta pieza mientras la editabas.')
    expect(tarde.text).toContain('El precio ahora es $120.00; tú escribiste $130.00.')
    expect(tarde.text).toContain('Lo cambió otra persona')
    expect(tarde.form).toMatchObject({ nombre: 'Dos editan', precio: '130', marca: 'Mía', version: '2' })
    expect(await pieceOf('dos-editan')).toMatchObject({ price_cents: 12_000, version: 2 })
    expect(await auditOf(id)).toHaveLength(2)
    expect((await pieza.submit(tarde.form, '/productos/dos-editan/editar')).res.status).toBe(303)
    expect(await pieceOf('dos-editan')).toMatchObject({ price_cents: 13_000, name: 'Dos editan', part_brand: 'Mía', version: 3 })
  })

  it('un error, o cambiar una moto, no esconde el cambio de otra persona', async () => {
    await addPiece({ slug: 'version-vieja', price: 10_000, motos: [{ model: 'ft150', from: 2019, to: 2020 }] })
    const form = await pieza.open('/productos/version-vieja/editar')
    await pieza.edit('version-vieja', { precio: '120' })
    for (const [fields, accion] of [[{ ...form, precio: 'x' }, 'guardar'], [form, 'quitar:0']] as const) {
      expect((await pieza.submit(fields, '/productos/version-vieja/editar', accion)).form.version).toBe('1')
    }
  })
})

it('con 60 motos, guardar usa menos de 50 consultas y de 100 valores en cada una', async () => {
  // 60 rangos de un año: caben en cuatro modelos.
  const motos = []
  for (const slug of ['ft150', 'ybr-125', 'fz-2-0', 'ft125']) {
    const m = await modelo(slug)
    for (let y = m.year_from; y <= m.year_to && motos.length < 60; y++) motos.push({ modelId: m.id, from: y, to: y })
  }
  if (motos.length < 60) {
    await env.DB.prepare("INSERT INTO moto_models (id, brand_id, slug, name, year_from, year_to) SELECT '019b7003-0000-7000-8000-000000000001', id, 'larga', 'Larga', 1950, 2020 FROM moto_brands WHERE slug = 'yamaha'").run()
    for (let y = 1950; motos.length < 60; y++) motos.push({ modelId: '019b7003-0000-7000-8000-000000000001', from: y, to: y })
  }
  const seen: { sql: string; binds: unknown[] }[] = []
  const medido = piecePages(await productsSite({ bindings: { DB: recordingDb(seen) } }))
  for (const [path, datos] of [['/productos/nueva', { nombre: 'Sesenta motos', parte: 'S-60', tipo: 'balatas', precio: '10', elegidas: serializeMotos(motos) }], ['/productos/sesenta-motos/editar', { precio: '11', elegidas: serializeMotos(motos.slice(1)) }]] as const) {
    const form = await medido.open(path)
    seen.length = 0
    expect((await medido.submit({ ...form, ...datos }, path)).res.status).toBe(303)
    expect(seen.length).toBeGreaterThan(5)
    expect(seen.length).toBeLessThan(50)
    expect(Math.max(...seen.map((s) => s.binds.length))).toBeLessThan(100)
  }
  expect(await compatOf((await pieceOf('sesenta-motos'))?.id ?? '')).toHaveLength(59)
})
