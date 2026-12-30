import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { attr, get, loadCatalogFixture, tags, text } from './helpers/catalog-fixture'
import { type ModelRow, type ProductsSite, addPiece, compatOf, modelo, pieceOf, piecePages, productsSite } from './helpers/products'

// Spec 007, CA8 y CA9 (TM13): a qué motos le queda una pieza, y una moto que no está en la lista.

let site: ProductsSite
let pieza: ReturnType<typeof piecePages>
let ft: ModelRow
let ybr: ModelRow
beforeAll(async () => {
  await loadCatalogFixture()
  site = await productsSite()
  pieza = piecePages(site)
  ;[ft, ybr] = [await modelo('ft150'), await modelo('ybr-125')]
})
const compat = async (slug: string) => compatOf((await pieceOf(slug))?.id ?? '')
/** Lo que dice la página que cambió en las motos. */
const cambio = (html: string) => text(/<p[^>]*id="motos-cambio"[^>]*>[\s\S]*?<\/p>/.exec(html)?.[0] ?? '')

describe('elegir motos (CA8)', () => {
  it('agregar y quitar no guarda la pieza ni pierde lo escrito, y dice qué cambió', async () => {
    const escrito = { nombre: '', parte: 'x', precio: 'abc', costo: '3', marca: 'M', descripcion: 'Uno\nDos' }
    const uno = await pieza.add({ ...escrito, moto: ft.id }, 'agregar')
    expect(uno.res.status).toBe(200)
    expect(uno.errores).toEqual({})
    expect(uno.form).toMatchObject({ ...escrito, elegidas: `${ft.id}:${ft.year_from}-${ft.year_to}`, moto: '', desde: '', hasta: '' })
    expect(uno.text).toContain(`Todos sus años, ${ft.year_from} a ${ft.year_to}`)
    expect(cambio(uno.html)).toBe('Agregaste Italika FT150.')
    const dos = await pieza.submit({ ...uno.form, moto: ybr.id, desde: '2012', hasta: '2014' }, undefined, 'agregar')
    expect(dos.form.elegidas).toBe(`${uno.form.elegidas},${ybr.id}:2012-2014`)
    const tres = await pieza.submit(dos.form, undefined, 'quitar:0')
    expect(tres.form).toMatchObject({ ...escrito, elegidas: `${ybr.id}:2012-2014` })
    expect(cambio(tres.html)).toBe('Quitaste Italika FT150.')
    expect((await pieza.submit(tres.form, undefined, 'quitar:9')).form.elegidas).toBe(tres.form.elegidas)
    expect(await pieceOf('x')).toBeNull()
  })

  it('los botones regresan a la sección de motos; guardar, no', async () => {
    const { html } = await pieza.add({ moto: ft.id }, 'agregar')
    expect(html).toContain('id="motos"')
    const destino = Object.fromEntries(tags(html, 'button').map((b) => [attr(b, 'value'), attr(b, 'formaction') || undefined]))
    expect(destino).toMatchObject({ agregar: '/productos/nueva#motos', 'agregar-nueva': '/productos/nueva#motos', 'quitar:0': '/productos/nueva#motos' })
    expect(destino.guardar).toBeUndefined()
  })

  it.each([
    ['sin moto', {}, { moto: 'Elige la moto.' }],
    ['años invertidos', { desde: '2022', hasta: '2020' }, { hasta: 'El último año no puede ser antes del primero.' }],
    ['antes del modelo', { desde: '1990' }, { desde: 'Este modelo va de' }],
    ['después del modelo', { hasta: '2099' }, { hasta: 'Este modelo va de' }],
    ['año mal escrito', { desde: '19' }, { desde: 'Escribe el año con cuatro cifras.' }],
  ] as [string, Record<string, string>, Record<string, string>][])('%s: lo dice junto a su campo', async (nombre, fields, esperado) => {
    const enviado = { moto: nombre === 'sin moto' ? '' : ft.id, ...fields }
    for (const accion of nombre === 'sin moto' ? ['agregar'] : ['agregar', 'guardar']) {
      const { res, errores, form } = await pieza.add(enviado, accion)
      expect(res.status).toBe(422)
      expect(Object.keys(errores)).toEqual(Object.keys(esperado))
      for (const [k, v] of Object.entries(esperado)) expect(errores[k]).toContain(v)
      expect(form).toMatchObject(enviado)
      expect(form.elegidas).toBe('')
    }
  })

  it('la misma moto con años encimados se rechaza; separados, no', async () => {
    const elegidas = `${ybr.id}:2012-2014`
    const mal = await pieza.add({ elegidas, moto: ybr.id, desde: '2014', hasta: '2016' }, 'agregar')
    expect([mal.res.status, mal.errores.moto]).toEqual([422, 'Ya elegiste Yamaha YBR 125 de 2012 a 2014. Quítala primero o usa otros años.'])
    const bien = await pieza.add({ elegidas, moto: ybr.id, desde: '2015', hasta: '2016' }, 'agregar')
    expect(bien.form.elegidas).toBe(`${elegidas},${ybr.id}:2015-2016`)
  })

  it('no admite más de 60', async () => {
    const m = 'INSERT INTO moto_models (id, brand_id, slug, name, year_from, year_to) VALUES (?, ?, ?, ?, 1950, 2020)'
    const largo = '019b7005-0000-7000-8000-000000000001'
    await env.DB.prepare(m).bind(largo, ft.brand_id, 'larguisima', 'Larguísima').run()
    const elegidas = Array.from({ length: 60 }, (_, i) => `${largo}:${1950 + i}-${1950 + i}`).join(',')
    const { res, errores } = await pieza.add({ elegidas, moto: ft.id }, 'agregar')
    expect([res.status, errores]).toEqual([422, { moto: 'Elige hasta 60 motos.' }])
  })

  it('universal guarda sin motos; agregar una moto la vuelve "Solo a algunas"', async () => {
    await pieza.add({ nombre: 'Para todas', parte: 'PT', universal: '1', elegidas: `${ft.id}:2019-2020`, moto: ybr.id })
    expect(await pieceOf('para-todas')).toMatchObject({ is_universal: 1 })
    expect(await compat('para-todas')).toEqual([])
    expect((await pieza.add({ universal: '1', moto: ft.id }, 'agregar')).form.universal).toBe('0')
  })

  it('sin motos se puede, y la página dice qué pasa', async () => {
    expect((await site.page('/productos/nueva')).html).toContain('Sin motos, la pieza no sale cuando alguien busca por la suya.')
    expect((await pieza.add({ nombre: 'Sin motos', parte: 'SM' })).res.status).toBe(303)
    expect(text((await site.page('/productos/sin-motos')).html)).toContain('Todavía no dice a qué motos le queda.')
  })

  it('guardar con una moto elegida sin agregar también la agrega', async () => {
    await pieza.add({ nombre: 'Se me olvidó agregar', parte: 'SO', elegidas: `${ft.id}:2019-2020`, moto: ybr.id, desde: '2012', hasta: '2012' })
    expect(await compat('se-me-olvido-agregar')).toEqual(['ft150:2019-2020', 'ybr-125:2012-2012'])
  })

  it('la tienda la filtra por esa moto y esos años', async () => {
    await pieza.add({ nombre: 'Filtrable', parte: 'FIL', elegidas: `${ybr.id}:2012-2014` })
    const en = async (anio: number) => (await get(`/catalogo?marca=yamaha&modelo=ybr-125&anio=${anio}`)).html.includes('/producto/filtrable')
    expect([await en(2011), await en(2012), await en(2014), await en(2015)]).toEqual([false, true, true, false])
  })

  it('una pieza con años que el modelo ya no tiene se puede seguir editando', async () => {
    const id = await addPiece({ slug: 'anios-viejos', motos: [{ model: 'ft150', from: ft.year_from - 3, to: ft.year_from }] })
    expect((await pieza.edit('anios-viejos', { marca: 'Otra' })).res.status).toBe(303)
    expect(await compatOf(id)).toEqual([`ft150:${ft.year_from - 3}-${ft.year_from}`])
  })
})

describe('una moto que no está en la lista (CA9)', () => {
  const nueva = (marca: string, modeloNuevo: string, desde = '2015', hasta = '2020') => ({ marca_nueva: marca, modelo_nuevo: modeloNuevo, desde_nueva: desde, hasta_nueva: hasta })
  const contar = async () => env.DB.prepare('SELECT (SELECT COUNT(*) FROM moto_brands) AS marcas, (SELECT COUNT(*) FROM moto_models) AS modelos').first<{ marcas: number; modelos: number }>()

  it('marca y modelo nuevos: quedan elegidos, en la lista y en el buscador de la tienda', async () => {
    const { res, form, html } = await pieza.add({ nombre: 'Lo escrito', ...nueva('Kawasaki', 'KLX  150') }, 'agregar-nueva')
    expect(res.status).toBe(200)
    const klx = await modelo('klx150')
    expect(klx).toMatchObject({ name: 'KLX 150', year_from: 2015, year_to: 2020 })
    expect(form).toMatchObject({ nombre: 'Lo escrito', elegidas: `${klx.id}:2015-2020`, marca_nueva: '', modelo_nuevo: '', desde_nueva: '', hasta_nueva: '' })
    expect(cambio(html)).toBe('Agregaste Kawasaki KLX 150. Ya está en la lista para otras piezas.')
    expect((await site.page('/productos/nueva')).html).toContain(`<option value="${klx.id}"`)
    expect((await pieza.submit(form)).res.status).toBe(303)
    expect(text((await get('/')).html)).toContain('Kawasaki')
    expect((await get('/catalogo?marca=kawasaki&modelo=klx150&anio=2016')).html).toContain('/producto/lo-escrito')
  })

  it('una marca que ya existe, escrita distinto, no se repite', async () => {
    const antes = await contar()
    const { html } = await pieza.add(nueva('YÁMAHA', 'XTZ 1'), 'agregar-nueva')
    expect(cambio(html)).toContain('Agregaste Yamaha XTZ 1.')
    expect(await contar()).toEqual({ marcas: antes?.marcas, modelos: (antes?.modelos ?? 0) + 1 })
  })

  it.each(['YBR 125', 'ybr125', 'YBR-125', 'Ybr·125', ' y b r 1 2 5 '])('repetida como %j: se rechaza y conserva lo escrito', async (nombre) => {
    const antes = await contar()
    const { res, errores, form } = await pieza.add(nueva('yamaha', nombre), 'agregar-nueva')
    expect([res.status, errores]).toEqual([422, { modelo_nuevo: 'Yamaha YBR 125 ya está en la lista. Elígela arriba.' }])
    expect(form.modelo_nuevo).toBe(nombre)
    expect(await contar()).toEqual(antes)
  })

  it.each([
    ['nada', nueva('', '', '', ''), ['marca_nueva', 'modelo_nuevo', 'desde_nueva', 'hasta_nueva']],
    ['años de 5 cifras', nueva('A', 'B', '20155', '2020'), ['desde_nueva']],
    ['años invertidos', nueva('A', 'B', '2020', '2015'), ['hasta_nueva']],
    ['antes de 1950', nueva('A', 'B', '1949', '2015'), ['desde_nueva']],
    ['después del próximo', nueva('A', 'B', '2015', '2028'), ['hasta_nueva']],
    ['solo signos', nueva('***', '日本'), ['marca_nueva', 'modelo_nuevo']],
  ] as [string, Record<string, string>, string[]][])('%s: no crea nada (TM13)', async (_, fields, campos) => {
    const antes = await contar()
    const { res, errores, html } = await pieza.add(fields, 'agregar-nueva')
    expect([res.status, Object.keys(errores)]).toEqual([422, campos])
    expect(html).toMatch(/<details[^>]*class="moto-nueva"[^>]*\sopen/)
    expect(await contar()).toEqual(antes)
  })

  it('guardar con una a medio escribir marca lo que falta; completa, la agrega', async () => {
    const medio = await pieza.add({ nombre: 'A medio escribir', parte: 'AME', marca_nueva: 'Vento' })
    expect([medio.res.status, Object.keys(medio.errores)]).toEqual([422, ['modelo_nuevo', 'desde_nueva', 'hasta_nueva']])
    expect(await pieceOf('a-medio-escribir')).toBeNull()
    expect((await pieza.submit({ ...medio.form, ...nueva('Vento', 'Ciclón 1') })).res.status).toBe(303)
    expect(await compat('a-medio-escribir')).toEqual(['ciclon1:2015-2020'])
  })

  it('si la pieza tiene un error, guardar no crea la moto', async () => {
    const antes = await contar()
    expect((await pieza.add({ precio: '0', ...nueva('Aprilia', 'RS') })).res.status).toBe(422)
    expect(await contar()).toEqual(antes)
  })

  it('dos personas agregan la misma a la vez: queda una sola, sin caída', async () => {
    for (const marca of ['Italika', 'Marca Doble']) {
      const both = await Promise.all([pieza.add(nueva(marca, 'ZZ150'), 'agregar-nueva'), pieza.add(nueva(marca, 'ZZ 150'), 'agregar-nueva')])
      expect(both.map((r) => r.res.status).sort()).toEqual([200, 422])
      expect(both.find((r) => r.res.status === 422)?.errores.modelo_nuevo).toContain('ya está en la lista')
    }
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM moto_models WHERE slug = 'zz150'").first<{ n: number }>())?.n).toBe(2)
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM moto_brands WHERE slug = 'marcadoble'").first<{ n: number }>())?.n).toBe(1)
  })
})
