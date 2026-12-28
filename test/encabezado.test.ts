import { env } from 'cloudflare:test'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NEGOCIO, direccionTexto, horarioTexto } from '../src/shared/config/negocio'
import { WA_GENERIC, attr, get, loadCatalogFixture, tags, text, waLink } from './helpers/catalog-fixture'
import { EJEMPLOS, prohibidos } from './helpers/textos-prohibidos'

// Encabezado y pie de toda página pública (spec 006, CA1, CA2, CA11, CA13; TM1, TM4, TM6).
beforeAll(loadCatalogFixture)
afterEach(() => vi.restoreAllMocks())

const TIPOS = ['Llantas', 'Balatas', 'Baleros', 'Aceites', 'Filtros', 'Bujías', 'Transmisión', 'Cables']
const FT150 = 'marca=italika&modelo=ft150&anio=2020'

/** D1 en la que toda consulta falla. */
const SIN_BASE = (() => {
  const fail = () => Promise.reject(new Error('sin base'))
  const stmt = { bind: () => stmt, all: fail, first: fail, run: fail, raw: fail }
  return { prepare: () => stmt, batch: fail, exec: fail } as unknown as D1Database
})()

const PAGINAS: readonly [string, string, number, D1Database?][] = [
  ['portada', '/', 200],
  ['portada sin base', '/', 200, SIN_BASE],
  ['catálogo', '/catalogo', 200],
  ['tipo', '/catalogo/balatas', 200],
  ['marca', '/catalogo/marca/italika', 200],
  ['resultados', '/buscar?q=balatas', 200],
  ['sin resultados', '/buscar?q=valero', 200],
  ['ficha', '/producto/balatas-delanteras-ft150', 200],
  ['entrar', '/login', 200],
  ['crear cuenta', '/registro', 200],
  ['404', '/no-existe', 404],
  ['503', '/catalogo', 503, SIN_BASE],
]
const abrir = async (path: string, status: number, DB?: D1Database) => {
  if (DB !== undefined) vi.spyOn(console, 'log').mockImplementation(() => {})
  const { res, html } = await get(path, DB === undefined ? {} : { DB })
  expect(res.status, path).toBe(status)
  return html
}

/** De una marca a otra; falla si falta alguna. */
function entre(html: string, from: string, to: string): string {
  const i = html.indexOf(from)
  expect(i, from).toBeGreaterThanOrEqual(0)
  const j = html.indexOf(to, i)
  expect(j, to).toBeGreaterThan(i)
  return html.slice(i, j + to.length)
}
const arriba = (html: string) => entre(html, '<header', '<main')
const menu = (html: string) => entre(html, '<details', '</details>')
const tiposNav = (html: string) => entre(html, '<nav class="tipos-nav"', '</nav>')
const pie = (html: string) => entre(html, '<footer', '</footer>')
const buscador = (html: string) => entre(arriba(html), '<form', '</form>')
const hrefs = (html: string) => tags(html, 'a').map((a) => attr(a, 'href'))
const campos = (form: string) => Object.fromEntries(tags(form, 'input').map((i) => [attr(i, 'name'), attr(i, 'value')]))

describe.each(PAGINAS)('%s: encabezado y pie (CA1)', (_nombre, path, status, DB) => {
  it('el nombre lleva al inicio, y WhatsApp y "Mi cuenta" están a la mano', async () => {
    const html = arriba(await abrir(path, status, DB))
    const marca = tags(html, 'a').find((a) => attr(a, 'class') === 'marca') ?? ''
    expect(attr(marca, 'href')).toBe('/')
    expect(text(entre(html, marca, '</a>'))).toContain(NEGOCIO.nombre)
    // Fuera del menú y de la lista de tipos: se ven sin abrir nada.
    const barra = html.replace(menu(html), '')
    expect(hrefs(barra)).toEqual(expect.arrayContaining([waLink(WA_GENERIC), '/login']))
    expect(text(barra)).toContain('WhatsApp')
    expect(text(barra)).toContain('Mi cuenta')
  })

  it('un solo campo de búsqueda en la página, con su etiqueta, hacia /buscar (CA2)', async () => {
    const html = await abrir(path, status, DB)
    expect(tags(html, 'input').filter((i) => attr(i, 'name') === 'q' && attr(i, 'type') !== 'hidden')).toHaveLength(1)
    const form = buscador(html)
    expect(attr(tags(form, 'form')[0] ?? '', 'action')).toBe('/buscar')
    expect(attr(tags(form, 'form')[0] ?? '', 'method')).toBe('get')
    expect(attr(tags(form, 'form')[0] ?? '', 'role')).toBe('search')
    const q = tags(form, 'input').find((i) => attr(i, 'name') === 'q') ?? ''
    expect(attr(q, 'maxlength')).toBe('100')
    expect(attr(tags(form, 'label')[0] ?? '', 'for')).toBe(attr(q, 'id'))
    expect(text(entre(form, '<label', '</label>'))).toMatch(/pieza.*nº de parte/i)
    const boton = tags(form, 'button')
    expect(boton.map((b) => attr(b, 'type'))).toEqual(['submit'])
    expect(attr(boton[0] ?? '', 'aria-label')).toBe('Buscar')
  })

  it('los 8 tipos en su orden y "Todo el catálogo", en el menú y en la lista de tipos', async () => {
    const html = await abrir(path, status, DB)
    const enlaces = [...TIPOS, 'Todo el catálogo']
    expect(text(tiposNav(html))).toBe(enlaces.join(' '))
    expect(text(menu(html))).toBe(['Menú', ...enlaces, 'Servicios', 'Dónde estamos'].join(' '))
    expect(hrefs(menu(html))).toEqual([...hrefs(tiposNav(html)), '/#servicios', '/#taller'])
  })

  it('horario, dirección y teléfono en el pie, y ningún enlace a los paneles (TM6)', async () => {
    const html = await abrir(path, status, DB)
    for (const s of [NEGOCIO.nombre, direccionTexto(), NEGOCIO.telefono.texto, ...NEGOCIO.horario.map(horarioTexto), ...TIPOS]) expect(text(pie(html)), s).toContain(s)
    for (const s of [direccionTexto(), NEGOCIO.telefono.texto, ...NEGOCIO.horario.map(horarioTexto)]) expect(text(arriba(html)), s).toContain(s)
    expect(hrefs(pie(html))).toContain(`tel:${NEGOCIO.telefono.internacional}`)
    expect(hrefs(html).filter((h) => /^\/(admin|empleado|cuenta|contrasena)/.test(h ?? ''))).toEqual([])
  })

  it('no anuncia nada que la tienda no tenga y no pide nada a otro sitio (CA11, P17)', async () => {
    const html = await abrir(path, status, DB)
    expect(prohibidos(text(html))).toEqual([])
    const recursos = [
      ...['img', 'script', 'source', 'iframe'].flatMap((t) => tags(html, t).map((x) => attr(x, 'src'))),
      ...tags(html, 'link').filter((l) => attr(l, 'rel') !== 'canonical').map((l) => attr(l, 'href')),
    ].filter((r) => r !== null)
    expect(recursos.length).toBeGreaterThan(4)
    for (const r of recursos) expect(r).toMatch(/^\/(?!\/)/)
  })
})

describe('enlaces y página actual (CA1)', () => {
  it('cada tipo y "Todo el catálogo" responden 200', async () => {
    const lista = hrefs(tiposNav((await get('/no-existe')).html))
    expect(lista).toHaveLength(9)
    for (const h of lista) expect((await get(h ?? '')).res.status, h ?? '').toBe(200)
  })

  /** Texto de los enlaces marcados como actuales en el encabezado. */
  const actuales = (html: string) =>
    [...arriba(html).matchAll(/<a\b[^>]*aria-current="(\w+)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => `${m[1]}: ${text(m[2] ?? '')}`)

  it.each([
    ['/', []],
    ['/catalogo', ['page: Todo el catálogo', 'page: Todo el catálogo']],
    ['/catalogo/bujias', ['page: Bujías', 'page: Bujías']],
    ['/producto/balatas-delanteras-ft150', ['true: Balatas', 'true: Balatas']],
    ['/buscar?q=balatas', []],
    ['/login', ['page: Mi cuenta']],
    ['/no-existe', []],
  ])('%s marca %j', async (path, esperado) => {
    expect(actuales((await get(path)).html)).toEqual(esperado)
  })

  it('sin servicios en la configuración, el menú no los enlaza', async () => {
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue([])
    const { html } = await get('/catalogo')
    expect(hrefs(menu(html))).toContain('/#taller')
    expect(hrefs(menu(html))).not.toContain('/#servicios')
  })
})

describe('el buscador conserva lo que se buscó (CA2, TM2)', () => {
  it.each([
    [`/catalogo?${FT150}`, { q: '', marca: 'italika', modelo: 'ft150', anio: '2020' }],
    [`/buscar?q=balatas&${FT150}`, { q: 'balatas', marca: 'italika', modelo: 'ft150', anio: '2020' }],
    [`/buscar?q=valero&${FT150}`, { q: 'valero', marca: 'italika', modelo: 'ft150', anio: '2020' }],
    ['/buscar?q=balatas', { q: 'balatas' }],
    ['/buscar?q=balatas&marca=italika', { q: 'balatas' }],
    ['/buscar?q=valero&marca=italika&modelo=ft150', { q: 'valero' }],
    ['/buscar?q=balatas&marca=italika&modelo=ft150&anio=1990', { q: 'balatas' }],
    ['/catalogo?marca=italika&modelo=ft150&anio=1990', { q: '' }],
    ['/catalogo?marca=italika&modelo=ft150', { q: '' }],
    ['/catalogo?marca=italika', { q: '' }],
    ['/catalogo/marca/italika', { q: '' }],
    ['/catalogo', { q: '' }],
  ])('%s', async (path, esperado) => {
    const valores = campos(buscador((await get(path)).html))
    expect(Object.fromEntries(Object.entries(valores).map(([k, v]) => [k, v ?? '']))).toEqual(esperado)
  })

  it('un texto con marcado se queda como texto en el campo (CA13, TM1)', async () => {
    const q = '"><script>alert(1)</script><img src=x onerror=alert(2)>'
    const { res, html } = await get(`/buscar?q=${encodeURIComponent(q)}`)
    expect(res.status).toBe(200)
    expect(campos(buscador(html)).q).toBe(q)
    expect(html).not.toMatch(/<script>alert|<img src=x/)
  })
})

it('armar el encabezado no consulta la base (TM4)', async () => {
  const vistas: string[] = []
  const DB = new Proxy(env.DB, {
    get(target, key) {
      if (key === 'prepare') return (sql: string) => (vistas.push(sql), target.prepare(sql))
      const v: unknown = Reflect.get(target, key)
      return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v
    },
  })
  for (const path of ['/no-existe', '/login']) {
    const { html } = await get(path, { DB })
    expect(text(tiposNav(html)), path).toContain('Llantas')
  }
  expect(vistas).toEqual([])
  // Control: una página que sí lee la base se nota.
  await get('/catalogo', { DB })
  expect(vistas.length).toBeGreaterThan(0)
})

it.each(EJEMPLOS)('la lista de lo prohibido detecta %s en "%s" (CA11)', (nombre, ejemplo) => {
  expect(prohibidos(`Antes. ${ejemplo}. Después.`)).toContain(nombre)
  expect(prohibidos('Envío gratis en zona centro. Aceite 4T 20W-50, 1 L. 2019–2024 y 2 más. $1,234.50')).toEqual([])
})
