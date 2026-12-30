import { beforeAll, describe, expect, it } from 'vitest'
import { can } from '../src/shared/auth/permissions'
import { ChosenMotos, FormAction, MotoPick, PieceNotice, PriceForm, ProductForm, ProductQuery, StateForm, newMotoForm, serializeMotos } from '../src/shared/schemas/products'
import { attr, loadCatalogFixture, tags } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, pieceOf, piecePages, productsSite } from './helpers/products'

// Spec 007, CA2, CA7, CA13 (TM6, TM11, TM13, TM14): lo que admite cada formulario.

const M1 = '019b1000-0003-7000-8000-000000000001'
const M2 = '019b1000-0003-7000-8000-000000000002'
const FULL = { nombre: 'Balatas delanteras', parte: 'BD-FT150', tipo: 'balatas', precio: '185.00', costo: '111', marca: 'Genérica', descripcion: 'Dos balatas.', universal: '0', elegidas: `${M1}:2015-2024` }

/** Primer mensaje de cada campo con error. */
function errorsOf(schema: { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }, value: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  for (const i of schema.safeParse(value).error?.issues ?? []) out[String(i.path[0])] ??= i.message
  return out
}

describe('formulario de una pieza', () => {
  it('lee una pieza completa, sin espacios a los lados y con importes en centavos', () => {
    expect(ProductForm.parse({ ...FULL, nombre: '  Balatas delanteras ', parte: ' BD-FT150 ' })).toEqual({
      nombre: 'Balatas delanteras',
      parte: 'BD-FT150',
      tipo: 'balatas',
      precio: 18500,
      costo: 11100,
      marca: 'Genérica',
      descripcion: 'Dos balatas.',
      universal: false,
      elegidas: [{ modelId: M1, from: 2015, to: 2024 }],
    })
  })

  it('con solo lo obligatorio, lo demás queda sin dato', () => {
    expect(ProductForm.parse({ nombre: 'Balata', parte: 'B1', tipo: 'balatas', precio: '10' })).toEqual({
      nombre: 'Balata', parte: 'B1', tipo: 'balatas', precio: 1000, costo: null, marca: null, descripcion: null, universal: false, elegidas: [],
    })
  })

  it('vacío: dice qué falta en cada campo obligatorio, y solo en esos', () => {
    expect(errorsOf(ProductForm, {})).toEqual({
      nombre: 'Escribe el nombre de la pieza.',
      parte: 'Escribe el nº de parte.',
      tipo: 'Elige el tipo de pieza.',
      precio: 'Escribe el precio de venta.',
    })
  })

  it.each([
    ['nombre', 'x'.repeat(121), 'Usa hasta 120 caracteres.'],
    ['parte', 'x'.repeat(61), 'Usa hasta 60 caracteres.'],
    ['marca', 'x'.repeat(61), 'Usa hasta 60 caracteres.'],
    ['descripcion', 'x'.repeat(1001), 'Usa hasta 1,000 caracteres.'],
    ['nombre', '---', 'Escribe al menos una letra o un número.'],
    ['parte', '- -', 'Escribe al menos una letra o un número.'],
    ['tipo', "balatas' OR 1=1", 'Elige el tipo de pieza.'],
    ['precio', '0', 'El precio debe ser mayor a cero.'],
    ['precio', '-5', 'El precio debe ser mayor a cero.'],
    ['precio', '185,50', 'Escribe el importe con punto para los centavos, por ejemplo 1,234.50.'],
    ['precio', '1.555', 'Usa hasta dos decimales.'],
    ['precio', '1000000', 'El máximo es $999,999.99.'],
    ['costo', '-1', 'El costo no puede ser negativo.'],
    ['costo', 'abc', 'Escribe el importe con punto para los centavos, por ejemplo 1,234.50.'],
  ])('%s = %.12s… se rechaza: %s', (field, value, message) => {
    expect(errorsOf(ProductForm, { ...FULL, [field]: value })).toEqual({ [field]: message })
  })

  it('en el límite sí se admite, y cada emoji o letra cuenta una vez', () => {
    expect(ProductForm.safeParse({ ...FULL, nombre: '🏍'.repeat(119) + 'a', parte: 'ñ'.repeat(60), marca: 'x'.repeat(60) }).success).toBe(true)
    expect(ProductForm.parse({ ...FULL, precio: '999,999.99', costo: '0' })).toMatchObject({ precio: 99_999_999, costo: 0 })
  })

  it('los saltos de línea se guardan de una sola forma y cuentan una vez', () => {
    expect(ProductForm.parse({ ...FULL, descripcion: 'uno\r\ndos\rtres\n' }).descripcion).toBe('uno\ndos\ntres')
    expect(ProductForm.safeParse({ ...FULL, descripcion: `a${'\r\n'.repeat(998)}b` }).success).toBe(true)
  })

  it('quita los caracteres de control, que no se ven', () => {
    expect(ProductForm.parse({ ...FULL, nombre: 'Bala\u0000ta\u0007', descripcion: 'a\u0000b' })).toMatchObject({ nombre: 'Balata', descripcion: 'ab' })
  })

  it('descarta los campos que el formulario no ofrece (TM6)', () => {
    const parsed = ProductForm.parse({ ...FULL, slug: 'otra', active: '0', activa: '0', is_demo: '1', existencia: '99', quantity: '99', id: 'x', version: '9', price_cents: '1' })
    expect(Object.keys(parsed).sort()).toEqual(['costo', 'descripcion', 'elegidas', 'marca', 'nombre', 'parte', 'precio', 'tipo', 'universal'])
  })
})

describe('motos de la pieza', () => {
  it('se leen y se escriben igual', () => {
    const motos = [{ modelId: M1, from: 2015, to: 2024 }, { modelId: M2, from: 2020, to: 2020 }]
    expect(ChosenMotos.parse(serializeMotos(motos))).toEqual(motos)
    expect(ChosenMotos.parse('')).toEqual([])
  })
  it.each([['x'], [`${M1}`], [`${M1}:2024-2015`], [`${M1}:2015-20224`], [`${M1}:1900-2000`], [`${M1}:2015-2024,`], [`${M1}:2015-2024;DROP TABLE products`]])('%s no vale', (value) => {
    expect(ChosenMotos.safeParse(value).success).toBe(false)
  })
  it('admite 60 y no 61 (TM11)', () => {
    const list = (n: number) => Array.from({ length: n }, (_, i) => `019b1000-0003-7000-8000-${String(i).padStart(12, '0')}:2015-2024`).join(',')
    expect(ChosenMotos.safeParse(list(60)).success).toBe(true)
    expect(ChosenMotos.safeParse(list(61)).success).toBe(false)
  })

  it('moto por agregar: los años pueden ir vacíos', () => {
    expect(MotoPick.parse({ moto: M1, desde: '', hasta: '' })).toEqual({ moto: M1, desde: null, hasta: null })
    expect(MotoPick.parse({ moto: M1, desde: ' 2016 ', hasta: '' })).toEqual({ moto: M1, desde: 2016, hasta: null })
    expect(errorsOf(MotoPick, { moto: '', desde: 'dos mil', hasta: '20224' })).toEqual({ moto: 'Elige la moto.', desde: 'Escribe el año con cuatro cifras.', hasta: 'Escribe el año con cuatro cifras.' })
  })
})

describe('moto que no está en la lista (TM13)', () => {
  const NewMoto = newMotoForm(2026)
  const OK = { marca_nueva: 'Kawasaki', modelo_nuevo: 'Ninja 400', desde_nueva: '2018', hasta_nueva: '2027' }
  it('lee marca, modelo y años, hasta el próximo', () => {
    expect(NewMoto.parse(OK)).toEqual({ marca_nueva: 'Kawasaki', modelo_nuevo: 'Ninja 400', desde_nueva: 2018, hasta_nueva: 2027 })
  })
  it.each([
    ['marca_nueva', '', 'Escribe la marca.'],
    ['modelo_nuevo', '', 'Escribe el modelo.'],
    ['marca_nueva', 'x'.repeat(41), 'Usa hasta 40 caracteres.'],
    ['modelo_nuevo', 'x'.repeat(61), 'Usa hasta 60 caracteres.'],
    ['marca_nueva', '本田', 'Escribe al menos una letra de la A a la Z o un número.'],
    ['desde_nueva', '', 'Escribe el año con cuatro cifras.'],
    ['hasta_nueva', '20224', 'Escribe el año con cuatro cifras.'],
    ['desde_nueva', '1949', 'Usa un año entre 1950 y 2027.'],
    ['hasta_nueva', '2028', 'Usa un año entre 1950 y 2027.'],
    ['hasta_nueva', '2017', 'El último año no puede ser antes del primero.'],
  ])('%s = %.10s → %s', (field, value, message) => {
    expect(errorsOf(NewMoto, { ...OK, [field]: value })).toEqual({ [field]: message })
  })
})

describe('los demás formularios', () => {
  it('precio: importe y versión; los avisos vistos son opcionales', () => {
    expect(PriceForm.parse({ precio: '129', version: '3' })).toEqual({ precio: 12900, version: 3 })
    expect(errorsOf(PriceForm, { precio: '0', version: '3' })).toEqual({ precio: 'El precio debe ser mayor a cero.' })
    for (const version of ['', '0', '-1', '1.5', 'x', '99999999999']) expect(PriceForm.safeParse({ precio: '1', version }).success, version).toBe(false)
  })
  it('estado: solo activa u oculta', () => {
    expect(StateForm.parse({ activa: '0', version: '1' })).toEqual({ activa: false, version: 1 })
    for (const activa of ['', '2', 'true', undefined]) expect(StateForm.safeParse({ activa, version: '1' }).success).toBe(false)
  })
  it('acción: una de la lista', () => {
    expect(FormAction.parse('guardar')).toEqual({ kind: 'guardar' })
    expect(FormAction.parse('agregar-nueva')).toEqual({ kind: 'agregar-nueva' })
    expect(FormAction.parse('quitar:12')).toEqual({ kind: 'quitar', index: 12 })
    expect(FormAction.parse(undefined)).toEqual({ kind: 'guardar' })
    for (const bad of ['borrar', 'quitar:', 'quitar:-1', 'quitar:1000']) expect(FormAction.safeParse(bad).success, bad).toBe(false)
  })
})

describe('filtros de la lista (CA2)', () => {
  const query = (s: string) => ProductQuery.parse(Object.fromEntries(new URLSearchParams(s)))
  it('lee los que valen', () => {
    expect(query('q=+bd+ft150+&tipo=balatas&pagina=2&ver=ocultas&precio=balata-1')).toEqual({ q: 'bd ft150', tipo: 'balatas', pagina: 2, ver: 'ocultas', precio: 'balata-1' })
  })
  it('ignora los que no valen, sin error', () => {
    expect(query('q=&tipo=&pagina=-1&ver=todo&precio=../x&otro=1')).toEqual({ q: '', pagina: 1 })
    expect(query('pagina=9999999')).toMatchObject({ pagina: 1 })
    expect(query(`q=${'x'.repeat(300)}`).q).toHaveLength(100)
  })
})

describe('aviso guardado (TM14)', () => {
  it('lee los que escribe la app', () => {
    const notice = { kind: 'precio', name: 'Aceite 2T', before: 10900, after: 12900 }
    expect(PieceNotice.parse(notice)).toEqual(notice)
  })
  it.each([[{ kind: 'precio', name: 'x', before: -1, after: 1 }], [{ kind: 'precio', name: 'x', before: 1.5, after: 1 }], [{ kind: 'precio', name: 'x', before: '1', after: 1 }], [{ kind: 'otro', name: 'x' }], [{ kind: 'alta' }], [{ kind: 'alta', name: 'x'.repeat(500) }], ['texto'], [null]])('%j se rechaza', (value) => {
    expect(PieceNotice.safeParse(value).success).toBe(false)
  })
})

it('permisos: el empleado consulta y solo el admin administra', () => {
  const roles = ['admin', 'empleado', 'cliente'] as const
  expect(roles.filter((r) => can(r, 'productos:ver'))).toEqual(['admin', 'empleado'])
  expect(roles.filter((r) => can(r, 'productos:administrar'))).toEqual(['admin'])
})

describe('en la página (CA6, CA7)', () => {
  let site: ProductsSite
  let pieza: ReturnType<typeof piecePages>
  beforeAll(async () => {
    await loadCatalogFixture()
    site = await productsSite()
    pieza = piecePages(site)
  })
  const campo = (html: string, name: string) => /<form class="pieza-form"[\s\S]*<\/form>/.exec(html)?.[0].match(new RegExp(`<(?:input|select|textarea)[^>]*\\sname="${name}"[^>]*>`))?.[0] ?? ''

  it('abre vacío, y al editar con los datos de la pieza', async () => {
    const vacio = await pieza.open()
    expect(vacio).toMatchObject({ nombre: '', parte: '', tipo: '', precio: '', costo: '', marca: '', descripcion: '', universal: '0', elegidas: '' })
    expect(vacio.clave).toMatch(/^[0-9a-f-]{36}$/)
    await addPiece({ slug: 'para-abrir', name: 'Para "abrir"', part: 'AB-1', price: 123_450, cost: 9900, brand: 'NGK', description: 'Uno\nDos', motos: [{ model: 'ft150', from: 2019, to: 2020 }] })
    const lleno = await pieza.open('/productos/para-abrir/editar')
    expect(lleno).toMatchObject({ nombre: 'Para "abrir"', parte: 'AB-1', tipo: 'balatas', precio: '1234.50', costo: '99.00', marca: 'NGK', descripcion: 'Uno\nDos', version: '1' })
    expect(lleno.elegidas).toMatch(/:2019-2020$/)
  })

  it('cada error va junto a su campo y lo escrito se conserva', async () => {
    const largo = 'x'.repeat(1001)
    const { res, html, form, errores, text } = await pieza.add({ nombre: '', parte: ' ', tipo: '', precio: '1.555', costo: '-3', marca: 'm'.repeat(61), descripcion: largo })
    expect(res.status).toBe(422)
    expect(errores).toEqual({
      nombre: 'Escribe el nombre de la pieza.',
      parte: 'Escribe el nº de parte.',
      tipo: 'Elige el tipo de pieza.',
      precio: 'Usa hasta dos decimales.',
      costo: 'El costo no puede ser negativo.',
      marca: 'Usa hasta 60 caracteres.',
      descripcion: 'Usa hasta 1,000 caracteres.',
    })
    expect(text).toContain('Revisa 7 datos.')
    expect(form).toMatchObject({ precio: '1.555', costo: '-3', marca: 'm'.repeat(61), descripcion: largo })
    for (const name of Object.keys(errores)) {
      expect(attr(campo(html, name), 'aria-invalid'), name).toBe('true')
      expect(attr(campo(html, name), 'aria-describedby')?.split(' '), name).toContain(`${name}-error`)
    }
  })

  it('el botón de guardar va primero: Enter guarda, no quita una moto', async () => {
    await addPiece({ slug: 'con-moto', motos: [{ model: 'ft150', from: 2019, to: 2020 }] })
    const { html } = await site.page('/productos/con-moto/editar')
    const botones = tags(/<form class="pieza-form"[\s\S]*<\/form>/.exec(html)?.[0] ?? '', 'button')
    expect(attr(botones[0] ?? '', 'value')).toBe('guardar')
    expect(botones.map((b) => attr(b, 'value'))).toContain('quitar:0')
  })

  describe('avisos que dejan guardar', () => {
    beforeAll(async () => {
      await addPiece({ slug: 'duena-1', name: 'La primera', part: 'REP-100' })
      await addPiece({ slug: 'dueno-2', name: 'La escondida', part: 'REP-200', active: false })
    })
    const avisos = (html: string) => [...html.matchAll(/<p class="ojo" id="([a-z]+)-aviso" role="alert"/g)].map((m) => m[1])

    it('nº repetido: dice cuál lo tiene, aunque esté oculta y se escriba distinto', async () => {
      for (const [parte, nombre, slug] of [['rep 100', 'La primera', 'duena-1'], ['REP-200', 'La escondida', 'dueno-2']] as const) {
        const { res, html, text, form } = await pieza.add({ nombre: `Repetida ${parte}`, parte })
        expect(res.status).toBe(200)
        expect(text.replace(' .', '.')).toContain(`El nº de parte ${parte} también lo tiene ${nombre}. Si está bien así, guarda otra vez.`)
        expect(html).toContain(`href="/productos/${slug}"`)
        expect(avisos(html)).toEqual(['parte'])
        expect(attr(campo(html, 'parte'), 'aria-describedby')).toBe('parte-aviso')
        expect(campo(html, 'parte')).toMatch(/\sautofocus/)
        expect((await pieza.submit(form)).res.status).toBe(303)
      }
    })

    it('los dos a la vez se avisan una vez; otro dato avisa de nuevo', async () => {
      const uno = await pieza.add({ nombre: 'Dos avisos', parte: 'REP-100', precio: '50', costo: '60' })
      expect(avisos(uno.html).sort()).toEqual(['parte', 'precio'])
      expect(uno.html.match(/\sautofocus/g)).toHaveLength(1)
      const dos = await pieza.submit({ ...uno.form, precio: '40' })
      expect([dos.res.status, avisos(dos.html)]).toEqual([200, ['precio']])
      expect(dos.text).toContain('Queda por debajo del costo, $60.00.')
      expect(await pieceOf('dos-avisos')).toBeNull()
      expect((await pieza.submit(dos.form)).res.status).toBe(303)
      expect(await pieceOf('dos-avisos')).toMatchObject({ price_cents: 4000, cost_cents: 6000 })
    })

    it('lo que ya estaba así no se vuelve a avisar al editar otra cosa', async () => {
      await addPiece({ slug: 'ya-avisada', part: 'REP-100', price: 100, cost: 200 })
      expect((await pieza.edit('ya-avisada', { nombre: 'Otro nombre' })).res.status).toBe(303)
      expect((await pieza.edit('ya-avisada', { precio: '0.50' })).res.status).toBe(200)
    })
  })
})
