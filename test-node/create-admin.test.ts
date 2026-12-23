import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { read } from './helpers'
import { type Row, temporaryDb } from './local-db'

// Spec 004, CA15 (TM14): el primer admin se crea en el equipo del dueño, nunca desde la web.

type Script = typeof import('../scripts/create-admin')
let site: Awaited<ReturnType<typeof temporaryDb>>
let script: Script
const NOW = new Date('2026-12-23T18:00:00.000Z')
const later = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000)
beforeAll(async () => {
  script = await import('../scripts/create-admin')
  site = await temporaryDb()
}, 120_000)
afterAll(() => site?.close())
beforeEach(() => site.exec('DELETE FROM users'))

const users = () => site.rows('SELECT * FROM users ORDER BY created_at, id')
const eventsOf = (id: unknown) => site.rows('SELECT * FROM audit_events').then((all) => all.filter((e) => e.resource_id === id))
const create = (input: { nombre: string; correo: string }, now = NOW) => script.createAdmin(site.db, input, now)
const MARISOL = { nombre: 'Marisol Vega', correo: ' Marisol.Vega@Ejemplo.TEST ' }
const only = (all: Row[]) => {
  expect(all).toHaveLength(1)
  return all[0] ?? {}
}

describe('primer admin (CA15)', () => {
  it('lo crea con una temporal de 72 horas; en la base solo queda el hash, y la auditoría sin actor', async () => {
    const res = await create(MARISOL)
    if (!res.ok) throw new Error(res.message)
    expect(res.temporal).toMatch(/^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/)
    const saved = only(await users())
    expect(saved).toMatchObject({ email: 'marisol.vega@ejemplo.test', name: 'Marisol Vega', role: 'admin', active: 1, must_change_password: 1, temp_expires_at: later(72).toISOString() })
    expect(saved.password_hash).toMatch(/^scrypt\$14\$8\$5\$/)
    const event = only(await eventsOf(saved.id))
    expect(event).toMatchObject({ action: 'staff.created', actor_id: null, request_id: null, result: 'hecho', after_json: '{"role":"admin"}' })
    expect(JSON.stringify([saved, event])).not.toContain(res.temporal)
  })

  it('se niega si hay un admin que ya puso su contraseña, también con su propio correo', async () => {
    await create(MARISOL)
    await site.exec('UPDATE users SET must_change_password = 0, temp_expires_at = NULL')
    const before = await users()
    for (const correo of ['otra@ejemplo.test', MARISOL.correo]) expect((await create({ nombre: 'Otra', correo })).ok).toBe(false)
    expect(await users()).toEqual(before)
  })

  it('con el único admin pendiente, aunque ya venciera, le da otra temporal y lo audita', async () => {
    const first = await create(MARISOL)
    const [before] = await users()
    const again = await create({ nombre: 'No cambia', correo: 'marisol.vega@ejemplo.test' }, later(100))
    if (!first.ok || !again.ok) throw new Error('no se creó')
    expect(again.temporal).not.toBe(first.temporal)
    const saved = only(await users())
    expect(saved).toMatchObject({ id: before?.id, name: 'Marisol Vega', temp_expires_at: later(172).toISOString() })
    expect(saved.password_hash).not.toBe(before?.password_hash)
    expect((await eventsOf(saved.id)).map((e) => e.action).sort()).toEqual(['staff.created', 'staff.temp_password_issued'])
  })

  it('con un admin pendiente, no crea otro', async () => {
    await create(MARISOL)
    expect((await create({ nombre: 'Otra', correo: 'otra@ejemplo.test' })).ok).toBe(false)
    expect(await users()).toHaveLength(1)
  })

  it('no convierte la cuenta de un cliente en admin', async () => {
    await site.exec("INSERT INTO users (id, email, name, role, created_at, updated_at) VALUES ('c1', 'cliente@ejemplo.test', 'Jorge', 'cliente', '2026', '2026')")
    expect((await create({ nombre: 'Jorge', correo: 'cliente@ejemplo.test' })).ok).toBe(false)
    expect(only(await users())).toMatchObject({ role: 'cliente', password_hash: null })
  })

  it('un nombre con SQL se guarda literal y no toca otras filas', async () => {
    await site.exec("INSERT INTO users (id, email, name, role, created_at, updated_at) VALUES ('c1', 'cliente@ejemplo.test', 'Jorge', 'cliente', '2026', '2026')")
    const nombre = "Ana'); DELETE FROM users;--\nUPDATE users SET role = 'admin'"
    expect((await create({ nombre, correo: 'ana@ejemplo.test' })).ok).toBe(true)
    expect((await users()).map((u) => [u.name, u.role])).toEqual([['Jorge', 'cliente'], [nombre, 'admin']])
  })

  it.each([{ nombre: 'Ana', correo: 'ana@' }, { nombre: '  ', correo: 'ana@ejemplo.test' }])('datos que no sirven: no crea nada', async (input) => {
    expect((await create(input)).ok).toBe(false)
    expect(await users()).toHaveLength(0)
  })
})

describe('el comando', () => {
  it.each([['--remote'], ['--env', 'staging'], ['--env=production'], ['--otra']])('se niega con %s', (...args) => {
    expect(script.parseArgs(args).ok).toBe(false)
  })

  it('está en package.json y corre con node: muestra la temporal una vez y la segunda vez se niega', async () => {
    expect((JSON.parse(read('package.json')) as { scripts: Record<string, string> }).scripts['admin:crear']).toBe('node scripts/create-admin.ts')
    const run = () => site.script('scripts/create-admin.ts', '--nombre', 'Marisol Vega', '--correo', 'marisol@ejemplo.test')
    const first = run()
    expect(first.status, first.stderr).toBe(0)
    expect(first.stdout.match(/\b[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}\b/g)).toHaveLength(1)
    expect(only(await users()).email).toBe('marisol@ejemplo.test')
    await site.exec('UPDATE users SET must_change_password = 0')
    const second = run()
    expect(second.status).toBe(1)
    expect(second.stdout).not.toMatch(/[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}/)
    expect(site.script('scripts/create-admin.ts', '--remote').status).toBe(1)
  }, 90_000)
})
