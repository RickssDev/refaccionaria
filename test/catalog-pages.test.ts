import { beforeAll, describe, expect, it } from 'vitest'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import {
  EXTRA,
  PROD,
  WA_GENERIC,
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

beforeAll(loadCatalogFixture)

const SIN_PIEZAS = 'Aún no tenemos piezas registradas para esta moto'
const activeDemo = catalogoDemo.products.filter((p) => p.active)
const VISIBLE = activeDemo.length + 2

/** Tarjetas de todas las páginas de una ruta del catálogo. */
async function allTarjetas(path: string) {
  const out: string[] = []
  for (let page = 1; page < 10; page++) {
    const sep = path.includes('?') ? '&' : '?'
    const { res, html } = await get(page === 1 ? path : `${path}${sep}pagina=${page}`)
    if (res.status === 404) break
    expect(res.status).toBe(200)
    out.push(...tarjetas(html))
  }
  return out
}

/** El panel de "Tu moto" y tipos llega abierto (se usa sin JavaScript). */
const filtroAbierto = (html: string) => {
  const d = html.match(/<details[^>]*\sid="tu-moto"[^>]*>/)?.[0]
  if (d === undefined) throw new Error('sin filtro')
  return /\sopen(?=[\s>=])/.test(d)
}

const slugOf = (tarjeta: string) => tarjeta.match(/href="\/producto\/([a-z0-9-]+)"/)?.[1]

describe('catálogo (CA1, CA6, CA7)', () => {
  it('responde HTML con un solo h1 y 24 tarjetas en la primera página', async () => {
    const { res, html } = await get('/catalogo')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/text\/html/)
    expect(h1s(html)).toEqual(['Catálogo de refacciones'])
    expect(tarjetas(html)).toHaveLength(24)
  })

  it('la barra lleva a la cuenta y a WhatsApp, y el menú a todo el catálogo (004 CA9, 006 CA1)', async () => {
    const { html } = await get('/catalogo')
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'))
    const menu = header.match(/<details[\s\S]*?<\/details>/)?.[0] ?? ''
    const links = (s: string) => tags(s, 'a').map((a) => attr(a, 'href'))
    expect(links(menu)).toContain('/catalogo')
    expect(links(header.replace(menu, '')).slice(-2)).toEqual([waLink(WA_GENERIC), '/login'])
  })

  it('todas las páginas juntas: cada producto activo una vez, disponibles primero y agotados al final con su etiqueta', async () => {
    const all = await allTarjetas('/catalogo')
    expect(all).toHaveLength(VISIBLE)
    expect(new Set(all.map(slugOf)).size).toBe(VISIBLE)
    const firstOut = all.findIndex((r) => r.includes('tarjeta agotada'))
    expect(firstOut).toBeGreaterThan(0)
    for (const r of all.slice(firstOut)) {
      expect(r).toContain('tarjeta agotada')
      expect(text(r)).toContain('Agotado')
    }
    for (const r of all.slice(0, firstOut)) expect(text(r)).not.toContain('Agotado')
  })

  it('cada tarjeta: imagen con alt y medidas, enlace a la ficha, nº de parte, compatibilidad y precio', async () => {
    const all = await allTarjetas('/catalogo')
    const vistos = { propia: 0, generica: 0 }
    for (const r of all) {
      const img = tags(r, 'img')[0] ?? ''
      // La imagen propia se describe; el dibujo del tipo se repite entre piezas y no dice nada nuevo (/review R12).
      const generica = attr(img, 'src')?.startsWith('/img/categorias/') === true
      vistos[generica ? 'generica' : 'propia'] += 1
      expect(img, r).toMatch(generica ? /\salt=""/ : /\salt="[^"]{5,}"/)
      expect(attr(img, 'width'), r).toMatch(/^\d+$/)
      expect(attr(img, 'height'), r).toMatch(/^\d+$/)
      expect(attr(img, 'src'), r).toMatch(/^\/img\/(productos|categorias)\/[a-z0-9-]+\.svg$/)
      expect(slugOf(r), r).toBeTruthy()
      expect(text(r), r).toMatch(/\$\d{1,3}(,\d{3})*\.\d{2}/)
      expect(text(r), r).toMatch(/Le queda a |Universal: revisa la medida/)
    }
    expect(Math.min(vistos.propia, vistos.generica)).toBeGreaterThan(0)
  })

  // 006 CA5: toda la tarjeta es un enlace. WCAG 2.5.3 (/review 003 R1): se llama como se ve, sin otro
  // nombre encima; así tampoco se pierden el precio ni "Agotado" con un lector de pantalla.
  it('la tarjeta es un solo enlace que empieza por el nombre de la pieza y dice todo lo que se ve', async () => {
    const cards = await allTarjetas('/catalogo')
    expect(cards.length).toBeGreaterThan(24)
    for (const r of cards) {
      const links = tags(r, 'a')
      expect(links, r).toHaveLength(1)
      expect(links[0], r).not.toMatch(/aria-|title=/)
      const name = text(r.match(/<h2\b[^>]*>[\s\S]*?<\/h2>/)?.[0] ?? '')
      expect(name, r).toBeTruthy()
      const said = text(r.match(/<a\b[^>]*>[\s\S]*<\/a>/)?.[0] ?? '')
      expect(said.startsWith(name), r).toBe(true)
      expect(said, r).toMatch(/(Le queda a |Universal: revisa la medida).*\$[\d,]+\.\d{2} Ver pieza$/)
      expect(said.includes('Agotado'), r).toBe(r.includes('tarjeta agotada'))
    }
  })

  it('los tipos de pieza van al lado con su conteo y su dirección', async () => {
    const { html } = await get('/catalogo')
    const nav = html.match(/<nav class="lista-tipos"[\s\S]*?<\/nav>/)?.[0] ?? ''
    const items = [...nav.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map((m) => [attr(m[0], 'href'), text(m[0])])
    const extra: Record<string, number> = { balatas: 2 }
    const count = (slug: string) => activeDemo.filter((p) => p.category === slug).length + (extra[slug] ?? 0)
    expect(items).toEqual(catalogoDemo.categories.map((c) => [`/catalogo/${c.slug}`, `${c.name} ${count(c.slug)}`]))
  })

  it('las páginas rediseñadas no cargan la hoja temporal (006)', async () => {
    for (const [path, propia] of [['/catalogo', true], ['/catalogo/llantas', true], ['/buscar?q=balatas', true], ['/buscar?q=valero', true], ['/producto/balatas-delanteras-ft150', true], ['/no-existe', false]] as const) {
      const hojas = tags((await get(path)).html, 'link').filter((l) => attr(l, 'rel') === 'stylesheet').map((l) => attr(l, 'href'))
      expect(hojas, path).toEqual(['/styles/tokens.css', '/styles/base.css', ...(propia ? ['/styles/catalogo.css'] : [])])
    }
  })

  it('la tarjeta muestra los datos exactos de la pieza', async () => {
    const all = await allTarjetas('/catalogo')
    const bd = text(all.find((r) => slugOf(r) === 'balatas-delanteras-ft150') ?? '')
    expect(bd).toContain('Balatas delanteras')
    expect(bd).toContain('BD-FT150')
    expect(bd).toContain('Le queda a Italika FT150 2019–2024')
    expect(bd).toContain('$185.00')
  })

  it('universal y sin imagen propia: etiqueta "Universal" y dibujo de su categoría (CA6)', async () => {
    const all = await allTarjetas('/catalogo')
    const llanta = all.find((r) => slugOf(r) === 'llanta-trasera-130-70-17') ?? ''
    expect(text(llanta)).toContain('Universal: revisa la medida')
    expect(text(llanta)).toContain('$1,234.50')
    expect(attr(tags(llanta, 'img')[0] ?? '', 'src')).toBe('/img/categorias/llantas.svg')
  })

  it('nunca muestra existencias ni costos (CA1)', async () => {
    const all = (await allTarjetas('/catalogo')).join('\n')
    expect(text(all)).not.toMatch(/existencia|disponibles: \d|quedan \d/i)
    expect(all).not.toContain('$777.77')
  })

  it('pagina con enlaces de anterior y siguiente', async () => {
    const { html } = await get('/catalogo')
    expect(tags(html, 'a').some((a) => attr(a, 'href') === '/catalogo?pagina=2')).toBe(true)
  })

  it('rotula los datos de prueba fuera de producción y no en producción (CA10, /analyze M8)', async () => {
    expect(text((await get('/catalogo')).html)).toContain('Datos de prueba')
    expect(text((await get('/catalogo', PROD)).html)).not.toContain('Datos de prueba')
  })

  it('no necesita JavaScript ni carga recursos de otro origen (P17)', async () => {
    const { html } = await get('/catalogo?marca=italika&modelo=ft150&anio=2020')
    for (const s of tags(html, 'script')) {
      const src = attr(s, 'src')
      if (src !== null) expect(src).toMatch(/^\/js\//)
      else expect(attr(s, 'type')).toBe('application/ld+json')
    }
    const loaded = [
      ...tags(html, 'img').map((t) => attr(t, 'src')),
      ...tags(html, 'script').map((t) => attr(t, 'src')),
      ...tags(html, 'link').map((t) => attr(t, 'href')),
      ...[...html.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1] ?? ''),
    ].filter((v): v is string => v !== null)
    for (const url of loaded) expect(url, url).toMatch(/^\/(?!\/)/)
  })
})

describe('filtro por moto (CA2)', () => {
  it('con la moto completa: encabezado, quitar filtro y solo lo que le queda', async () => {
    const { res, html } = await get('/catalogo?marca=italika&modelo=ft150&anio=2020')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Para tu Italika FT150 2020'])
    const quitar = html.match(/<a\b[^>]*>\s*Quitar filtro\s*<\/a>/)?.[0] ?? ''
    expect(attr(quitar, 'href')).toBe('/catalogo')
    const slugs = tarjetas(html).map(slugOf)
    expect(slugs).toContain('balatas-delanteras-ft150')
    expect(slugs).not.toContain('filtro-aire-cgl125')
    expect(text(html)).toContain('Le queda a tu Italika FT150 2020')
    expect(filtroAbierto(html)).toBe(false)
  })

  // /review R5 (decisión del usuario): sin piezas específicas, el aviso y debajo los universales.
  it('moto sin piezas específicas: el aviso, WhatsApp y los universales (CA2)', async () => {
    const { res, html } = await get('/catalogo?marca=bajaj&modelo=pulsar-ns200&anio=2020')
    expect(res.status).toBe(200)
    expect(text(html)).toContain(SIN_PIEZAS)
    expect(tags(html, 'a').map((a) => attr(a, 'href'))).toContain(waLink(WA_GENERIC))
    const rows = tarjetas(html)
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) expect(text(r), r).toContain('Universal: revisa la medida')
    expect(rows.map(slugOf)).toContain('llanta-trasera-130-70-17')
  })

  it('año fuera del rango del modelo → 200 con el aviso y sin piezas específicas', async () => {
    const { res, html } = await get('/catalogo?marca=italika&modelo=ft150&anio=1990')
    expect(res.status).toBe(200)
    expect(text(html)).toContain(SIN_PIEZAS)
    expect(tarjetas(html).map(slugOf)).not.toContain('balatas-delanteras-ft150')
  })

  // /review R6: sin JavaScript, cambiar solo la marca reenvía el modelo de la anterior.
  it('modelo de otra marca: se muestra el paso de la marca, sin moto inexistente (CA2)', async () => {
    const { res, html } = await get('/catalogo?marca=honda&modelo=ft150&anio=2020')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Catálogo de refacciones'])
    expect(text(html)).not.toContain('Para tu Honda')
    const honda = catalogoDemo.brands.find((b) => b.slug === 'honda')
    expect(options(html, 'modelo').sort()).toEqual(honda?.models.map((m) => m.slug).sort())
    expect(options(html, 'anio')).toEqual([])
    expect(tags(html, 'option').filter((o) => /\sselected/.test(o)).map((o) => attr(o, 'value'))).toEqual(['honda'])
  })

  it('marca o modelo inexistentes → 404 propia', async () => {
    for (const path of ['/catalogo?marca=no-existe', '/catalogo?marca=italika&modelo=no-existe', '/catalogo?marca=no-existe&modelo=ft150&anio=2020']) {
      const { res, html } = await get(path)
      expect(res.status, path).toBe(404)
      expect(res.headers.get('Content-Type'), path).toMatch(/text\/html/)
      expect(h1s(html), path).toHaveLength(1)
    }
  })

  it('formulario GET con los tres campos y sin marca no ofrece modelos (dos pasos sin JavaScript)', async () => {
    const { html } = await get('/catalogo')
    const form = tags(html, 'form').find((f) => attr(f, 'role') === 'search' && attr(f, 'action') === '/catalogo')
    expect(form).toBeDefined()
    expect(attr(form ?? '', 'method') ?? 'get').toMatch(/get/i)
    expect(options(html, 'marca').sort()).toEqual(catalogoDemo.brands.map((b) => b.slug).sort())
    expect(options(html, 'modelo')).toEqual([])
    expect(options(html, 'anio')).toEqual([])
  })

  // /analyze A13: paso intermedio con el listado completo y la hoja en el siguiente campo.
  it('solo con la marca: modelos de esa marca y el listado completo', async () => {
    const { res, html } = await get('/catalogo?marca=italika')
    expect(res.status).toBe(200)
    const italika = catalogoDemo.brands.find((b) => b.slug === 'italika')
    expect(options(html, 'modelo').sort()).toEqual(italika?.models.map((m) => m.slug).sort())
    expect(options(html, 'anio')).toEqual([])
    expect(tarjetas(html)).toHaveLength(24)
    expect(h1s(html)).toEqual(['Catálogo de refacciones'])
    expect(filtroAbierto(html)).toBe(true)
  })

  it('modelo y año dicen qué elegir primero (/review R14)', async () => {
    const primera = (html: string, name: string) => text(html.match(new RegExp(`<select[^>]*name="${name}"[^>]*>([\\s\\S]*?)</option>`))?.[1] ?? '')
    const vacio = (await get('/catalogo')).html
    expect([primera(vacio, 'modelo'), primera(vacio, 'anio')]).toEqual(['Primero la marca', 'Primero el modelo'])
    const conMarca = (await get('/catalogo?marca=italika')).html
    expect([primera(conMarca, 'modelo'), primera(conMarca, 'anio')]).toEqual(['Elige', 'Primero el modelo'])
  })

  it('cada menú de la página tiene un nombre distinto (/review R13)', async () => {
    for (const path of ['/catalogo', '/buscar?q=balatas']) {
      const { html } = await get(path)
      const nombres = tags(html, 'nav').map((n) => attr(n, 'aria-label') ?? text(html.match(new RegExp(`id="${attr(n, 'aria-labelledby') ?? ''}"[^>]*>([^<]*)`))?.[1] ?? ''))
      expect(nombres.length, path).toBeGreaterThan(3)
      expect(nombres, path).not.toContain('')
      expect(new Set(nombres).size, `${path}: ${nombres.join(', ')}`).toBe(nombres.length)
    }
  })

  it('el filtro se abre solo cuando falta terminar la moto', async () => {
    for (const [path, abierto] of [['/catalogo', false], ['/catalogo/llantas', false], ['/catalogo/marca/italika', false], ['/catalogo?marca=italika', true], ['/catalogo?marca=italika&modelo=ft150', true], ['/catalogo?marca=honda&modelo=ft150&anio=2020', true]] as const) {
      expect(filtroAbierto((await get(path)).html), path).toBe(abierto)
    }
  })

  it('con marca y modelo: solo los años de ese modelo', async () => {
    const { html } = await get('/catalogo?marca=italika&modelo=ft150')
    const ft150 = catalogoDemo.brands.find((b) => b.slug === 'italika')?.models.find((m) => m.slug === 'ft150')
    if (!ft150) throw new Error('sin FT150')
    const years = Array.from({ length: ft150.yearTo - ft150.yearFrom + 1 }, (_, i) => String(ft150.yearTo - i))
    expect(options(html, 'anio')).toEqual(years)
    expect(tarjetas(html)).toHaveLength(24)
  })

  it('la dirección del filtro se puede compartir: los valores elegidos quedan seleccionados', async () => {
    const { html } = await get('/catalogo?marca=italika&modelo=ft150&anio=2020')
    expect(tags(html, 'option').filter((o) => /\sselected/.test(o)).map((o) => attr(o, 'value'))).toEqual(['italika', 'ft150', '2020'])
  })
})

describe('categoría y marca (CA4)', () => {
  it('categoría con su título y solo sus productos', async () => {
    const { res, html } = await get('/catalogo/llantas')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Llantas para moto'])
    const expected = activeDemo.filter((p) => p.category === 'llantas').map((p) => p.slug).sort()
    expect(tarjetas(html).map(slugOf).sort()).toEqual(expected)
  })

  it('marca con su título', async () => {
    const { res, html } = await get('/catalogo/marca/italika')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Refacciones para Italika'])
    expect(tarjetas(html).length).toBeGreaterThan(0)
  })

  it('categoría o marca inexistentes → 404 propia en HTML', async () => {
    for (const path of ['/catalogo/no-existe', '/catalogo/marca/no-existe']) {
      const { res, html } = await get(path)
      expect(res.status, path).toBe(404)
      expect(res.headers.get('Content-Type'), path).toMatch(/text\/html/)
      expect(text(html), path).toContain('Ver el catálogo')
    }
  })
})

describe('ficha de producto (CA5, CA6, CA7)', () => {
  it('muestra todos los datos de la pieza y sus motos', async () => {
    const { res, html } = await get('/producto/balatas-delanteras-ft150')
    expect(res.status).toBe(200)
    const p = demoProduct('balatas-delanteras-ft150')
    expect(h1s(html)).toEqual(['Balatas delanteras'])
    const t = text(html)
    for (const s of ['BD-FT150', p.partBrand ?? '', 'Balatas', '$185.00', 'Disponible', 'Motos en las que entra', 'Italika FT150', '2019–2024', 'Datos de la pieza', 'Descripción', 'Te confirmamos que le queda antes de que pagues.']) {
      expect(t, s).toContain(s)
    }
    expect(t).toContain(p.description ?? '')
    // /review R9: acotado a su lugar; "Balatas", "Italika FT150" y los años salen también en el nombre,
    // las migas y la etiqueta "Le queda a".
    const dl = html.match(/<dl\b[\s\S]*?<\/dl>/)?.[0] ?? ''
    const datos = [...dl.matchAll(/<dt>([^<]*)<\/dt>\s*<dd[^>]*>([^<]*)<\/dd>/g)].map((m) => [m[1], m[2]])
    expect(datos).toEqual([['Nº de parte', 'BD-FT150'], ['Marca', p.partBrand], ['Tipo', 'Balatas']])
    expect(t).toContain('Le queda a Italika FT150 2019–2024 y 2 más')
    const motos = html.match(/<ul class="motos">([\s\S]*?)<\/ul>/)?.[1] ?? ''
    const items = [...motos.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1] ?? ''))
    expect(items).toEqual(['Italika FT150 2019–2024', 'Italika FT125 2018–2023', 'Vento Workman 150 2020–2024'])
    const img = tags(html, 'img').find((i) => attr(i, 'src')?.startsWith('/img/'))
    expect(attr(img ?? '', 'alt')).toBe(p.imageAlt)
    expect(attr(img ?? '', 'width')).toMatch(/^\d+$/)
    expect(attr(img ?? '', 'height')).toMatch(/^\d+$/)
  })

  // /review R4: solo los productos de prueba tienen tarjeta propia (las dibuja el build con --demo).
  it('un producto de prueba comparte su tarjeta; uno real, la del catálogo (CA8)', async () => {
    const demo = await get('/producto/balatas-delanteras-ft150')
    expect(meta(demo.html, 'og:image')).toMatch(/\/og\/productos\/balatas-delanteras-ft150\.png$/)
    const real = await get(`/producto/${EXTRA.real.slug}`)
    expect(meta(real.html, 'og:image')).toMatch(/\/og\/catalogo\.png$/)
  })

  it('enlace a WhatsApp con el mensaje del producto', async () => {
    const { html } = await get('/producto/balatas-delanteras-ft150')
    const links = tags(html, 'a').map((a) => attr(a, 'href'))
    expect(links).toContain(waLink('Hola, me interesa Balatas delanteras (BD-FT150)'))
  })

  it('agotado y universal sin imagen propia', async () => {
    const agotado = text((await get('/producto/kit-arrastre-ft150')).html)
    expect(agotado).toContain('Agotado')
    expect(agotado).not.toContain('Disponible')
    expect(agotado).toContain('Pregúntanos cuándo vuelve a llegar.')
    expect(agotado).not.toContain('antes de que pagues')
    const { html } = await get('/producto/llanta-trasera-130-70-17')
    expect(text(html)).toContain('Universal')
    expect(text(html)).toContain('$1,234.50')
    const img = tags(html, 'img').find((i) => attr(i, 'src')?.startsWith('/img/'))
    expect(attr(img ?? '', 'src')).toBe('/img/categorias/llantas.svg')
    expect(attr(img ?? '', 'alt')).toBeTruthy()
  })

  it('inexistente o inactivo → 404 propia', async () => {
    for (const slug of ['no-existe', EXTRA.inactive.slug]) {
      const { res, html } = await get(`/producto/${slug}`)
      expect(res.status, slug).toBe(404)
      expect(text(html), slug).toContain('Ver el catálogo')
    }
  })
})
