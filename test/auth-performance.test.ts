import { env } from 'cloudflare:test'
import { beforeAll, expect, it } from 'vitest'
import { passwordHasher } from '../src/server/auth/password'
import { createApp } from '../src/server/app'
import { PASSWORD, createUser } from './helpers/auth'
import { addLink } from './helpers/correo'
import { BASE, testEnv } from './helpers/test-env'

// Spec 004, requisito de rapidez (P20): entrar y registrarse con el hash real, p95 menor de 2 s.
// Cada envío va desde otra conexión para medir el trabajo y no el límite de intentos.

// El envío ocurre después de responder: no cuenta en la medida, pero se espera antes de seguir.
const pending: Promise<unknown>[] = []
const app = createApp({ defer: (work) => void pending.push(work) })
const emails = Array.from({ length: 10 }, (_, i) => `rapidez${i}@ejemplo.test`)
beforeAll(async () => {
  const passwordHash = passwordHasher.hash(PASSWORD)
  for (const email of emails) await createUser({ email, passwordHash })
})
let connection = 0
async function send(path: string, fields: Record<string, string>, cookie = '') {
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded', 'Sec-Fetch-Site': 'same-origin', 'CF-Connecting-IP': `198.51.100.${++connection}`, Cookie: cookie }
  // El reloj de workerd solo avanza con entrada y salida: la consulta a D1 posterior lo pone al día.
  const start = Date.now()
  const res = await app.request(BASE + path, { method: 'POST', headers, body: new URLSearchParams(fields).toString() }, testEnv())
  await env.DB.prepare('SELECT 1').first()
  return { status: res.status, ms: Date.now() - start }
}
const p95 = (ms: number[]) => [...ms].sort((a, b) => a - b)[Math.ceil(ms.length * 0.95) - 1] ?? Infinity

it('20 entradas y 20 registros, uno tras otro', async () => {
  const [logins, signups] = [[] as number[], [] as number[]]
  for (let i = 0; i < 20; i++) {
    const login = await send('/login', { correo: emails[i % 10] ?? '', clave: PASSWORD })
    const signup = await send('/registro', { nombre: 'Nueva', correo: `nueva${i}@ejemplo.test`, clave: PASSWORD })
    expect([login.status, signup.status]).toEqual([303, 303])
    logins.push(login.ms)
    signups.push(signup.ms)
  }
  console.info(`p95 entrar ${p95(logins)} ms · registro ${p95(signups)} ms`)
  expect(p95(logins)).toBeGreaterThan(0)
  expect(p95(logins)).toBeLessThan(2000)
  expect(p95(signups)).toBeLessThan(2000)
}, 60_000)

it('10 entradas a la vez, de cuentas y conexiones distintas, sin error', async () => {
  const all = await Promise.all(emails.map((correo) => send('/login', { correo, clave: PASSWORD })))
  expect(all.map((r) => r.status)).toEqual(emails.map(() => 303))
}, 60_000)

// Spec 005: pedir y completar la recuperación, también con el hash real.
it('20 recuperaciones, de pedir el enlace a guardar la contraseña', async () => {
  const [asks, saves] = [[] as number[], [] as number[]]
  for (let i = 0; i < 20; i++) {
    const user = await createUser()
    const ask = await send('/recuperar', { correo: user.email })
    await Promise.all(pending.splice(0))
    const token = await addLink('recuperar', user.id, { expiresAt: '2099-01-01T00:00:00.000Z' })
    const save = await send('/recuperar/nueva', { nueva: `otra frase distinta ${i}` }, `__Host-recuperar=${token}`)
    expect([ask.status, save.status]).toEqual([200, 303])
    asks.push(ask.ms)
    saves.push(save.ms)
  }
  console.info(`p95 pedir ${p95(asks)} ms · guardar ${p95(saves)} ms`)
  expect(p95(saves)).toBeGreaterThan(0)
  expect(p95(asks)).toBeLessThan(2000)
  expect(p95(saves)).toBeLessThan(2000)
}, 60_000)
