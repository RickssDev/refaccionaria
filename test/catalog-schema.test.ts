import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { CategoryCount, Model, MotoOption } from '../src/shared/schemas/catalog'

// Esquema del catálogo (spec 003): P11 (dinero en centavos enteros) y P12 (existencias solo por movimientos).

const NOW = '2026-12-15T00:00:00.000Z'

async function columns(table: string): Promise<string[]> {
  const { results } = await env.DB.prepare('SELECT name FROM pragma_table_info(?)').bind(table).all<{ name: string }>()
  return results.map((r) => r.name)
}

function insertProduct(id: string, price: unknown, cost: unknown = null) {
  return env.DB.prepare(
    `INSERT INTO products (id, slug, name, name_key, part_number, part_key, part_brand, category_id,
       price_cents, cost_cents, description, image_path, image_alt, is_universal, active, is_demo, created_at, updated_at)
     VALUES (?, ?, 'Pieza de prueba', 'piezadeprueba', 'PZ-1', 'pz1', NULL, 'cat-esquema',
       ?, ?, NULL, NULL, NULL, 0, 1, 1, ?, ?)`,
  )
    .bind(id, `pieza-${id}`, price, cost, NOW, NOW)
    .run()
}

function insertMovement(id: string, kind: string, quantity: unknown) {
  return env.DB.prepare(
    `INSERT INTO inventory_movements (id, product_id, kind, quantity, reason, is_demo, created_at)
     VALUES (?, 'prod-esquema', ?, ?, NULL, 1, ?)`,
  )
    .bind(id, kind, quantity, NOW)
    .run()
}

beforeAll(async () => {
  await env.DB.prepare(
    "INSERT OR IGNORE INTO categories (id, slug, name, title, drawing, sort) VALUES ('cat-esquema', 'esquema', 'Esquema', 'Esquema', 'otros', 99)",
  ).run()
  await env.DB.prepare('DELETE FROM products WHERE id = ?').bind('prod-esquema').run()
  await insertProduct('prod-esquema', 18500)
})

describe('esquema del catálogo (spec 003, P11, P12)', () => {
  it('crea las tablas del catálogo', async () => {
    for (const table of ['categories', 'moto_brands', 'moto_models', 'products', 'product_compat', 'inventory_movements']) {
      expect(await columns(table), table).not.toHaveLength(0)
    }
  })

  it('products no tiene columna de existencia (P12)', async () => {
    const cols = await columns('products')
    expect(cols).toContain('price_cents')
    for (const col of cols) expect(col).not.toMatch(/stock|existencia|quantity|qty|inventory/i)
  })

  it('los movimientos no se pueden modificar ni borrar (solo anexar)', async () => {
    await insertMovement('mov-esquema-1', 'entrada', 5)
    await expect(
      env.DB.prepare('UPDATE inventory_movements SET quantity = 50 WHERE id = ?').bind('mov-esquema-1').run(),
    ).rejects.toThrow()
    await expect(env.DB.prepare('DELETE FROM inventory_movements WHERE id = ?').bind('mov-esquema-1').run()).rejects.toThrow()
    const row = await env.DB.prepare('SELECT quantity FROM inventory_movements WHERE id = ?')
      .bind('mov-esquema-1')
      .first<{ quantity: number }>()
    expect(row?.quantity).toBe(5)
  })

  it('el signo de la cantidad depende del tipo de movimiento (/analyze M9)', async () => {
    await expect(insertMovement('mov-esquema-2', 'venta', 2)).rejects.toThrow()
    await expect(insertMovement('mov-esquema-3', 'entrada', -2)).rejects.toThrow()
    await expect(insertMovement('mov-esquema-4', 'ajuste', 0)).rejects.toThrow()
    await expect(insertMovement('mov-esquema-5', 'entrada', 1.5)).rejects.toThrow()
    await expect(insertMovement('mov-esquema-6', 'robo', 1)).rejects.toThrow()
    await insertMovement('mov-esquema-7', 'venta', -1)
    await insertMovement('mov-esquema-8', 'ajuste', -1)
    await insertMovement('mov-esquema-9', 'devolucion', 1)
  })

  it('el precio y el costo solo aceptan centavos enteros no negativos (P11, /analyze M10)', async () => {
    await expect(insertProduct('prod-neg', -1)).rejects.toThrow()
    await expect(insertProduct('prod-dec', 12.5)).rejects.toThrow()
    await expect(insertProduct('prod-cost-neg', 100, -1)).rejects.toThrow()
    await expect(insertProduct('prod-cost-dec', 100, 12.5)).rejects.toThrow()
    await insertProduct('prod-ok', 0, 9000)
  })
})

// /review R13: las filas que cruzan de D1 a las páginas tienen su esquema compartido (P19).
describe('esquemas compartidos de las filas del catálogo (P19)', () => {
  it('una categoría con conteo', () => {
    expect(CategoryCount.parse({ slug: 'balatas', name: 'Balatas', title: 'Balatas para moto', count: 7 }).count).toBe(7)
    expect(CategoryCount.safeParse({ slug: 'Balatas', name: 'Balatas', title: 'x', count: 7 }).success).toBe(false)
    expect(CategoryCount.safeParse({ slug: 'balatas', name: 'Balatas', title: 'x', count: -1 }).success).toBe(false)
  })

  it('un modelo con sus años, con la misma forma que el modelo del filtro más su id', () => {
    const model = { id: 'm1', slug: 'ft150', name: 'FT150', yearFrom: 2015, yearTo: 2024 }
    expect(Model.parse(model)).toEqual(model)
    expect(Model.safeParse({ ...model, yearFrom: 2015.5 }).success).toBe(false)
    const option = { slug: model.slug, name: model.name, yearFrom: model.yearFrom, yearTo: model.yearTo }
    expect(MotoOption.parse({ slug: 'italika', name: 'Italika', models: [option] }).models[0]).toEqual(option)
  })
})
