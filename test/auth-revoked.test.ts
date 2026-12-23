import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import type { AccountRow } from '../src/shared/schemas/auth'
import { type TestUser, authApp, createUser, fastHash, fixedClock, rows, sessionCookie } from './helpers/auth'
import { BASE, testEnv } from './helpers/test-env'

// Spec 004, CA5 a CA7 (TM7): cerrar una sesión detiene también la petición que ya venía en camino.

type UserRow = { id: string; email: string; role: string; active: number; password_hash: string; must_change_password: number }
const clock = fixedClock()
let site: Awaited<ReturnType<typeof authApp>>
let admin: TestUser
let luis: TestUser
let cookie: string
beforeEach(async () => {
  await env.DB.batch(['DELETE FROM sessions', 'DELETE FROM auth_attempts', 'DELETE FROM auth_blocks', 'DELETE FROM users'].map((sql) => env.DB.prepare(sql)))
  site = await authApp({ clock })
  admin = await createUser({ role: 'admin' })
  luis = await createUser({ role: 'empleado' })
  cookie = await site.login(admin)
})
const userRow = (id: string) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<UserRow>()
const closeSessions = (id: string) => env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(id).run()
const eventsOf = async (id: string) => (await rows<{ resource_id: string }>('audit_events')).filter((e) => e.resource_id === id)

/** Envía el formulario en dos partes: `between` ocurre cuando el control de acceso ya dejó pasar la petición. */
async function postSlowly(path: string, fields: Record<string, string>, as: string, between: () => Promise<unknown>): Promise<Response> {
  const body = new TextEncoder().encode(new URLSearchParams(fields).toString())
  const before = (await rows('sessions')).length
  let part = 0
  const stream = new ReadableStream<Uint8Array>(
    {
      async pull(controller) {
        part += 1
        if (part === 1) return controller.enqueue(body.slice(0, 3))
        expect(await rows('sessions'), 'la sesión seguía abierta al pasar el control').toHaveLength(before)
        await between()
        controller.enqueue(body.slice(3))
        controller.close()
      },
    },
    { highWaterMark: 0 },
  )
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded', 'Sec-Fetch-Site': 'same-origin', Origin: BASE, Cookie: as }
  const res = await site.app.request(new Request(BASE + path, { method: 'POST', body: stream, headers }), {}, testEnv())
  expect(part).toBe(2)
  return res
}
const toLogin = (res: Response) => expect([res.status, res.headers.get('Location')]).toEqual([303, '/login'])

describe('contraseña con la sesión cerrada a la mitad', () => {
  it('la temporal que se reemplazó no pisa la nueva', async () => {
    const nueva = fastHash('WXYZ-WXYZ-WXYZ')
    const user = await createUser({ role: 'empleado', password: 'ABCD-EFGH-JKMN', mustChange: true, tempExpiresAt: '2026-12-25T00:00:00.000Z' })
    const theirs = sessionCookie(await site.post('/login', { correo: user.email, clave: user.password })) ?? ''
    const res = await postSlowly('/contrasena', { nueva: 'una frase intrusa' }, theirs, () =>
      env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(user.id), env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nueva, user.id)]),
    )
    toLogin(res)
    expect(sessionCookie(res)).toBeNull()
    expect(await userRow(user.id)).toMatchObject({ password_hash: nueva, must_change_password: 1 })
  })

  it('el cambio normal tampoco se guarda', async () => {
    const theirs = await site.login(luis)
    toLogin(await postSlowly('/contrasena', { actual: luis.password, nueva: 'otra frase distinta' }, theirs, () => closeSessions(luis.id)))
    expect((await userRow(luis.id))?.password_hash).toBe(fastHash(luis.password))
  })
})

it('dos cambios de contraseña a la vez: el que llega tarde lo dice y conserva la sesión', async () => {
  const theirs = await site.login(luis)
  const other = fastHash('la de la otra pestaña')
  let late = false
  // Otra pestaña guarda la suya entre la comprobación y la transacción de esta.
  const DB = new Proxy(env.DB, {
    get(db, key) {
      if (key === 'prepare') return (sql: string) => ((late ||= sql.startsWith('UPDATE users SET password_hash = ?1')), db.prepare(sql))
      if (key === 'batch')
        return async (list: D1PreparedStatement[]) => {
          if (late) await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(other, luis.id).run()
          return db.batch(list)
        }
      const value = Reflect.get(db, key) as unknown
      return typeof value === 'function' ? (value.bind(db) as unknown) : value
    },
  })
  const res = await (await authApp({ clock, bindings: { DB } })).post('/contrasena', { actual: luis.password, nueva: 'otra frase distinta' }, { cookie: theirs })
  expect(late).toBe(true)
  expect(res.status).toBe(422)
  expect(await res.text()).toContain('Tu contraseña cambió mientras tanto. No se guardó esta.')
  expect((await userRow(luis.id))?.password_hash).toBe(other)
  expect((await site.get('/empleado', { cookie: theirs })).status).toBe(200)
})

describe('"Personal" con la sesión del admin cerrada a la mitad', () => {
  it('no da de alta a nadie', async () => {
    toLogin(await postSlowly('/admin/personal/alta', { nombre: 'Daniela Ruiz', correo: 'daniela@ejemplo.test', rol: 'admin' }, cookie, () => closeSessions(admin.id)))
    expect((await rows<UserRow>('users')).map((u) => u.id).sort()).toEqual([admin.id, luis.id].sort())
  })

  it.each([
    ['rol', { rol: 'admin' }],
    ['estado', { activa: '0' }],
  ])('"%s" no cambia la cuenta ni cierra sus sesiones', async (action, fields) => {
    await site.login(luis)
    const before = await userRow(luis.id)
    toLogin(await postSlowly(`/admin/personal/${luis.id}/${action}`, fields as Record<string, string>, cookie, () => closeSessions(admin.id)))
    expect(await userRow(luis.id)).toEqual(before)
    expect((await rows<{ user_id: string }>('sessions')).filter((s) => s.user_id === luis.id)).toHaveLength(1)
    expect(await eventsOf(luis.id)).toEqual([])
  })
})

describe('la transacción repite las condiciones (CA6)', () => {
  const load = async () => {
    const users = await import('../src/server/auth/users')
    const { hashToken } = await import('../src/server/auth/session')
    const actor = { id: admin.id, requestId: null, now: clock.now(), tokenHash: await hashToken(cookie.split('=')[1] ?? '') }
    const target = (await users.credentialById(env.DB, luis.id)) as AccountRow
    return { ...users, actor, target }
  }
  const CHANGES = [
    ['rol', { kind: 'role', role: 'admin' }],
    ['estado', { kind: 'active', active: false }],
    ['temporal', { kind: 'temporary', passwordHash: 'otro' }],
  ] as const
  const BROKEN = [
    ['desactivado', 'UPDATE users SET active = 0 WHERE id = ?'],
    ['sin el rol', "UPDATE users SET role = 'empleado' WHERE id = ?"],
    ['con temporal pendiente', 'UPDATE users SET must_change_password = 1 WHERE id = ?'],
    ['con la sesión cerrada', 'DELETE FROM sessions WHERE user_id = ?'],
    ['con la sesión vencida', "UPDATE sessions SET expires_at = '2026-12-01T00:00:00.000Z' WHERE user_id = ?"],
  ] as const

  describe.each(BROKEN)('quien actúa quedó %s', (_label, sql) => {
    it.each(CHANGES)('"%s" es un conflicto, sin cambio ni evento', async (_change, change) => {
      const { changeStaff, actor, target } = await load()
      await env.DB.prepare(sql).bind(admin.id).run()
      const before = await userRow(luis.id)
      expect(await changeStaff(env.DB, actor, target, change)).toEqual({ result: 'conflict' })
      expect(await userRow(luis.id)).toEqual(before)
      expect(await eventsOf(luis.id)).toEqual([])
    })

    it('el alta es un conflicto, no un correo repetido', async () => {
      const { createStaff, actor } = await load()
      await env.DB.prepare(sql).bind(admin.id).run()
      const count = (await rows('users')).length
      expect(await createStaff(env.DB, actor, { name: 'Daniela', email: 'daniela@ejemplo.test', role: 'admin', passwordHash: 'x' })).toEqual({ result: 'conflict' })
      expect(await rows('users')).toHaveLength(count)
    })
  })

  describe('con otra sesión suya abierta, cerrar la que envió la petición basta para detenerla', () => {
    const closeActing = async (tokenHash: string) => {
      await site.login(admin)
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run()
      expect(await rows('sessions')).toHaveLength(1)
    }
    it.each(CHANGES)('"%s"', async (_change, change) => {
      const { changeStaff, actor, target } = await load()
      await closeActing(actor.tokenHash)
      expect(await changeStaff(env.DB, actor, target, change)).toEqual({ result: 'conflict' })
      expect(await eventsOf(luis.id)).toEqual([])
    })
    it('el alta', async () => {
      const { createStaff, actor } = await load()
      await closeActing(actor.tokenHash)
      expect(await createStaff(env.DB, actor, { name: 'Daniela', email: 'daniela@ejemplo.test', role: 'admin', passwordHash: 'x' })).toEqual({ result: 'conflict' })
    })
    it('su contraseña', async () => {
      const { changePassword, actor } = await load()
      await closeActing(actor.tokenHash)
      const input = { id: admin.id, tokenHash: actor.tokenHash, verifiedHash: fastHash(admin.password), newHash: 'otro', temporary: false }
      expect(await changePassword(env.DB, input, clock.now())).toBe(false)
      expect((await userRow(admin.id))?.password_hash).toBe(fastHash(admin.password))
      expect(await rows('sessions')).toHaveLength(1)
    })
  })

  it.each([
    ['con la sesión vencida', "UPDATE sessions SET expires_at = '2026-12-01T00:00:00.000Z' WHERE user_id = ?", false],
    ['con la cuenta desactivada', 'UPDATE users SET active = 0 WHERE id = ?', false],
    ['si le dieron otra temporal', 'UPDATE users SET must_change_password = 1 WHERE id = ?', false],
    ['si ya había reemplazado la temporal', 'UPDATE users SET must_change_password = 0 WHERE id = ?', true],
  ] as const)('la contraseña no cambia %s', async (_label, sql, temporary) => {
    const { changePassword, actor } = await load()
    await env.DB.prepare(sql).bind(admin.id).run()
    const before = await userRow(admin.id)
    const input = { id: admin.id, tokenHash: actor.tokenHash, verifiedHash: fastHash(admin.password), newHash: 'otro', temporary }
    expect(await changePassword(env.DB, input, clock.now())).toBe(false)
    expect(await userRow(admin.id)).toEqual(before)
    expect(await rows('sessions')).toHaveLength(1)
  })

  it.each(CHANGES)('con la cuenta cambiada mientras tanto, "%s" es un conflicto', async (_change, change) => {
    const { changeStaff, actor, target } = await load()
    await env.DB.prepare("UPDATE users SET role = 'cliente' WHERE id = ?").bind(luis.id).run()
    expect(await changeStaff(env.DB, actor, target, change)).toEqual({ result: 'conflict' })
    expect(await eventsOf(luis.id)).toEqual([])
  })

  it('un correo repetido se distingue del conflicto', async () => {
    const { createStaff, actor } = await load()
    expect(await createStaff(env.DB, actor, { name: 'Otra', email: luis.email, role: 'empleado', passwordHash: 'x' })).toEqual({ result: 'email_taken' })
  })
})
