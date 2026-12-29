import { env } from 'cloudflare:test'
import { beforeEach, expect, it } from 'vitest'
import { type Clock, authApp, createUser, fastHash, fixedClock, sessionCookie } from './helpers/auth'

// Spec 004, CA2 y CA5: reemplazar la contraseña temporal.

const TEMPORAL = 'ABCD-EFGH-JKMN'
let clock: Clock
let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await env.DB.batch(['DELETE FROM sessions', 'DELETE FROM auth_attempts', 'DELETE FROM auth_blocks', 'DELETE FROM users'].map((sql) => env.DB.prepare(sql)))
  clock = fixedClock()
  site = await authApp({ clock })
})
const withTemp = (extra: object = {}) => createUser({ role: 'empleado', password: TEMPORAL, mustChange: true, tempExpiresAt: '2026-12-23T19:00:00.000Z', ...extra })
const enter = async (email: string, clave = TEMPORAL) => sessionCookie(await site.post('/login', { correo: email, clave })) ?? ''
const saved = (id: string) => env.DB.prepare('SELECT password_hash, must_change_password FROM users WHERE id = ?').bind(id).first()
const untouched = { password_hash: fastHash(TEMPORAL), must_change_password: 1 }

it('vencida con la sesión abierta, ya no se puede reemplazar', async () => {
  const user = await withTemp()
  const cookie = await enter(user.email)
  clock.advance({ minutes: 61 })
  const res = await site.post('/contrasena', { nueva: 'mi frase propia' }, { cookie })
  expect(res.status).toBe(422)
  expect(await res.text()).toContain('Tu contraseña temporal ya venció')
  expect(await saved(user.id)).toEqual(untouched)
})

it('repetirla muchas veces se bloquea sin calcular más hashes', async () => {
  const user = await withTemp()
  const cookie = await enter(user.email)
  for (let i = 0; i < 5; i += 1) expect((await site.post('/contrasena', { nueva: TEMPORAL }, { cookie })).status).toBe(422)
  const before = { ...site.passwords.calls }
  const res = await site.post('/contrasena', { nueva: 'mi frase propia' }, { cookie })
  expect(res.status).toBe(429)
  expect(res.headers.get('Retry-After')).toBe('900')
  expect(await res.text()).toContain('Espera 15 minutos')
  expect(site.passwords.calls).toEqual(before)
  expect(await saved(user.id)).toEqual(untouched)
})

it('una de las más usadas no la reemplaza', async () => {
  const user = await withTemp()
  const res = await site.post('/contrasena', { nueva: 'password' }, { cookie: await enter(user.email) })
  expect(res.status).toBe(422)
  expect(await res.text()).toContain('Es una de las contraseñas más usadas.')
  expect(await saved(user.id)).toEqual(untouched)
})

it('con un hash de parámetros viejos, entrar sin guiones no la deja inservible', async () => {
  const user = await withTemp({ passwordHash: fastHash(TEMPORAL, 'v0') })
  expect(await enter(user.email, 'abcdefghjkmn')).not.toBe('')
  expect(await enter(user.email)).not.toBe('')
})
