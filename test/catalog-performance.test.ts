import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { searchKey } from '../src/shared/domain/normalize'
import { get, loadCatalogFixture } from './helpers/catalog-fixture'

// RNF: p95 < 500 ms con 2,000 productos activos (TM4).
const EXTRA_PRODUCTS = 2000
const REQUESTS = 40

beforeAll(async () => {
  await loadCatalogFixture()
  const now = '2026-12-15T00:00:00.000Z'
  const model = await env.DB.prepare("SELECT id FROM moto_models WHERE slug = 'ft150'").first<{ id: string }>()
  const stmts: D1PreparedStatement[] = []
  for (let i = 0; i < EXTRA_PRODUCTS; i++) {
    const id = `019b3000-0000-7000-8000-${String(i).padStart(12, '0')}`
    const name = `Pieza de carga ${i}`
    const part = `PC-${i}`
    stmts.push(
      env.DB.prepare(
        `INSERT INTO products (id, slug, name, name_key, part_number, part_key, part_brand, category_id, price_cents, cost_cents,
           description, image_path, image_alt, is_universal, active, is_demo, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, (SELECT id FROM categories WHERE slug = 'balatas'), ?, NULL, NULL, NULL, NULL, 0, 1, 1, ?, ?)`,
      ).bind(id, `pieza-carga-${i}`, name, searchKey(name), part, searchKey(part), 10000 + i, now, now),
      env.DB.prepare('INSERT INTO product_compat (product_id, model_id, year_from, year_to) VALUES (?, ?, 2015, 2024)').bind(id, model?.id ?? ''),
      env.DB.prepare("INSERT INTO inventory_movements (id, product_id, kind, quantity, reason, is_demo, created_at) VALUES (?, ?, 'entrada', ?, NULL, 1, ?)").bind(
        `019b3001-0000-7000-8000-${String(i).padStart(12, '0')}`,
        id,
        (i % 5) + 1,
        now,
      ),
    )
  }
  for (let i = 0; i < stmts.length; i += 500) await env.DB.batch(stmts.slice(i, i + 500))
}, 120_000)

function p95(ms: number[]): number {
  const sorted = [...ms].sort((a, b) => a - b)
  return sorted[Math.ceil(sorted.length * 0.95) - 1] ?? Number.POSITIVE_INFINITY
}

describe('rendimiento con 2,000 productos (RNF, TM4)', () => {
  it.each([
    '/catalogo',
    '/catalogo?pagina=40',
    '/catalogo?marca=italika&modelo=ft150&anio=2020',
    '/buscar?q=pieza+de+carga+19',
    '/buscar?q=bd+ft150',
    '/producto/pieza-carga-1500',
  ])('%s: p95 < 500 ms en 40 peticiones', async (path) => {
    const times: number[] = []
    for (let i = 0; i < REQUESTS; i++) {
      const start = performance.now()
      const { res } = await get(path)
      times.push(performance.now() - start)
      expect(res.status).toBe(200)
    }
    expect(p95(times)).toBeLessThan(500)
  }, 120_000)
})
