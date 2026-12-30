import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { read } from './helpers'
import { temporaryDb } from './local-db'

// Spec 004, CA15: cuentas con contraseña conocida, solo en la D1 de este equipo.

let site: Awaited<ReturnType<typeof temporaryDb>>
let script: typeof import('../scripts/seed-accounts')
beforeAll(async () => {
  script = await import('../scripts/seed-accounts')
  site = await temporaryDb()
}, 120_000)
afterAll(() => site?.close())
const users = () => site.rows('SELECT id, email, role, active, must_change_password, temp_expires_at FROM users ORDER BY id')

it.each([['--remote'], ['--env', 'staging'], ['--env=production'], ['--otra']])('se niega con %s', (...args) => {
  expect(script.parseArgs(args).ok).toBe(false)
})

describe('cuentas de prueba', () => {
  const NOW = new Date('2026-12-23T18:00:00.000Z')

  it('crea una por rol y por estado, y repetirlo las deja igual sin tocar las demás', async () => {
    await site.exec("INSERT INTO users (id, email, name, role, created_at, updated_at) VALUES ('mia', 'mia@ejemplo.test', 'Mía', 'admin', '2026', '2026')")
    await script.seedAccounts(site.db, NOW)
    const first = await users()
    const states = first.filter((u) => u.id !== 'mia').map((u) => `${u.role} ${u.active === 0 ? 'desactivada' : u.must_change_password === 0 ? 'activa' : String(u.temp_expires_at) > NOW.toISOString() ? 'pendiente' : 'vencida'}`)
    expect(states.sort()).toEqual(['admin activa', 'cliente activa', 'cliente activa', 'cliente activa', 'empleado activa', 'empleado desactivada', 'empleado pendiente', 'empleado vencida'])
    await site.exec("UPDATE users SET active = 1, role = 'admin' WHERE id <> 'mia'")
    await site.exec("INSERT INTO sessions (token_hash, user_id, created_at, last_seen_at, expires_at) SELECT 'x' || id, id, '2026', '2026', '2027' FROM users")
    await site.exec("INSERT INTO auth_attempts (id, scope, key_hash, created_at) VALUES ('a', 'login_ip', 'k', '2026')")
    await site.exec("INSERT INTO auth_blocks (scope, key_hash, blocked_until) VALUES ('login_ip', 'k', '2027')")
    await script.seedAccounts(site.db, NOW)
    expect(await users()).toEqual(first)
    expect((await site.rows('SELECT user_id FROM sessions')).map((s) => s.user_id)).toEqual(['mia'])
    expect(await site.rows('SELECT id FROM auth_attempts')).toHaveLength(0)
    expect(await site.rows('SELECT scope FROM auth_blocks')).toHaveLength(0)
  })

  // Spec 005 (CA7, CA9): cómo entra cada cliente.
  it('hay un cliente sin confirmar, uno confirmado y uno que solo entra con Google, y repetirlo borra sus enlaces', async () => {
    const access = () => site.rows("SELECT email_verified_at IS NOT NULL AS confirmado, password_hash IS NOT NULL AS clave, google_sub IS NOT NULL AS google FROM users WHERE role = 'cliente' ORDER BY id")
    const expected = [
      { confirmado: 0, clave: 1, google: 0 },
      { confirmado: 1, clave: 1, google: 0 },
      { confirmado: 1, clave: 0, google: 1 },
    ]
    await script.seedAccounts(site.db, NOW)
    expect(await access()).toEqual(expected)
    await site.exec("INSERT INTO account_links (token_hash, kind, user_id, created_at, expires_at) SELECT 'h' || id, 'recuperar', id, '2026', '2027' FROM users")
    await site.exec("UPDATE users SET google_sub = 'otro-' || id, password_hash = 'h', email_verified_at = NULL WHERE role = 'cliente'")
    await script.seedAccounts(site.db, NOW)
    expect(await access()).toEqual(expected)
    expect((await site.rows('SELECT user_id FROM account_links')).map((l) => l.user_id)).toEqual(['mia'])
  })

  it('el comando corre con node y dice con qué entrar', async () => {
    expect((JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts['cuentas:prueba']).toBe('node scripts/seed-accounts.ts')
    const run = site.script('scripts/seed-accounts.ts')
    expect(run.status, run.stderr).toBe(0)
    for (const a of script.ACCOUNTS) expect(run.stdout).toContain(a.email)
    expect(site.script('scripts/seed-accounts.ts', '--remote').status).toBe(1)
  }, 90_000)
})
