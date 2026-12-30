import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { listPieces, pieceBySlug } from '../src/server/catalog/products'
import { searchKey } from '../src/shared/domain/normalize'
import { loadCatalogFixture, text } from './helpers/catalog-fixture'
import { p95, recordingDb } from './helpers/medir'
import { type ProductsSite, filas, main, productsSite } from './helpers/products'

// Spec 007, RNF: la lista y la búsqueda del panel, en menos de 500 ms el 95 % de las veces con 2,000 piezas.
const EXTRA_PIECES = 2000
const REQUESTS = 40

let site: ProductsSite
beforeAll(async () => {
  await loadCatalogFixture()
  site = await productsSite()
  const at = '2026-12-15T00:00:00.000Z'
  const stmts: D1PreparedStatement[] = []
  for (let i = 0; i < EXTRA_PIECES; i++) {
    const n = String(i).padStart(12, '0')
    const [name, part] = [`Pieza de carga ${i}`, `PC-${i}`]
    stmts.push(
      env.DB.prepare(
        `INSERT INTO products (id, slug, name, name_key, part_number, part_key, category_id, price_cents, cost_cents, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, (SELECT id FROM categories WHERE slug = 'balatas'), ?, 9000, ?, ?, ?)`,
      ).bind(`019b7100-0000-7000-8000-${n}`, `pieza-carga-${i}`, name, searchKey(name), part, searchKey(part), 10_000 + i, i % 10 === 0 ? 0 : 1, at, at),
      env.DB.prepare("INSERT INTO inventory_movements (id, product_id, kind, quantity, created_at) VALUES (?, ?, 'entrada', 5, ?), (?, ?, 'venta', -2, ?)").bind(
        `019b7101-0000-7000-8000-${n}`, `019b7100-0000-7000-8000-${n}`, at, `019b7102-0000-7000-8000-${n}`, `019b7100-0000-7000-8000-${n}`, at,
      ),
    )
  }
  for (let i = 0; i < stmts.length; i += 500) await env.DB.batch(stmts.slice(i, i + 500))
}, 120_000)

describe('tiempos con 2,000 piezas', () => {
  it.each([
    ['/productos', 'Página 1 de 37'],
    ['/productos?pagina=37', 'Página 37 de 37'],
    ['/productos?q=pieza+de+carga+19', 'PC-19 '],
    ['/productos?q=carga&tipo=balatas&ver=ocultas', '200 piezas ocultas'],
    ['/productos/pieza-carga-1501', '3 piezas'],
  ])('%s: p95 < 500 ms en 40 peticiones', async (path, dice) => {
    // La página que se mide es la que se cree.
    expect(text(main((await site.page(path)).html))).toContain(dice)
    const times: number[] = []
    for (let i = 0; i < REQUESTS; i++) {
      const start = performance.now()
      const { res } = await site.page(path)
      times.push(performance.now() - start)
      expect(res.status).toBe(200)
    }
    expect(p95(times), `p95 = ${Math.round(p95(times))} ms`).toBeLessThan(500)
  }, 120_000)
})

// Sin reloj: ninguna consulta recorre una tabla entera, y la lista sale ya ordenada de su índice.
it('las consultas usan índices', async () => {
  const seen: { sql: string; binds: unknown[] }[] = []
  const db = recordingDb(seen)
  const all = { includeDemo: true, hidden: false, page: 1, q: '' }
  const type = await env.DB.prepare("SELECT id FROM categories WHERE slug = 'balatas'").first<{ id: string }>()
  await listPieces(db, { ...all, page: 37 })
  await listPieces(db, { ...all, hidden: true })
  await listPieces(db, { ...all, typeId: type?.id })
  await listPieces(db, { ...all, q: 'pieza carga 19' })
  await pieceBySlug(db, 'pieza-carga-1501', all)
  expect(seen).toHaveLength(10)
  const plans: string[] = []
  for (const { sql, binds } of seen) {
    const { results } = await env.DB.prepare(['EXPLAIN QUERY PLAN', sql].join(' ')).bind(...binds).all<{ detail: string }>()
    const plan = results.map((r) => r.detail).join('\n')
    expect(plan, sql).not.toMatch(/^SCAN/m)
    if (/inventory_movements/.test(sql)) expect(plan, sql).toContain('inventory_movements_product')
    plans.push(plan)
  }
  expect(plans[1]).toContain('products_active_name')
  expect(plans[1]).not.toContain('TEMP B-TREE')
  expect(filas((await site.page('/productos')).html)).toHaveLength(50)
})
