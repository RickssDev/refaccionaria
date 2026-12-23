import { env } from 'cloudflare:test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApp, createUser, fastHash, sessionCookie } from './helpers/auth'

// Spec 004, CA8: con la base caída nadie entra ni pasa, y la página lo dice sin detalles.

const SECRET = 'D1_ERROR: SQLITE_BUSY database is locked at users.ts:42'
const fail = () => Promise.reject(new Error(SECRET))
const stmt = { bind: () => stmt, all: fail, first: fail, run: fail, raw: fail }
const DB = { prepare: () => stmt, batch: fail, exec: fail } as unknown as D1Database
const cookie = `__Host-sesion=${'A'.repeat(43)}`

let lines: string[] = []
beforeEach(() => {
  lines = []
  vi.spyOn(console, 'log').mockImplementation((l: unknown) => void lines.push(String(l)))
})
afterEach(() => vi.restoreAllMocks())

it.each([
  ['POST', '/login', { correo: 'ana@ejemplo.test', clave: 'una frase propia' }],
  ['POST', '/registro', { nombre: 'Ana', correo: 'ana@ejemplo.test', clave: 'una frase propia' }],
  ['POST', '/salir', {}],
  ['GET', '/cuenta', {}],
  ['GET', '/empleado', {}],
  ['GET', '/admin/personal', {}],
  ['POST', '/contrasena', { actual: 'una frase propia', nueva: 'otra frase distinta' }],
] as [string, string, Record<string, string>][])('%s %s → 503 con página propia', async (method, path, fields) => {
  const site = await authApp({ bindings: { DB } })
  const res = method === 'GET' ? await site.get(path, { cookie }) : await site.post(path, fields, { cookie })
  expect(res.status).toBe(503)
  expect(res.headers.get('Retry-After')).toBe('60')
  expect(res.headers.get('Cache-Control')).toBe('no-store')
  const html = await res.text()
  expect(html).toContain('<h1>')
  expect(html).not.toMatch(/SQLITE|D1_ERROR|locked|users\.ts/)
  const failed = lines.map((l) => JSON.parse(l) as { level: string; message: string; context?: unknown }).filter((e) => e.message === 'auth.unavailable')
  expect(failed).toMatchObject([{ level: 'error', context: { route: path, error_name: 'Error' } }])
  expect(lines.join('\n')).not.toMatch(/database is locked|ana@/)
})

describe('la base falla después de guardar', () => {
  /** La base de verdad, menos las consultas que empiezan así. */
  const without = (sql: RegExp) =>
    new Proxy(env.DB, {
      get(db, key) {
        if (key === 'prepare') return (query: string) => { if (sql.test(query)) throw new Error(SECRET); return db.prepare(query) }
        const value = Reflect.get(db, key) as unknown
        return typeof value === 'function' ? value.bind(db) : value
      },
    })
  const CLEANUP = /^DELETE FROM auth_/
  const warned = () => lines.filter((l) => l.includes('auth.cleanup_failed'))

  it.each([
    ['la limpieza', CLEANUP, 'v1'],
    ['rehacer el hash', /^UPDATE users SET password_hash = \? WHERE/, 'v0'],
  ] as const)('entrar no se pierde si falla %s', async (_label, sql, version) => {
    const user = await createUser({ passwordHash: fastHash('una frase de prueba', version) })
    const site = await authApp({ bindings: { DB: without(sql) } })
    const res = await site.post('/login', { correo: user.email, clave: user.password })
    expect(res.status).toBe(303)
    expect(sessionCookie(res)).not.toBeNull()
    expect(warned().length).toBeGreaterThan(0)
    expect(lines.join('\n')).not.toMatch(/database is locked/)
  })

  it('el cambio de contraseña se confirma y queda en los registros', async () => {
    const user = await createUser()
    const as = await (await authApp()).login(user)
    const site = await authApp({ bindings: { DB: without(CLEANUP) } })
    expect((await site.post('/contrasena', { actual: user.password, nueva: 'otra frase distinta' }, { cookie: as })).status).toBe(303)
    expect(lines.join('\n')).toContain('auth.password_changed')
    expect(warned()).toHaveLength(1)
  })

  it('reemplazar la temporal queda en los registros aunque no se pueda abrir la sesión nueva', async () => {
    const user = await createUser({ role: 'empleado', password: 'ABCD-EFGH-JKMN', mustChange: true, tempExpiresAt: '2026-12-25T00:00:00.000Z' })
    const as = await (await authApp()).login(user)
    const site = await authApp({ bindings: { DB: without(/^INSERT INTO sessions/) } })
    expect((await site.post('/contrasena', { nueva: 'mi frase propia' }, { cookie: as })).status).toBe(503)
    expect(await env.DB.prepare('SELECT must_change_password FROM users WHERE id = ?').bind(user.id).first()).toEqual({ must_change_password: 0 })
    expect(lines.join('\n')).toContain('auth.password_changed')
  })

  it('si la cuenta se creó pero no se pudo abrir la sesión, no dice que nada cambió', async () => {
    const site = await authApp({ bindings: { DB: without(/^INSERT INTO sessions/) } })
    const res = await site.post('/registro', { nombre: 'Ana', correo: 'a-medias@ejemplo.test', clave: 'una frase propia' })
    expect(res.status).toBe(503)
    expect(await env.DB.prepare("SELECT 1 FROM users WHERE email = 'a-medias@ejemplo.test'").first()).not.toBeNull()
    expect(await res.text()).not.toMatch(/no cambió nada/i)
  })
})

it('sin cookie, la página de entrar sigue abriendo', async () => {
  const site = await authApp({ bindings: { DB } })
  expect((await site.get('/login')).status).toBe(200)
})
