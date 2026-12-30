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

/** Deja la base vacía: borra todas las tablas, primero las que apuntan a otras, y el registro de migraciones. */
async function wipe(): Promise<void> {
  const { results } = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY sql LIKE '%REFERENCES%' DESC",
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

describe('Google y enlaces de los correos (005 CA1, CA4)', () => {
  const NOW = '2026-12-29T00:00:00.000Z'
  const user = (id: string, googleSub: string | null) =>
    env.DB.prepare("INSERT INTO users (id, email, name, role, google_sub, created_at, updated_at) VALUES (?, ? || '@ejemplo.test', 'Persona', 'cliente', ?, ?, ?)").bind(id, id, googleSub, NOW, NOW).run()
  const link = (hash: string, kind: string, userId: string, googleSub: string | null = null) =>
    env.DB.prepare('INSERT INTO account_links (token_hash, kind, user_id, google_sub, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)').bind(hash, kind, userId, googleSub, NOW, NOW).run()

  it('una cuenta de Google es de una sola persona, y muchas cuentas pueden no tenerla', async () => {
    await user('g1', 'sub-1')
    await expect(user('g2', 'sub-1')).rejects.toThrow(/UNIQUE/)
    await user('g3', null)
    await user('g4', null)
  })

  it('hay un enlace por cuenta y tipo, y solo el de Google lleva su identificador', async () => {
    await user('l1', null)
    await link('h1', 'recuperar', 'l1')
    await expect(link('h2', 'recuperar', 'l1')).rejects.toThrow(/UNIQUE/)
    await link('h3', 'confirmar', 'l1')
    await link('h4', 'google', 'l1', 'sub-9')
    await expect(link('h5', 'otro', 'l1')).rejects.toThrow(/CHECK/)
    await user('l2', null)
    await expect(link('h6', 'google', 'l2')).rejects.toThrow(/CHECK/)
    await expect(link('h7', 'recuperar', 'l2', 'sub-8')).rejects.toThrow(/CHECK/)
    await expect(link('h8', 'recuperar', 'nadie')).rejects.toThrow(/FOREIGN KEY/)
  })

  it('los límites admiten los cuatro valores nuevos y ninguno más', async () => {
    const attempt = (scope: string) => env.DB.prepare("INSERT INTO auth_attempts (id, scope, key_hash, created_at) VALUES ('t-' || ?1, ?1, 'k', ?2)").bind(scope, NOW).run()
    for (const scope of ['login_email', 'login_ip', 'signup_ip', 'password_user', 'google_ip', 'recover_ip', 'recover_email', 'confirm_user']) await attempt(scope)
    await expect(attempt('otro')).rejects.toThrow(/CHECK/)
  })
})

describe('migraciones versionadas (CA4, P8)', () => {
  it('hay al menos una migración', () => {
    expect(env.TEST_MIGRATIONS.length).toBeGreaterThan(0)
  })

  it('la última migración es la de productos en el panel (spec 007)', () => {
    expect(env.TEST_MIGRATIONS.at(-1)?.name).toBe('0006_productos_panel.sql')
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

  it('rehacer `auth_attempts` conserva sus filas e índices, y lo que hace la versión anterior sigue sirviendo (005, P8)', async () => {
    const before = env.TEST_MIGRATIONS.findIndex((m) => m.name === '0005_google_y_enlaces.sql')
    expect(before).toBeGreaterThan(0)
    await wipe()
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, before))
    const insertAttempt = (id: string) => env.DB.prepare("INSERT INTO auth_attempts (id, scope, key_hash, created_at) VALUES (?, 'login_ip', 'k', '2026-12-29')").bind(id).run()
    const insertUser = (id: string) => env.DB.prepare("INSERT INTO users (id, email, name, role, password_hash, created_at, updated_at) VALUES (?1, ?1 || '@ejemplo.test', 'Persona', 'cliente', 'h', 'a', 'a')").bind(id).run()
    const attempts = async () => (await env.DB.prepare('SELECT * FROM auth_attempts ORDER BY id').all()).results
    const indexes = async () => (await env.DB.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'auth_attempts' AND name NOT LIKE 'sqlite_%' ORDER BY name").all<{ name: string }>()).results.map((r) => r.name)
    await insertUser('u1')
    await insertAttempt('a1')
    await insertAttempt('a2')
    const [rows, names] = [await attempts(), await indexes()]
    expect(names).toEqual(['auth_attempts_created', 'auth_attempts_key'])

    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
    expect(await attempts()).toEqual(rows)
    expect(await indexes()).toEqual(names)
    await insertUser('u2')
    await insertAttempt('a3')
    expect(await attempts()).toHaveLength(3)
    expect(await env.DB.prepare('SELECT google_sub FROM users').all().then((r) => r.results)).toEqual([{ google_sub: null }, { google_sub: null }])
  })

  it('las piezas que ya existen quedan con versión 1, sin perder datos, y lo que hace la versión anterior sigue sirviendo (007, P8)', async () => {
    const before = env.TEST_MIGRATIONS.findIndex((m) => m.name === '0006_productos_panel.sql')
    expect(before).toBeGreaterThan(0)
    await wipe()
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, before))
    await env.DB.prepare("INSERT INTO categories (id, slug, name, title, drawing) VALUES ('c', 'balatas', 'Balatas', 'Balatas', 'balatas')").run()
    const insert = (id: string) =>
      env.DB.prepare(
        `INSERT INTO products (id, slug, name, name_key, part_number, part_key, category_id, price_cents, cost_cents, created_at, updated_at)
         VALUES (?1, ?1, 'Balata', 'balata', 'BD-1', 'bd1', 'c', 18500, NULL, 'a', 'a')`,
      )
        .bind(id)
        .run()
    const products = async () => (await env.DB.prepare('SELECT * FROM products ORDER BY id').all()).results
    await insert('p1')
    const [old] = await products()

    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
    expect(await products()).toEqual([{ ...old, version: 1 }])
    await insert('p2')
    expect((await products()).map((p) => p.version)).toEqual([1, 1])
    const { results } = await env.DB.prepare("SELECT name FROM pragma_index_info('products_active_name') ORDER BY seqno").all<{ name: string }>()
    expect(results.map((r) => r.name)).toEqual(['active', 'name_key', 'id'])
  })

  it('sobre una base en la migración N-1, aplicar la última deja el mismo esquema', async () => {
    const expected = await schema()
    await wipe()
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS.slice(0, -1))
    await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
    expect(await schema()).toEqual(expected)
  })
})
