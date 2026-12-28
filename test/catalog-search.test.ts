import { beforeAll, describe, expect, it } from 'vitest'
import {
  SEARCH_ORDER,
  TWO_RANGES,
  WA_GENERIC,
  addSearchOrderFixture,
  addTwoRangesFixture,
  attr,
  get,
  h1s,
  loadCatalogFixture,
  renglones,
  tags,
  text,
  waLink,
} from './helpers/catalog-fixture'

beforeAll(loadCatalogFixture)

const partOf = (r: string) => r.match(/class="parte[^"]*">([^<]+)</)?.[1]

describe('búsqueda por texto (CA3)', () => {
  it('"bd ft150" encuentra BD-FT150 antes que KBDT-FT150', async () => {
    const { res, html } = await get('/buscar?q=bd+ft150')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Resultados para «bd ft150»'])
    const parts = renglones(html).map(partOf)
    expect(parts[0]).toBe('BD-FT150')
    expect(parts.indexOf('KBDT-FT150')).toBeGreaterThan(0)
  })

  it('"balero" encuentra "Baleró"', async () => {
    const { html } = await get('/buscar?q=balero')
    expect(text(html)).toContain('Baleró de rueda 6204-2RS')
  })

  it('el campo conserva el texto buscado', async () => {
    const { html } = await get('/buscar?q=bd+ft150')
    const inputs = tags(html, 'input').filter((i) => attr(i, 'name') === 'q')
    expect(inputs.map((i) => attr(i, 'value'))).toEqual(['bd ft150'])
  })

  it('sin resultados: "No encontramos «valero»", elegir moto y WhatsApp', async () => {
    const { res, html } = await get('/buscar?q=valero')
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['No encontramos «valero»'])
    expect(renglones(html)).toHaveLength(0)
    expect(text(html)).toContain('Elige tu moto')
    expect(tags(html, 'a').map((a) => attr(a, 'href'))).toContain(waLink(WA_GENERIC))
  })

  it.each(['', '%20%20%20', '+'])('búsqueda vacía o solo con espacios (q=%s) → al catálogo completo', async (q) => {
    const { res } = await get(`/buscar?q=${q}`)
    expect(res.status).toBe(302)
    expect(res.headers.get('Location')).toBe('/catalogo')
  })

  it('sin parámetro q → al catálogo', async () => {
    const { res } = await get('/buscar')
    expect(res.status).toBe(302)
    expect(res.headers.get('Location')).toBe('/catalogo')
  })

  // /analyze A17, 006 TM3: `origen` y `busqueda` ya no existen; ningún valor cambia el destino.
  it.each(['portada', 'vacia', 'https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)'])('origen y busqueda "%s" → al catálogo', async (valor) => {
    const v = encodeURIComponent(valor)
    for (const qs of [`q=&origen=${v}`, `q=%20&busqueda=${v}`, `origen=${v}&busqueda=${v}`]) {
      const { res } = await get(`/buscar?${qs}`)
      expect(res.status, qs).toBe(302)
      expect(res.headers.get('Location'), qs).toBe('/catalogo')
    }
  })
})

// Specs 002 y 006: `/buscar` con texto, moto o ambos (tabla del plan 006, CA2; TM2, TM3).
describe('búsqueda con moto (002 CA3, 006 CA2)', () => {
  const FT150 = 'marca=italika&modelo=ft150&anio=2020'
  const slugs = (html: string) => renglones(html).map((r) => r.match(/href="\/producto\/([a-z0-9-]+)"/)?.[1])
  const hrefs = (html: string) => tags(html, 'a').map((a) => attr(a, 'href'))
  /** Valor de cada campo del buscador de la barra. */
  const again = (html: string) => {
    const f = html.slice(html.indexOf('<header'), html.indexOf('</header>')).match(/<form\b[^>]*action="\/buscar"[\s\S]*?<\/form>/)?.[0] ?? ''
    return Object.fromEntries(tags(f, 'input').map((i) => [attr(i, 'name'), attr(i, 'value')]))
  }

  it.each([
    // El campo de la barra vacío: el catálogo completo, aunque la página lleve una moto (006 CA2).
    [`q=&${FT150}`, '/catalogo'],
    [`q=%20%20&${FT150}`, '/catalogo'],
    ['q=+&marca=italika&modelo=&anio=', '/catalogo'],
    ['q=&marca=italika&modelo=ft150&anio=', '/catalogo'],
    ['q=&marca=honda&modelo=ft150&anio=2020', '/catalogo'],
    ['marca=&modelo=&anio=&q=+', '/catalogo'],
    // Una dirección con moto y sin campo de texto sigue llevando a esa moto.
    [FT150, `/catalogo?${FT150}`],
    ['marca=italika&modelo=ft150', '/catalogo?marca=italika&modelo=ft150'],
    ['marca=italika', '/catalogo?marca=italika'],
  ])('sin texto (%s) → %s', async (qs, to) => {
    const { res } = await get(`/buscar?${qs}`)
    expect(res.status).toBe(302)
    expect(res.headers.get('Location')).toBe(to)
  })

  it('texto y moto: solo lo que coincide y le queda, incluidos los universales', async () => {
    const { res, html } = await get(`/buscar?q=balatas&${FT150}`)
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Resultados para «balatas»'])
    expect(text(html)).toContain('Para tu Italika FT150 2020')
    expect(slugs(html).sort()).toEqual(['balatas-delanteras-ft150', 'juego-balatas-ft150'])
    expect(html).toMatch(/<meta name="robots" content="noindex">/)
    const link = [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].find((m) => text(m[0]) === 'Ver para todas las motos')?.[0] ?? ''
    expect(attr(link, 'href')).toBe('/buscar?q=balatas')
    const universal = await get(`/buscar?q=balero&${FT150}`)
    expect(slugs(universal.html)).toEqual(expect.arrayContaining(['balero-rueda-6204', 'balero-direccion-ft150']))
    expect(slugs(universal.html)).not.toContain('balero-rueda-trasera-boxer')
  })

  it('un año fuera del que le queda a la pieza la deja fuera', async () => {
    const { html } = await get('/buscar?q=balatas&marca=italika&modelo=ft150&anio=2016')
    expect(h1s(html)).toEqual(['No encontramos «balatas» para tu Italika FT150 2016'])
    expect(hrefs(html)).toContain('/buscar?q=balatas')
    expect(text(html)).toContain('Ver para todas las motos')
  })

  it.each([
    ['solo la marca', 'marca=italika', '/catalogo?marca=italika#tu-moto'],
    ['marca y modelo', 'marca=italika&modelo=ft150', '/catalogo?marca=italika&modelo=ft150#tu-moto'],
    ['modelo de otra marca', 'marca=honda&modelo=ft150&anio=2020', '/catalogo?marca=honda#tu-moto'],
    ['año fuera del rango del modelo', 'marca=italika&modelo=ft150&anio=1990', '/catalogo?marca=italika&modelo=ft150#tu-moto'],
  ])('moto a medias (%s): resultados del texto con aviso', async (_caso, moto, link) => {
    const { res, html } = await get(`/buscar?q=balatas&${moto}`)
    expect(res.status).toBe(200)
    expect(text(html)).toContain('Mostramos piezas de todas las motos')
    expect(slugs(html)).toEqual(slugs((await get('/buscar?q=balatas')).html))
    expect(hrefs(html)).toContain(link)
    expect(text(html)).not.toMatch(/Para tu /)
  })

  it.each(['marca=no-existe', 'marca=italika&modelo=no-existe&anio=2020', 'modelo=ft150', 'marca=italika&anio=2020', 'anio=2020', 'marca=italika&modelo=ft150&anio=abcd'])(
    'moto imposible (%s) → 404 propia, con texto, con el campo vacío y sin él',
    async (moto) => {
      expect((await get(`/buscar?q=balatas&${moto}`)).res.status).toBe(404)
      expect((await get(`/buscar?q=&${moto}`)).res.status).toBe(404)
      expect((await get(`/buscar?${moto}`)).res.status).toBe(404)
    },
  )

  it('el buscador de la barra conserva el texto y la moto completa, y sin moto no la inventa', async () => {
    const moto = { marca: 'italika', modelo: 'ft150', anio: '2020' }
    expect(again((await get(`/buscar?q=balatas&${FT150}`)).html)).toEqual({ q: 'balatas', ...moto })
    expect(again((await get(`/buscar?q=zzz&${FT150}`)).html)).toEqual({ q: 'zzz', ...moto })
    expect(again((await get('/buscar?q=balatas')).html)).toEqual({ q: 'balatas' })
    expect(again((await get('/buscar?q=balatas&marca=italika')).html)).toEqual({ q: 'balatas' })
  })

  it('cada parámetro con comillas o comodines es dato: 404 o sin resultados, nunca otro listado', async () => {
    for (const qs of ["marca=italika'--&modelo=ft150&anio=2020", 'marca=%25&modelo=%25&anio=2020', "marca=italika&modelo=ft150&anio=2020'"]) {
      expect((await get(`/buscar?q=balatas&${qs}`)).res.status, qs).toBe(404)
    }
    for (const q of ['%25', '_', "' OR 1=1 --", '%25%25%25']) {
      const { res, html } = await get(`/buscar?q=${encodeURIComponent(decodeURIComponent(q))}&${FT150}`)
      expect(res.status, q).toBe(200)
      expect(renglones(html), q).toHaveLength(0)
    }
  })
})

// /review R7: al final, porque añade piezas a la base de este archivo.
describe('orden de los resultados (CA3)', () => {
  beforeAll(addSearchOrderFixture)

  it('"bd ft150": la exacta, después la de prefijo y después la que lo contiene', async () => {
    const parts = renglones((await get('/buscar?q=bd+ft150')).html).map(partOf)
    expect(parts[0]).toBe('BD-FT150')
    expect(parts[1]).toBe(SEARCH_ORDER.prefix.part)
    expect(parts.indexOf(SEARCH_ORDER.contains.part)).toBeGreaterThan(1)
  })
})

describe('paginación con moto (002 CA3)', () => {
  it('conserva el texto y la moto en cada página', async () => {
    const { env } = await import('cloudflare:test')
    await env.DB.batch(
      Array.from({ length: 30 }, (_, i) =>
        env.DB.prepare(
          `INSERT INTO products (id, slug, name, name_key, part_number, part_key, category_id, price_cents, is_universal, active, is_demo, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, (SELECT id FROM categories WHERE slug = 'aceites'), 1000, 1, 1, 1, '2026-12-15', '2026-12-15')`,
        ).bind(`pag-${i}`, `pag-${i}`, `Paginada ${i}`, `PAGINADA${i}`, `PG-${i}`, `PG${i}`),
      ),
    )
    const { html } = await get('/buscar?q=paginada&marca=italika&modelo=ft150&anio=2020')
    const next = tags(html, 'a').map((a) => attr(a, 'href')).find((h) => h?.includes('pagina=2')) ?? ''
    const url = new URL(next, 'https://x.test')
    expect(Object.fromEntries(url.searchParams)).toEqual({ q: 'paginada', marca: 'italika', modelo: 'ft150', anio: '2020', pagina: '2' })
    const second = await get(next)
    expect(second.res.status).toBe(200)
    expect(renglones(second.html).length).toBeGreaterThan(0)
    expect(text(second.html)).toContain('Para tu Italika FT150 2020')
  })
})

describe('sello de una pieza con dos rangos del mismo modelo (/review 002 R1)', () => {
  beforeAll(addTwoRangesFixture)

  it.each([
    ['/buscar', 'q=manubrio&', '2020', '2019–2024'],
    ['/buscar', 'q=manubrio&', '2016', '2015–2017'],
    ['/catalogo', '', '2020', '2019–2024'],
    ['/catalogo', '', '2016', '2015–2017'],
  ])('%s con %sla moto de %s dice el rango que la incluye', async (path, q, anio, rango) => {
    const { html } = await get(`${path}?${q}marca=italika&modelo=ft150&anio=${anio}`)
    const own = renglones(html).filter((r) => r.includes(TWO_RANGES.slug))
    expect(own).toHaveLength(1)
    expect(text(own[0] ?? '')).toContain(`Le queda a Italika FT150 ${rango} y 1 más`)
  })
})
