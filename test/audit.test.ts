import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { TEMP, type TestUser, authApp, createUser, fixedClock, rows } from './helpers/auth'
import { addLink } from './helpers/correo'

// Spec 004, CA13 (TM10, P13): todo cambio de cuentas de personal deja su rastro, o no se hace.

type Event = { id: string; created_at: string; request_id: string | null; actor_id: string | null; action: string; resource_type: string; resource_id: string; before_json: string | null; after_json: string | null; result: string }
/** Eventos de una cuenta. La tabla no se puede vaciar: cada prueba usa cuentas nuevas. */
const eventsOf = async (id: string) =>
  (await rows<Event>('audit_events'))
    .filter((e) => e.resource_id === id)
    .map((e) => ({ ...e, before: JSON.parse(e.before_json ?? 'null') as unknown, after: JSON.parse(e.after_json ?? 'null') as unknown }))

it('la sentencia que anexa guarda el evento completo', async () => {
  const { auditStatement } = await import('../src/server/audit/events')
  const now = new Date('2026-12-23T18:00:00.000Z')
  await auditStatement(env.DB, { actorId: 'actor', requestId: 'peticion', action: 'staff.role_changed', resourceId: 'cuenta-1', before: { role: 'empleado' }, after: { role: 'admin' }, result: 'hecho', now }).run()
  expect(await eventsOf('cuenta-1')).toMatchObject([
    { actor_id: 'actor', request_id: 'peticion', action: 'staff.role_changed', resource_type: 'user', before: { role: 'empleado' }, after: { role: 'admin' }, result: 'hecho', created_at: now.toISOString() },
  ])
})

describe('operaciones de personal (CA13)', () => {
  const clock = fixedClock()
  let site: Awaited<ReturnType<typeof authApp>>
  let admin: TestUser
  let luis: TestUser
  let cookie: string
  beforeEach(async () => {
    site = await authApp({ clock })
    admin = await createUser({ role: 'admin', name: 'Marisol Vega' })
    luis = await createUser({ role: 'empleado', name: 'Luis Ortega' })
    cookie = await site.login(admin)
  })
  const op = (id: string, action: string, fields: Record<string, string> = {}, DB = env.DB) =>
    authApp({ clock, bindings: { DB } }).then((s) => s.post(`/admin/personal/${id}/${action}`, fields, { cookie }))

  it('cada operación deja un evento con quién, sobre qué cuenta, antes, después, resultado y fecha', async () => {
    const requests: (string | null)[] = []
    for (const [action, fields] of [['rol', { rol: 'admin' }], ['estado', { activa: '0' }], ['estado', { activa: '1' }], ['temporal', {}]] as const) {
      clock.advance({ minutes: 1 })
      requests.push((await op(luis.id, action, fields)).headers.get('X-Request-Id'))
    }
    const events = await eventsOf(luis.id)
    expect(events.map((e) => [e.action, e.before, e.after])).toEqual([
      ['staff.role_changed', { role: 'empleado' }, { role: 'admin' }],
      ['staff.deactivated', { active: true }, { active: false }],
      ['staff.reactivated', { active: false }, { active: true }],
      ['staff.temp_password_issued', null, null],
    ])
    expect(events.map((e) => e.request_id)).toEqual(requests)
    expect(events.every((e) => e.actor_id === admin.id && e.result === 'hecho' && e.resource_type === 'user')).toBe(true)
    expect(events.at(-1)?.created_at).toBe(clock.now().toISOString())
  })

  it('el alta también, con el rol de la cuenta nueva', async () => {
    const correo = `alta-${admin.id}@ejemplo.test`
    await site.post('/admin/personal/alta', { nombre: 'Daniela Ruiz', correo, rol: 'empleado' }, { cookie })
    const id = (await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(correo).first<{ id: string }>())?.id ?? ''
    expect(await eventsOf(id)).toMatchObject([{ action: 'staff.created', actor_id: admin.id, before: null, after: { role: 'empleado' }, result: 'hecho' }])
  })

  it('un intento sobre uno mismo queda como rechazado', async () => {
    await op(admin.id, 'estado', { activa: '0' })
    expect(await eventsOf(admin.id)).toMatchObject([{ action: 'staff.deactivated', actor_id: admin.id, result: 'rechazado' }])
  })

  it('ningún evento lleva correo, nombre ni contraseña', async () => {
    const html = await (await op(luis.id, 'temporal')).text()
    const temp = html.match(TEMP)?.[0]
    expect(temp).toBeDefined()
    await op(luis.id, 'rol', { rol: 'admin' })
    const text = JSON.stringify(await eventsOf(luis.id))
    expect(text).toContain('staff.temp_password_issued')
    for (const secret of [luis.email, luis.name, admin.email, admin.name, temp ?? '', luis.password]) expect(text).not.toContain(secret)
  })

  it('si la auditoría no se puede escribir, el alta no crea la cuenta ni enseña una contraseña', async () => {
    const before = await rows('users')
    await env.DB.prepare("CREATE TRIGGER audit_falla BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'auditoría caída'); END").run()
    try {
      const res = await site.post('/admin/personal/alta', { nombre: 'Daniela Ruiz', correo: `sin-rastro-${admin.id}@ejemplo.test`, rol: 'empleado' }, { cookie })
      expect(res.status).toBe(503)
      expect(await res.text()).not.toMatch(TEMP)
    } finally {
      await env.DB.prepare('DROP TRIGGER audit_falla').run()
    }
    expect(await rows('users')).toEqual(before)
  })

  it.each([
    ['rol', { rol: 'admin' }],
    ['estado', { activa: '0' }],
    ['temporal', {}],
  ])('si la auditoría no se puede escribir, "%s" no cambia la cuenta ni cierra sus sesiones', async (action, fields) => {
    await site.login(luis)
    const state = async () => [
      await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(luis.id).first(),
      (await rows<{ user_id: string }>('sessions')).filter((s) => s.user_id === luis.id),
    ]
    const before = await state()
    expect(before[1]).toHaveLength(1)
    await env.DB.prepare("CREATE TRIGGER audit_falla BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'auditoría caída'); END").run()
    try {
      const res = await op(luis.id, action, fields as Record<string, string>)
      expect(res.status).toBe(503)
      expect(await res.text()).not.toMatch(TEMP)
    } finally {
      await env.DB.prepare('DROP TRIGGER audit_falla').run()
    }
    expect(await state()).toEqual(before)
    expect(await eventsOf(luis.id)).toEqual([])
  })
})

// Spec 005, CA15 (TM16): recuperar la contraseña del personal deja su rastro, o no se hace.
describe('recuperación de contraseña (005 CA15)', () => {
  const recover = async (user: TestUser) => {
    const site = await authApp()
    const cookie = `__Host-recuperar=${await addLink('recuperar', user.id, { expiresAt: '2027-06-01T00:00:00.000Z' })}`
    return { site, cookie, res: await site.post('/recuperar/nueva', { nueva: 'otra frase distinta' }, { cookie }) }
  }

  it.each(['empleado', 'admin'] as const)('la de un %s queda con quién, sobre qué cuenta, el resultado y la fecha', async (role) => {
    const user = await createUser({ role })
    const { site, res } = await recover(user)
    expect(res.status).toBe(303)
    const events = await eventsOf(user.id)
    expect(events).toMatchObject([
      { action: 'staff.password_recovered', actor_id: user.id, resource_type: 'user', before: null, after: null, result: 'hecho', request_id: res.headers.get('X-Request-Id'), created_at: site.clock.now().toISOString() },
    ])
    expect(JSON.stringify(events)).not.toContain(user.email)
  })

  it('la de un cliente no se audita', async () => {
    const user = await createUser()
    expect((await recover(user)).res.status).toBe(303)
    expect(await eventsOf(user.id)).toEqual([])
  })

  it('un enlace que no sirve no deja evento', async () => {
    const user = await createUser({ role: 'admin' })
    const { site, cookie } = await recover(user)
    expect((await site.post('/recuperar/nueva', { nueva: 'una tercera frase' }, { cookie })).status).toBe(410)
    expect(await eventsOf(user.id)).toHaveLength(1)
  })

  it('si la auditoría no se puede escribir, no cambian la contraseña, las sesiones ni el enlace', async () => {
    const user = await createUser({ role: 'empleado' })
    await (await authApp()).login(user)
    const links = async () => (await rows<{ user_id: string }>('account_links')).filter((l) => l.user_id === user.id)
    const state = async () => [await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(user.id).first(), (await rows<{ user_id: string }>('sessions')).filter((s) => s.user_id === user.id)]
    const before = await state()
    expect(before[1]).toHaveLength(1)
    await env.DB.prepare("CREATE TRIGGER audit_falla BEFORE INSERT ON audit_events BEGIN SELECT RAISE(ABORT, 'auditoría caída'); END").run()
    try {
      const { res, site } = await recover(user)
      expect(res.status).toBe(503)
      expect(site.mail.sent).toHaveLength(0)
    } finally {
      await env.DB.prepare('DROP TRIGGER audit_falla').run()
    }
    expect(await state()).toEqual(before)
    expect(await links()).toHaveLength(1)
  })
})
