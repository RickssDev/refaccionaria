import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { text } from './helpers/catalog-fixture'
import { authApp, clearAccess, createUser, fixedClock, rows } from './helpers/auth'
import { addLink, linkIn, openLink } from './helpers/correo'

// Spec 005, CA6 y CA12 (TM6, TM7, TM8, TM11, TM12, TM17): lo que alguien manipula no sirve ni delata nada.

const NUEVA = 'otra frase distinta'
const LATER = '2027-06-01T00:00:00.000Z'
let clock: ReturnType<typeof fixedClock>
let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await clearAccess()
  clock = fixedClock()
  site = await authApp({ clock })
})
let ipSeq = 0
const newIp = () => `198.51.${Math.floor(++ipSeq / 250)}.${(ipSeq % 250) + 1}`
const ask = (correo: string, ip = newIp()) => site.post('/recuperar', { correo }, { ip })
const save = (cookie: string | null, fields: Record<string, string> = { nueva: NUEVA }) => site.post('/recuperar/nueva', fields, { cookie })
const users = () => rows('users')
/** Página sin lo que escribió cada persona. */
const shape = async (res: Response, correo = 'sin-correo') => [res.status, (await res.text()).replaceAll(correo, 'CORREO')]

describe('no se sabe qué correos tienen cuenta (CA12, TM8)', () => {
  it('inexistente, desactivado, con 3 enlaces y normal responden lo mismo; solo el normal recibe', async () => {
    const [ok, off, many] = [await createUser(), await createUser({ active: false }), await createUser()]
    for (let i = 0; i < 3; i++) await ask(many.email)
    const before = site.mail.sent.length
    const pages = []
    for (const correo of [ok.email, 'nadie@ejemplo.test', off.email, many.email]) pages.push(await shape(await ask(correo), correo))
    expect(pages[0]?.[0]).toBe(200)
    for (const page of pages) expect(page).toEqual(pages[0])
    expect(site.mail.sent.slice(before).map((m) => m.to)).toEqual([ok.email])
  })

  it('responde antes de buscar la cuenta y de enviar: la duración no los distingue', async () => {
    const user = await createUser()
    let release = () => {}
    const hold = new Promise<void>((resolve) => (release = resolve))
    const seen: string[] = []
    // Base que se queda esperando en cuanto se busca una cuenta o se anota el correo.
    const DB = new Proxy(env.DB, {
      get: (db, key) => {
        if (key !== 'batch' && key !== 'prepare') return Reflect.get(db, key) as unknown
        if (key === 'batch') return (s: D1PreparedStatement[]) => db.batch(s)
        return (sql: string) => {
          if (!/FROM users|account_links/.test(sql)) return db.prepare(sql)
          seen.push(sql)
          const statement = db.prepare(sql)
          return new Proxy(statement, {
            get: (_, k) => (k === 'bind' ? (...v: unknown[]) => ({ first: async () => (await hold, statement.bind(...v).first()), run: async () => (await hold, statement.bind(...v).run()) }) : Reflect.get(statement, k)),
          })
        }
      },
    })
    const slow = await authApp({ clock, bindings: { DB } })
    const res = await slow.post('/recuperar', { correo: user.email }, { wait: false })
    expect(res.status).toBe(200)
    expect(slow.mail.sent).toHaveLength(0)
    release()
    await slow.settle()
    expect(seen.length).toBeGreaterThan(0)
    expect(slow.mail.sent).toHaveLength(1)
  })

  it('un proveedor lento tampoco retrasa la respuesta', async () => {
    const release = site.mail.hold()
    const user = await createUser()
    const res = await site.post('/recuperar', { correo: user.email }, { wait: false })
    expect(res.status).toBe(200)
    expect(site.mail.sent).toHaveLength(0)
    release()
    await site.settle()
    expect(site.mail.sent).toHaveLength(1)
  })
})

describe('límites (CA12, TM11, TM12, TM17)', () => {
  it('la solicitud 11 de una conexión se rechaza con espera; otra conexión sigue', async () => {
    const ip = newIp()
    for (let i = 0; i < 10; i++) expect((await ask(`persona${i}@ejemplo.test`, ip)).status).toBe(200)
    const res = await ask('otra@ejemplo.test', ip)
    expect(res.status).toBe(429)
    expect(Number(res.headers.get('Retry-After'))).toBe(3600)
    expect(text(await res.text())).toContain('Demasiados intentos. Espera 60 minutos')
    expect((await ask('otra@ejemplo.test')).status).toBe(200)
    clock.advance({ minutes: 61 })
    expect((await ask('otra@ejemplo.test', ip)).status).toBe(200)
  })

  it('el cuarto enlace de un correo en una hora no se envía; pasada la hora, sí', async () => {
    const user = await createUser()
    for (let i = 0; i < 4; i++) expect((await ask(user.email)).status).toBe(200)
    expect(site.mail.to(user.email)).toHaveLength(3)
    clock.advance({ minutes: 61 })
    await ask(user.email)
    expect(site.mail.to(user.email)).toHaveLength(4)
  })

  it('10 solicitudes a la vez para un correo envían como mucho 3', async () => {
    const user = await createUser()
    await Promise.all(Array.from({ length: 10 }, () => ask(user.email)))
    expect(site.mail.to(user.email)).toHaveLength(3)
  })

  it('un correo sin cuenta también cuenta: el límite no lo delata', async () => {
    for (let i = 0; i < 2; i++) await ask('nadie@ejemplo.test')
    expect((await rows('auth_attempts')).filter((a) => a.scope === 'recover_email')).toHaveLength(2)
  })

  it('pedir recuperaciones no bloquea la entrada, no cierra sesiones y no cambia la cuenta', async () => {
    const user = await createUser()
    const cookie = await site.login(user)
    const before = await users()
    for (let i = 0; i < 6; i++) await ask(user.email)
    expect((await site.get('/cuenta', { cookie })).status).toBe(200)
    expect((await site.post('/login', { correo: user.email, clave: user.password })).status).toBe(303)
    expect(await users()).toEqual(before)
    expect(await rows('auth_blocks')).toEqual([])
  })

  it('tras 3 solicitudes ajenas, el último enlace le sirve al dueño (límite conocido)', async () => {
    const user = await createUser()
    for (let i = 0; i < 5; i++) await ask(user.email)
    const cookie = await openLink(site, linkIn(site.mail.to(user.email).at(-1)), 'recuperar')
    expect((await save(cookie)).status).toBe(303)
  })
})

describe('enlace que no sirve (CA6, TM6)', () => {
  it('vencido, usado, anulado, alterado, de otro tipo o ausente: el mismo 410 al abrir y al enviar, sin cambios', async () => {
    const user = await createUser()
    const cookieFor = (token: string) => `__Host-recuperar=${token}`
    const used = cookieFor(await addLink('recuperar', user.id, { expiresAt: LATER }))
    expect((await save(used)).status).toBe(303)
    const replaced = cookieFor(await addLink('recuperar', user.id, { expiresAt: LATER }))
    const live = await addLink('recuperar', user.id, { expiresAt: LATER })
    const [late, conf, goo] = [await createUser(), await createUser(), await createUser()]
    const cases: [string, string | null][] = [
      ['usado', used],
      ['anulado', replaced],
      ['vencido', cookieFor(await addLink('recuperar', late.id, { expiresAt: '2026-12-23T18:00:00.000Z' }))],
      ['alterado', cookieFor(`${live.slice(0, -1)}y`)],
      ['mal formado', cookieFor('x')],
      ['de confirmar', cookieFor(await addLink('confirmar', conf.id, { expiresAt: LATER }))],
      ['de Google', cookieFor(await addLink('google', goo.id, { expiresAt: LATER, googleSub: 'sub-abuso' }))],
      ['ausente', null],
    ]
    const before = [await users(), await rows('account_links')]
    const expected = await shape(await site.get('/recuperar/nueva'))
    expect(expected[0]).toBe(410)
    expect(text(String(expected[1]))).toContain('Este enlace ya no sirve')
    expect(String(expected[1])).toMatch(/<a class="btn btn-primary" href="\/recuperar">/)
    for (const [label, cookie] of cases) {
      expect(await shape(await site.get('/recuperar/nueva', { cookie })), `abrir ${label}`).toEqual(expected)
      expect(await shape(await save(cookie)), `enviar ${label}`).toEqual(expected)
      expect(await shape(await save(cookie, { nueva: 'corta' })), `enviar mal ${label}`).toEqual(expected)
    }
    expect([await users(), await rows('account_links')]).toEqual(before)
    expect((await save(cookieFor(live))).status).toBe(303)
  })

  it.each(['', '?t=', '?t=x', '?t=../../admin', `?t=${'a'.repeat(5000)}`])('abrir "/recuperar/enlace%s" lleva al mismo mensaje y no deja esa cookie', async (query) => {
    const res = await site.get(`/recuperar/enlace${query}`)
    expect([res.status, res.headers.get('Location')]).toEqual([302, '/recuperar/nueva'])
    expect(res.headers.getSetCookie().filter((c) => /^__Host-recuperar=[^;]/.test(c))).toEqual([])
  })

  it('dos usos a la vez cambian la contraseña una sola vez (TM7)', async () => {
    const user = await createUser()
    const cookie = `__Host-recuperar=${await addLink('recuperar', user.id, { expiresAt: LATER })}`
    const results = await Promise.all(['primera frase nueva', 'segunda frase nueva', 'tercera frase nueva'].map((nueva) => save(cookie, { nueva })))
    expect(results.map((r) => r.status).sort()).toEqual([303, 410, 410])
    const winner = ['primera frase nueva', 'segunda frase nueva', 'tercera frase nueva'][results.findIndex((r) => r.status === 303)] ?? ''
    expect((await site.post('/login', { correo: user.email, clave: winner })).status).toBe(303)
    expect(site.mail.to(user.email)).toHaveLength(1)
  })

  it('al escribir se comprueba otra vez: enlace vigente, de recuperar y suyo, y cuenta activa; si no, ni cambio ni auditoría', async () => {
    const { recoverPassword } = await import('../src/server/auth/recovery')
    const { readLink } = await import('../src/server/auth/links')
    const { hashToken } = await import('../src/server/auth/session')
    const user = await createUser({ role: 'empleado' })
    const now = clock.now()
    const link = await readLink(env.DB, 'recuperar', await addLink('recuperar', user.id, { expiresAt: LATER }), now)
    if (link === null) throw new Error('falta el enlace')
    const confirmar = await hashToken(await addLink('confirmar', user.id, { expiresAt: LATER }))
    const run = (extra: Partial<typeof link>, at = now) => recoverPassword(env.DB, { ...link, ...extra }, 'v1$otra', { now: at, requestId: null })
    const before = [await users(), await rows('audit_events'), await rows('account_links')]
    expect(await run({}, new Date(LATER))).toEqual({ done: false })
    expect(await run({ tokenHash: 'otro' })).toEqual({ done: false })
    expect(await run({ tokenHash: confirmar })).toEqual({ done: false })
    expect([await users(), await rows('audit_events'), await rows('account_links')]).toEqual(before)
    await env.DB.prepare('UPDATE users SET active = 0 WHERE id = ?').bind(user.id).run()
    expect(await run({})).toEqual({ done: false })
    expect(await rows('audit_events')).toEqual(before[1])
    await env.DB.prepare('UPDATE users SET active = 1 WHERE id = ?').bind(user.id).run()
    expect(await run({})).toMatchObject({ done: true })
    expect(await rows('audit_events')).toHaveLength((before[1]?.length ?? 0) + 1)
    // El enlace de una persona no cambia la cuenta de otra.
    const [ana, eva] = [await createUser(), await createUser()]
    const suyo = await readLink(env.DB, 'recuperar', await addLink('recuperar', ana.id, { expiresAt: LATER }), now)
    const sinTocar = await users()
    expect(await recoverPassword(env.DB, { ...(suyo ?? link), user_id: eva.id }, 'v1$otra', { now, requestId: null })).toEqual({ done: false })
    expect(await users()).toEqual(sinTocar)
  })

  it('una cuenta desactivada después de pedirlo no recupera el acceso', async () => {
    const user = await createUser({ role: 'empleado' })
    await ask(user.email)
    const cookie = await openLink(site, linkIn(site.mail.sent[0]), 'recuperar')
    await env.DB.prepare('UPDATE users SET active = 0 WHERE id = ?').bind(user.id).run()
    const before = await users()
    expect((await site.get('/recuperar/nueva', { cookie })).status).toBe(410)
    expect((await save(cookie)).status).toBe(410)
    expect(await users()).toEqual(before)
  })

  it('campos de más no eligen otra cuenta ni otro rol', async () => {
    const [user, victim] = [await createUser(), await createUser({ role: 'admin' })]
    const cookie = `__Host-recuperar=${await addLink('recuperar', user.id, { expiresAt: LATER })}`
    const before = await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(victim.id).first()
    expect((await save(cookie, { nueva: NUEVA, usuario: victim.email, correo: victim.email, id: victim.id, rol: 'admin', role: 'admin' })).status).toBe(303)
    expect(await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(victim.id).first()).toEqual(before)
    expect((await env.DB.prepare('SELECT role FROM users WHERE id = ?').bind(user.id).first<{ role: string }>())?.role).toBe('cliente')
  })
})

describe('desde otro sitio y cuerpos enormes', () => {
  it.each(['other', 'none'] as const)('origen "%s": ni se pide ni se guarda nada', async (origin) => {
    const user = await createUser()
    const cookie = `__Host-recuperar=${await addLink('recuperar', user.id, { expiresAt: LATER })}`
    const before = await users()
    expect((await site.post('/recuperar', { correo: user.email }, { origin })).status).toBe(403)
    expect((await site.post('/recuperar/nueva', { nueva: NUEVA }, { origin, cookie })).status).toBe(403)
    expect(await users()).toEqual(before)
    expect(site.mail.sent).toHaveLength(0)
  })

  it('más de 16 KB → 413', async () => {
    const user = await createUser()
    const cookie = `__Host-recuperar=${await addLink('recuperar', user.id, { expiresAt: LATER })}`
    expect((await site.post('/recuperar', { correo: 'x'.repeat(17_000) })).status).toBe(413)
    expect((await save(cookie, { nueva: 'x'.repeat(17_000) })).status).toBe(413)
  })
})

describe('cambiar la cuenta por otro camino (CA6, CA13)', () => {
  const kinds = async (id: string) => (await rows<{ user_id: string; kind: string }>('account_links')).filter((l) => l.user_id === id).map((l) => l.kind)
  const both = async (id: string) => {
    await addLink('recuperar', id, { expiresAt: LATER })
    await addLink('confirmar', id, { expiresAt: LATER })
    await addLink('google', id, { expiresAt: LATER, googleSub: `sub-${id}` })
  }

  it('cambiar la contraseña con la sesión abierta anula la unión con Google; los de recuperar y confirmar siguen', async () => {
    const [user, other] = [await createUser(), await createUser()]
    const cookie = await site.login(user)
    await both(user.id)
    await both(other.id)
    expect((await site.post('/contrasena', { actual: 'no es', nueva: NUEVA }, { cookie })).status).toBe(422)
    expect(await kinds(user.id)).toHaveLength(3)
    expect((await site.post('/contrasena', { actual: user.password, nueva: NUEVA }, { cookie })).status).toBe(303)
    expect(await kinds(user.id)).toEqual(['confirmar', 'recuperar'])
    expect(await kinds(other.id)).toHaveLength(3)
  })

  it('quien ocupa un correo ajeno no le anula el enlace al dueño cambiando la contraseña (CA13, TM3)', async () => {
    const user = await createUser()
    const cookie = await site.login(user)
    await ask(user.email)
    const owner = await openLink(site, linkIn(site.mail.to(user.email).at(-1)), 'recuperar')
    expect((await site.post('/contrasena', { actual: user.password, nueva: 'frase del atacante' }, { cookie })).status).toBe(303)
    expect((await save(owner)).status).toBe(303)
    expect((await site.get('/cuenta', { cookie })).status).toBe(302)
    expect((await site.post('/login', { correo: user.email, clave: 'frase del atacante' })).status).toBe(401)
    expect((await site.post('/login', { correo: user.email, clave: NUEVA })).status).toBe(303)
  })

  it.each([
    ['rol', { rol: 'admin' }],
    ['estado', { activa: '0' }],
    ['temporal', {}],
  ])('"%s" en Personal', async (action, fields) => {
    const luis = await createUser({ role: 'empleado' })
    const cookie = await site.login(await createUser({ role: 'admin' }))
    await both(luis.id)
    expect((await site.post(`/admin/personal/${luis.id}/${action}`, fields as Record<string, string>, { cookie })).status).toBeLessThan(400)
    expect(await kinds(luis.id)).toEqual(['confirmar'])
  })
})
