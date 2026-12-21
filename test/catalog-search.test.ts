import { beforeAll, describe, expect, it } from 'vitest'
import {
  SEARCH_ORDER,
  WA_GENERIC,
  addSearchOrderFixture,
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
    const input = tags(html, 'input').find((i) => attr(i, 'name') === 'q')
    expect(attr(input ?? '', 'value')).toBe('bd ft150')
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

  it('búsqueda vacía desde la portada → de vuelta a la portada con su aviso (002 CA3)', async () => {
    const { res } = await get('/buscar?q=%20&origen=portada')
    expect(res.status).toBe(302)
    expect(res.headers.get('Location')).toBe('/?busqueda=vacia#buscar')
  })

  // /analyze A17: un origen ajeno nunca cambia el destino.
  it.each(['https://evil.com', '//evil.com', '/\\evil.com', 'javascript:alert(1)'])('origen ajeno (%s) → al catálogo', async (origen) => {
    const { res } = await get(`/buscar?q=&origen=${encodeURIComponent(origen)}`)
    expect(res.status).toBe(302)
    expect(res.headers.get('Location')).toBe('/catalogo')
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
