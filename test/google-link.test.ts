import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { attr, canonical, h1s, tags, text } from './helpers/catalog-fixture'
import { type TestUser, authApp, clearAccess, cookieOf, createUser, fixedClock, rows, sessionCookie } from './helpers/auth'
import { addLink, linkIn, openLink } from './helpers/correo'
import { enter, fakeGoogle, noticeAfter, person } from './helpers/google'

// Spec 005, CA2, CA10 y CA13 (TM3, TM4, TM18): unir Google con una cuenta que ya existe.

const LATER = '2027-06-01T00:00:00.000Z'
let clock: ReturnType<typeof fixedClock>
let google: ReturnType<typeof fakeGoogle>
let site: Awaited<ReturnType<typeof authApp>>
let seq = 0
beforeEach(async () => {
  await clearAccess()
  clock = fixedClock()
  google = fakeGoogle()
  site = await authApp({ clock, google: google.client })
})
const row = (id: string) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first()
const where = (res: Response) => [res.status, res.headers.get('Location')]
/** Entra con Google y llega a la página que pide la contraseña. */
async function pending(user: TestUser, extra: Parameters<typeof person>[0] = {}, volver?: string) {
  const who = person({ email: user.email, ...extra })
  const res = await enter(site, google, who, volver === undefined ? {} : { volver })
  return { who, res, cookie: cookieOf(res, '__Host-union') ?? '' }
}
const unir = (cookie: string, clave: string, extra: Record<string, string> = {}, ip = `198.51.100.${(++seq % 250) + 1}`) => site.post('/login/google/unir', { clave, ...extra }, { cookie, ip })
const onlyOne = async (email: string) => expect((await rows('users')).filter((u) => u.email === email)).toHaveLength(1)

describe('se une sola (CA2)', () => {
  it.each([
    ['de Gmail', 'confirmada.uno@gmail.com', {}],
    ['de Workspace', 'confirmada@taller.example', { hd: 'taller.example' }],
  ])('con el correo confirmado y %s: entra, conserva su contraseña y le llega el aviso', async (_, email, extra) => {
    const user = await createUser({ email, confirmed: true })
    const { who, res } = await pending(user, extra)
    expect(where(res)).toEqual([302, '/cuenta'])
    expect(sessionCookie(res)).not.toBeNull()
    expect((await row(user.id))?.google_sub).toBe(who.sub)
    await onlyOne(email)
    expect(site.mail.sent.map((m) => [m.kind, m.to, m.subject])).toEqual([['aviso', email, 'Tu cuenta ya entra con Google']])
    await site.login(user)
    await enter(site, google, who)
    expect(site.mail.sent).toHaveLength(1)
  })

  it('si el aviso no sale, igual quedó unida', async () => {
    const user = await createUser({ email: 'sin.aviso@gmail.com', confirmed: true })
    site.mail.fail()
    expect(sessionCookie((await pending(user)).res)).not.toBeNull()
    expect((await row(user.id))?.google_sub).not.toBeNull()
  })
})

describe('pide la contraseña (CA2, TM3, TM4)', () => {
  it.each([
    ['sin confirmar, de Gmail', { email: 'sin.confirmar@gmail.com' }, {}, 'Ya tienes una cuenta con este correo, pero aún no lo confirmas. Escribe su contraseña para saber que es tuya.'],
    ['sin confirmar, de Workspace', { email: 'sinconf@taller.example' }, { hd: 'taller.example' }, 'pero aún no lo confirmas'],
    ['confirmado, de otro proveedor', { email: 'daniel@otro.example', confirmed: true }, {}, 'Ya tienes una cuenta con este correo. Escribe su contraseña para saber que es tuya.'],
    ['confirmado, de un dominio que termina parecido', { email: 'daniel@nogmail.com', confirmed: true }, {}, 'Ya tienes una cuenta con este correo. Escribe'],
  ])('%s: al acertar une, confirma, avisa y entra', async (_, input, extra, copy) => {
    const user = await createUser(input)
    const { who, res, cookie } = await pending(user, extra)
    expect(where(res)).toEqual([302, '/login/google/unir'])
    expect(sessionCookie(res)).toBeNull()
    expect((await row(user.id))?.google_sub).toBeNull()

    const page = await site.get('/login/google/unir', { cookie })
    const html = await page.text()
    expect(page.status).toBe(200)
    expect(h1s(html)).toEqual(['Une tu cuenta con Google'])
    expect(text(html)).toContain(copy)
    expect(text(html)).toContain(user.email)
    expect(html).toContain('href="/recuperar"')

    const done = await unir(cookie, user.password)
    expect(where(done)).toEqual([303, '/cuenta'])
    expect(sessionCookie(done)).not.toBeNull()
    expect(cookieOf(done, '__Host-union')).toBeNull()
    const saved = await row(user.id)
    expect(saved?.google_sub).toBe(who.sub)
    expect(saved?.email_verified_at).not.toBeNull()
    await onlyOne(user.email)
    expect(site.mail.to(user.email).map((m) => m.subject)).toEqual(['Tu cuenta ya entra con Google'])
    // La siguiente vez entra directo.
    expect(where(await enter(site, google, who))).toEqual([302, '/cuenta'])
  })

  it('una contraseña incorrecta da 401 y no une; después puede acertar', async () => {
    const user = await createUser()
    const { cookie } = await pending(user)
    const res = await unir(cookie, 'no es esta')
    expect(res.status).toBe(401)
    expect(text(await res.text())).toContain('Contraseña incorrecta.')
    expect(await row(user.id)).toMatchObject({ google_sub: null, email_verified_at: null })
    expect(site.mail.sent).toHaveLength(0)
    const empty = await unir(cookie, '')
    expect(empty.status).toBe(422)
    const aviso = text(await empty.text())
    expect(aviso).toContain('Revisa 1 dato.')
    expect(aviso).not.toContain('Lo demás se quedó')
    expect((await unir(cookie, user.password)).status).toBe(303)
  })

  it('regresa a la página que pedía entrar, y no a otro sitio', async () => {
    const user = await createUser()
    const { res, cookie } = await pending(user, {}, '/confirmar-correo')
    expect(where(res)).toEqual([302, '/login/google/unir?volver=%2Fconfirmar-correo'])
    const html = await (await site.get('/login/google/unir?volver=%2Fconfirmar-correo', { cookie })).text()
    expect(attr(tags(html, 'input').find((i) => attr(i, 'name') === 'volver') ?? '', 'value')).toBe('/confirmar-correo')
    expect(await (await site.get('/login/google/unir?volver=https%3A%2F%2Fatacante.test', { cookie })).text()).not.toContain('atacante')
    expect(where(await unir(cookie, user.password, { volver: 'https://atacante.test' }))).toEqual([303, '/cuenta'])
    const other = await createUser()
    expect(where(await unir((await pending(other)).cookie, other.password, { volver: '/confirmar-correo' }))).toEqual([303, '/confirmar-correo'])
  })

  it('la página lleva noindex, no-store y no tiene canónica', async () => {
    const res = await site.get('/login/google/unir', { cookie: (await pending(await createUser())).cookie })
    const html = await res.text()
    expect(html).toContain('<meta name="robots" content="noindex">')
    expect([res.headers.get('X-Robots-Tag'), res.headers.get('Cache-Control'), canonical(html)]).toEqual(['noindex', 'no-store', null])
  })
})

describe('la unión ya no sirve (TM18)', () => {
  /** 410 con el aviso de falla de "Entrar"; la cuenta no se une. */
  async function gone(res: Response, id: string) {
    expect(res.status).toBe(410)
    const html = text(await res.text())
    expect(html).toContain('Entra a tu cuenta')
    expect(html).toContain('No pudimos entrar con Google.')
    expect(sessionCookie(res)).toBeNull()
    expect((await row(id))?.google_sub ?? null).toBeNull()
  }

  it('vencida a los 10 minutos, alterada, ausente o de otro tipo', async () => {
    const user = await createUser()
    const { cookie } = await pending(user)
    const recuperar = `__Host-union=${await addLink('recuperar', user.id, { expiresAt: LATER })}`
    for (const bad of [`${cookie.slice(0, -1)}!`, '__Host-union=x', '', recuperar]) {
      await gone(await site.get('/login/google/unir', { cookie: bad }), user.id)
      await gone(await unir(bad, user.password), user.id)
    }
    clock.advance({ minutes: 9 })
    expect((await site.get('/login/google/unir', { cookie })).status).toBe(200)
    clock.advance({ minutes: 1 })
    await gone(await unir(cookie, user.password), user.id)
  })

  it('cambió la contraseña o se desactivó la cuenta mientras tanto', async () => {
    const [changed, off] = [await createUser(), await createUser()]
    const [a, b] = [await pending(changed), await pending(off)]
    const session = await site.login(changed)
    await site.post('/contrasena', { actual: changed.password, nueva: 'otra frase distinta' }, { cookie: session })
    await gone(await unir(a.cookie, 'otra frase distinta'), changed.id)
    await env.DB.prepare('UPDATE users SET active = 0 WHERE id = ?').bind(off.id).run()
    await gone(await unir(b.cookie, off.password), off.id)
  })

  it('esa cuenta de Google ya es de otra persona', async () => {
    const user = await createUser()
    const { who, cookie } = await pending(user)
    await createUser({ googleSub: who.sub, confirmed: true })
    await gone(await unir(cookie, user.password), user.id)
  })

  it('dos envíos a la vez unen una sola vez y avisan una sola vez', async () => {
    const user = await createUser()
    const { cookie } = await pending(user)
    const res = await Promise.all([unir(cookie, user.password), unir(cookie, user.password), unir(cookie, user.password)])
    expect(res.map((r) => r.status).sort()).toEqual([303, 410, 410])
    expect(site.mail.to(user.email)).toHaveLength(1)
  })

  it('la unión sin contraseña también comprueba cada condición al escribir', async () => {
    const { linkVouched } = await import('../src/server/auth/google-accounts')
    const [user, other] = [await createUser({ confirmed: true }), await createUser()]
    const link = () => linkVouched(env.DB, { userId: user.id, googleSub: 'sub-directo' }, clock.now())
    const set = (sql: string, id = user.id) => env.DB.prepare(sql).bind(id).run()
    await addLink('google', user.id, { googleSub: 'sub-directo', expiresAt: LATER })
    const refused = async () => {
      const before = await row(user.id)
      expect(await link()).toBe(false)
      expect(await row(user.id)).toEqual(before)
      expect(await rows('account_links')).toHaveLength(1)
    }
    await set('UPDATE users SET active = 0 WHERE id = ?')
    await refused()
    await set("UPDATE users SET active = 1, role = 'empleado' WHERE id = ?")
    await refused()
    await set("UPDATE users SET role = 'cliente', email_verified_at = NULL WHERE id = ?")
    await refused()
    await set("UPDATE users SET email_verified_at = '2026-12-01T00:00:00.000Z', google_sub = 'sub-previo' WHERE id = ?")
    await refused()
    await set('UPDATE users SET google_sub = NULL WHERE id = ?')
    await set("UPDATE users SET google_sub = 'sub-directo' WHERE id = ?", other.id)
    await refused()
    await set('UPDATE users SET google_sub = NULL WHERE id = ?', other.id)
    expect(await link()).toBe(true)
    expect(await rows('account_links')).toHaveLength(0)
  })

  it('al escribir se comprueba otra vez cada condición', async () => {
    const { linkGoogle } = await import('../src/server/auth/google-accounts')
    const { hashToken } = await import('../src/server/auth/session')
    const { fastHash } = await import('./helpers/auth')
    const [user, other] = [await createUser(), await createUser()]
    const linkHash = await hashToken(await addLink('google', user.id, { googleSub: 'sub-final', expiresAt: LATER }))
    const input = { userId: user.id, googleSub: 'sub-final', linkHash, verifiedHash: fastHash(user.password) }
    const now = clock.now()
    const set = (sql: string, id = user.id) => env.DB.prepare(sql).bind(id).run()
    expect(await linkGoogle(env.DB, { ...input, verifiedHash: 'otro' }, now)).toBe(false)
    expect(await linkGoogle(env.DB, { ...input, googleSub: 'sub-distinto' }, now)).toBe(false)
    expect(await linkGoogle(env.DB, { ...input, linkHash: 'otro' }, now)).toBe(false)
    expect(await linkGoogle(env.DB, { ...input, userId: other.id }, now)).toBe(false)
    expect(await linkGoogle(env.DB, input, new Date(LATER))).toBe(false)
    await set('UPDATE users SET active = 0 WHERE id = ?')
    expect(await linkGoogle(env.DB, input, now)).toBe(false)
    await set("UPDATE users SET active = 1, role = 'empleado' WHERE id = ?")
    expect(await linkGoogle(env.DB, input, now)).toBe(false)
    await set("UPDATE users SET role = 'cliente', google_sub = 'sub-previo' WHERE id = ?")
    expect(await linkGoogle(env.DB, input, now)).toBe(false)
    await set('UPDATE users SET google_sub = NULL WHERE id = ?')
    await set("UPDATE users SET google_sub = 'sub-final' WHERE id = ?", other.id)
    expect(await linkGoogle(env.DB, input, now)).toBe(false)
    await set('UPDATE users SET google_sub = NULL WHERE id = ?', other.id)
    expect(await rows('account_links')).toHaveLength(1)
    expect(await linkGoogle(env.DB, input, now)).toBe(true)
    expect(await rows('account_links')).toHaveLength(0)
  })
})

describe('correo ajeno (CA13)', () => {
  it('quien registró antes el correo no queda unido al dueño: Google pide la contraseña que el dueño no tiene', async () => {
    await site.post('/registro', { nombre: 'Atacante', correo: 'victima@gmail.com', clave: 'frase del atacante' })
    const res = await enter(site, google, person({ email: 'victima@gmail.com' }))
    expect(where(res)).toEqual([302, '/login/google/unir'])
    expect((await rows('users')).find((u) => u.email === 'victima@gmail.com')).toMatchObject({ google_sub: null, email_verified_at: null })
  })

  it('tras recuperar, quien tuvo antes el correo ya no entra con Google, y el dueño puede unir el suyo', async () => {
    const before = person({ email: 'cambio@otro.example' })
    await enter(site, google, before)
    await site.post('/recuperar', { correo: before.email })
    const link = await openLink(site, linkIn(site.mail.to(before.email).at(-1)), 'recuperar')
    await site.post('/recuperar/nueva', { nueva: 'frase del dueño' }, { cookie: link })

    const old = await enter(site, google, before)
    expect(where(old)).toEqual([302, '/login/google/unir'])
    expect(sessionCookie(old)).toBeNull()
    const owner = await enter(site, google, person({ email: before.email }))
    expect((await unir(cookieOf(owner, '__Host-union') ?? '', 'frase del dueño')).status).toBe(303)
    expect(await noticeAfter(site, await enter(site, google, before))).toContain('No pudimos entrar con Google.')
  })
})
