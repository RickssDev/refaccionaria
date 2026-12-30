import { beforeAll, describe, expect, it } from 'vitest'
import { canonical, get, loadCatalogFixture, meta, tarjetas, text } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, pieceOf, productsSite } from './helpers/products'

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
