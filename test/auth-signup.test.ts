import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { authApp, createUser, fastHash, rows, sessionCookie } from './helpers/auth'

// Spec 004, CA1 y CA2: registro de clientes.

type UserRow = { id: string; email: string; name: string; role: string; active: number; password_hash: string; must_change_password: number }
let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions'),
    env.DB.prepare('DELETE FROM auth_attempts'),
    env.DB.prepare('DELETE FROM auth_blocks'),
    env.DB.prepare('DELETE FROM account_links'),
    env.DB.prepare('DELETE FROM users'),
  ])
  site = await authApp()
})
const NUEVA = { nombre: 'Jorge Medina', correo: 'Jorge.Medina@Ejemplo.TEST ', clave: 'cafe con leche' }

describe('crear cuenta (CA1)', () => {
  it('crea un cliente, lo deja dentro y muestra su nombre', async () => {
    const res = await site.post('/registro', NUEVA)
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/cuenta'])
    expect(await rows<UserRow>('users')).toMatchObject([
      { email: 'jorge.medina@ejemplo.test', name: 'Jorge Medina', role: 'cliente', active: 1, must_change_password: 0, password_hash: fastHash(NUEVA.clave) },
    ])
    const html = await (await site.get('/cuenta', { cookie: sessionCookie(res) })).text()
    expect(html).toContain('Mi cuenta')
    expect(html).toContain('Jorge Medina')
  })

  it.each([
    ['nombre', { nombre: '  ' }],
    ['correo', { correo: 'jorge.medina@' }],
    ['clave', { clave: 'cor7a' }],
    ['clave', { clave: 'x'.repeat(129) }],
    ['clave', { clave: 'Password' }],
  ])('un %s que no sirve se dice junto al campo y conserva lo demás', async (field, change) => {
    const sent = { ...NUEVA, correo: 'jorge@ejemplo.test', ...change }
    const res = await site.post('/registro', sent)
    expect(res.status).toBe(422)
    const html = await res.text()
    const input = html.match(new RegExp(`<input[^>]*name="${field}"[^>]*>`))?.[0] ?? ''
    expect(input).toContain('aria-invalid="true"')
    expect(input).toMatch(new RegExp(`aria-describedby="[^"]*${field}-error`))
    expect(html).toMatch(new RegExp(`id="${field}-error"[^>]*><svg[\\s\\S]*?</svg><span>[^<]{10,}`))
    expect(html.match(/aria-invalid="true"/g)).toHaveLength(1)
    if (field !== 'nombre') expect(html).toContain('value="Jorge Medina"')
    if (field !== 'correo') expect(html).toContain('value="jorge@ejemplo.test"')
    expect(html).not.toContain(sent.clave)
    expect(await rows('users')).toHaveLength(0)
    expect(sessionCookie(res)).toBeNull()
  })

  it('dice por qué se rechaza cada contraseña', async () => {
    const reason = async (clave: string) => (await (await site.post('/registro', { ...NUEVA, clave })).text()).match(/id="clave-error"[^>]*><svg[\s\S]*?<\/svg><span>([^<]+)/)?.[1]
    const reasons = [await reason('corta'), await reason('x'.repeat(129)), await reason('password')]
    expect(new Set(reasons).size).toBe(3)
    expect(reasons[0]).toContain('8')
    expect(reasons[1]).toContain('128')
  })
})

describe('correo repetido (CA1)', () => {
  it('no crea otra cuenta, no toca la existente e invita a entrar', async () => {
    const user = await createUser({ email: 'jorge.medina@ejemplo.test', role: 'admin' })
    const before = await rows('users')
    const res = await site.post('/registro', NUEVA)
    expect(res.status).toBe(409)
    const html = await res.text()
    expect(html.match(/id="correo-error"[\s\S]*?<\/p>/)?.[0]).toMatch(/href="\/login"/)
    expect(html).not.toContain(user.name)
    expect(await rows('users')).toEqual(before)
    expect(sessionCookie(res)).toBeNull()
  })

  it('dos registros a la vez con el mismo correo dejan una cuenta y un 409', async () => {
    const both = await Promise.all([site.post('/registro', NUEVA), site.post('/registro', NUEVA)])
    expect(both.map((r) => r.status).sort()).toEqual([303, 409])
    expect(await rows('users')).toHaveLength(1)
    expect(await rows('sessions')).toHaveLength(1)
  })
})

it('con sesión abierta no crea nada y lleva a su página', async () => {
  const cookie = await site.login(await createUser({ role: 'empleado' }))
  const res = await site.post('/registro', NUEVA, { cookie })
  expect([res.status, res.headers.get('Location')]).toEqual([303, '/empleado'])
  expect(await rows('users')).toHaveLength(1)
})
