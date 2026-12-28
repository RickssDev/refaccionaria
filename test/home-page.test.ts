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
  meta,
  options,
  tags,
  tarjetas,
  text,
  waLink,
} from './helpers/catalog-fixture'

// Portada de la tienda (specs 002 y 006): contenido y estados del HTML del servidor, sin JavaScript.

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
const H1 = 'Refacciones para tu moto y cuatrimoto'
/** Sección de la portada por el título que la nombra; `null` si no está. */
const seccion = (html: string, titulo: string) =>
  (html.match(/<section\b[\s\S]*?<\/section>/g) ?? []).find((x) => new RegExp(`<h2\\b[^>]*>\\s*${titulo}\\s*</h2>`).test(x)) ?? null
const menu = (html: string) => between(html, '<details', '</details>')
const footer = (html: string) => between(html, '<footer', '</footer>')
const taller = (html: string) => between(html, 'id="taller"', '</section>')

describe('documento (sustituye a la página "en construcción", 001 CA14)', () => {
  it('HTML en español de México, con un solo h1: qué se encuentra aquí', async () => {
    const { res, html } = await get('/')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/^text\/html/)
    expect(html).toMatch(/^<!doctype html>/i)
    expect(html).toContain('<html lang="es-MX">')
    expect(html).toMatch(/<meta charset="utf-8"\/?>/)
    expect(html).toMatch(/<meta name="viewport" content="width=device-width, initial-scale=1"\/?>/)
    expect(h1s(html)).toEqual([H1])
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

describe('orden y contenido (006 CA3, CA4)', () => {
  it('banner con "Elige tu moto", promesas, tipos, lo más pedido, marcas, servicios y el local, en ese orden', async () => {
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue(['Un servicio'])
    const { html } = await get('/')
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'))
    const marcas = [H1, 'Elige tu moto</h2>', NEGOCIO.promesas[0]?.titulo ?? '', 'Tipos de pieza</h2>', 'Lo que más se pide</h2>', 'Marcas de moto</h2>', 'Servicios del taller</h2>', 'Dónde estamos</h2>']
    const pos = marcas.map((m) => main.indexOf(m))
    expect(pos.every((p) => p >= 0), JSON.stringify(pos)).toBe(true)
    expect(pos).toEqual([...pos].sort((x, y) => x - y))
  })

  it('no queda nada de la portada anterior: ni su hoja temporal, ni su script, ni sus escenas y fotos', async () => {
    const { html } = await get('/')
    expect(tags(html, 'link').filter((l) => attr(l, 'rel') === 'stylesheet').map((l) => attr(l, 'href'))).toEqual(['/styles/tokens.css', '/styles/base.css', '/styles/portada.css'])
    expect(tags(html, 'script').map((x) => attr(x, 'src')).filter((x) => x !== null)).toEqual(['/js/filtro-moto.js'])
    expect(html).not.toMatch(/data-reveal|data-scene|\/img\/portada\//)
  })

  it('el banner dice para qué sirve la página y sus siluetas son adorno', async () => {
    const { html } = await get('/')
    const cielo = between(html, 'class="cielo"', '</section>')
    expect(text(cielo)).toContain('Elige tu moto y ve solo las piezas que le quedan, con su precio.')
    const imgs = tags(cielo, 'img')
    expect(imgs.map((i) => attr(i, 'src'))).toEqual(['/img/cielo/salto.webp', '/img/cielo/cerro.webp'])
    for (const i of imgs) {
      expect(i).toMatch(/\salt=""/)
      expect(attr(i, 'width')).toMatch(/^\d+$/)
      expect(attr(i, 'height')).toMatch(/^\d+$/)
    }
  })

  // 002/R19: la vista previa y la página dicen lo mismo.
  it('el texto alterno de la imagen al compartir es el título de la página', async () => {
    const { html } = await get('/')
    const titulo = text(html.match(/<title>[\s\S]*?<\/title>/)?.[0] ?? '')
    expect(titulo).toBe('Refaccionaria · Refacciones para tu moto')
    expect(meta(html, 'og:image:alt')).toBe(titulo)
  })

  it('el menú del encabezado lleva a todo el catálogo, Servicios y Dónde estamos (006 CA1)', async () => {
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue(['Un servicio'])
    const { html } = await get('/')
    expect(hrefs(menu(html)).slice(-3)).toEqual(['/catalogo', '/#servicios', '/#taller'])
    expect(text(menu(html))).toMatch(/Todo el catálogo Servicios Dónde estamos$/)
    expect(html).toContain('id="servicios"')
    expect(html).toContain('id="taller"')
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
    // Las horas van en su propia etiqueta: se busca en el HTML y en el texto que se lee.
    for (const s of anteriores) expect(`${antes}\n${text(antes)}`, s).toContain(s)

    for (const k of Object.keys(OTRO_NEGOCIO) as (keyof typeof OTRO_NEGOCIO)[]) vi.spyOn(NEGOCIO, k, 'get').mockReturnValue(OTRO_NEGOCIO[k])
    const { html } = await get('/')
    for (const s of anteriores) expect(`${html}\n${text(html)}`, s).not.toContain(s)
    const direccion = 'Avenida Ejemplo 45, Las Lomas, Tijuana, Baja California, C.P. 22000'
    expect(text(taller(html))).toContain(direccion)
    expect(text(taller(html))).toContain('Martes a miércoles de 7:30 a 12:15')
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

  it('invita a mandar la foto de la pieza por WhatsApp, con el mensaje general', async () => {
    const foto = between((await get('/')).html, 'class="foto-whatsapp"', '</section>')
    const wa = [...foto.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].find((m) => text(m[0]) === 'Escríbenos por WhatsApp')?.[0] ?? ''
    expect(attr(wa, 'href')).toBe(waLink(WA_GENERIC))
  })

  it('cada promesa es un punto de una lista, con su título y su detalle', async () => {
    const lista = between((await get('/')).html, 'class="promesas"', '</section>')
    const puntos = [...lista.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1] ?? ''))
    expect(puntos).toEqual(NEGOCIO.promesas.map((p) => `${p.titulo} ${p.detalle}`))
  })
})

describe('tipos de pieza (006 CA4, CA10)', () => {
  const tarjetasDeTipo = (html: string) =>
    [...(seccion(html, 'Tipos de pieza') ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => {
      const [li = ''] = m
      return { href: attr(tags(li, 'a')[0] ?? '', 'href'), src: attr(tags(li, 'img')[0] ?? '', 'src'), dice: text(li) }
    })
  const reales: Record<string, number> = { balatas: 2 }
  const cuantas = (slug: string) => catalogoDemo.products.filter((p) => p.active && p.category === slug).length + (reales[slug] ?? 0)

  it('los 8 en su orden, cada uno con su foto, su nombre y cuántas piezas hay', async () => {
    const { html } = await get('/')
    expect(tarjetasDeTipo(html)).toEqual(NEGOCIO.tipos.map((t) => ({ href: `/catalogo/${t.slug}`, src: `/img/tipos/${t.slug}.webp`, dice: `${t.nombre} ${cuantas(t.slug)} piezas` })))
    expect(text(seccion(html, 'Tipos de pieza') ?? '')).toContain('Fotos de muestra')
  })

  it('una sola pieza va en singular, y un tipo que no existe en la base no aparece', async () => {
    const conInexistente = [...NEGOCIO.tipos, { slug: 'tornilleria', nombre: 'Tornillería' }]
    vi.spyOn(NEGOCIO, 'tipos', 'get').mockReturnValue(conInexistente)
    const { html } = await get('/', PROD)
    const tipos = tarjetasDeTipo(html)
    expect(tipos).toHaveLength(8)
    // En producción solo hay una balata real; los demás tipos existen, pero aún sin piezas.
    expect(tipos.find((t) => t.href === '/catalogo/balatas')?.dice).toBe('Balatas 1 pieza')
    expect(tipos.find((t) => t.href === '/catalogo/llantas')?.dice).toBe('Llantas 0 piezas')
  })
})

describe('marcas de moto (006 CA4, CA10)', () => {
  const marcas = (html: string) => [...(seccion(html, 'Marcas de moto') ?? '').matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1] ?? '')

  it('cada marca con su logotipo, su nombre como texto alterno y el aviso de que son de sus dueños', async () => {
    const { html } = await get('/')
    const items = marcas(html)
    const esperadas = [...catalogoDemo.brands].sort((a, b) => a.name.localeCompare(b.name))
    expect(items).toHaveLength(6)
    expect(items.map((li) => [attr(tags(li, 'a')[0] ?? '', 'href'), attr(tags(li, 'img')[0] ?? '', 'src'), attr(tags(li, 'img')[0] ?? '', 'alt')])).toEqual(
      esperadas.map((b) => [`/catalogo/marca/${b.slug}`, `/img/marcas/${b.slug}.svg`, b.name]),
    )
    expect(text(seccion(html, 'Marcas de moto') ?? '')).toContain('Los logotipos son de sus dueños. Indican para qué motos hay piezas.')
    // Solo aquí: en ninguna otra parte de la portada.
    expect(html.match(/\/img\/marcas\//g)).toHaveLength(6)
  })

  it('una marca sin logotipo sale con su nombre', async () => {
    const { env } = await import('cloudflare:test')
    await env.DB.prepare("INSERT INTO moto_brands (id, slug, name) VALUES ('marca-sin-logo', 'keeway', 'Keeway')").run()
    await env.DB.prepare("INSERT INTO moto_models (id, brand_id, slug, name, year_from, year_to) VALUES ('modelo-sin-logo', 'marca-sin-logo', 'rk150', 'RK 150', 2018, 2024)").run()
    try {
      const li = marcas((await get('/')).html).find((x) => x.includes('/catalogo/marca/keeway')) ?? ''
      expect(text(li)).toBe('Keeway')
      expect(tags(li, 'img')).toEqual([])
    } finally {
      await env.DB.prepare("DELETE FROM moto_models WHERE id = 'modelo-sin-logo'").run()
      await env.DB.prepare("DELETE FROM moto_brands WHERE id = 'marca-sin-logo'").run()
    }
  })
})

describe('"Elige tu moto" (006 CA2, CA12)', () => {
  const form = (html: string) => between(html, '<form class="elige-form"', '</form>')

  it('formulario GET a /catalogo, usable sin JavaScript, con etiquetas y sin campo de texto', async () => {
    const f = form((await get('/')).html)
    expect(attr(tags(f, 'form')[0] ?? '', 'action')).toBe('/catalogo')
    expect(attr(tags(f, 'form')[0] ?? '', 'method')).toBe('get')
    expect(options(f, 'marca')).toEqual(expect.arrayContaining(catalogoDemo.brands.map((b) => b.slug)))
    expect(options(f, 'modelo')).toEqual([])
    const labels = tags(f, 'label').map((l) => attr(l, 'for'))
    expect(labels).toEqual(['marca', 'modelo', 'anio'])
    for (const id of labels) expect(f).toContain(`id="${id}"`)
    expect(tags(f, 'input')).toEqual([])
    expect(tags(f, 'button').map((b) => attr(b, 'type'))).toEqual(['submit'])
    expect(text(between(f, '<button', '</button>'))).toBe('Ver piezas')
  })

  it('/?busqueda=vacia es la portada de siempre: el aviso ya no existe', async () => {
    const cuerpo = (html: string) => html.slice(html.indexOf('<body'))
    const { res, html } = await get('/?busqueda=vacia')
    expect(res.status).toBe(200)
    expect(cuerpo(html)).toBe(cuerpo((await get('/')).html))
    expect(html).not.toMatch(/role="alert"|aria-invalid/)
  })
})

describe('"Lo que más se pide" (CA4)', () => {
  it('los vendidos primero y los destacados después, hasta 6, con sus datos y su ficha', async () => {
    const { html } = await get('/')
    const filas = tarjetas(html)
    expect(filas).toHaveLength(6)
    const slugs = filas.map((r) => r.match(/href="\/producto\/([a-z0-9-]+)"/)?.[1] ?? '')
    const resto = NEGOCIO.destacados.filter((s) => s !== 'bujia-d8ea' && s !== 'balatas-delanteras-ft150')
    expect(slugs).toEqual(['bujia-d8ea', 'balatas-delanteras-ft150', ...resto].slice(0, 6))
    for (const [i, slug] of slugs.entries()) {
      const p = demoProduct(slug)
      const t = text(filas[i] ?? '')
      for (const s of [p.name, p.partNumber, formatMxn(p.priceCents), p.universal ? 'Universal' : 'Le queda a']) expect(t, slug).toContain(s)
      expect(filas[i]).toMatch(/<h3\b/)
      expect(tags(filas[i] ?? '', 'a')).toHaveLength(1)
      expect(t).toContain('Ver pieza')
    }
  })

  it('sin productos que mostrar, la sección no aparece', async () => {
    vi.spyOn(NEGOCIO, 'destacados', 'get').mockReturnValue([])
    // En producción los datos de prueba no se ven y no hay ventas de la pieza real.
    const { html } = await get('/', PROD)
    expect(tarjetas(html)).toHaveLength(0)
    expect(text(html)).not.toContain('Lo que más se pide')
    expect(text(html)).not.toContain('Precios de ejemplo')
  })

  it('un destacado real sí aparece en producción', async () => {
    vi.spyOn(NEGOCIO, 'destacados', 'get').mockReturnValue(['balatas-delanteras-ft150', EXTRA.real.slug])
    const { html } = await get('/', PROD)
    expect(tarjetas(html)).toHaveLength(1)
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
    expect(hrefs(menu(html)).slice(-2)).toEqual(['/catalogo', '/#taller'])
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
      expect(text(footer((await get(path, vars)).html)), path).toMatch(/[Dd]irección y teléfono (de prueba|inventados)/)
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
    expect(text(html)).not.toMatch(/ de prueba|inventados|Servicios de ejemplo/)
  })

  it('las fotos de muestra son las 8 de los tipos, rotuladas, y las dos siluetas; también en producción', async () => {
    const { html } = await get('/', PROD)
    const muestra = tags(html, 'img').filter((t) => attr(t, 'data-origen') === 'muestra').map((t) => attr(t, 'src'))
    expect(muestra).toEqual(['/img/cielo/salto.webp', '/img/cielo/cerro.webp', ...NEGOCIO.tipos.map((t) => `/img/tipos/${t.slug}.webp`)])
    expect(text(html).match(/Fotos? de muestra/g)).toEqual(['Fotos de muestra'])
  })
})
