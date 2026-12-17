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
  options,
  renglones,
  tags,
  text,
  waLink,
} from './helpers/catalog-fixture'

beforeAll(loadCatalogFixture)

const SIN_PIEZAS = 'Aún no tenemos piezas registradas para esta moto'
const activeDemo = catalogoDemo.products.filter((p) => p.active)
const VISIBLE = activeDemo.length + 2

/** Renglones de todas las páginas de una ruta del catálogo. */
async function allRenglones(path: string) {
  const out: string[] = []
  for (let page = 1; page < 10; page++) {
    const sep = path.includes('?') ? '&' : '?'
    const { res, html } = await get(page === 1 ? path : `${path}${sep}pagina=${page}`)
    if (res.status === 404) break
    expect(res.status).toBe(200)
    out.push(...renglones(html))
  }
  return out
}

const slugOf = (renglon: string) => renglon.match(/href="\/producto\/([a-z0-9-]+)"/)?.[1]

describe('catálogo (CA1, CA6, CA7)', () => {
  it('responde HTML con un solo h1 y 24 renglones en la primera página', async () => {
    const { res, html } = await get('/catalogo')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toMatch(/text\/html/)
    expect(h1s(html)).toEqual(['Catálogo de refacciones'])
    expect(renglones(html)).toHaveLength(24)
  })

  it('todas las páginas juntas: cada producto activo una vez, disponibles primero y agotados al final con su sello', async () => {
    const all = await allRenglones('/catalogo')
    expect(all).toHaveLength(VISIBLE)
    expect(new Set(all.map(slugOf)).size).toBe(VISIBLE)
    const firstOut = all.findIndex((r) => r.includes('renglon agotado'))
    expect(firstOut).toBeGreaterThan(0)
    for (const r of all.slice(firstOut)) {
      expect(r).toContain('renglon agotado')
      expect(text(r)).toContain('Agotado')
    }
    for (const r of all.slice(0, firstOut)) expect(text(r)).not.toContain('Agotado')
  })

  it('cada renglón: imagen con alt y medidas, nombre que enlaza a la ficha, nº de parte, compatibilidad y precio', async () => {
    const all = await allRenglones('/catalogo')
    for (const r of all) {
      const img = tags(r, 'img')[0] ?? ''
      expect(attr(img, 'alt'), r).toBeTruthy()
      expect(attr(img, 'width'), r).toMatch(/^\d+$/)
      expect(attr(img, 'height'), r).toMatch(/^\d+$/)
      expect(attr(img, 'src'), r).toMatch(/^\/img\/(productos|categorias)\/[a-z0-9-]+\.svg$/)
      expect(slugOf(r), r).toBeTruthy()
      expect(text(r), r).toMatch(/\$\d{1,3}(,\d{3})*\.\d{2}/)
      expect(text(r), r).toMatch(/Le queda a |Universal: revisa la medida/)
    }
  })

  it('el renglón muestra los datos exactos de la pieza', async () => {
    const all = await allRenglones('/catalogo')
    const bd = text(all.find((r) => slugOf(r) === 'balatas-delanteras-ft150') ?? '')
    expect(bd).toContain('Balatas delanteras')
    expect(bd).toContain('BD-FT150')
    expect(bd).toContain('Le queda a Italika FT150 2019–2024')
    expect(bd).toContain('$185.00')
  })

  it('universal y sin imagen propia: sello "Universal" y dibujo de su categoría (CA6)', async () => {
    const all = await allRenglones('/catalogo')
    const llanta = all.find((r) => slugOf(r) === 'llanta-trasera-130-70-17') ?? ''
    expect(text(llanta)).toContain('Universal: revisa la medida')
    expect(text(llanta)).toContain('$1,234.50')
    expect(attr(tags(llanta, 'img')[0] ?? '', 'src')).toBe('/img/categorias/llantas.svg')
  })

  it('nunca muestra existencias ni costos (CA1)', async () => {
    const all = (await allRenglones('/catalogo')).join('\n')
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
    const slugs = renglones(html).map(slugOf)
    expect(slugs).toContain('balatas-delanteras-ft150')
    expect(slugs).not.toContain('filtro-aire-cgl125')
    expect(text(html)).toContain('Le queda a tu Italika FT150 2020')
  })

  it('moto sin piezas registradas: el aviso y WhatsApp, sin renglones', async () => {
    const { res, html } = await get('/catalogo?marca=bajaj&modelo=pulsar-ns200&anio=2020')
    expect(res.status).toBe(200)
    expect(text(html)).toContain(SIN_PIEZAS)
    expect(renglones(html)).toHaveLength(0)
    expect(tags(html, 'a').map((a) => attr(a, 'href'))).toContain(waLink(WA_GENERIC))
  })

  it('combinación incoherente (modelo de otra marca o año fuera de rango) → 200 con el aviso', async () => {
    for (const path of ['/catalogo?marca=honda&modelo=ft150&anio=2020', '/catalogo?marca=italika&modelo=ft150&anio=1990']) {
      const { res, html } = await get(path)
      expect(res.status, path).toBe(200)
      expect(text(html), path).toContain(SIN_PIEZAS)
    }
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
    expect(renglones(html)).toHaveLength(24)
    expect(h1s(html)).toEqual(['Catálogo de refacciones'])
  })

  it('con marca y modelo: solo los años de ese modelo', async () => {
    const { html } = await get('/catalogo?marca=italika&modelo=ft150')
    const ft150 = catalogoDemo.brands.find((b) => b.slug === 'italika')?.models.find((m) => m.slug === 'ft150')
    if (!ft150) throw new Error('sin FT150')
    const years = Array.from({ length: ft150.yearTo - ft150.yearFrom + 1 }, (_, i) => String(ft150.yearTo - i))
    expect(options(html, 'anio')).toEqual(years)
    expect(renglones(html)).toHaveLength(24)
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
    expect(renglones(html).map(slugOf).sort()).toEqual(expected)
  })

  it('marca con su título', async () => {
    const { res, html } = await get('/catalogo/marca/italika')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Refacciones para Italika'])
    expect(renglones(html).length).toBeGreaterThan(0)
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
    for (const s of ['BD-FT150', p.partBrand ?? '', 'Balatas', '$185.00', 'Disponible', 'Motos en las que entra', 'Italika FT150', '2019–2024', 'Descripción']) {
      expect(t, s).toContain(s)
    }
    expect(t).toContain(p.description ?? '')
    const img = tags(html, 'img').find((i) => attr(i, 'src')?.startsWith('/img/'))
    expect(attr(img ?? '', 'alt')).toBe(p.imageAlt)
    expect(attr(img ?? '', 'width')).toMatch(/^\d+$/)
    expect(attr(img ?? '', 'height')).toMatch(/^\d+$/)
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
