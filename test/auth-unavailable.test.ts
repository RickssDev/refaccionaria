import { env } from 'cloudflare:test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApp, clearAccess, cookieOf, createUser, fastHash, sessionCookie } from './helpers/auth'
import { addLink } from './helpers/correo'
import { enter, fakeGoogle, person } from './helpers/google'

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

  it('recuperar no se pierde si no se puede cerrar la otra sesión de este navegador (005 CA5)', async () => {
    await clearAccess()
    const [user, other] = [await createUser(), await createUser()]
    const session = await (await authApp()).login(other)
    const link = `__Host-recuperar=${await addLink('recuperar', user.id, { expiresAt: '2027-06-01T00:00:00.000Z' })}`
    const site = await authApp({ bindings: { DB: without(/^DELETE FROM sessions WHERE token_hash/) } })
    const res = await site.post('/recuperar/nueva', { nueva: 'otra frase distinta' }, { cookie: `${session}; ${link}` })
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/login'])
    expect(res.headers.getSetCookie().filter((c) => /^__Host-(sesion|recuperar)=;/.test(c))).toHaveLength(2)
    expect(warned()).toHaveLength(1)
  })

  it('un alta o una unión con Google ya guardada queda en los registros aunque no se abra la sesión (005 CA16)', async () => {
    await clearAccess()
    const google = fakeGoogle()
    const site = await authApp({ google: google.client, bindings: { DB: without(/^INSERT INTO sessions/) } })
    const [vouched, joined] = [await createUser({ email: 'a.medias@gmail.com', confirmed: true }), await createUser({ email: 'a.medias@otro.example' })]
    expect((await enter(site, google, person({ email: 'alta.a.medias@gmail.com' }))).status).toBe(503)
    expect((await enter(site, google, person({ email: vouched.email }))).status).toBe(503)
    const union = cookieOf(await enter(site, google, person({ email: joined.email })), '__Host-union') ?? ''
    expect((await site.post('/login/google/unir', { clave: joined.password }, { cookie: union })).status).toBe(503)
    const seen = lines.map((l) => JSON.parse(l) as { message: string; context?: { result?: string; account_id?: string } }).filter((e) => e.message === 'auth.google')
    expect(seen.map((e) => e.context?.result)).toEqual(['created', 'linked', 'password_required', 'linked'])
    expect(seen.slice(1).map((e) => e.context?.account_id)).toEqual([vouched.id, joined.id, joined.id])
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
