import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { TEMP, type Clock, type TestUser, authApp, createUser, fixedClock, rows, sessionCookie } from './helpers/auth'

// Spec 004, CA5 y CA6 (TM5): alta y cambios de personal.

type UserRow = { id: string; email: string; name: string; role: string; active: number; must_change_password: number; temp_expires_at: string | null; password_hash: string }
let clock: Clock
let site: Awaited<ReturnType<typeof authApp>>
let admin: TestUser
let luis: TestUser
let cookie: string
beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions'),
    env.DB.prepare('DELETE FROM auth_attempts'),
    env.DB.prepare('DELETE FROM auth_blocks'),
    env.DB.prepare('DELETE FROM account_links'),
    env.DB.prepare('DELETE FROM users'),
  ])
  clock = fixedClock()
  site = await authApp({ clock })
  admin = await createUser({ role: 'admin', name: 'Marisol Vega' })
  luis = await createUser({ role: 'empleado', name: 'Luis Ortega' })
  cookie = await site.login(admin)
})
const userRow = async (id: string) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>()
const sessionsOf = async (id: string) => (await rows<{ user_id: string }>('sessions')).filter((s) => s.user_id === id).length
const op = (id: string, action: 'rol' | 'estado' | 'temporal', fields: Record<string, string> = {}, as = cookie) => site.post(`/admin/personal/${id}/${action}`, fields, { cookie: as })
const opens = async (c: string, path = '/empleado') => (await site.get(path, { cookie: c })).status === 200

describe('dar de alta (CA5)', () => {
  const NUEVA = { nombre: 'Daniela Ruiz', correo: 'Daniela.Ruiz@Ejemplo.TEST', rol: 'empleado' }

  it('crea la cuenta con una temporal de 72 horas que solo se ve en esa respuesta', async () => {
    const res = await site.post('/admin/personal/alta', NUEVA, { cookie })
    expect(res.status).toBe(200)
    const html = await res.text()
    const temp = html.match(TEMP)?.[0] ?? ''
    expect(html).toContain('Daniela Ruiz')
    const saved = (await rows<UserRow>('users')).find((u) => u.email === 'daniela.ruiz@ejemplo.test')
    expect(saved).toMatchObject({ role: 'empleado', active: 1, must_change_password: 1, temp_expires_at: '2026-12-26T18:00:00.000Z' })
    const list = await (await site.get('/admin/personal', { cookie })).text()
    expect(list).toContain('Daniela Ruiz')
    expect(list).not.toContain(temp)
    expect((await site.post('/login', { correo: NUEVA.correo, clave: temp })).headers.get('Location')).toBe('/contrasena')
  })

  it('la temporal deja de servir a las 72 horas', async () => {
    const temp = (await (await site.post('/admin/personal/alta', NUEVA, { cookie })).text()).match(TEMP)?.[0] ?? ''
    const enter = () => site.post('/login', { correo: NUEVA.correo, clave: temp })
    clock.advance({ hours: 71, minutes: 59 })
    expect((await enter()).status).toBe(303)
    clock.advance({ minutes: 2 })
    expect((await enter()).status).toBe(401)
  })

  it('con un correo que ya tiene cuenta avisa y nada cambia, también si es de un cliente', async () => {
    const cliente = await createUser()
    const before = await rows('users')
    for (const correo of [luis.email, cliente.email]) {
      const res = await site.post('/admin/personal/alta', { ...NUEVA, correo }, { cookie })
      expect(res.status).toBe(409)
      const html = await res.text()
      expect(html).toMatch(/id="correo-error"/)
      expect(html).not.toMatch(TEMP)
    }
    expect(await rows('users')).toEqual(before)
  })

  it('dos altas a la vez con el mismo correo dejan una cuenta', async () => {
    const both = await Promise.all([site.post('/admin/personal/alta', NUEVA, { cookie }), site.post('/admin/personal/alta', NUEVA, { cookie })])
    expect(both.map((r) => r.status).sort()).toEqual([200, 409])
    expect(await rows('users')).toHaveLength(3)
  })

  it.each([
    ['nombre vacío', { nombre: ' ' }],
    ['correo mal formado', { correo: 'daniela@' }],
    ['rol cliente', { rol: 'cliente' }],
    ['rol inventado', { rol: 'jefe' }],
  ])('%s → 422 sin crear nada', async (_label, change) => {
    expect((await site.post('/admin/personal/alta', { ...NUEVA, ...change }, { cookie })).status).toBe(422)
    expect(await rows('users')).toHaveLength(2)
  })
})

describe('cambios que cierran sus sesiones (CA6)', () => {
  it('desactivar: sale de inmediato, no puede entrar, y al reactivar la sesión vieja no revive', async () => {
    const old = await site.login(luis)
    const res = await op(luis.id, 'estado', { activa: '0' })
    expect([res.status, res.headers.get('Location')]).toEqual([303, expect.stringMatching(/^\/admin\/personal(\?|$)/)])
    expect(await sessionsOf(luis.id)).toBe(0)
    expect(await opens(old)).toBe(false)
    expect((await site.post('/login', { correo: luis.email, clave: luis.password })).status).toBe(401)
    expect((await op(luis.id, 'estado', { activa: '1' })).status).toBe(303)
    expect(await opens(old)).toBe(false)
    expect(await opens(await site.login(luis))).toBe(true)
  })

  it('cambiar el rol, en los dos sentidos', async () => {
    for (const rol of ['admin', 'empleado']) {
      const old = await site.login(luis)
      expect((await op(luis.id, 'rol', { rol })).status).toBe(303)
      expect((await userRow(luis.id))?.role).toBe(rol)
      expect(await sessionsOf(luis.id)).toBe(0)
      expect(await opens(old)).toBe(false)
    }
  })

  it('generar otra temporal: la contraseña anterior deja de servir', async () => {
    const old = await site.login(luis)
    const res = await op(luis.id, 'temporal')
    const temp = (await res.text()).match(TEMP)?.[0] ?? ''
    expect(res.status).toBe(200)
    expect(await sessionsOf(luis.id)).toBe(0)
    expect(await opens(old)).toBe(false)
    expect((await site.post('/login', { correo: luis.email, clave: luis.password })).status).toBe(401)
    const enter = await site.post('/login', { correo: luis.email, clave: temp })
    expect(enter.headers.get('Location')).toBe('/contrasena')
    expect(sessionCookie(enter)).not.toBeNull()
  })

  it('no toca las sesiones de los demás', async () => {
    const other = await createUser({ role: 'empleado' })
    const theirs = await site.login(other)
    await op(luis.id, 'estado', { activa: '0' })
    expect(await opens(theirs)).toBe(true)
    expect(await opens(cookie, '/admin')).toBe(true)
  })
})

describe('lo que no se puede (CA6, TM5)', () => {
  it.each([
    ['desactivarse', 'estado', { activa: '0' }],
    ['quitarse el rol', 'rol', { rol: 'empleado' }],
    ['generarse una temporal', 'temporal', {}],
  ] as const)('%s a uno mismo → 409 y nada cambia', async (_label, action, fields) => {
    await createUser({ role: 'admin' })
    const before = await userRow(admin.id)
    const res = await op(admin.id, action, fields)
    expect(res.status).toBe(409)
    expect(await res.text()).not.toMatch(TEMP)
    expect(await userRow(admin.id)).toEqual(before)
    expect(await opens(cookie, '/admin')).toBe(true)
  })

  it('una cuenta de cliente o que no existe → 404 y nada cambia', async () => {
    const cliente = await createUser()
    const before = await rows('users')
    for (const id of [cliente.id, '019b4000-0000-7000-8000-00000000ffff', 'no-es-un-id', "x' OR '1'='1"]) {
      for (const [action, fields] of [['rol', { rol: 'admin' }], ['estado', { activa: '0' }], ['temporal', {}]] as const) {
        expect((await op(encodeURIComponent(id), action, fields)).status, `${action} ${id}`).toBe(404)
      }
    }
    expect(await rows('users')).toEqual(before)
  })

  it.each([
    ['rol', { rol: 'cliente' }],
    ['rol', {}],
    ['estado', { activa: 'quizá' }],
  ] as const)('un valor que no es de la lista en "%s" → 422', async (action, fields) => {
    const before = await userRow(luis.id)
    expect((await op(luis.id, action, fields as Record<string, string>)).status).toBe(422)
    expect(await userRow(luis.id)).toEqual(before)
  })

  it('una temporal para una cuenta desactivada → 409: primero se reactiva', async () => {
    await op(luis.id, 'estado', { activa: '0' })
    const before = await userRow(luis.id)
    const res = await op(luis.id, 'temporal')
    expect(res.status).toBe(409)
    expect(await res.text()).toContain('Reactívala primero')
    expect(await userRow(luis.id)).toEqual(before)
  })
})

it('reactivar una cuenta con la temporal vencida la deja pendiente y lo avisa', async () => {
  const daniela = await createUser({ role: 'empleado', active: false, mustChange: true, tempExpiresAt: '2026-12-20T00:00:00.000Z' })
  const res = await op(daniela.id, 'estado', { activa: '1' })
  expect(res.status).toBe(303)
  expect(await userRow(daniela.id)).toMatchObject({ active: 1, must_change_password: 1, temp_expires_at: '2026-12-20T00:00:00.000Z' })
  const html = await (await site.get(res.headers.get('Location') ?? '', { cookie })).text()
  expect(html).toMatch(/genera(r)? otra/i)
})

it('pedir el valor que ya tiene avisa, sin cerrar su sesión', async () => {
  const theirs = await site.login(luis)
  for (const [action, fields] of [['rol', { rol: 'empleado' }], ['estado', { activa: '1' }]] as const) expect((await op(luis.id, action, fields)).status).toBe(303)
  expect(await opens(theirs)).toBe(true)
  expect(await rows('audit_events')).not.toContainEqual(expect.objectContaining({ resource_id: luis.id }))
})

it('dos admin que se desactivan a la vez dejan uno activo', async () => {
  const other = await createUser({ role: 'admin' })
  const theirs = await site.login(other)
  await Promise.all([op(other.id, 'estado', { activa: '0' }), op(admin.id, 'estado', { activa: '0' }, theirs)])
  expect((await rows<UserRow>('users')).filter((u) => u.role === 'admin' && u.active === 1)).toHaveLength(1)
})

// Spec 005, CA10: el dueño se entera de que un admin le cambió la contraseña.
describe('aviso de la temporal (005)', () => {
  it('le llega al dueño, sin la contraseña ni enlaces, y no a quien la genera', async () => {
    const html = await (await op(luis.id, 'temporal')).text()
    const temp = html.match(TEMP)?.[0] ?? 'sin temporal'
    expect(site.mail.sent.map((m) => [m.kind, m.to, m.subject])).toEqual([['aviso', luis.email, 'Cambió tu contraseña']])
    expect(site.mail.sent[0]?.text).toContain('La cambió un admin')
    expect(JSON.stringify(site.mail.sent)).not.toContain(temp)
    expect(JSON.stringify(site.mail.sent)).not.toMatch(/\?t=/)
  })

  it('si no cambió nada, no llega nada; y si el correo falla, la temporal queda', async () => {
    await op(admin.id, 'temporal')
    await op(luis.id, 'rol', { rol: 'admin' })
    expect(site.mail.sent).toHaveLength(0)
    site.mail.fail()
    const res = await op(luis.id, 'temporal')
    expect(res.status).toBe(200)
    expect((await userRow(luis.id))?.must_change_password).toBe(1)
  })
})
