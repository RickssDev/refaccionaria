import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { listCategories, topProducts } from '../src/server/catalog/repository'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { EXTRA, addSales, demoStock, loadCatalogFixture } from './helpers/catalog-fixture'

// "Lo que más se pide" (spec 002, CA4, TM3, TM5). Las fechas son relativas a `NOW`: ningún caso
// depende del día en que se ejecute. Cada caso parte de la base sin ventas de los demás.
const NOW = new Date('2027-06-15T12:00:00.000Z')
const A = 'balatas-delanteras-ft150'
const B = 'aceite-20w50-1l'
const C = 'bujia-d8ea'
const AGOTADO = 'kit-arrastre-ft150'

const top = async (opts: Partial<Parameters<typeof topProducts>[1]> = {}) =>
  topProducts(env.DB, { includeDemo: true, featured: [], now: NOW, ...opts })
const slugs = async (opts: Partial<Parameters<typeof topProducts>[1]> = {}) => (await top(opts)).map((p) => p.slug)

beforeEach(async () => {
  // `inventory_movements` es de solo anexar: se rehace la tabla de cada caso desde cero.
  await env.DB.batch([
    env.DB.prepare('DROP TRIGGER IF EXISTS inventory_movements_no_delete'),
    env.DB.prepare('DELETE FROM inventory_movements'),
    env.DB.prepare('DELETE FROM product_compat'),
    env.DB.prepare('DELETE FROM products'),
    env.DB.prepare('DELETE FROM moto_models'),
    env.DB.prepare('DELETE FROM moto_brands'),
    env.DB.prepare('DELETE FROM categories'),
  ])
  await loadCatalogFixture()
})

describe('los más pedidos (CA4)', () => {
  it('ordena por unidades vendidas en los últimos 30 días', async () => {
    await addSales([{ slug: A, units: 2 }, { slug: B, units: 9 }, { slug: C, units: 5, daysAgo: 29 }], NOW)
    expect(await slugs()).toEqual([B, C, A])
  })

  it('con las mismas unidades, por nombre', async () => {
    await addSales([{ slug: C, units: 3 }, { slug: B, units: 3 }, { slug: A, units: 3 }], NOW)
    expect(await slugs()).toEqual([B, A, C])
  })

  it('las cancelaciones y devoluciones restan; con saldo 0 no aparece', async () => {
    await addSales(
      [
        { slug: A, units: 9 },
        { slug: A, units: 6, kind: 'devolucion' },
        { slug: B, units: 4 },
        { slug: C, units: 2 },
        { slug: C, units: 2, kind: 'cancelacion' },
      ],
      NOW,
    )
    expect(await slugs()).toEqual([B, A])
  })

  it('las ventas de hace más de 30 días no cuentan', async () => {
    await addSales([{ slug: A, units: 50, daysAgo: 31 }, { slug: B, units: 1, daysAgo: 30 }], NOW)
    expect(await slugs()).toEqual([B])
  })

  it('las entradas y los ajustes no son ventas', async () => {
    await addSales([{ slug: B, units: 1 }], NOW)
    await env.DB.prepare(
      "INSERT INTO inventory_movements (id, product_id, kind, quantity, is_demo, created_at) SELECT 'ajuste-prueba', id, 'ajuste', -5, 1, ? FROM products WHERE slug = ?",
    )
      .bind(new Date(NOW.getTime() - 1000).toISOString(), A)
      .run()
    expect(await slugs()).toEqual([B])
  })

  it('se completa con los destacados, en su orden y sin repetir', async () => {
    await addSales([{ slug: C, units: 3 }], NOW)
    expect(await slugs({ featured: [B, C, 'no-existe', A] })).toEqual([C, B, A])
  })

  it('nunca más de 6, y los vendidos van antes que los destacados', async () => {
    const vendibles = catalogoDemo.products.filter((p) => p.active && demoStock(p.slug) > 0).map((p) => p.slug)
    const [vendidos, otros] = [vendibles.slice(0, 7), vendibles.slice(7, 12)]
    await addSales(vendidos.map((slug, i) => ({ slug, units: 20 - i })), NOW)
    expect(await slugs({ featured: otros })).toEqual(vendidos.slice(0, 6))
  })

  it('sin ventas ni destacados, lista vacía', async () => {
    expect(await top()).toEqual([])
  })

  it('sin inactivos ni agotados, aunque se hayan vendido o estén destacados', async () => {
    await addSales([{ slug: EXTRA.inactive.slug, units: 9 }, { slug: AGOTADO, units: 9 }, { slug: B, units: 1 }], NOW)
    expect(demoStock(AGOTADO)).toBe(0)
    expect(await slugs({ featured: [AGOTADO, EXTRA.inactive.slug] })).toEqual([B])
  })

  it('en producción, sin productos de prueba', async () => {
    await addSales([{ slug: A, units: 9 }, { slug: EXTRA.real.slug, units: 1 }], NOW)
    expect(await slugs({ includeDemo: false, featured: [B] })).toEqual([EXTRA.real.slug])
  })

  it('el resultado no dice cuánto se vendió ni cuánto queda, ni el costo (TM3)', async () => {
    await addSales([{ slug: A, units: 7 }], NOW)
    const [p] = await top()
    expect(Object.keys(p ?? {}).sort()).toEqual(
      ['available', 'categoryDrawing', 'categoryName', 'compat', 'image', 'imageAlt', 'name', 'partNumber', 'priceCents', 'slug', 'universal'].sort(),
    )
    expect(p?.compat.length).toBeGreaterThan(0)
  })

  it('busca las ventas por el índice de tipo y fecha, sin recorrer los movimientos (TM5)', async () => {
    const seen: { sql: string; binds: unknown[] }[] = []
    const db = new Proxy(env.DB, {
      get(target, key) {
        if (key !== 'prepare') {
          const v: unknown = Reflect.get(target, key)
          return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v
        }
        return (sql: string) => {
          const stmt = target.prepare(sql)
          return { bind: (...binds: unknown[]) => (seen.push({ sql, binds }), stmt.bind(...binds)) }
        }
      },
    })
    await addSales([{ slug: A, units: 1 }], NOW)
    await topProducts(db, { includeDemo: true, featured: [B], now: NOW })
    const plans: string[] = []
    for (const { sql, binds } of seen) {
      const { results } = await env.DB.prepare(['EXPLAIN QUERY PLAN', sql].join(' ')).bind(...binds).all<{ detail: string }>()
      plans.push(...results.map((r) => r.detail))
    }
    expect(plans.join('\n')).toContain('inventory_movements_kind_date')
    expect(plans.filter((d) => /^SCAN (im|v|p|c|pc|m|b|products|inventory_movements)\b/.test(d))).toEqual([])
  })
})

// 006 CA4: la portada dice cuántas piezas hay de cada tipo, con la misma consulta que el catálogo.
describe('piezas por tipo (006 CA4)', () => {
  it('todos los tipos en su orden con sus piezas activas, en una sola consulta', async () => {
    const seen: string[] = []
    const db = new Proxy(env.DB, {
      get(target, key) {
        if (key === 'prepare') return (sql: string) => (seen.push(sql), target.prepare(sql))
        return Reflect.get(target, key) as unknown
      },
    })
    const extra: Record<string, number> = { balatas: 2 }
    const esperado = [...catalogoDemo.categories]
      .sort((a, b) => a.sort - b.sort)
      .map((c) => [c.slug, catalogoDemo.products.filter((p) => p.active && p.category === c.slug).length + (extra[c.slug] ?? 0)])
    expect((await listCategories(db, { includeDemo: true })).map((c) => [c.slug, c.count])).toEqual(esperado)
    expect(seen).toHaveLength(1)
    // En producción solo cuentan las reales; los tipos vacíos siguen con 0.
    expect((await listCategories(env.DB, { includeDemo: false })).filter((c) => c.count > 0).map((c) => [c.slug, c.count])).toEqual([['balatas', 1]])
  })
})
