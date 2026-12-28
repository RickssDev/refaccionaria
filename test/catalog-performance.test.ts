import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { countForMoto, findProduct, listCatalog, listCategories, searchCatalog, topProducts } from '../src/server/catalog/repository'
import { searchKey } from '../src/shared/domain/normalize'
import { get, loadCatalogFixture, text } from './helpers/catalog-fixture'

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
  // Ventas recientes de cada pieza, para "Lo que más se pide" (002 CA4).
  const sold = new Date(Date.now() - 86_400_000).toISOString()
  for (let i = 0; i < EXTRA_PRODUCTS; i++) {
    stmts.push(
      env.DB.prepare("INSERT INTO inventory_movements (id, product_id, kind, quantity, reason, is_demo, created_at) VALUES (?, ?, 'entrada', 1, NULL, 1, ?), (?, ?, 'venta', -1, NULL, 1, ?)").bind(
        ...['2', '3'].flatMap((k) => [`019b300${k}-0000-7000-8000-${String(i).padStart(12, '0')}`, `019b3000-0000-7000-8000-${String(i).padStart(12, '0')}`, sold]),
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
    '/',
    '/buscar?q=pieza+de+carga&marca=italika&modelo=ft150&anio=2020',
  ])('%s: p95 < 500 ms en 40 peticiones', async (path) => {
    const times: number[] = []
    // La página que se mide es la que se cree: portada con productos y búsqueda con moto (002 CA3, CA4).
    if (path === '/') expect(text((await get(path)).html)).toContain('Lo que más se pide')
    if (path.includes('&marca=') && path.startsWith('/buscar')) expect(text((await get(path)).html)).toContain('Tu moto: Italika FT150 2020')
    for (let i = 0; i < REQUESTS; i++) {
      const start = performance.now()
      const { res } = await get(path)
      times.push(performance.now() - start)
      expect(res.status).toBe(200)
    }
    // El RNF se mide en local con el reloj; el valor va en el mensaje si falla (/review R30).
    expect(p95(times), `p95 = ${Math.round(p95(times))} ms`).toBeLessThan(500)
  }, 120_000)
})

/** Base que anota cada consulta preparada con sus valores, para pedir su plan después. */
function recordingDb(seen: { sql: string; binds: unknown[] }[]): D1Database {
  return new Proxy(env.DB, {
    get(target, key) {
      if (key === 'prepare') {
        return (sql: string) => {
          const stmt = target.prepare(sql)
          return new Proxy(stmt, {
            get(s, k) {
              if (k === 'bind') {
                return (...binds: unknown[]) => {
                  seen.push({ sql, binds })
                  return s.bind(...binds)
                }
              }
              const v: unknown = Reflect.get(s, k)
              return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(s) : v
            },
          })
        }
      }
      const v: unknown = Reflect.get(target, key)
      return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v
    },
  })
}

// /review R30: comprobación determinista, sin reloj. Ninguna consulta del catálogo recorre una tabla
// entera (`SCAN`): todas buscan por índice, también la existencia de cada renglón (TM4).
describe('planes de consulta con 2,000 productos (RNF, TM4)', () => {
  it('listado, filtro por moto, conteo, búsqueda y ficha usan índices, sin SCAN', async () => {
    const model = await env.DB.prepare("SELECT id FROM moto_models WHERE slug = 'ft150'").first<{ id: string }>()
    const moto = { modelId: model?.id ?? '', year: 2020 }
    const vis = { includeDemo: true }
    const seen: { sql: string; binds: unknown[] }[] = []
    const db = recordingDb(seen)
    await listCatalog(db, { ...vis, page: 40 })
    await listCatalog(db, { ...vis, page: 1, moto })
    await listCatalog(db, { ...vis, page: 1, universalOnly: true })
    await countForMoto(db, moto, vis)
    await searchCatalog(db, { ...vis, page: 1, q: 'pieza de carga 19' })
    await searchCatalog(db, { ...vis, page: 1, q: 'pieza de carga', moto })
    await topProducts(db, { ...vis, featured: ['pieza-carga-7'], now: new Date() })
    await findProduct(db, 'pieza-carga-1500', vis)
    expect(seen.length).toBeGreaterThanOrEqual(10)
    for (const { sql, binds } of seen) {
      const { results } = await env.DB.prepare(['EXPLAIN QUERY PLAN', sql].join(' '))
        .bind(...binds)
        .all<{ detail: string }>()
      const plan = results.map((r) => r.detail)
      // `SCAN v`: el resumen de ventas ya agrupado, no una tabla (002).
      expect(plan.filter((d) => /^SCAN (?!v$)/.test(d)), `${sql}\n${plan.join('\n')}`).toEqual([])
      if (/inventory_movements/.test(sql)) expect(plan.join('\n'), sql).toContain('inventory_movements_product')
    }
  })
  // 006 CA4: la portada y el catálogo cuentan las piezas de cada tipo. Los 8 tipos se leen enteros; las piezas, no.
  it('las piezas por tipo se cuentan por índice: solo se recorren los tipos', async () => {
    const seen: { sql: string; binds: unknown[] }[] = []
    const cats = await listCategories(recordingDb(seen), { includeDemo: true })
    expect(cats.find((c) => c.slug === 'balatas')?.count).toBeGreaterThan(EXTRA_PRODUCTS)
    expect(seen).toHaveLength(1)
    const { results } = await env.DB.prepare(['EXPLAIN QUERY PLAN', seen[0]?.sql].join(' '))
      .bind(...(seen[0]?.binds ?? []))
      .all<{ detail: string }>()
    const plan = results.map((r) => r.detail)
    expect(plan.filter((d) => d.startsWith('SCAN')).every((d) => /^SCAN c\b/.test(d)), plan.join('\n')).toBe(true)
    expect(plan.join('\n')).toMatch(/SEARCH p USING (COVERING )?INDEX/)
  })
})
