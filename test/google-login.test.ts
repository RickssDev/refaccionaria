import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { attr, tags, text } from './helpers/catalog-fixture'
import { authApp, clearAccess, createUser, fixedClock, rows, sessionCookie } from './helpers/auth'
import { enter, fakeGoogle, noticeAfter, person, start } from './helpers/google'

// Spec 005, CA1 y CA3 (TM4, TM5): entrar o crear cuenta con Google, y por qué no se puede.

let clock: ReturnType<typeof fixedClock>
let google: ReturnType<typeof fakeGoogle>
let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await clearAccess()
  clock = fixedClock()
  google = fakeGoogle()
  site = await authApp({ clock, google: google.client })
})
const byEmail = (email: string) => env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).all().then((r) => r.results)
const where = (res: Response) => [res.status, res.headers.get('Location')]
const mine = async (res: Response) => text(await (await site.get('/cuenta', { cookie: sessionCookie(res) })).text())

describe('crear cuenta (CA1)', () => {
  it('nace de cliente, con su nombre, su correo confirmado y sin contraseña, y entra', async () => {
    const who = person()
    const res = await enter(site, google, who)
    expect(where(res)).toEqual([302, '/cuenta'])
    expect(await byEmail(who.email)).toMatchObject([{ name: 'Daniel Ortega', role: 'cliente', active: 1, password_hash: null, google_sub: who.sub, email_verified_at: clock.now().toISOString(), must_change_password: 0 }])
    const html = await mine(res)
    expect(html).toContain('Hola, Daniel')
    expect(html).toContain('Entras con Google')
    expect(html).not.toContain('Confirma tu correo')
    // Google ya confirmó el correo: no se envía nada.
    expect(site.mail.sent).toHaveLength(0)
  })

  it.each([
    ['sin nombre', undefined, 'ana.ruiz'],
    ['en blanco', ' \n\t ', 'ana.ruiz'],
    ['con espacios de más', '  Ana \n  Ruiz ', 'Ana Ruiz'],
    ['de más de 120 caracteres', 'ñ'.repeat(200), 'ñ'.repeat(120)],
    ['con emojis en el corte', `${'a'.repeat(119)}🏍️`, 'a'.repeat(119)],
  ])('%s, la cuenta queda con un nombre que sirve', async (_, name, expected) => {
    await env.DB.prepare("DELETE FROM users WHERE email = 'ana.ruiz@gmail.com'").run()
    const res = await enter(site, google, person({ name, email: 'ana.ruiz@gmail.com' }))
    expect(where(res)).toEqual([302, '/cuenta'])
    expect((await byEmail('ana.ruiz@gmail.com'))[0]?.name).toBe(expected)
    expect((await site.get('/cuenta', { cookie: sessionCookie(res) })).status).toBe(200)
    await clearAccess()
  })

  it('dos altas a la vez dejan una sola cuenta y las dos entran', async () => {
    const who = person()
    const res = await Promise.all([enter(site, google, who, { ip: '198.51.100.1' }), enter(site, google, who, { ip: '198.51.100.2' })])
    expect(res.map((r) => sessionCookie(r) !== null)).toEqual([true, true])
    expect(await byEmail(who.email)).toHaveLength(1)
  })

  it('si alguien registra ese correo mientras Google contesta, no se crean dos cuentas', async () => {
    const who = person()
    google.meanwhile(() => createUser({ email: who.email }))
    const res = await enter(site, google, who)
    expect(where(res)).toEqual([302, '/login/google/unir'])
    expect(await byEmail(who.email)).toMatchObject([{ google_sub: null }])
  })
})

describe('volver a entrar (CA1)', () => {
  it('se le reconoce por su cuenta de Google aunque cambie el correo de ella', async () => {
    const who = person()
    await enter(site, google, who)
    const before = (await rows('users')).length
    const res = await enter(site, google, { ...who, email: 'otro.correo@gmail.com', name: 'Otro Nombre' })
    expect(where(res)).toEqual([302, '/cuenta'])
    expect((await rows('users')).length).toBe(before)
    expect(await mine(res)).toContain(who.email)
    // Su cuenta de Google decide, aunque el correo nuevo sea el de otra persona.
    const other = await createUser({ email: 'de.otra@gmail.com', confirmed: true })
    expect(await mine(await enter(site, google, { ...who, email: other.email }))).toContain(who.email)
    expect(await byEmail(other.email)).toMatchObject([{ google_sub: null }])
  })

  it('llega a la página que pedía entrar, si es de las suyas', async () => {
    expect(where(await enter(site, google, person(), { volver: '/confirmar-correo' }))).toEqual([302, '/confirmar-correo'])
    const html = await (await site.get('/login?volver=%2Fconfirmar-correo')).text()
    expect(attr(tags(html, 'a').find((a) => a.includes('btn-google')) ?? '', 'href')).toBe('/login/google?volver=%2Fconfirmar-correo')
  })

  it('con la sesión abierta va a su página sin pasar por Google, y entrar cierra la anterior', async () => {
    const user = await createUser()
    const cookie = await site.login(user)
    expect(where(await site.get('/login/google', { cookie }))).toEqual([302, '/cuenta'])
    const res = await enter(site, google, person())
    google.will(person())
    const { cookie: attempt, state } = await start(site)
    await site.get(`/login/google/regreso?code=c&state=${state}`, { cookie: `${sessionCookie(res) ?? ''}; ${attempt}` })
    expect((await site.get('/cuenta', { cookie: sessionCookie(res) })).status).toBe(302)
  })

  it('una cuenta sin contraseña no entra por el formulario', async () => {
    const who = person()
    await enter(site, google, who)
    for (const clave of ['null', ' ', 'una frase de prueba']) expect(sessionCookie(await site.post('/login', { correo: who.email, clave }))).toBeNull()
  })

  it('si Google se desconecta entre decidir y abrir la sesión, no se abre', async () => {
    const { createSession } = await import('../src/server/auth/session')
    const user = await createUser({ googleSub: 'sub-carrera', confirmed: true })
    expect(await createSession(env.DB, { id: user.id, role: 'cliente', googleSub: 'sub-carrera' }, clock.now())).not.toBeNull()
    await env.DB.prepare('UPDATE users SET google_sub = NULL WHERE id = ?').bind(user.id).run()
    expect(await createSession(env.DB, { id: user.id, role: 'cliente', googleSub: 'sub-carrera' }, clock.now())).toBeNull()
  })
})

describe('no se puede (CA3)', () => {
  /** Vuelve a "Entrar" con su aviso, sin sesión, y el formulario sigue ahí. */
  async function sent(res: Response, titulo: string, detalle: string) {
    expect(where(res)).toEqual([302, '/login'])
    expect(sessionCookie(res)).toBeNull()
    const html = await noticeAfter(site, res)
    expect(text(html)).toContain(`${titulo} ${detalle}`)
    expect(html).toMatch(/role="alert"/)
    expect(html).toContain('<form class="pila" method="post" action="/login">')
    expect(text(await (await site.get('/login')).text())).not.toContain(titulo)
  }
  const FALLA = ['No pudimos entrar con Google.', 'Intenta otra vez o usa tu correo y tu contraseña.'] as const

  it('cancela', async () => {
    const { cookie, state } = await start(site)
    await sent(await site.get(`/login/google/regreso?error=access_denied&state=${state}`, { cookie }), 'No entraste con Google.', FALLA[1])
    expect(google.calls).toHaveLength(0)
  })

  it.each(['timeout', 'network', 'rejected', 'invalid'] as const)('Google falla (%s)', async (failure) => {
    await sent(await enter(site, google, { failure }), ...FALLA)
  })

  it('Google responde con otro error', async () => {
    const { cookie, state } = await start(site)
    await sent(await site.get(`/login/google/regreso?error=server_error&state=${state}`, { cookie }), ...FALLA)
  })

  it('su correo de Google no está confirmado: ni crea, ni entra, ni une', async () => {
    const who = person({ email_verified: false })
    await sent(await enter(site, google, who), ...FALLA)
    expect(await byEmail(who.email)).toEqual([])
    const user = await createUser({ googleSub: 'sub-sin-confirmar', confirmed: true })
    await sent(await enter(site, google, person({ email_verified: false, sub: 'sub-sin-confirmar', email: user.email })), ...FALLA)
  })

  it('la cuenta está desactivada, unida o no', async () => {
    const [joined, plain] = [await createUser({ active: false, googleSub: 'sub-inactiva', confirmed: true }), await createUser({ active: false, confirmed: true, email: 'inactiva@gmail.com' })]
    await sent(await enter(site, google, person({ sub: 'sub-inactiva', email: joined.email })), ...FALLA)
    await sent(await enter(site, google, person({ email: plain.email })), ...FALLA)
    expect((await byEmail(plain.email))[0]?.google_sub).toBeNull()
  })

  it('la cuenta ya está unida a otra cuenta de Google (TM4)', async () => {
    const user = await createUser({ email: 'ya.unida@gmail.com', googleSub: 'sub-primera', confirmed: true })
    await sent(await enter(site, google, person({ email: user.email })), ...FALLA)
    expect((await byEmail(user.email))[0]?.google_sub).toBe('sub-primera')
  })

  it('tampoco pide la contraseña de una cuenta que ya está unida, y cada rechazo sabe su razón', async () => {
    const { decideGoogle } = await import('../src/server/auth/google-accounts')
    const user = await createUser({ email: 'ya.unida@otro.example', googleSub: 'sub-segunda', confirmed: true })
    await sent(await enter(site, google, person({ email: user.email })), ...FALLA)
    const off = await createUser({ active: false, googleSub: 'sub-apagada', confirmed: true })
    const decide = (who: ReturnType<typeof person>) => decideGoogle(env.DB, who, () => Promise.resolve(true), clock.now())
    expect(await decide(person({ email: user.email }))).toEqual({ result: 'failed', reason: 'other_google', id: user.id })
    expect(await decide(person({ email: off.email, sub: 'sub-apagada' }))).toEqual({ result: 'failed', reason: 'inactive', id: off.id })
  })

  it.each(['empleado', 'admin'] as const)('la cuenta es de %s (TM5)', async (role) => {
    const user = await createUser({ role, email: `${role}.google@gmail.com`, confirmed: true })
    await sent(await enter(site, google, person({ email: user.email })), 'Esa cuenta es del personal.', 'Entra con tu correo y tu contraseña, sin Google.')
    // Tampoco si su fila tuviera ya una cuenta de Google.
    await env.DB.prepare('UPDATE users SET google_sub = ? WHERE id = ?').bind(`sub-${role}`, user.id).run()
    await sent(await enter(site, google, person({ sub: `sub-${role}`, email: user.email })), 'Esa cuenta es del personal.', 'Entra con tu correo y tu contraseña, sin Google.')
  })

  it('el aviso no pierde la página a la que iba', async () => {
    const res = await enter(site, google, { failure: 'timeout' }, { volver: '/confirmar-correo' })
    expect(res.headers.get('Location')).toBe('/login?volver=%2Fconfirmar-correo')
  })
})

describe('sin configurar (CA3)', () => {
  it('no hay botón ni rutas, y lo demás funciona', async () => {
    const off = await authApp({ clock })
    for (const path of ['/login', '/registro']) {
      const html = await (await off.get(path)).text()
      expect(html, path).not.toMatch(/google/i)
      expect(html, path).not.toContain('otra-forma')
    }
    for (const path of ['/login/google', '/login/google/regreso?code=c&state=s', '/login/google/unir']) expect((await off.get(path)).status, path).toBe(404)
    expect((await off.post('/login/google/unir', { clave: 'x' })).status).toBe(404)
    await off.login(await createUser())
  })

  it('configurado, el botón es un enlace en las dos páginas', async () => {
    for (const path of ['/login', '/registro']) {
      const html = await (await site.get(path)).text()
      expect(attr(tags(html, 'a').find((a) => a.includes('btn-google')) ?? '', 'href'), path).toBe('/login/google')
      expect(text(html), path).toContain('Continuar con Google')
    }
    expect(text(await (await site.get('/login')).text())).toContain('Con Google entran solo los clientes.')
  })
})

it('las rutas que redirigen no se guardan ni se indexan', async () => {
  const { res, cookie, state } = await start(site)
  google.will(person())
  for (const r of [res, await site.get(`/login/google/regreso?code=c&state=${state}`, { cookie }), await site.get('/login/google/regreso')]) {
    expect(r.status).toBe(302)
    expect([r.headers.get('X-Robots-Tag'), r.headers.get('Cache-Control')]).toEqual(['noindex', 'no-store'])
  }
})
