import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { type Clock, type TestUser, authApp, createUser, fastHash, fixedClock, rows, sessionCookie } from './helpers/auth'

// Spec 004, CA4, CA7 y CA12 (TM7, TM9): la sesión y su cookie.

type SessionRow = { token_hash: string; user_id: string; last_seen_at: string; expires_at: string }
const sessions = () => rows<SessionRow>('sessions')
const DAY = 86_400

let clock: Clock
let site: Awaited<ReturnType<typeof authApp>>
let cliente: TestUser
let empleado: TestUser

beforeEach(async () => {
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions'), env.DB.prepare('DELETE FROM auth_attempts'), env.DB.prepare('DELETE FROM auth_blocks')])
  clock = fixedClock()
  site = await authApp({ clock })
  cliente = await createUser({ role: 'cliente' })
  empleado = await createUser({ role: 'empleado' })
})

const isOpen = async (cookie: string, path = '/cuenta') => (await site.get(path, { cookie })).status === 200
const setCookie = (res: Response) => res.headers.getSetCookie().find((c) => c.startsWith('__Host-sesion=')) ?? ''

describe('cookie y token (TM7, TM9)', () => {
  it.each([
    ['cliente', () => cliente, 30 * DAY],
    ['personal', () => empleado, 12 * 3600],
  ] as const)('la cookie de %s es inaccesible para scripts y dura lo de su sesión', async (_label, who, maxAge) => {
    const header = setCookie(await site.post('/login', { correo: who().email, clave: who().password }))
    for (const flag of [/; HttpOnly/i, /; Secure/i, /; SameSite=Lax/i, /; Path=\/(;|$)/i]) expect(header).toMatch(flag)
    expect(header).not.toMatch(/; Domain=/i)
    expect(header).toMatch(new RegExp(`; Max-Age=${maxAge}(;|$)`, 'i'))
  })

  it('el token es largo y en la base solo queda su hash', async () => {
    const token = (await site.login(cliente)).split('=')[1] ?? ''
    expect(token.length).toBeGreaterThanOrEqual(43)
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
    const saved = await sessions()
    expect(saved).toHaveLength(1)
    expect(saved[0]?.token_hash).toBe(hex)
    expect(JSON.stringify(saved)).not.toContain(token)
  })

  it('entrar estrena token: el que alguien puso antes no queda abierto', async () => {
    const planted = `__Host-sesion=${'A'.repeat(43)}`
    const cookie = await site.login(cliente, { cookie: planted })
    expect(cookie).not.toBe(planted)
    expect(await isOpen(planted)).toBe(false)
    expect(await isOpen(cookie)).toBe(true)
  })

  it('entrar con otra sesión abierta cierra la anterior', async () => {
    const first = await site.login(cliente)
    const second = await site.login(empleado, { cookie: first })
    expect(await isOpen(first)).toBe(false)
    expect(await isOpen(second, '/empleado')).toBe(true)
  })
})

describe('salir (CA4)', () => {
  it('la sesión deja de servir, también para quien guardó una copia', async () => {
    const cookie = await site.login(cliente)
    expect(await isOpen(cookie)).toBe(true)
    const res = await site.post('/salir', {}, { cookie })
    expect(res.status).toBe(303)
    expect(res.headers.get('Location')).toBe('/login')
    expect(setCookie(res)).toMatch(/^__Host-sesion=;.*Max-Age=0/i)
    expect(await isOpen(cookie)).toBe(false)
    expect(await sessions()).toHaveLength(0)
  })

  it('sin sesión, responde lo mismo', async () => {
    const res = await site.post('/salir')
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/login'])
  })

  it('no cierra las sesiones de otras personas', async () => {
    const other = await site.login(empleado)
    await site.post('/salir', {}, { cookie: await site.login(cliente) })
    expect(await isOpen(other, '/empleado')).toBe(true)
  })
})

describe('vencimiento (CA4)', () => {
  it('cliente: 30 días sin uso, y cada visita los reinicia', async () => {
    const cookie = await site.login(cliente)
    clock.advance({ days: 29 })
    expect(await isOpen(cookie)).toBe(true)
    clock.advance({ days: 29 })
    expect(await isOpen(cookie)).toBe(true)
    clock.advance({ days: 30, minutes: 1 })
    expect(await isOpen(cookie)).toBe(false)
  })

  it('cliente: se renueva como mucho una vez por hora, y entonces reenvía la cookie', async () => {
    const cookie = await site.login(cliente)
    const before = (await sessions())[0]
    clock.advance({ minutes: 59 })
    expect(setCookie(await site.get('/cuenta', { cookie }))).toBe('')
    expect((await sessions())[0]).toEqual(before)
    clock.advance({ minutes: 2 })
    const renewed = await site.get('/cuenta', { cookie })
    expect(setCookie(renewed)).toContain(`${cookie};`)
    expect(setCookie(renewed)).toMatch(new RegExp(`Max-Age=${30 * DAY}(;|$)`, 'i'))
    expect((await sessions())[0]?.last_seen_at).toBe(clock.now().toISOString())
  })

  it('personal: 12 horas desde que entró, aunque no deje de usarla', async () => {
    const cookie = await site.login(empleado)
    for (let h = 0; h < 11; h++) {
      clock.advance({ hours: 1 })
      const res = await site.get('/empleado', { cookie })
      expect(res.status, `hora ${h + 1}`).toBe(200)
      expect(setCookie(res)).toBe('')
    }
    clock.advance({ hours: 1, minutes: 1 })
    expect(await isOpen(cookie, '/empleado')).toBe(false)
  })

  it('una cuenta desactivada pierde el acceso en la siguiente petición', async () => {
    const cookie = await site.login(empleado)
    await env.DB.prepare('UPDATE users SET active = 0 WHERE id = ?').bind(empleado.id).run()
    expect(await isOpen(cookie, '/empleado')).toBe(false)
  })
})

describe('credencial sustituida mientras se verifica (TM7)', () => {
  it.each([
    ['la contraseña', "UPDATE users SET password_hash = 'v1$otra contraseña' WHERE id = ?"],
    ['el rol', "UPDATE users SET role = 'admin' WHERE id = ?"],
    ['el estado', 'UPDATE users SET active = 0 WHERE id = ?'],
  ])('si cambia %s, no queda ninguna sesión', async (_label, sql) => {
    const { createSession } = await import('../src/server/auth/session')
    const verified = { id: empleado.id, role: empleado.role, passwordHash: fastHash(empleado.password) }
    await env.DB.prepare(sql).bind(empleado.id).run()
    expect(await createSession(env.DB, verified, clock.now())).toBeNull()
    expect(await sessions()).toHaveLength(0)
  })

  it('sin cambios, la sesión se crea', async () => {
    const { createSession } = await import('../src/server/auth/session')
    expect(await createSession(env.DB, { id: empleado.id, role: empleado.role, passwordHash: fastHash(empleado.password) }, clock.now())).not.toBeNull()
    expect(await sessions()).toHaveLength(1)
  })
})

describe('cambiar la contraseña propia (CA7)', () => {
  const NUEVA = 'otra frase distinta'
  const enter = (clave: string) => site.post('/login', { correo: cliente.email, clave })
  const hashOf = async () => (await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(cliente.id).first<{ password_hash: string }>())?.password_hash

  it('con la actual incorrecta no cambia nada', async () => {
    const here = await site.login(cliente)
    const there = await site.login(cliente)
    const [hash, open] = [await hashOf(), await sessions()]
    expect((await site.post('/contrasena', { actual: 'no es esta', nueva: NUEVA }, { cookie: here })).status).toBe(422)
    expect(await hashOf()).toBe(hash)
    expect(await sessions()).toEqual(open)
    expect(await isOpen(there)).toBe(true)
  })

  it('con la correcta sirve la nueva, falla la vieja, se cierran las demás y esta sigue abierta', async () => {
    const here = await site.login(cliente)
    const there = await site.login(cliente)
    const res = await site.post('/contrasena', { actual: cliente.password, nueva: NUEVA }, { cookie: here })
    expect(res.status).toBe(303)
    expect(res.headers.get('Location')).toMatch(/^\/cuenta(\?|$)/)
    expect(await isOpen(sessionCookie(res) ?? here)).toBe(true)
    expect(await isOpen(there)).toBe(false)
    expect((await enter(cliente.password)).status).toBe(401)
    expect((await enter(NUEVA)).status).toBe(303)
  })

  it('una nueva que no cumple las reglas tampoco cambia nada', async () => {
    const cookie = await site.login(cliente)
    const hash = await hashOf()
    for (const nueva of ['corta', 'password', 'x'.repeat(129)]) {
      expect((await site.post('/contrasena', { actual: cliente.password, nueva }, { cookie })).status, nueva.slice(0, 10)).toBe(422)
    }
    expect(await hashOf()).toBe(hash)
  })
})

// Spec 005, CA10: el dueño recibe un correo cada vez que cambia su contraseña.
describe('aviso de cambio de contraseña (005)', () => {
  const NUEVA = 'otra frase distinta'

  it('al cambiarla desde su cuenta; si no cambió, no llega', async () => {
    const cookie = await site.login(cliente)
    await site.post('/contrasena', { actual: 'no es esta', nueva: NUEVA }, { cookie })
    expect(site.mail.sent).toHaveLength(0)
    expect((await site.post('/contrasena', { actual: cliente.password, nueva: NUEVA }, { cookie })).status).toBe(303)
    expect(site.mail.sent.map((m) => [m.kind, m.to, m.subject])).toEqual([['aviso', cliente.email, 'Cambió tu contraseña']])
    expect(JSON.stringify(site.mail.sent)).not.toContain(NUEVA)
  })

  it('al poner la propia tras la temporal', async () => {
    const user = await createUser({ role: 'empleado', mustChange: true, tempExpiresAt: '2027-01-01T00:00:00.000Z' })
    const cookie = sessionCookie(await site.post('/login', { correo: user.email, clave: user.password }))
    expect((await site.post('/contrasena', { nueva: NUEVA }, { cookie })).headers.get('Location')).toBe('/empleado')
    expect(site.mail.to(user.email).map((m) => m.kind)).toEqual(['aviso'])
  })

  it('si el correo no sale, la contraseña ya cambió', async () => {
    site.mail.fail()
    const cookie = await site.login(cliente)
    expect((await site.post('/contrasena', { actual: cliente.password, nueva: NUEVA }, { cookie })).status).toBe(303)
    expect((await site.post('/login', { correo: cliente.email, clave: NUEVA })).status).toBe(303)
  })
})
