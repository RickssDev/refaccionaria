import { env } from 'cloudflare:test'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApp, createUser, sessionCookie } from './helpers/auth'

// Spec 004, CA14 (TM11, OB1.a): qué queda en los registros técnicos y qué nunca.

type Entry = { level: string; message: string; request_id: string; actor_id?: string; context?: Record<string, unknown> }
let site: Awaited<ReturnType<typeof authApp>>
let lines: string[] = []
beforeEach(async () => {
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions'), env.DB.prepare('DELETE FROM auth_attempts'), env.DB.prepare('DELETE FROM auth_blocks')])
  site = await authApp()
  lines = []
  vi.spyOn(console, 'log').mockImplementation((l: unknown) => void lines.push(String(l)))
})
afterEach(() => vi.restoreAllMocks())
const entries = (message: string) => lines.map((l) => JSON.parse(l) as Entry).filter((e) => e.message === message)

describe('eventos (CA14)', () => {
  it('auth.login correcto lleva la petición y la cuenta', async () => {
    const user = await createUser()
    const res = await site.post('/login', { correo: user.email, clave: user.password })
    expect(entries('auth.login')).toMatchObject([{ level: 'info', request_id: res.headers.get('X-Request-Id'), context: { result: 'ok', account_id: user.id } }])
  })

  it('auth.login fallido dice el motivo, y la cuenta solo si se conoce', async () => {
    const [user, off] = [await createUser(), await createUser({ active: false })]
    const expired = await createUser({ role: 'empleado', mustChange: true, tempExpiresAt: '2026-12-01T00:00:00.000Z' })
    await site.post('/login', { correo: 'nadie@ejemplo.test', clave: 'cualquier cosa' })
    await site.post('/login', { correo: user.email, clave: 'no es la buena' })
    await site.post('/login', { correo: off.email, clave: off.password })
    await site.post('/login', { correo: expired.email, clave: expired.password })
    const seen = entries('auth.login')
    expect(seen.map((e) => e.context?.result)).toEqual(['failed', 'failed', 'failed', 'failed'])
    expect(new Set(seen.map((e) => e.context?.reason)).size).toBe(4)
    expect(seen.map((e) => e.context?.account_id)).toEqual([undefined, user.id, off.id, expired.id])
  })

  it('auth.blocked es un aviso con su alcance', async () => {
    for (let i = 0; i < 6; i++) await site.post('/login', { correo: 'nadie@ejemplo.test', clave: 'cualquier cosa' })
    expect(entries('auth.blocked')).toMatchObject([{ level: 'warn', context: { scope: 'login_email' } }])
  })

  it('auth.signup y auth.password_changed llevan la cuenta', async () => {
    const cookie = sessionCookie(await site.post('/registro', { nombre: 'Ana', correo: 'ana@ejemplo.test', clave: 'una frase propia' }))
    const id = (await env.DB.prepare("SELECT id FROM users WHERE email = 'ana@ejemplo.test'").first<{ id: string }>())?.id
    await site.post('/contrasena', { actual: 'una frase propia', nueva: 'otra frase distinta' }, { cookie })
    expect(entries('auth.signup')).toMatchObject([{ level: 'info', context: { result: 'ok', account_id: id } }])
    expect(entries('auth.password_changed')).toMatchObject([{ level: 'info', actor_id: id, context: { account_id: id } }])
  })

  it('access.denied dice la ruta registrada, sin identificadores, y el motivo', async () => {
    const cookie = await site.login(await createUser())
    lines = []
    const path = '/admin/personal/019b4000-0000-7000-8000-000000000001/rol'
    await site.post(path)
    await site.post(path, {}, { cookie })
    await site.post(path, {}, { cookie, origin: 'other' })
    const seen = entries('access.denied')
    expect(seen.map((e) => e.context)).toEqual(['no_login', 'role', 'origin'].map((reason) => ({ route: '/admin/personal/:id/rol', reason })))
    expect(seen.every((e) => e.level === 'warn')).toBe(true)
  })

  it('la línea final lleva quién hizo la petición solo si hay sesión', async () => {
    const user = await createUser()
    const cookie = await site.login(user)
    lines = []
    await site.get('/cuenta', { cookie })
    await site.get('/login')
    expect(entries('request.completed').map((e) => e.actor_id)).toEqual([user.id, undefined])
  })
})

it('ninguna línea lleva correo, nombre, contraseña, conexión ni token (TM11)', async () => {
  const [ip, clave, nueva] = ['198.51.100.77', 'frase muy secreta', 'otra frase secreta']
  const signup = await site.post('/registro', { nombre: 'Nombre Privado', correo: 'privado@ejemplo.test', clave }, { ip })
  const cookie = sessionCookie(signup) ?? ''
  await site.get('/cuenta', { cookie, ip })
  await site.post('/contrasena', { actual: 'incorrecta', nueva }, { cookie, ip })
  await site.post('/contrasena', { actual: clave, nueva }, { cookie, ip })
  await site.post('/salir', {}, { cookie, ip })
  const login = await site.post('/login', { correo: 'privado@ejemplo.test', clave: nueva }, { ip })
  expect(login.status).toBe(303)
  for (let i = 0; i < 6; i++) await site.post('/login', { correo: 'privado@ejemplo.test', clave }, { ip })
  const text = lines.join('\n')
  expect(entries('request.completed').length).toBeGreaterThanOrEqual(11)
  // Si los eventos no ocurrieron, no encontrar datos no prueba nada.
  expect(signup.status).toBe(303)
  const count = (m: string) => entries(m).length
  expect([count('auth.signup'), count('auth.password_changed'), count('auth.login'), count('auth.blocked')]).toEqual([1, 1, 6, 1])
  for (const secret of ['privado@', 'Nombre Privado', clave, nueva, 'incorrecta', ip, cookie.split('=')[1] ?? 'sin-token', sessionCookie(login)?.split('=')[1] ?? 'sin-token']) expect(text).not.toContain(secret)
})
