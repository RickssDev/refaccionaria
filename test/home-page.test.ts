import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NEGOCIO, direccionTexto, horarioTexto } from '../src/shared/config/negocio'
import { formatMxn } from '../src/shared/domain/money'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import {
  EXTRA,
  OTRO_NEGOCIO,
  PROD,
  WA_GENERIC,
  addSales,
  attr,
  demoProduct,
  get,
  h1s,
  loadCatalogFixture,
  options,
  renglones,
  tags,
  text,
  waLink,
} from './helpers/catalog-fixture'

// Portada de la tienda (spec 002): contenido y estados del HTML del servidor, sin JavaScript.

beforeAll(async () => {
  await loadCatalogFixture()
  await addSales([{ slug: 'bujia-d8ea', units: 9 }, { slug: 'balatas-delanteras-ft150', units: 4 }])
})
afterEach(() => vi.restoreAllMocks())

const hrefs = (html: string) => tags(html, 'a').map((a) => attr(a, 'href'))
/** Parte del HTML entre dos marcas; falla si falta alguna. */
function between(html: string, from: string, to: string): string {
  const i = html.indexOf(from)
  expect(i, from).toBeGreaterThanOrEqual(0)
  const j = html.indexOf(to, i)
  expect(j, to).toBeGreaterThan(i)
  return html.slice(i, j)
}
const nav = (html: string) => between(html, '<nav class="nav"', '</nav>')
const footer = (html: string) => between(html, '<footer', '</footer>')
const taller = (html: string) => between(html, 'id="taller"', '</section>')

describe('documento (sustituye a la página "en construcción", 001 CA14)', () => {
  it('HTML en español de México, con un solo h1: el nombre del negocio', async () => {
    const { res, html } = await get('/')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^text\/html/)
    expect(html).toMatch(/^<!doctype html>/i)
    expect(html).toContain('<html lang="es-MX">')
    expect(html).toMatch(/<meta charset="utf-8"\/?>/)
    expect(html).toMatch(/<meta name="viewport" content="width=device-width, initial-scale=1"\/?>/)
    expect(h1s(html)).toEqual([NEGOCIO.nombre])
    expect(text(html)).not.toMatch(/en construcción/i)
  })

  it('nada en línea y ningún recurso de otro origen (P17)', async () => {
    const { html } = await get('/')
    expect(html).not.toMatch(/<style\b|\sstyle="|\son[a-z]+="/i)
    for (const s of html.match(/<script\b[^>]*>/g) ?? []) {
      if (attr(s, 'type') !== 'application/ld+json') expect(attr(s, 'src'), s).toMatch(/^\/js\/[a-z-]+\.js$/)
    }
    const recursos = [
      ...tags(html, 'img').map((t) => attr(t, 'src')),
      ...tags(html, 'link').filter((t) => attr(t, 'rel') !== 'canonical').map((t) => attr(t, 'href')),
    ]
    expect(recursos.length).toBeGreaterThan(8)
    for (const r of recursos) expect(r).toMatch(/^\/(?!\/)/)
  })
})

describe('orden y contenido (CA1, CA5)', () => {
  it('primero el negocio, después las promesas, el buscador, los productos y los servicios (K4)', async () => {
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue(['Un servicio'])
    const t = text((await get('/')).html)
    const orden = ['Escríbenos por WhatsApp', NEGOCIO.promesas[0]?.titulo ?? '', 'Elige tu moto', 'Buscar refacción', 'Lo que más se pide', 'Servicios del taller', 'Dónde estamos']
    const main = t.slice(t.indexOf(NEGOCIO.descripcion))
    const pos = orden.map((s) => main.indexOf(s))
    expect(pos.every((p) => p >= 0), JSON.stringify(pos)).toBe(true)
    expect(pos).toEqual([...pos].sort((a, b) => a - b))
  })

  it('el menú lleva a Catálogo, Servicios y Dónde estamos', async () => {
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue(['Un servicio'])
    const { html } = await get('/')
    expect(hrefs(nav(html))).toEqual(['/catalogo', '#servicios', '#taller', '/login'])
    expect(text(nav(html))).toBe('Catálogo Servicios Dónde estamos Mi cuenta')
    expect(html).toContain('id="servicios"')
    expect(html).toContain('id="taller"')
  })

  it('la presentación dice qué es, el horario, la dirección y abre WhatsApp con el mensaje', async () => {
    const { html } = await get('/')
    const hero = between(html, 'class="negocio"', '</section>')
    for (const s of [NEGOCIO.descripcion, direccionTexto(), ...NEGOCIO.horario.map(horarioTexto)]) expect(text(hero)).toContain(s)
    const wa = [...hero.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].find((m) => text(m[0]) === 'Escríbenos por WhatsApp')?.[0] ?? ''
    expect(attr(wa, 'href')).toBe(waLink(WA_GENERIC))
    expect(hero).toMatch(/<svg\b[^>]*data-origen="dibujada"[^>]*>/)
  })

  it('las promesas y los datos del taller salen de la configuración', async () => {
    const { html } = await get('/')
    const t = text(html)
    for (const p of NEGOCIO.promesas) {
      expect(t).toContain(p.titulo)
      expect(t).toContain(p.detalle)
    }
    const datos = taller(html)
    for (const s of [direccionTexto(), ...NEGOCIO.horario.map(horarioTexto), NEGOCIO.telefono.texto]) expect(text(datos)).toContain(s)
    expect(hrefs(datos)).toContain(`tel:${NEGOCIO.telefono.internacional}`)
  })

  // /review 002 R3: con los valores actuales, un texto escrito a mano en la página pasaría.
  it('con otros datos en la configuración, la página cambia y no queda ninguno de los anteriores', async () => {
    const anteriores = [
      direccionTexto(),
      NEGOCIO.direccion.calle,
      ...NEGOCIO.horario.map(horarioTexto),
      NEGOCIO.telefono.texto,
      NEGOCIO.telefono.internacional,
      NEGOCIO.whatsapp,
      ...NEGOCIO.promesas.flatMap((p) => [p.titulo, p.detalle]),
    ]
    const antes = (await get('/')).html
    for (const s of anteriores) expect(antes, s).toContain(s)

    for (const k of Object.keys(OTRO_NEGOCIO) as (keyof typeof OTRO_NEGOCIO)[]) vi.spyOn(NEGOCIO, k, 'get').mockReturnValue(OTRO_NEGOCIO[k])
    const { html } = await get('/')
    for (const s of anteriores) expect(html, s).not.toContain(s)
    const direccion = 'Avenida Ejemplo 45, Las Lomas, Tijuana, Baja California, C.P. 22000'
    for (const parte of [between(html, 'class="negocio"', '</section>'), taller(html)]) {
      expect(text(parte)).toContain(direccion)
      expect(text(parte)).toContain('Martes a miércoles de 7:30 a 12:15')
    }
    expect(text(footer(html))).toContain(direccion)
    expect(text(taller(html))).toContain('664 000 1133')
    expect(hrefs(taller(html))).toContain('tel:+526640001133')
    for (const p of OTRO_NEGOCIO.promesas) {
      expect(text(html)).toContain(p.titulo)
      expect(text(html)).toContain(p.detalle)
    }
    const wa = hrefs(html).filter((h) => h?.startsWith('https://wa.me/'))
    expect(wa.length).toBeGreaterThan(0)
    for (const h of wa) expect(h).toMatch(/^https:\/\/wa\.me\/526640001122\?text=/)
  })

  it('el anaquel enlaza solo categorías que existen', async () => {
    const { html } = await get('/')
    const links = hrefs(between(html, 'class="anaquel"', '</ul>'))
    expect(links).toEqual(NEGOCIO.anaquel.map((a) => `/catalogo/${a.slug}`))
    const conInexistente = [...NEGOCIO.anaquel, { slug: 'tornilleria', nombre: 'Tornillería', dibujo: 'llantas' }]
    vi.spyOn(NEGOCIO, 'anaquel', 'get').mockReturnValue(conInexistente)
    const otra = await get('/')
    expect(hrefs(between(otra.html, 'class="anaquel"', '</ul>'))).toEqual(links)
  })
})

describe('buscador (CA2, CA3)', () => {
  const form = (html: string) => between(html, '<form', '</form>')

  it('formulario GET a /buscar, usable sin JavaScript, con etiquetas', async () => {
    const f = form((await get('/')).html)
    expect(attr(tags(f, 'form')[0] ?? '', 'action')).toBe('/buscar')
    expect(attr(tags(f, 'form')[0] ?? '', 'method')).toBe('get')
    expect(options(f, 'marca')).toEqual(expect.arrayContaining(catalogoDemo.brands.map((b) => b.slug)))
    expect(options(f, 'modelo')).toEqual([])
    const labels = tags(f, 'label').map((l) => attr(l, 'for'))
    expect(labels).toEqual(['marca', 'modelo', 'anio', 'q'])
    for (const id of labels) expect(f).toContain(`id="${id}"`)
    expect(tags(f, 'input').some((i) => attr(i, 'name') === 'origen' && attr(i, 'value') === 'portada')).toBe(true)
    expect(tags(f, 'button').map((b) => attr(b, 'type'))).toEqual(['submit'])
  })

  it('sin error en reposo', async () => {
    const f = form((await get('/')).html)
    expect(f).not.toMatch(/role="alert"|aria-invalid|aria-describedby/)
  })

  it('búsqueda vacía: mensaje anunciado y unido al campo', async () => {
    const { res, html } = await get('/?busqueda=vacia')
    expect(res.status).toBe(200)
    const f = form(html)
    const input = tags(f, 'input').find((i) => attr(i, 'name') === 'q') ?? ''
    expect(attr(input, 'aria-invalid')).toBe('true')
    const id = attr(input, 'aria-describedby')
    const p = tags(f, 'p').find((t) => attr(t, 'id') === id) ?? ''
    expect(attr(p, 'role')).toBe('alert')
    expect(text(f)).toContain('Escribe un nº de parte o el nombre de la pieza')
    expect(html).toContain('id="buscar"')
  })
})

describe('"Lo que más se pide" (CA4)', () => {
  it('los vendidos primero y los destacados después, hasta 6, con sus datos y su ficha', async () => {
    const { html } = await get('/')
    const filas = renglones(html)
    expect(filas).toHaveLength(6)
    const slugs = filas.map((r) => r.match(/href="\/producto\/([a-z0-9-]+)"/)?.[1] ?? '')
    const resto = NEGOCIO.destacados.filter((s) => s !== 'bujia-d8ea' && s !== 'balatas-delanteras-ft150')
    expect(slugs).toEqual(['bujia-d8ea', 'balatas-delanteras-ft150', ...resto].slice(0, 6))
    for (const [i, slug] of slugs.entries()) {
      const p = demoProduct(slug)
      const t = text(filas[i] ?? '')
      for (const s of [p.name, p.partNumber, formatMxn(p.priceCents), p.universal ? 'Universal' : 'Le queda a']) expect(t, slug).toContain(s)
      expect(filas[i]).toMatch(/<h3\b/)
      const ver = tags(filas[i] ?? '', 'a').at(-1) ?? ''
      expect(attr(ver, 'aria-label')).toBe(`Ver pieza: ${p.name}`)
    }
  })

  it('sin productos que mostrar, la sección no aparece', async () => {
    vi.spyOn(NEGOCIO, 'destacados', 'get').mockReturnValue([])
    // En producción los datos de prueba no se ven y no hay ventas de la pieza real.
    const { html } = await get('/', PROD)
    expect(renglones(html)).toHaveLength(0)
    expect(text(html)).not.toContain('Lo que más se pide')
    expect(text(html)).not.toContain('Precios de ejemplo')
  })

  it('un destacado real sí aparece en producción', async () => {
    vi.spyOn(NEGOCIO, 'destacados', 'get').mockReturnValue(['balatas-delanteras-ft150', EXTRA.real.slug])
    const { html } = await get('/', PROD)
    expect(renglones(html)).toHaveLength(1)
    expect(text(html)).toContain(EXTRA.real.name)
  })
})

describe('servicios del taller (CA11)', () => {
  const servicios = (html: string) => between(html, 'id="servicios"', 'id="taller"')

  it('la lista de la configuración y el aviso, sin precios, formularios ni botones', async () => {
    const lista = ['Cambio de prueba uno', 'Cambio de prueba dos']
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue(lista)
    const s = servicios((await get('/')).html)
    for (const x of lista) expect(text(s)).toContain(x)
    expect(text(s)).toContain('No se agendan por internet: ven directo al taller en nuestro horario.')
    expect(s).not.toMatch(/<form|<button|<input|<a\b|class="btn/)
    expect(text(s)).not.toMatch(/\$|MXN/)
  })

  it('con la lista vacía, ni la sección ni su enlace en el menú', async () => {
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue([])
    const { html } = await get('/')
    expect(html).not.toContain('id="servicios"')
    expect(text(html)).not.toContain('Servicios del taller')
    expect(hrefs(nav(html))).toEqual(['/catalogo', '#taller', '/login'])
    expect(html).toContain('id="taller"')
  })
})

describe('rótulos de prueba y de muestra (CA5, K10)', () => {
  it.each([['local', {}], ['producción', PROD]] as const)('%s: los datos del taller y los servicios van rotulados', async (_l, vars) => {
    vi.spyOn(NEGOCIO, 'datosDePrueba', 'get').mockReturnValue(true)
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue(['Un servicio'])
    const { html } = await get('/', vars)
    expect(text(taller(html))).toContain('Datos de prueba')
    expect(text(html)).toContain('Servicios de ejemplo')
    for (const path of ['/', '/catalogo']) {
      expect(text(footer((await get(path, vars)).html)), path).toContain(`${direccionTexto()} (dato de prueba)`)
    }
    // 003 CA10: el catálogo de producción no habla de datos de prueba fuera de la dirección.
    if (vars === PROD) expect(text((await get('/catalogo', vars)).html)).not.toContain('Datos de prueba')
  })

  it('los precios se rotulan solo cuando son de prueba', async () => {
    expect(text((await get('/')).html)).toContain('Precios de ejemplo')
    vi.spyOn(NEGOCIO, 'destacados', 'get').mockReturnValue([EXTRA.real.slug])
    expect(text((await get('/', PROD)).html)).not.toContain('Precios de ejemplo')
  })

  it('con los datos reales, los rótulos se van', async () => {
    vi.spyOn(NEGOCIO, 'datosDePrueba', 'get').mockReturnValue(false)
    const { html } = await get('/', PROD)
    expect(text(html)).not.toMatch(/dato de prueba|Datos de prueba|Servicios de ejemplo/)
  })

  it('exactamente dos fotos de muestra, cada una rotulada, también en producción', async () => {
    const { html } = await get('/', PROD)
    const fotos = [...html.matchAll(/<figure\b[^>]*>(?:(?!<\/figure>)[\s\S])*data-origen="muestra"[\s\S]*?<\/figure>/g)].map((m) => m[0])
    expect(html.match(/data-origen="muestra"/g)).toHaveLength(2)
    expect(fotos).toHaveLength(2)
    for (const f of fotos) {
      expect(text(f)).toContain('Foto de muestra')
      expect(attr(tags(f, 'img')[0] ?? '', 'src')).toMatch(/^\/img\/portada\/(calle-motos|rueda-freno)\.webp$/)
      expect(attr(tags(f, 'img')[0] ?? '', 'alt')).not.toBeNull()
    }
  })
})
