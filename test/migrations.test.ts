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

// Va antes de las pruebas que vacían la base.
describe('tablas de cuentas (004 CA13, TM10)', () => {
  const NOW = '2026-12-23T00:00:00.000Z'
  const event = (id: string, result = 'hecho', verb: 'INSERT' | 'INSERT OR REPLACE' = 'INSERT') => {
    const sql =
      verb === 'INSERT'
        ? "INSERT INTO audit_events (id, created_at, action, resource_type, resource_id, result) VALUES (?, ?, 'staff.created', 'user', 'u1', ?)"
        : "INSERT OR REPLACE INTO audit_events (id, created_at, action, resource_type, resource_id, result) VALUES (?, ?, 'staff.created', 'user', 'u1', ?)"
    return env.DB.prepare(sql).bind(id, NOW, result).run()
  }
  const results = async (id: string) =>
    (await env.DB.prepare('SELECT result FROM audit_events WHERE id = ?').bind(id).all<{ result: string }>()).results.map((r) => r.result)
  const user = (id: string, email: string) =>
    env.DB.prepare("INSERT INTO users (id, email, name, role, created_at, updated_at) VALUES (?, ?, 'Persona', 'cliente', ?, ?)").bind(id, email, NOW, NOW).run()

  it('un evento de auditoría no se modifica, no se borra y no se reemplaza', async () => {
    await event('e1')
    await expect(env.DB.prepare("UPDATE audit_events SET result = 'rechazado' WHERE id = 'e1'").run()).rejects.toThrow(/solo anexar/)
    await expect(env.DB.prepare("DELETE FROM audit_events WHERE id = 'e1'").run()).rejects.toThrow(/solo anexar/)
    await expect(event('e1', 'rechazado', 'INSERT OR REPLACE')).rejects.toThrow(/solo anexar/)
    expect(await results('e1')).toEqual(['hecho'])
  })

  it('otro evento sí se anexa, y su resultado es de una lista cerrada', async () => {
    await event('e2', 'rechazado')
    expect(await results('e2')).toEqual(['rechazado'])
    await expect(event('e3', 'otro')).rejects.toThrow(/CHECK/)
  })

  it('el correo no se repite ni se guarda con mayúsculas o espacios', async () => {
    await user('u1', 'ana@ejemplo.test')
    await expect(user('u2', 'ana@ejemplo.test')).rejects.toThrow(/UNIQUE/)
    await expect(user('u3', 'Beto@ejemplo.test')).rejects.toThrow(/CHECK/)
    await expect(user('u4', ' beto@ejemplo.test')).rejects.toThrow(/CHECK/)
  })

  it('la sal de los límites son 32 bytes al azar', async () => {
    const row = await env.DB.prepare("SELECT value FROM app_meta WHERE key = 'throttle_salt'").first<{ value: string }>()
    expect(row?.value).toMatch(/^[0-9a-f]{64}$/)
    expect(new Set(row?.value).size).toBeGreaterThan(4)
  })
})

describe('migraciones versionadas (CA4, P8)', () => {
  it('hay al menos una migración', () => {
    expect(env.TEST_MIGRATIONS.length).toBeGreaterThan(0)
  })

  it('la última migración es la de las cuentas (spec 004)', () => {
    expect(env.TEST_MIGRATIONS.at(-1)?.name).toBe('0004_cuentas.sql')
  })

  // Spec 002, TM5: "Lo que más se pide" busca las ventas de 30 días por este índice.
  it('los movimientos tienen índice por tipo y fecha', async () => {
    const { results } = await env.DB.prepare("SELECT name FROM pragma_index_info('inventory_movements_kind_date') ORDER BY seqno").all<{ name: string }>()
    expect(results.map((r) => r.name)).toEqual(['kind', 'created_at'])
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
