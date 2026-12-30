import { beforeAll, describe, expect, it } from 'vitest'
import { loadCatalogFixture } from './helpers/catalog-fixture'
import { type ProductsSite, addPiece, auditOf, pieceOf, productsSite, withoutAudit } from './helpers/products'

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
