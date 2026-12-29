import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { attr, canonical, h1s, tags, text } from './helpers/catalog-fixture'
import { type TestRole, authApp, clearAccess, cookieOf, createUser, fixedClock, rows, sessionCookie } from './helpers/auth'
import { addLink, linkIn, openLink } from './helpers/correo'

// Spec 005, CA7, CA8 y CA13 (TM3, TM11): confirmar el correo de la cuenta, y que nadie lo confirme por otro.

const CLAVE = 'una frase propia'
const LATER = '2027-06-01T00:00:00.000Z'
let clock: ReturnType<typeof fixedClock>
let site: Awaited<ReturnType<typeof authApp>>
let seq = 0
beforeEach(async () => {
  await clearAccess()
  clock = fixedClock()
  site = await authApp({ clock })
})
const confirmedAt = async (id: string) => (await env.DB.prepare('SELECT email_verified_at AS at FROM users WHERE id = ?').bind(id).first<{ at: string | null }>())?.at ?? null
const idOf = async (email: string) => (await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first<{ id: string }>())?.id ?? ''
/** Registra a alguien y devuelve su cuenta y su sesión. */
async function signup(correo = `registro${++seq}@ejemplo.test`) {
  const res = await site.post('/registro', { nombre: 'Daniel Ortega', correo, clave: CLAVE }, { ip: `198.51.100.${(seq % 250) + 1}` })
  return { res, correo, id: await idOf(correo), cookie: sessionCookie(res) ?? '' }
}
const linkCookie = async (correo: string) => openLink(site, linkIn(site.mail.to(correo).at(-1)), 'confirmar')
const confirm = (cookie: string) => site.post('/confirmar-correo', {}, { cookie })
const account = async (cookie: string) => (await site.get('/cuenta', { cookie })).text()
const REMINDER = 'Confirma tu correo. Busca el enlace que llega a tu correo o pide otro.'

describe('registro (CA7)', () => {
  it('entra de inmediato y recibe el correo para confirmar', async () => {
    const { res, correo, id, cookie } = await signup()
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/cuenta'])
    expect(site.mail.sent.map((m) => [m.kind, m.to])).toEqual([['confirmar', correo]])
    expect(linkIn(site.mail.sent[0])).toMatch(/^\/confirmar\?t=/)
    expect(await confirmedAt(id)).toBeNull()
    expect(text(await account(cookie))).toContain(REMINDER)
  })

  it('si el correo no sale, la cuenta queda y puede pedir otro', async () => {
    site.mail.fail()
    const { res, id, cookie } = await signup()
    expect(res.status).toBe(303)
    expect(id).not.toBe('')
    expect(text(await account(cookie))).toContain('Enviar otra vez')
  })

  it('el envío no retrasa la entrada', async () => {
    const release = site.mail.hold()
    const res = await site.post('/registro', { nombre: 'Ana', correo: `lento${++seq}@ejemplo.test`, clave: CLAVE }, { wait: false })
    expect(res.status).toBe(303)
    expect(site.mail.sent).toHaveLength(0)
    release()
    await site.settle()
    expect(site.mail.sent).toHaveLength(1)
  })
})

describe('confirmar (CA8)', () => {
  it('abrir no confirma y el botón sí: el recordatorio desaparece', async () => {
    const { correo, id, cookie } = await signup()
    const opened = await site.get(linkIn(site.mail.sent[0]))
    expect([opened.status, opened.headers.get('Location')]).toEqual([302, '/confirmar-correo'])
    expect(opened.headers.getSetCookie().find((c) => c.startsWith('__Host-confirmar='))).toMatch(/Max-Age=3600.*HttpOnly.*Secure.*SameSite=Lax/i)
    const both = `${cookie}; ${await linkCookie(correo)}`
    const page = await site.get('/confirmar-correo', { cookie: both })
    const html = await page.text()
    expect(page.status).toBe(200)
    expect(h1s(html)).toEqual(['Confirma tu correo'])
    expect(text(html)).toContain(correo)
    expect(await confirmedAt(id)).toBeNull()

    const res = await confirm(both)
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/cuenta'])
    expect(res.headers.getSetCookie().some((c) => /^__Host-confirmar=;.*Max-Age=0/i.test(c))).toBe(true)
    expect(await confirmedAt(id)).toBe(clock.now().toISOString())
    const done = text(await account(`${cookie}; ${cookieOf(res, '__Host-aviso') ?? ''}`))
    expect(done).toContain('Correo confirmado.')
    expect(done).not.toContain(REMINDER)
    expect(text(await account(cookie))).not.toContain('Correo confirmado.')
    expect((await confirm(both)).status).toBe(410)
  })

  it('la página lleva noindex, no-store y no tiene canónica', async () => {
    const { correo, cookie } = await signup()
    for (const jar of [`${cookie}; ${await linkCookie(correo)}`, cookie]) {
      const res = await site.get('/confirmar-correo', { cookie: jar })
      const html = await res.text()
      expect(html).toContain('<meta name="robots" content="noindex">')
      expect([res.headers.get('X-Robots-Tag'), res.headers.get('Cache-Control'), canonical(html)]).toEqual(['noindex', 'no-store', null])
    }
  })

  it('vence a las 24 horas, y el mensaje ofrece enviarlo otra vez', async () => {
    const { correo, id, cookie } = await signup()
    const both = `${cookie}; ${await linkCookie(correo)}`
    clock.advance({ hours: 23, minutes: 59 })
    expect((await site.get('/confirmar-correo', { cookie: both })).status).toBe(200)
    clock.advance({ minutes: 1 })
    const res = await site.get('/confirmar-correo', { cookie: both })
    const html = await res.text()
    expect(res.status).toBe(410)
    expect(h1s(html)).toEqual(['Este enlace ya no sirve'])
    expect(html).toMatch(/<form method="post" action="\/cuenta\/confirmacion"/)
    expect((await confirm(both)).status).toBe(410)
    expect(await confirmedAt(id)).toBeNull()
  })

  it('un enlace de otro tipo o alterado no confirma', async () => {
    const user = await createUser()
    const cookie = await site.login(user)
    const recuperar = await addLink('recuperar', user.id, { expiresAt: LATER })
    const real = await addLink('confirmar', user.id, { expiresAt: LATER })
    for (const token of [recuperar, `${real.slice(0, -1)}y`, 'x']) {
      const both = `${cookie}; __Host-confirmar=${token}`
      expect((await site.get('/confirmar-correo', { cookie: both })).status).toBe(410)
      expect((await confirm(both)).status).toBe(410)
    }
    expect(await confirmedAt(user.id)).toBeNull()
  })

  it('sin sesión, primero pide entrar y después regresa a confirmar', async () => {
    const user = await createUser()
    const link = `__Host-confirmar=${await addLink('confirmar', user.id, { expiresAt: LATER })}`
    const open = await site.get('/confirmar-correo', { cookie: link })
    expect([open.status, open.headers.get('Location')]).toEqual([302, '/login?volver=%2Fconfirmar-correo'])
    expect((await confirm(link)).status).toBe(401)
    expect(await confirmedAt(user.id)).toBeNull()
    const entered = await site.post('/login', { correo: user.email, clave: user.password, volver: '/confirmar-correo' }, { cookie: link })
    expect(entered.headers.get('Location')).toBe('/confirmar-correo')
    expect((await confirm(`${sessionCookie(entered) ?? ''}; ${link}`)).status).toBe(303)
    expect(await confirmedAt(user.id)).not.toBeNull()
  })

  it.each(['cliente', 'empleado', 'admin'] as TestRole[])('con la sesión de otra cuenta, de %s, pide entrar en la correcta y nada cambia (TM3)', async (role) => {
    const [owner, other] = [await createUser(), await createUser({ role })]
    const session = await site.login(other)
    const link = `__Host-confirmar=${await addLink('confirmar', owner.id, { expiresAt: LATER })}`
    const both = `${session}; ${link}`
    for (const res of [await site.get('/confirmar-correo', { cookie: both }), await confirm(both)]) {
      const html = await res.text()
      expect(res.status).toBe(403)
      expect(h1s(html)).toEqual(['Entra a tu cuenta'])
      expect(text(html)).toContain('Entra con la cuenta de ese correo para confirmarlo.')
      expect(attr(tags(html, 'input').find((i) => attr(i, 'name') === 'volver') ?? '', 'value')).toBe('/confirmar-correo')
      // Tampoco dice de quién es.
      expect(html).not.toContain(owner.email)
    }
    expect([await confirmedAt(owner.id), await confirmedAt(other.id)]).toEqual([null, null])
    const entered = await site.post('/login', { correo: owner.email, clave: owner.password, volver: '/confirmar-correo' }, { cookie: both })
    expect((await confirm(`${sessionCookie(entered) ?? ''}; ${link}`)).status).toBe(303)
    expect(await confirmedAt(owner.id)).not.toBeNull()
    expect((await rows('sessions')).filter((s) => s.user_id === other.id)).toEqual([])
  })

  it('dos envíos a la vez confirman una sola vez', async () => {
    const user = await createUser()
    const both = `${await site.login(user)}; __Host-confirmar=${await addLink('confirmar', user.id, { expiresAt: LATER })}`
    const res = await Promise.all([confirm(both), confirm(both), confirm(both)])
    expect(res.map((r) => r.status).sort()).toEqual([303, 410, 410])
  })

  it('una cuenta desactivada entre abrir y enviar no se confirma', async () => {
    const user = await createUser()
    const both = `${await site.login(user)}; __Host-confirmar=${await addLink('confirmar', user.id, { expiresAt: LATER })}`
    expect((await site.get('/confirmar-correo', { cookie: both })).status).toBe(200)
    await env.DB.prepare('UPDATE users SET active = 0 WHERE id = ?').bind(user.id).run()
    expect((await confirm(both)).status).toBe(401)
    expect(await confirmedAt(user.id)).toBeNull()
  })

  it('al escribir se comprueba otra vez: sesión abierta, cuenta activa, enlace vigente y suyo', async () => {
    const { confirmEmail } = await import('../src/server/auth/links')
    const { hashToken } = await import('../src/server/auth/session')
    const [user, other] = [await createUser(), await createUser()]
    const session = await hashToken((await site.login(user)).split('=')[1] ?? '')
    const link = await hashToken(await addLink('confirmar', user.id, { expiresAt: LATER }))
    const now = clock.now()
    const input = { userId: user.id, sessionHash: session, linkHash: link }
    expect(await confirmEmail(env.DB, { ...input, sessionHash: 'otra' }, now)).toBe(false)
    // Cada condición por separado: aquí la sesión sí es de quien confirma, y lo que falla es el enlace.
    const otherSession = await hashToken((await site.login(other)).split('=')[1] ?? '')
    expect(await confirmEmail(env.DB, { ...input, userId: other.id, sessionHash: otherSession }, now)).toBe(false)
    const expired = await hashToken(await addLink('confirmar', other.id, { expiresAt: now.toISOString() }))
    expect(await confirmEmail(env.DB, { userId: other.id, sessionHash: otherSession, linkHash: expired }, now)).toBe(false)
    await env.DB.prepare('DELETE FROM account_links WHERE user_id = ?').bind(other.id).run()
    await env.DB.prepare('UPDATE users SET active = 0 WHERE id = ?').bind(user.id).run()
    expect(await confirmEmail(env.DB, input, now)).toBe(false)
    expect([await confirmedAt(user.id), await confirmedAt(other.id)]).toEqual([null, null])
    expect(await rows('account_links')).toHaveLength(1)
    await env.DB.prepare('UPDATE users SET active = 1 WHERE id = ?').bind(user.id).run()
    expect(await confirmEmail(env.DB, input, now)).toBe(true)
  })

  it('cambiar la contraseña no anula el enlace', async () => {
    const { correo, id, cookie } = await signup()
    const link = await linkCookie(correo)
    expect((await site.post('/contrasena', { actual: CLAVE, nueva: 'otra frase distinta' }, { cookie })).status).toBe(303)
    expect((await confirm(`${cookie}; ${link}`)).status).toBe(303)
    expect(await confirmedAt(id)).not.toBeNull()
  })
})

describe('enviar otra vez (CA7, CA12)', () => {
  const again = (cookie: string) => site.post('/cuenta/confirmacion', {}, { cookie })

  it('envía otro, lo dice una vez y anula el anterior', async () => {
    const { correo, cookie } = await signup()
    const first = await linkCookie(correo)
    const res = await again(cookie)
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/cuenta'])
    expect(site.mail.to(correo)).toHaveLength(2)
    const notice = res.headers.getSetCookie().find((c) => c.startsWith('__Host-aviso='))?.split(';')[0] ?? ''
    const html = text(await account(`${cookie}; ${notice}`))
    expect(html).toContain('Te enviamos otro enlace. Vence en 24 horas. Si no llega, busca en correo no deseado.')
    expect(html).not.toContain(REMINDER)
    expect(text(await account(cookie))).toContain(REMINDER)
    expect((await site.get('/confirmar-correo', { cookie: `${cookie}; ${first}` })).status).toBe(410)
    expect((await confirm(`${cookie}; ${await linkCookie(correo)}`)).status).toBe(303)
  })

  it('al cuarto en una hora da 429; el correo del registro no cuenta', async () => {
    const { correo, cookie } = await signup()
    for (let i = 0; i < 3; i++) expect((await again(cookie)).status).toBe(303)
    const res = await again(cookie)
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('3600')
    expect(text(await res.text())).toContain('Demasiados intentos. Espera 60 minutos')
    expect(site.mail.to(correo)).toHaveLength(4)
    clock.advance({ minutes: 61 })
    expect((await again(cookie)).status).toBe(303)
  })

  it('si el correo no sale, dice que falló y deja pedir otro', async () => {
    const { cookie } = await signup()
    site.mail.fail()
    const res = await again(cookie)
    expect(res.status).toBe(303)
    const html = await account(`${cookie}; ${cookieOf(res, '__Host-aviso') ?? ''}`)
    expect(html).toMatch(/<div class="aviso aviso-mal" role="alert">/)
    expect(text(html)).toContain('No pudimos enviar el correo. Intenta otra vez en unos minutos.')
    expect(text(html)).not.toContain('Te enviamos')
    expect(text(html)).toContain('Enviar otra vez')
  })

  it('una cuenta ya confirmada no recibe nada', async () => {
    const cookie = await site.login(await createUser({ confirmed: true }))
    expect((await again(cookie)).status).toBe(303)
    expect(site.mail.sent).toHaveLength(0)
  })

  it('el personal no puede pedirlo ni ve el recordatorio', async () => {
    const cookie = await site.login(await createUser({ role: 'empleado' }))
    expect((await again(cookie)).status).toBe(403)
    expect(text(await (await site.get('/empleado', { cookie })).text())).not.toContain('Confirma tu correo')
  })
})

describe('registrar un correo ajeno (CA13)', () => {
  it('el dueño no se lo confirma sin entrar, y al recuperar el atacante pierde todo acceso', async () => {
    const attacker = await signup()
    // El dueño abre el enlace que le llegó: no tiene la contraseña, así que no confirma nada.
    const link = await linkCookie(attacker.correo)
    expect((await confirm(link)).status).toBe(401)
    expect(await confirmedAt(attacker.id)).toBeNull()

    await site.post('/recuperar', { correo: attacker.correo })
    const recover = await openLink(site, linkIn(site.mail.to(attacker.correo).at(-1)), 'recuperar')
    expect((await site.post('/recuperar/nueva', { nueva: 'frase del dueño' }, { cookie: recover })).status).toBe(303)
    expect((await site.get('/cuenta', { cookie: attacker.cookie })).status).toBe(302)
    expect((await site.post('/login', { correo: attacker.correo, clave: CLAVE })).status).toBe(401)
    expect((await site.post('/login', { correo: attacker.correo, clave: 'frase del dueño' })).status).toBe(303)
  })
})
