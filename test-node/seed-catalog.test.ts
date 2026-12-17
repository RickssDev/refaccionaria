import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { buildSeedSql, checkTarget } from '../scripts/seed-catalog'
import { catalogoDemo } from '../scripts/seed/catalogo-demo'
import { ROOT, read } from './helpers'

const BRANDS = ['bajaj', 'honda', 'italika', 'suzuki', 'vento', 'yamaha']

/** Base SQLite en memoria con las migraciones de D1 aplicadas. */
function migratedDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:')
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(read('migrations/0001_app_meta.sql'))
  db.exec(read('migrations/0002_catalogo.sql'))
  return db
}

const count = (db: DatabaseSync, sql: string) => Number((db.prepare(sql).get() as { n: number }).n)

describe('datos de prueba del catálogo (CA10)', () => {
  const d = catalogoDemo

  it('al menos 6 categorías, con título y dibujo', () => {
    expect(d.categories.length).toBeGreaterThanOrEqual(6)
    for (const c of d.categories) {
      expect(c.title, c.slug).not.toBe('')
      expect(existsSync(join(ROOT, 'public', 'img', 'categorias', `${c.drawing}.svg`)), c.drawing).toBe(true)
    }
  })

  it('las 6 marcas del brief, cada una con modelos y rangos de años', () => {
    expect(d.brands.map((b) => b.slug).sort()).toEqual(BRANDS)
    for (const b of d.brands) {
      expect(b.models.length, b.slug).toBeGreaterThan(0)
      for (const m of b.models) expect(m.yearFrom, `${b.slug}/${m.slug}`).toBeLessThanOrEqual(m.yearTo)
    }
  })

  it('al menos 30 productos, con agotados, universales, sin imagen propia y precios de cuatro cifras', () => {
    const stock = (p: (typeof d.products)[number]) => p.movements.reduce((n, m) => n + m.quantity, 0)
    expect(d.products.length).toBeGreaterThanOrEqual(30)
    expect(d.products.filter((p) => stock(p) <= 0).length).toBeGreaterThanOrEqual(2)
    expect(d.products.filter((p) => p.universal).length).toBeGreaterThanOrEqual(2)
    expect(d.products.filter((p) => p.image === null).length).toBeGreaterThanOrEqual(2)
    expect(d.products.filter((p) => p.priceCents >= 100000).length).toBeGreaterThanOrEqual(2)
  })

  it('cada imagen propia es un dibujo del proyecto que existe y tiene texto alternativo', () => {
    for (const p of d.products.filter((x) => x.image !== null)) {
      expect(p.image, p.slug).toMatch(/^\/img\/productos\/[a-z0-9-]+\.svg$/)
      expect(existsSync(join(ROOT, 'public', p.image ?? '')), p.slug).toBe(true)
      expect(p.imageAlt, p.slug).toBeTruthy()
    }
  })

  it('los universales no tienen compatibilidades registradas y los demás sí', () => {
    for (const p of d.products) {
      if (p.universal) expect(p.compat, p.slug).toHaveLength(0)
      else expect(p.compat.length, p.slug).toBeGreaterThan(0)
    }
  })

  it('los precios están en centavos enteros (P11)', () => {
    for (const p of d.products) expect(Number.isInteger(p.priceCents), p.slug).toBe(true)
  })
})

describe('script de carga (CA10, TM6)', () => {
  it('carga todo marcado como datos de prueba, con claves de búsqueda normalizadas', () => {
    const db = migratedDb()
    db.exec(buildSeedSql(catalogoDemo))
    expect(count(db, 'SELECT COUNT(*) AS n FROM categories')).toBe(catalogoDemo.categories.length)
    expect(count(db, 'SELECT COUNT(*) AS n FROM moto_brands')).toBe(6)
    expect(count(db, 'SELECT COUNT(*) AS n FROM products')).toBe(catalogoDemo.products.length)
    expect(count(db, 'SELECT COUNT(*) AS n FROM products WHERE is_demo <> 1')).toBe(0)
    expect(count(db, 'SELECT COUNT(*) AS n FROM inventory_movements WHERE is_demo <> 1')).toBe(0)
    const bd = db.prepare("SELECT name_key, part_key FROM products WHERE part_number = 'BD-FT150'").get() as {
      name_key: string
      part_key: string
    }
    expect(bd).toEqual({ name_key: 'balatasdelanteras', part_key: 'bdft150' })
  })

  it('con la base llena no duplica nada', () => {
    const db = migratedDb()
    const sql = buildSeedSql(catalogoDemo)
    db.exec(sql)
    const before = ['categories', 'moto_models', 'products', 'product_compat', 'inventory_movements'].map((t) =>
      count(db, `SELECT COUNT(*) AS n FROM ${t}`),
    )
    db.exec(sql)
    const after = ['categories', 'moto_models', 'products', 'product_compat', 'inventory_movements'].map((t) =>
      count(db, `SELECT COUNT(*) AS n FROM ${t}`),
    )
    expect(after).toEqual(before)
  })

  it('escapa las comillas de los textos', () => {
    const db = migratedDb()
    const d = structuredClone(catalogoDemo)
    const first = d.products[0]
    if (!first) throw new Error('sin productos')
    first.name = "Llanta 'especial'; DROP TABLE products; --"
    db.exec(buildSeedSql(d))
    expect(count(db, 'SELECT COUNT(*) AS n FROM products')).toBe(d.products.length)
  })

  it.each([
    [[], { remote: false }],
    [['--env', 'staging', '--remote'], { remote: true, env: 'staging' }],
    [['--remote', '--env', 'staging'], { remote: true, env: 'staging' }],
  ])('acepta %j', (argv, target) => {
    expect(checkTarget(argv)).toEqual({ ok: true, target })
  })

  it.each([[['--env', 'production']], [['--env', 'production', '--remote']], [['--remote']], [['--env', 'prod']], [['--env']]])(
    'se niega con %j',
    (argv) => {
      const r = checkTarget(argv)
      expect(r.ok).toBe(false)
    },
  )

  it.each([['--env', 'production'], ['--remote']])('el script se niega a correr con %s sin tocar ninguna base', (...argv) => {
    const r = spawnSync(process.execPath, ['scripts/seed-catalog.ts', ...argv], { cwd: ROOT, encoding: 'utf8' })
    expect(r.status).not.toBe(0)
    expect(r.stderr).toMatch(/producción|staging/)
    expect(r.stdout).not.toMatch(/wrangler/)
  })
})
