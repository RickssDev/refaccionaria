import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { attr, h1s, tags, text } from './helpers/catalog-fixture'
import { type TestRole, authApp, clearAccess, cookieOf, createUser, fastHash, fixedClock, rows, sessionCookie } from './helpers/auth'
import { addLink, linkIn, openLink } from './helpers/correo'

// Spec 005, CA4, CA5, CA9 y CA10: pedir el enlace, poner la contraseña y volver a entrar.

const NUEVA = 'otra frase distinta'
let clock: ReturnType<typeof fixedClock>
let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await clearAccess()
  clock = fixedClock()
  site = await authApp({ clock })
})
const userRow = (id: string) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<Record<string, unknown>>()
const ask = (correo: string) => site.post('/recuperar', { correo })
/** Pide el enlace, lo abre y devuelve la cookie con la que se pone la contraseña. */
async function askAndOpen(email: string) {
  await ask(email)
  return openLink(site, linkIn(site.mail.to(email).at(-1)), 'recuperar')
}
const save = (cookie: string, nueva = NUEVA) => site.post('/recuperar/nueva', { nueva }, { cookie })
const login = (correo: string, clave: string) => site.post('/login', { correo, clave })

describe('pedir el enlace (CA4)', () => {
  it.each(['cliente', 'empleado', 'admin'] as TestRole[])('un %s recibe un correo con un enlace, y la página dice qué esperar', async (role) => {
    const user = await createUser({ role })
    const res = await ask(user.email)
    const html = await res.text()
    expect(res.status).toBe(200)
    expect(h1s(html)).toEqual(['Revisa tu correo'])
    expect(text(html)).toContain('Si ese correo tiene una cuenta, te enviamos un enlace. Vence en 30 minutos y sirve una sola vez.')
    expect(text(html)).toContain(user.email)
    expect(site.mail.sent.map((m) => [m.kind, m.to])).toEqual([['recuperar', user.email]])
    // "Enviar otro enlace" lo pide otra vez para el mismo correo.
    expect(attr(tags(html, 'input').find((i) => attr(i, 'name') === 'correo') ?? '', 'value')).toBe(user.email)
  })

  it('"Enviar otro enlace" dice que se pidió otro, igual para cualquier correo', async () => {
    const user = await createUser()
    const first = await (await ask(user.email)).text()
    expect(text(first)).not.toContain('Pedimos otro enlace.')
    const fields = Object.fromEntries(tags(first, 'input').filter((i) => attr(i, 'type') === 'hidden').map((i) => [attr(i, 'name') ?? '', attr(i, 'value') ?? '']))
    expect(fields.correo).toBe(user.email)
    for (const correo of [user.email, 'nadie@ejemplo.test']) {
      const html = await (await site.post('/recuperar', { ...fields, correo })).text()
      expect(html).toMatch(/<div class="aviso aviso-bien" role="status">/)
      expect(text(html)).toContain('Pedimos otro enlace. Si ese correo tiene una cuenta, llegará en unos minutos.')
    }
    expect(site.mail.to(user.email)).toHaveLength(2)
  })

  it('los pasos se anuncian como lista', async () => {
    expect(await (await site.get('/recuperar')).text()).toContain('<ol class="pasos" role="list">')
  })

  it('el correo se busca como se guarda: sin espacios ni mayúsculas', async () => {
    const user = await createUser({ email: 'ana.rios@ejemplo.test' })
    await ask('  Ana.Rios@Ejemplo.TEST ')
    expect(site.mail.to(user.email)).toHaveLength(1)
  })

  it('un correo mal escrito se corrige en la misma página', async () => {
    const res = await ask('ana@')
    const html = await res.text()
    expect(res.status).toBe(422)
    expect(html).toContain('id="correo-error"')
    expect(attr(tags(html, 'input').find((i) => attr(i, 'name') === 'correo') ?? '', 'value')).toBe('ana@')
    expect(site.mail.sent).toHaveLength(0)
  })

  it('de cada enlace la base guarda solo su hash', async () => {
    const user = await createUser()
    await ask(user.email)
    const [link] = await rows('account_links')
    expect(link).toMatchObject({ kind: 'recuperar', user_id: user.id, google_sub: null })
    expect(link?.token_hash).toMatch(/^[0-9a-f]{64}$/)
    expect(JSON.stringify(link)).not.toContain(linkIn(site.mail.sent[0]).split('=')[1])
  })

  it('vence a los 30 minutos', async () => {
    const user = await createUser()
    const cookie = await askAndOpen(user.email)
    clock.advance({ minutes: 29 })
    expect((await site.get('/recuperar/nueva', { cookie })).status).toBe(200)
    clock.advance({ minutes: 1 })
    expect((await site.get('/recuperar/nueva', { cookie })).status).toBe(410)
    expect((await save(cookie)).status).toBe(410)
    expect((await userRow(user.id))?.password_hash).toBe(fastHash(user.password))
  })

  it('pedir otro anula el anterior', async () => {
    const user = await createUser()
    const first = await askAndOpen(user.email)
    const second = await askAndOpen(user.email)
    expect((await site.get('/recuperar/nueva', { cookie: first })).status).toBe(410)
    expect((await site.get('/recuperar/nueva', { cookie: second })).status).toBe(200)
  })
})

describe('abrir el enlace (CA5)', () => {
  it('el token sale de la dirección, y abrirlo varias veces no lo gasta', async () => {
    const user = await createUser()
    await ask(user.email)
    const link = linkIn(site.mail.sent[0])
    for (let i = 0; i < 3; i++) {
      const res = await site.get(link)
      expect([res.status, res.headers.get('Location')]).toEqual([302, '/recuperar/nueva'])
      const set = res.headers.getSetCookie().find((c) => c.startsWith('__Host-recuperar='))
      expect(set).toMatch(/HttpOnly/i)
      expect(set).toMatch(/Secure/i)
      expect(set).toMatch(/SameSite=Lax/i)
      expect(set).toMatch(/Path=\//i)
      expect(set).toMatch(/Max-Age=1800/i)
    }
    const cookie = await openLink(site, link, 'recuperar')
    const html = await (await site.get('/recuperar/nueva', { cookie })).text()
    expect(h1s(html)).toEqual(['Pon tu contraseña nueva'])
    expect(text(html)).toContain(user.email)
    expect(html).not.toContain(link.split('=')[1])
    expect((await save(cookie)).status).toBe(303)
  })
})

describe('guardar la contraseña (CA5)', () => {
  it('sirve la nueva y no la anterior, se cierran todas las sesiones y el correo queda confirmado', async () => {
    const user = await createUser()
    const other = await createUser()
    const sessions = [await site.login(user), await site.login(user), await site.login(other)]
    const cookie = await askAndOpen(user.email)
    const res = await save(cookie)
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/login'])
    expect(sessionCookie(res)).toBeNull()
    expect((await rows('sessions')).map((s) => s.user_id)).toEqual([other.id])
    expect((await site.get('/cuenta', { cookie: sessions[0] })).status).toBe(302)
    expect((await login(user.email, user.password)).status).toBe(401)
    expect((await login(user.email, NUEVA)).status).toBe(303)
    expect((await userRow(user.id))?.email_verified_at).toBe(clock.now().toISOString())
    expect((await userRow(user.id))?.updated_at).toBe(clock.now().toISOString())
  })

  it('un correo ya confirmado conserva su fecha', async () => {
    const user = await createUser({ confirmed: true })
    const before = (await userRow(user.id))?.email_verified_at
    await save(await askAndOpen(user.email))
    expect((await userRow(user.id))?.email_verified_at).toBe(before)
  })

  it('llega a "Entrar" con un aviso que sale una sola vez', async () => {
    const user = await createUser()
    const res = await save(await askAndOpen(user.email))
    const notice = cookieOf(res, '__Host-aviso') ?? ''
    const first = await site.get('/login', { cookie: notice })
    expect(text(await first.text())).toContain('Contraseña guardada. Entra con la nueva.')
    expect(first.headers.getSetCookie().some((c) => /^__Host-aviso=;.*Max-Age=0/i.test(c))).toBe(true)
    expect(text(await (await site.get('/login')).text())).not.toContain('Contraseña guardada')
  })

  it('quien tenía la sesión abierta en ese navegador ve el aviso, no "Tu sesión terminó"', async () => {
    const user = await createUser()
    const session = await site.login(user)
    const link = await askAndOpen(user.email)
    const res = await save(`${session}; ${link}`)
    expect(res.headers.getSetCookie().some((c) => /^__Host-sesion=;.*Max-Age=0/i.test(c))).toBe(true)
    expect(res.headers.getSetCookie().some((c) => /^__Host-recuperar=;.*Max-Age=0/i.test(c))).toBe(true)
  })

  it('una temporal deja de servir y la cuenta ya no está obligada a cambiarla', async () => {
    const user = await createUser({ role: 'empleado', mustChange: true, tempExpiresAt: '2026-12-01T00:00:00.000Z' })
    expect((await save(await askAndOpen(user.email))).status).toBe(303)
    expect(await userRow(user.id)).toMatchObject({ must_change_password: 0, temp_expires_at: null, password_hash: fastHash(NUEVA) })
    expect((await login(user.email, NUEVA)).headers.get('Location')).toBe('/empleado')
    expect((await login(user.email, user.password)).status).toBe(401)
  })

  it('levanta el bloqueo de ese correo, no el de la conexión ni el de otros', async () => {
    const [user, other] = [await createUser(), await createUser()]
    let n = 0
    const fail = (correo: string, ip = `198.51.100.${++n}`) => site.post('/login', { correo, clave: 'no es la buena' }, { ip })
    for (let i = 0; i < 5; i++) await fail(user.email)
    for (let i = 0; i < 5; i++) await fail(other.email)
    for (let i = 0; i < 20; i++) await fail(`persona${i}@ejemplo.test`, '203.0.113.99')
    expect((await login(user.email, user.password)).status).toBe(429)
    await save(await askAndOpen(user.email))
    expect((await login(user.email, NUEVA)).status).toBe(303)
    expect((await login(other.email, other.password)).status).toBe(429)
    expect((await site.post('/login', { correo: user.email, clave: NUEVA }, { ip: '203.0.113.99' })).status).toBe(429)
  })

  it.each([
    ['corta', 'corta', /al menos 8/],
    ['común', 'password', /más usadas/],
    ['vacía', '', /al menos 8/],
    ['larguísima', 'x'.repeat(129), /128/],
  ])('una contraseña %s se explica sin gastar el enlace', async (_, nueva, message) => {
    const user = await createUser()
    const cookie = await askAndOpen(user.email)
    const res = await save(cookie, nueva)
    const html = await res.text()
    expect(res.status).toBe(422)
    expect(html).toContain('id="nueva-error"')
    expect(text(html)).toMatch(message)
    expect((await save(cookie)).status).toBe(303)
  })

  it('desconecta Google: esa cuenta de Google ya no abre la cuenta (CA5, CA13)', async () => {
    const user = await createUser({ googleSub: 'sub-anterior', confirmed: true })
    await addLink('google', user.id, { googleSub: 'sub-pendiente', expiresAt: '2027-01-01T00:00:00.000Z' })
    await save(await askAndOpen(user.email))
    expect((await userRow(user.id))?.google_sub).toBeNull()
    expect(await rows('account_links')).toEqual([])
  })

  it('una cuenta que solo entraba con Google crea así su contraseña (CA9)', async () => {
    const user = await createUser({ passwordHash: null, googleSub: 'sub-solo-google', confirmed: true })
    expect((await login(user.email, NUEVA)).status).toBe(401)
    await save(await askAndOpen(user.email))
    expect((await login(user.email, NUEVA)).status).toBe(303)
  })
})

describe('aviso al dueño (CA10)', () => {
  it('dice qué cambió y cuándo, sin enlaces ni contraseña, y no menciona a Google', async () => {
    const user = await createUser({ name: 'Daniel Ortega' })
    await save(await askAndOpen(user.email))
    const [, aviso] = site.mail.to(user.email)
    expect(aviso).toMatchObject({ kind: 'aviso', subject: 'Cambió tu contraseña' })
    expect(aviso?.text).toContain('Hola, Daniel.')
    expect(aviso?.text).toContain('23 de diciembre de 2026 a las 12:00')
    expect(aviso?.text).not.toContain('desconectamos Google')
    expect(JSON.stringify(aviso)).not.toMatch(/\?t=/)
    expect(JSON.stringify(aviso)).not.toContain(NUEVA)
  })

  it('si la cuenta entraba con Google, dice que se desconectó', async () => {
    const user = await createUser({ googleSub: 'sub-con-aviso', confirmed: true })
    await save(await askAndOpen(user.email))
    expect(site.mail.to(user.email).at(-1)?.text).toContain('También desconectamos Google de tu cuenta.')
  })

  it('si el aviso no sale, la contraseña ya cambió igual (CA11)', async () => {
    const user = await createUser()
    const cookie = await askAndOpen(user.email)
    site.mail.fail()
    expect((await save(cookie)).status).toBe(303)
    expect((await login(user.email, NUEVA)).status).toBe(303)
  })
})
