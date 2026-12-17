import { applyD1Migrations, env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'

type Row = { type: string; name: string; sql: string | null }

/** Esquema de la aplicación (sin tablas internas de SQLite, D1 ni el registro de migraciones). */
async function schema(): Promise<Row[]> {
  const { results } = await env.DB.prepare(
    "SELECT type, name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations' ORDER BY type, name",
  ).all<Row>()
  return results
}

/** Deja la base vacía: borra todas las tablas, incluido el registro de migraciones. */
async function wipe(): Promise<void> {
  const { results } = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'",
  ).all<{ name: string }>()
  for (const { name } of results) {
    // Los identificadores no se pueden parametrizar; el nombre sale de sqlite_master, no de una entrada externa.
    // eslint-disable-next-line no-restricted-syntax
    await env.DB.exec(`DROP TABLE "${name.replaceAll('"', '""')}"`)
  }
}

describe('migraciones versionadas (CA4, P8)', () => {
  it('hay al menos una migración', () => {
    expect(env.TEST_MIGRATIONS.length).toBeGreaterThan(0)
  })

  it('la última migración es la del catálogo (spec 003)', () => {
    expect(env.TEST_MIGRATIONS.at(-1)?.name).toBe('0002_catalogo.sql')
  })

  it('sobre una base vacía, todas las migraciones dejan el esquema esperado', async () => {
    const expected = await schema()
    await wipe()
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
    expect(await schema()).toEqual(expected)
    expect(expected.length).toBeGreaterThan(0)
  })

  it('sobre una base en la migración N-1, aplicar la última deja el mismo esquema', async () => {
    const expected = await schema()
    await wipe()
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, -1))
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
    expect(await schema()).toEqual(expected)
  })
})
