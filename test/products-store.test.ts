import { beforeAll, describe, expect, it } from 'vitest'
import { canonical, get, loadCatalogFixture, meta, tarjetas, text } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, pieceOf, piecePages, productsSite } from './helpers/products'

// Spec 007: lo que el panel sabe no sale en la tienda (CA12, TM3), y lo que cambia sí se ve en ella.

const PIEZA = { slug: 'pieza-con-costo', name: 'Balata con costo', part: 'COSTO-1', price: 99_900, cost: 87_654, stock: 7391, motos: [{ model: 'ft150', from: 2019, to: 2024 }] }
let site: ProductsSite
beforeAll(async () => {
  await loadCatalogFixture()
  await addPiece(PIEZA)
  site = await productsSite()
})

describe('la tienda no dice el costo ni cuántas hay (TM3)', () => {
  it.each(['/', '/catalogo', '/catalogo/balatas', '/catalogo?marca=italika&modelo=ft150&anio=2020', '/buscar?q=costo-1', `/producto/${PIEZA.slug}`, '/sitemap.xml'])('%s', async (path) => {
    const { res, html } = await get(path)
    expect(res.status).toBe(200)
    // Tampoco escrito de otra forma: 876.54, 87654 o 7,391.
    expect(html).not.toMatch(/876[.,]54|87[.,]?654|7[.,]?391/)
  })
  it('la pieza sí está ahí', async () => {
    expect(tarjetas((await get('/buscar?q=costo-1')).html)).toHaveLength(1)
    expect(text((await get(`/producto/${PIEZA.slug}`)).html)).toContain('$999.00')
    expect(text((await site.page(`/productos/${PIEZA.slug}`)).html)).toMatch(/\$876\.54.*7,391 piezas/)
  })
})

describe('el panel no se indexa', () => {
  it.each(['/productos', `/productos/${PIEZA.slug}`])('%s', async (path) => {
    const { res, html } = await site.page(path)
    expect(meta(html, 'robots')).toBe('noindex')
    expect(canonical(html)).toBeNull()
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    expect((await get('/sitemap.xml')).html).not.toContain('/productos')
  })
})

describe('lo que cambia el admin se ve en la siguiente visita', () => {
  it('el precio (CA5, CA6)', async () => {
    await addPiece({ slug: 'cambia-de-precio', name: 'Cambia de precio', price: 10_000 })
    await site.send('/productos/cambia-de-precio/precio', { precio: '123.45', version: '1' })
    expect(text((await get('/producto/cambia-de-precio')).html)).toContain('$123.45')
    expect(text((await get('/buscar?q=cambia+de+precio')).html)).toContain('$123.45')
  })

  it('una pieza oculta desaparece de todas partes, y vuelve al mostrarla (CA10)', async () => {
    // Está en la portada: es de las destacadas y hay existencia.
    const slug = 'balatas-delanteras-ft150'
    const lugares = ['/', '/catalogo/balatas', '/buscar?q=bd-ft150', '/sitemap.xml']
    const donde = async () => {
      const out: string[] = []
      for (const path of lugares) if ((await get(path)).html.includes(`/producto/${slug}`)) out.push(path)
      return out
    }
    expect(await donde()).toEqual(lugares)
    await site.send(`/productos/${slug}/estado`, { activa: '0', version: '1' })
    expect((await pieceOf(slug))?.active).toBe(0)
    expect(await donde()).toEqual([])
    expect((await get(`/producto/${slug}`)).res.status).toBe(404)
    await site.send(`/productos/${slug}/estado`, { activa: '1', version: '2' })
    expect(await donde()).toEqual(lugares)
    expect((await get(`/producto/${slug}`)).res.status).toBe(200)
  })
})

describe('lo que se agrega o edita en el panel', () => {
  it('la pieza nueva sale en catálogo, búsqueda, su página y el mapa, como agotada (CA4)', async () => {
    await piecePages(site).add({ nombre: 'Recién agregada', parte: 'REC-1', tipo: 'cables', precio: '45', costo: '40.44' })
    for (const path of ['/catalogo/cables', '/buscar?q=rec-1', '/sitemap.xml']) expect((await get(path)).html, path).toContain('/producto/recien-agregada')
    const { res, html } = await get('/producto/recien-agregada')
    expect(res.status).toBe(200)
    expect(text(html)).toMatch(/\$45\.00/)
    expect(text(html)).toContain('Agotado')
    expect(html).not.toMatch(/40\.44|4044/)
  })
  it('la editada conserva su página aunque cambie de nombre (CA5)', async () => {
    await addPiece({ slug: 'enlace-compartido', name: 'Nombre viejo', part: 'EC-1' })
    await piecePages(site).edit('enlace-compartido', { nombre: 'Nombre nuevo' })
    expect(text((await get('/producto/enlace-compartido')).html)).toContain('Nombre nuevo')
    expect((await get('/buscar?q=nombre+viejo')).html).not.toContain('enlace-compartido')
    expect((await get('/producto/nombre-nuevo')).res.status).toBe(404)
  })
})
