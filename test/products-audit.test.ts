import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { loadCatalogFixture } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, auditOf, modelo, pieceOf, piecePages, productsSite, withoutAudit } from './helpers/products'

// Spec 007, CA14 (P13, TM9): cada cambio deja quién, qué, antes y después, o no se hace.

let site: ProductsSite
beforeAll(async () => {
  await loadCatalogFixture()
  site = await productsSite()
})
const parsed = async (id: string) => (await auditOf(id)).map((e) => ({ ...e, before: JSON.parse(e.before_json ?? 'null') as unknown, after: JSON.parse(e.after_json ?? 'null') as unknown }))

describe('precio y estado', () => {
  it('cada cambio deja su evento completo', async () => {
    const id = await addPiece({ slug: 'auditada', price: 10_000, cost: 5000 })
    const ids: (string | null)[] = []
    for (const [op, fields] of [['precio', { precio: '120' }], ['estado', { activa: '0' }], ['estado', { activa: '1' }]] as const) {
      site.clock.advance({ minutes: 1 })
      ids.push((await site.send(`/productos/auditada/${op}`, { ...fields, version: String(ids.length + 1) })).res.headers.get('X-Request-Id'))
    }
    const events = await parsed(id)
    expect(events.map((e) => [e.action, e.before, e.after])).toEqual([
      ['product.price_changed', { price_cents: 10_000 }, { price_cents: 12_000 }],
      ['product.hidden', { active: true }, { active: false }],
      ['product.shown', { active: false }, { active: true }],
    ])
    expect(events.map((e) => e.request_id)).toEqual(ids)
    expect(events.every((e) => e.actor_id === site.users.admin.id && e.resource_type === 'product' && e.result === 'hecho')).toBe(true)
    expect(events.at(-1)?.created_at).toBe(site.clock.now().toISOString())
  })

  it('sin cambio no hay evento', async () => {
    const id = await addPiece({ slug: 'sin-cambio', price: 10_000 })
    await site.send('/productos/sin-cambio/precio', { precio: '100', version: '1' })
    await site.send('/productos/sin-cambio/estado', { activa: '1', version: '1' })
    expect(await auditOf(id)).toEqual([])
    expect((await pieceOf('sin-cambio'))?.version).toBe(1)
  })

  it('si la auditoría falla, no cambia nada', async () => {
    await addPiece({ slug: 'sin-rastro', price: 10_000 })
    const before = await pieceOf('sin-rastro')
    await withoutAudit(async () => {
      expect((await site.send('/productos/sin-rastro/precio', { precio: '120', version: '1' })).res.status).toBe(503)
      expect((await site.send('/productos/sin-rastro/estado', { activa: '0', version: '1' })).res.status).toBe(503)
    })
    expect(await pieceOf('sin-rastro')).toEqual(before)
  })
})

describe('alta, edición y moto nueva', () => {
  it('el alta guarda todos sus datos', async () => {
    const ft = await modelo('ft150')
    await piecePages(site).add({ nombre: 'Alta auditada', parte: 'AA-1', precio: '10', costo: '5', marca: 'M', descripcion: 'D', elegidas: `${ft.id}:2019-2020` })
    const row = await pieceOf('alta-auditada')
    const [event, ...rest] = await parsed(row?.id ?? '')
    expect(rest).toEqual([])
    expect(event).toMatchObject({ action: 'product.created', actor_id: site.users.admin.id, resource_type: 'product', result: 'hecho', before: null })
    expect(event?.after).toEqual({
      slug: 'alta-auditada', name: 'Alta auditada', part_number: 'AA-1', category: 'balatas', part_brand: 'M', description: 'D', universal: false, motos: `${ft.id}:2019-2020`, price_cents: 1000, cost_cents: 500,
    })
  })

  it('editar datos y precio deja dos eventos, cada uno con lo que cambió', async () => {
    const id = await addPiece({ slug: 'edicion-auditada', name: 'Edición', price: 1000, cost: 500 })
    await piecePages(site).edit('edicion-auditada', { nombre: 'Edición dos', precio: '20', costo: '' })
    const events = await parsed(id)
    expect(events.map((e) => [e.action, e.before, e.after])).toEqual([
      ['product.updated', { name: 'Edición' }, { name: 'Edición dos' }],
      ['product.price_changed', { price_cents: 1000, cost_cents: 500 }, { price_cents: 2000, cost_cents: null }],
    ])
    expect(new Set(events.map((e) => e.request_id)).size).toBe(1)
    await piecePages(site).edit('edicion-auditada', { costo: '3' })
    expect((await parsed(id)).at(-1)).toMatchObject({ action: 'product.price_changed', before: { cost_cents: null }, after: { cost_cents: 300 } })
  })

  it('una moto nueva', async () => {
    await piecePages(site).add({ marca_nueva: 'Kawa', modelo_nuevo: 'KLX 1', desde_nueva: '2010', hasta_nueva: '2012' }, 'agregar-nueva')
    expect(await parsed((await modelo('klx1')).id)).toMatchObject([{ action: 'moto.created', resource_type: 'moto', actor_id: site.users.admin.id, before: null, after: { brand: 'Kawa', model: 'KLX 1', year_from: 2010, year_to: 2012 } }])
  })

  it('si la auditoría falla, no queda nada a medias', async () => {
    await addPiece({ slug: 'edicion-sin-rastro', price: 1000, motos: [{ model: 'ft150', from: 2019, to: 2020 }] })
    const pages = piecePages(site)
    const [alta, edicion] = [await pages.open(), await pages.open('/productos/edicion-sin-rastro/editar')]
    const count = async () => (await env.DB.prepare('SELECT (SELECT COUNT(*) FROM products) AS p, (SELECT COUNT(*) FROM product_compat) AS c, (SELECT COUNT(*) FROM moto_brands) AS b, (SELECT COUNT(*) FROM moto_models) AS m').first())
    const [before, piece] = [await count(), await pieceOf('edicion-sin-rastro')]
    await withoutAudit(async () => {
      const nueva = { marca_nueva: 'Fallida', modelo_nuevo: 'F1', desde_nueva: '2010', hasta_nueva: '2012' }
      expect((await pages.submit({ ...alta, nombre: 'Fallida', parte: 'F', tipo: 'balatas', precio: '1' })).res.status).toBe(503)
      expect((await pages.submit({ ...alta, ...nueva }, undefined, 'agregar-nueva')).res.status).toBe(503)
      expect((await pages.submit({ ...edicion, precio: '99', elegidas: '' }, '/productos/edicion-sin-rastro/editar')).res.status).toBe(503)
    })
    expect(await count()).toEqual(before)
    expect(await pieceOf('edicion-sin-rastro')).toEqual(piece)
  })
})
