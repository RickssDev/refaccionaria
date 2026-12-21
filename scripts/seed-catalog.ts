// Carga los datos de prueba del catálogo (spec 003, CA10) en la D1 local o en la de staging.
// Nunca en producción (TM6): se niega con `--env production` y con `--remote` sin `--env staging`.
// Uso: node scripts/seed-catalog.ts                       → D1 local (lo llama `pnpm dev`)
//      node scripts/seed-catalog.ts --remote --env staging → D1 de staging
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { searchKey } from '../src/shared/domain/normalize.ts'
import { type CatalogoDemo, catalogoDemo } from './seed/catalogo-demo.ts'

export type Target = { remote: boolean; env?: 'staging' }
export type TargetCheck = { ok: true; target: Target } | { ok: false; message: string }

/** Valida a qué base va la carga. Solo local o staging. */
export function checkTarget(argv: string[]): TargetCheck {
  let remote = false
  let env: string | undefined
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--remote') remote = true
    else if (arg === '--env') {
      env = argv[i + 1]
      i++
      if (env === undefined) return { ok: false, message: 'Falta el entorno después de --env (solo se admite staging).' }
    } else return { ok: false, message: `Argumento desconocido: ${String(arg)}` }
  }
  if (env === 'production') return { ok: false, message: 'Los datos de prueba nunca se cargan en producción.' }
  if (env !== undefined && env !== 'staging') return { ok: false, message: `Entorno no admitido: ${env} (solo staging).` }
  if (remote && env !== 'staging') return { ok: false, message: 'Con --remote hay que indicar --env staging: los datos de prueba nunca van a producción.' }
  return { ok: true, target: env === 'staging' ? { remote, env } : { remote } }
}

/** Literal SQL: texto entre comillas simples con las comillas duplicadas; números enteros; NULL. */
function lit(value: string | number | boolean | null): string {
  if (value === null) return 'NULL'
  if (typeof value === 'boolean') return value ? '1' : '0'
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new Error(`Número no entero en los datos de prueba: ${value}`)
    return String(value)
  }
  return `'${value.replaceAll("'", "''")}'`
}

const row = (values: (string | number | boolean | null)[]) => `(${values.map(lit).join(', ')})`

/**
 * SQL de carga, repetible: `INSERT OR IGNORE` con identificadores fijos, así que correrlo de nuevo
 * no duplica nada. Todo queda con `is_demo = 1`.
 */
export function buildSeedSql(data: CatalogoDemo, now = new Date().toISOString()): string {
  const categoryId = new Map(data.categories.map((c) => [c.slug, c.id]))
  const modelId = new Map<string, string>(data.brands.flatMap((b) => b.models.map((m): [string, string] => [`${b.slug}/${m.slug}`, m.id])))
  const lines: string[] = ['-- Datos de prueba del catálogo (spec 003). Generado por scripts/seed-catalog.ts.']

  for (const c of data.categories) {
    lines.push(`INSERT OR IGNORE INTO categories (id, slug, name, title, drawing, sort) VALUES ${row([c.id, c.slug, c.name, c.title, c.drawing, c.sort])};`)
  }
  for (const b of data.brands) {
    lines.push(`INSERT OR IGNORE INTO moto_brands (id, slug, name) VALUES ${row([b.id, b.slug, b.name])};`)
    for (const m of b.models) {
      lines.push(
        `INSERT OR IGNORE INTO moto_models (id, brand_id, slug, name, year_from, year_to) VALUES ${row([m.id, b.id, m.slug, m.name, m.yearFrom, m.yearTo])};`,
      )
    }
  }
  data.products.forEach((p, pi) => {
    const cat = categoryId.get(p.category)
    if (!cat) throw new Error(`Categoría desconocida en ${p.slug}: ${p.category}`)
    lines.push(
      'INSERT OR IGNORE INTO products (id, slug, name, name_key, part_number, part_key, part_brand, category_id, price_cents, cost_cents, ' +
        `description, image_path, image_alt, is_universal, active, is_demo, created_at, updated_at) VALUES ${row([
          p.id,
          p.slug,
          p.name,
          searchKey(p.name),
          p.partNumber,
          searchKey(p.partNumber),
          p.partBrand,
          cat,
          p.priceCents,
          p.costCents,
          p.description,
          p.image,
          p.imageAlt,
          p.universal,
          p.active,
          1,
          now,
          now,
        ])};`,
    )
    for (const c of p.compat) {
      const model = modelId.get(c.model)
      if (!model) throw new Error(`Modelo desconocido en ${p.slug}: ${c.model}`)
      lines.push(`INSERT OR IGNORE INTO product_compat (product_id, model_id, year_from, year_to) VALUES ${row([p.id, model, c.yearFrom, c.yearTo])};`)
    }
    p.movements.forEach((m, mi) => {
      const movementId = `019b1000-0005-7000-8000-${String(pi * 10 + mi + 1).padStart(12, '0')}`
      lines.push(
        `INSERT OR IGNORE INTO inventory_movements (id, product_id, kind, quantity, reason, is_demo, created_at) VALUES ${row([movementId, p.id, m.kind, m.quantity, 'Datos de prueba', 1, now])};`,
      )
    })
  })
  return `${lines.join('\n')}\n`
}

/** `wrangler d1 execute` sobre la base indicada. */
function wrangler(target: Target, args: string[]) {
  // `wrangler/bin` no está en los `exports` del paquete: se llega por su package.json.
  const pkg = createRequire(import.meta.url).resolve('wrangler/package.json')
  const bin = join(dirname(pkg), 'bin', 'wrangler.js')
  const where = target.remote ? ['--remote', '--env', 'staging'] : ['--local']
  return spawnSync(process.execPath, [bin, 'd1', 'execute', 'DB', ...where, ...args], { encoding: 'utf8' })
}

function main(argv: string[]): number {
  const check = checkTarget(argv)
  if (!check.ok) {
    console.error(`seed-catalog: ${check.message}`)
    return 1
  }
  const { target } = check
  const where = target.remote ? 'staging' : 'local'
  const count = wrangler(target, ['--command', 'SELECT COUNT(*) AS n FROM products', '--json'])
  if (count.status !== 0) {
    console.error(`seed-catalog: no se pudo leer la base ${where}. ¿Están aplicadas las migraciones?\n${count.stderr}`)
    return 1
  }
  const n = Number((JSON.parse(count.stdout) as { results: { n: number }[] }[])[0]?.results[0]?.n ?? 0)
  if (n > 0) {
    console.log(`seed-catalog: la base ${where} ya tiene ${n} productos; no se carga nada.`)
    return 0
  }
  const dir = mkdtempSync(join(tmpdir(), 'seed-catalog-'))
  try {
    const file = join(dir, 'catalogo-demo.sql')
    writeFileSync(file, buildSeedSql(catalogoDemo))
    const run = wrangler(target, ['--file', file, '--yes'])
    if (run.status !== 0) {
      console.error(`seed-catalog: falló la carga en la base ${where}.\n${run.stderr}`)
      return 1
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  console.log(`seed-catalog: ${catalogoDemo.products.length} productos de prueba cargados en la base ${where}.`)
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2))
}
