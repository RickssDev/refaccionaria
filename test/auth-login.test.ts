import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { type Clock, authApp, createUser, fastHash, fixedClock, rows, sessionCookie } from './helpers/auth'

// Spec 004, CA3, CA5 y CA11 (TM2): entrar, regresar y no dar pistas.

let clock: Clock
let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions'), env.DB.prepare('DELETE FROM auth_attempts'), env.DB.prepare('DELETE FROM auth_blocks')])
  clock = fixedClock()
  site = await authApp({ clock })
})
const in72h = () => new Date(clock.now().getTime() + 72 * 3_600_000).toISOString()
const HOME = { cliente: '/cuenta', empleado: '/empleado', admin: '/admin' } as const
const where = (res: Response) => [res.status, res.headers.get('Location')]

describe('entrar (CA3)', () => {
  it.each(Object.entries(HOME))('%s llega a %s', async (role, home) => {
    const user = await createUser({ role: role as keyof typeof HOME })
    expect(where(await site.post('/login', { correo: user.email, clave: user.password }))).toEqual([303, home])
  })

  it('el correo vale con mayúsculas y espacios a los lados', async () => {
    const user = await createUser()
    expect(where(await site.post('/login', { correo: `  ${user.email.toUpperCase()} `, clave: user.password }))).toEqual([303, '/cuenta'])
  })

  it('vuelve a la página que pedía entrar solo si su rol puede verla', async () => {
    const [admin, empleado] = [await createUser({ role: 'admin' }), await createUser({ role: 'empleado' })]
    const enter = (u: typeof admin) => site.post('/login', { correo: u.email, clave: u.password, volver: '/admin/personal' })
    expect(where(await enter(admin))).toEqual([303, '/admin/personal'])
    expect(where(await enter(empleado))).toEqual([303, '/empleado'])
  })

  it('la página privada lleva a entrar y el formulario conserva el regreso', async () => {
    const res = await site.get('/admin/personal')
    expect(where(res)).toEqual([302, '/login?volver=%2Fadmin%2Fpersonal'])
    const html = await (await site.get('/login?volver=%2Fadmin%2Fpersonal')).text()
    expect(html).toMatch(/<input[^>]*name="volver"[^>]*value="\/admin\/personal"/)
  })

  it('tras un 401 en una operación, el regreso es una página, no la operación', async () => {
    const res = await site.post('/admin/personal/019b4000-0000-7000-8000-000000000001/rol', { rol: 'admin' })
    expect(res.status).toBe(401)
    const html = await res.text()
    expect(html).toMatch(/<input[^>]*name="volver"[^>]*value="\/admin\/personal"/)
    expect(html).toContain('Tu sesión terminó')
  })

  it.each(['/login', '/registro'])('con sesión abierta, %s lleva a su página', async (path) => {
    const cookie = await site.login(await createUser({ role: 'empleado' }))
    expect(where(await site.get(path, { cookie }))).toEqual([302, '/empleado'])
  })
})

describe('contraseña temporal (CA5)', () => {
  const TEMP = 'K7TM-9QXR-4HVP'
  const withTemp = () => createUser({ role: 'empleado', password: TEMP, mustChange: true, tempExpiresAt: in72h() })

  it.each([TEMP, 'k7tm9qxr4hvp'])('entra con "%s" y solo puede poner la suya', async (typed) => {
    const user = await withTemp()
    const res = await site.post('/login', { correo: user.email, clave: typed, volver: '/empleado' })
    expect(where(res)).toEqual([303, '/contrasena'])
    const cookie = sessionCookie(res) ?? ''
    expect(where(await site.get('/empleado', { cookie }))).toEqual([302, '/contrasena'])
    expect((await site.get('/contrasena', { cookie })).status).toBe(200)
    const done = await site.post('/contrasena', { nueva: 'mi frase propia' }, { cookie })
    expect(where(done)).toEqual([303, expect.stringMatching(/^\/empleado(\?|$)/)])
    // Todas las sesiones anteriores se cierran y se abre una nueva.
    const fresh = sessionCookie(done) ?? ''
    expect(fresh).not.toBe(cookie)
    expect(where(await site.get('/empleado', { cookie }))[0]).toBe(302)
    expect((await site.get('/empleado', { cookie: fresh })).status).toBe(200)
    expect((await site.post('/login', { correo: user.email, clave: TEMP })).status).toBe(401)
  })

  it.each([TEMP, 'K7TM9QXR4HVP', 'k7tm-9qxr-4hvp'])('no puede repetir la temporal como propia ("%s")', async (nueva) => {
    const user = await withTemp()
    const cookie = sessionCookie(await site.post('/login', { correo: user.email, clave: TEMP })) ?? ''
    expect((await site.post('/contrasena', { nueva }, { cookie })).status).toBe(422)
    expect(where(await site.get('/empleado', { cookie }))).toEqual([302, '/contrasena'])
  })
})

describe('misma respuesta en todos los fallos (CA11, TM2)', () => {
  it('correo inexistente, contraseña incorrecta, temporal vencida y cuenta desactivada no se distinguen', async () => {
    const ok = await createUser()
    const expired = await createUser({ role: 'empleado', mustChange: true, tempExpiresAt: new Date(clock.now().getTime() - 1).toISOString() })
    const off = await createUser({ role: 'empleado', active: false })
    const google = await createUser({ passwordHash: null })
    const cases = [
      ['nadie@ejemplo.test', 'cualquier cosa'],
      [ok.email, 'incorrecta del todo'],
      [expired.email, expired.password],
      [off.email, off.password],
      [google.email, 'cualquier cosa'],
    ] as const
    const seen: string[] = []
    for (const [correo, clave] of cases) {
      const before = { ...site.passwords.calls }
      const res = await site.post('/login', { correo, clave })
      expect(res.status, correo).toBe(401)
      expect(sessionCookie(res)).toBeNull()
      const { hash, verify } = site.passwords.calls
      expect(hash + verify - before.hash - before.verify, `hashes con ${correo}`).toBe(1)
      const html = await res.text()
      expect(html).toContain('Correo o contraseña incorrectos')
      expect(html).not.toContain(clave)
      seen.push(html.replaceAll(correo, 'CORREO'))
    }
    expect(new Set(seen).size).toBe(1)
    expect(await rows('sessions')).toHaveLength(0)
  })

  it.each([
    ['vacío', '', ''],
    ['correo mal formado', 'no-es-un-correo', 'una frase de prueba'],
    ['contraseña enorme', 'ana@ejemplo.test', 'x'.repeat(129)],
  ])('datos mal formados (%s): 422 sin hash ni anotación', async (_label, correo, clave) => {
    const res = await site.post('/login', { correo, clave })
    expect(res.status).toBe(422)
    expect(await res.text()).toContain('aria-invalid="true"')
    expect(site.passwords.calls).toEqual({ hash: 0, verify: 0 })
    expect(await rows('auth_attempts')).toHaveLength(0)
  })
})

describe('hash con parámetros viejos (ADR 0009)', () => {
  const saved = async (id: string) => (await env.DB.prepare('SELECT password_hash FROM users WHERE id = ?').bind(id).first<{ password_hash: string }>())?.password_hash

  it('entra y queda rehecho', async () => {
    const user = await createUser({ passwordHash: fastHash('una frase de prueba', 'v0') })
    const res = await site.post('/login', { correo: user.email, clave: user.password })
    expect(res.status).toBe(303)
    expect(await saved(user.id)).toBe(fastHash(user.password))
    expect((await site.get('/cuenta', { cookie: sessionCookie(res) })).status).toBe(200)
  })

  it('si la contraseña se sustituye mientras tanto, no hay sesión y se conserva la nueva', async () => {
    const user = await createUser({ passwordHash: fastHash('una frase de prueba', 'v0') })
    const replaced = fastHash('la que puso el admin')
    // La sustitución se lanza durante la verificación, antes de que se cree la sesión.
    const verify = site.passwords.verify
    let swap: Promise<unknown> = Promise.resolve()
    site.passwords.verify = (plain, stored) => {
      swap = env.DB.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(replaced, user.id).run()
      return verify(plain, stored)
    }
    const res = await site.post('/login', { correo: user.email, clave: user.password })
    await swap
    expect(res.status).toBe(401)
    expect(await saved(user.id)).toBe(replaced)
    expect(await rows('sessions')).toHaveLength(0)
  })
})
