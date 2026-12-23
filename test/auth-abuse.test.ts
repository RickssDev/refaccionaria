import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { authApp, createUser, rows, sessionCookie } from './helpers/auth'

// Spec 004, CA12 (TM3, TM5, TM6, TM8, TM12, TM13): lo que alguien manipula no sirve.

let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions'), env.DB.prepare('DELETE FROM auth_attempts'), env.DB.prepare('DELETE FROM auth_blocks')])
  site = await authApp()
})
type UserRow = { id: string; email: string; name: string; role: string; password_hash: string }
const byEmail = async (email: string) => env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first<UserRow>()

describe('campos de más (TM3, TM5)', () => {
  it('registrarse pidiendo otro rol crea un cliente con identificador propio', async () => {
    const id = '019b4000-0000-7000-8000-00000000aaaa'
    const extra = { role: 'admin', rol: 'admin', id, active: '1', must_change_password: '0' }
    expect((await site.post('/registro', { nombre: 'Listo', correo: 'listo@ejemplo.test', clave: 'una frase propia', ...extra })).status).toBe(303)
    const saved = await byEmail('listo@ejemplo.test')
    expect(saved?.role).toBe('cliente')
    expect(saved?.id).not.toBe(id)
  })

  it('al cambiar la contraseña, un id ajeno o un rol no hacen nada', async () => {
    const [me, victim] = [await createUser(), await createUser({ role: 'admin' })]
    const before = await byEmail(victim.email)
    const cookie = await site.login(me)
    const fields = { actual: me.password, nueva: 'otra frase distinta', id: victim.id, correo: victim.email, role: 'admin', rol: 'admin' }
    expect((await site.post('/contrasena', fields, { cookie })).status).toBe(303)
    expect(await byEmail(victim.email)).toEqual(before)
    expect((await byEmail(me.email))?.role).toBe('cliente')
  })
})

describe('regreso (TM8)', () => {
  it.each([
    'https://otro-sitio.test/admin',
    '//otro-sitio.test/admin',
    '/\\otro-sitio.test',
    '\\\\otro-sitio.test',
    '/admin/../../otro',
    '/admin@otro-sitio.test',
    '/no-existe',
    '/admin/personal/x/rol',
    '/admin?x=//otro-sitio.test',
    'javascript:alert(1)',
    '/admin\r\nSet-Cookie: a=b',
  ])('"%s" se ignora y no se repite en la página', async (volver) => {
    const user = await createUser({ role: 'admin' })
    const res = await site.post('/login', { correo: user.email, clave: user.password, volver })
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/admin'])
    const html = await (await site.get(`/login?volver=${encodeURIComponent(volver)}`)).text()
    expect(html).toContain('Entra a tu cuenta')
    expect(html).not.toContain('otro-sitio')
    expect(html).not.toMatch(/name="volver"/)
  })
})

describe('desde otro sitio (TM6)', () => {
  it.each(['other', 'none'] as const)('origen "%s": ninguna operación se hace', async (origin) => {
    const user = await createUser()
    const cookie = await site.login(user)
    const before = [await rows('users'), await rows('sessions')]
    const tries = [
      site.post('/login', { correo: user.email, clave: user.password }, { origin }),
      site.post('/registro', { nombre: 'X', correo: 'x@ejemplo.test', clave: 'una frase propia' }, { origin }),
      site.post('/salir', {}, { origin, cookie }),
      site.post('/contrasena', { actual: user.password, nueva: 'otra frase distinta' }, { origin, cookie }),
    ]
    for (const res of await Promise.all(tries)) {
      expect(res.status).toBe(403)
      expect(sessionCookie(res)).toBeNull()
    }
    expect([await rows('users'), await rows('sessions')]).toEqual(before)
  })
})

describe('cuerpos y marcado (TM12, TM13)', () => {
  it.each(['/login', '/registro'])('más de 16 KB en %s → 413 sin calcular hash', async (path) => {
    const res = await site.post(path, { nombre: 'x', correo: 'x@ejemplo.test', clave: 'y'.repeat(17_000) })
    expect(res.status).toBe(413)
    expect(site.passwords.calls).toEqual({ hash: 0, verify: 0 })
    expect(await rows('auth_attempts')).toHaveLength(0)
  })

  it('también en una operación privada', async () => {
    const user = await createUser()
    const cookie = await site.login(user)
    expect((await site.post('/contrasena', { actual: user.password, nueva: 'y'.repeat(17_000) }, { cookie })).status).toBe(413)
  })

  it('un nombre con SQL o marcado se guarda tal cual y se muestra escapado', async () => {
    const nombre = `Ana'); DROP TABLE users;-- <img src=x onerror=alert(1)>`
    const res = await site.post('/registro', { nombre, correo: 'marcado@ejemplo.test', clave: 'una frase propia' })
    expect(res.status).toBe(303)
    expect((await byEmail('marcado@ejemplo.test'))?.name).toBe(nombre)
    const html = await (await site.get('/cuenta', { cookie: sessionCookie(res) })).text()
    expect(html).toContain('&lt;img src=x')
    expect(html).not.toContain('<img src=x')
  })

  it('el marcado en el nombre de alguien del personal se ve escapado en cada página de "Personal"', async () => {
    const cookie = await site.login(await createUser({ role: 'admin' }))
    const nombre = '<img src=x onerror=alert(1)>'
    const pages = [await site.post('/admin/personal/alta', { nombre, correo: 'marcado-personal@ejemplo.test', rol: 'empleado' }, { cookie })]
    const id = String((await byEmail('marcado-personal@ejemplo.test'))?.id)
    const changed = await site.post(`/admin/personal/${id}/rol`, { rol: 'admin' }, { cookie })
    for (const path of ['/admin', '/admin/personal', `/admin/personal?abrir=${id}&confirmar=desactivar`, changed.headers.get('Location') ?? '']) pages.push(await site.get(path, { cookie }))
    pages.push(await site.post(`/admin/personal/${id}/temporal`, {}, { cookie }))
    for (const res of pages) {
      expect(res.status, res.url).toBe(200)
      const html = await res.text()
      expect(html).toContain('&lt;img src=x')
      expect(html).not.toContain('<img src=x')
    }
  })

  it('lo escrito vuelve escapado al formulario con errores', async () => {
    const res = await site.post('/registro', { nombre: '"><script>alert(1)</script>', correo: '"><b>', clave: 'corta' })
    expect(res.status).toBe(422)
    const html = await res.text()
    expect(html).not.toContain('<script>alert(1)')
    expect(html).not.toContain('"><b>')
  })
})
