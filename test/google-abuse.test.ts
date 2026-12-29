import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { authApp, clearAccess, cookieOf, createUser, fixedClock, rows, sessionCookie } from './helpers/auth'
import { addLink } from './helpers/correo'
import { GOOGLE_COOKIE, enter, fakeGoogle, noticeAfter, person, start } from './helpers/google'

// Spec 005, CA14 (TM1, TM5, TM14): respuestas de Google falsificadas, repetidas o de otro navegador, y límites.

const LATER = '2027-06-01T00:00:00.000Z'
let clock: ReturnType<typeof fixedClock>
let google: ReturnType<typeof fakeGoogle>
let site: Awaited<ReturnType<typeof authApp>>
beforeEach(async () => {
  await clearAccess()
  clock = fixedClock()
  google = fakeGoogle()
  site = await authApp({ clock, google: google.client })
})
const back = (query: string, cookie: string | null, ip?: string) => site.get(`/login/google/regreso?${query}`, { cookie, ip })
const users = async () => (await rows('users')).length
/** Vuelve a "Entrar" sin entrar, sin llamar a Google y sin cambiar nada. */
async function rejected(res: Response, before: number) {
  expect([res.status, res.headers.get('Location')]).toEqual([302, '/login'])
  expect(sessionCookie(res)).toBeNull()
  expect(google.calls).toHaveLength(0)
  expect(await users()).toBe(before)
  expect(await noticeAfter(site, res)).toContain('No pudimos entrar con Google.')
}

describe('la respuesta es de quien empezó (TM1)', () => {
  it('sin la cookie, con otro `state`, con la cookie de otro navegador o alterada, no entra', async () => {
    google.will(person())
    const before = await users()
    const [mine, other] = [await start(site), await start(site)]
    await rejected(await back(`code=c&state=${mine.state}`, null), before)
    await rejected(await back(`code=c&state=${'x'.repeat(43)}`, mine.cookie), before)
    await rejected(await back(`code=c&state=${mine.state}`, other.cookie), before)
    await rejected(await back('code=c', mine.cookie), before)
    await rejected(await back(`state=${mine.state}`, mine.cookie), before)
    for (const value of ['x', '%7B%7D', 'null', encodeURIComponent(JSON.stringify({ state: mine.state }))]) await rejected(await back(`code=c&state=${mine.state}`, `${GOOGLE_COOKIE}=${value}`), before)
  })

  it('el intento sirve una vez y vence a los 10 minutos', async () => {
    const { res, cookie, state } = await start(site)
    expect(res.headers.getSetCookie().find((c) => c.startsWith(GOOGLE_COOKIE))).toMatch(/Max-Age=600.*HttpOnly.*Secure.*SameSite=Lax/i)
    google.will(person())
    const ok = await back(`code=c&state=${state}`, cookie)
    expect(sessionCookie(ok)).not.toBeNull()
    expect(ok.headers.getSetCookie().some((c) => /^__Host-google=;.*Max-Age=0/i.test(c))).toBe(true)
    // El navegador ya no la tiene; con otra respuesta, tampoco.
    const repeated = await back(`code=c&state=${state}`, cookieOf(ok, GOOGLE_COOKIE))
    expect(sessionCookie(repeated)).toBeNull()
    expect(google.calls).toHaveLength(1)
  })

  it('una cookie guardada más de 10 minutos ya no sirve', async () => {
    google.will(person())
    const { cookie, state } = await start(site)
    const before = await users()
    clock.advance({ minutes: 10 })
    await rejected(await back(`code=c&state=${state}`, cookie), before)
  })

  it('cada intento lleva valores distintos y Google recibe los del suyo', async () => {
    const [a, b] = [await start(site), await start(site)]
    expect(a.state).not.toBe(b.state)
    google.will(person())
    await back(`code=el-codigo&state=${b.state}`, b.cookie)
    const { code, attempt } = google.calls[0] ?? {}
    expect([code, attempt?.state]).toEqual(['el-codigo', b.state])
    expect(new Set([attempt?.state, attempt?.nonce, attempt?.verifier]).size).toBe(3)
    for (const v of [attempt?.nonce, attempt?.verifier]) expect(v).toMatch(/^[\w-]{43}$/)
  })
})

describe('regreso a otro sitio (TM14)', () => {
  it.each(['https://atacante.test', '//atacante.test', '/\\atacante.test', '/correos-locales', '/admin', '/login/google', 'javascript:alert(1)'])('`volver=%s` lleva a su cuenta', async (volver) => {
    expect((await enter(site, google, person(), { volver })).headers.get('Location')).toBe('/cuenta')
  })

  it('tampoco si se altera dentro de la cookie', async () => {
    const { cookie, state } = await start(site)
    const saved = JSON.parse(decodeURIComponent(cookie.slice(GOOGLE_COOKIE.length + 1))) as Record<string, unknown>
    google.will(person())
    const forged = `${GOOGLE_COOKIE}=${encodeURIComponent(JSON.stringify({ ...saved, volver: 'https://atacante.test' }))}`
    // Tampoco sale en la dirección de "Entrar" si Google falla.
    google.will({ failure: 'rejected' })
    expect((await back(`code=c&state=${state}`, forged)).headers.get('Location')).toBe('/login')
    google.will(person())
    const res = await back(`code=c&state=${state}`, forged)
    expect(sessionCookie(res)).not.toBeNull()
    expect(res.headers.get('Location')).toBe('/cuenta')
  })
})

describe('rol y correo ajenos (TM5)', () => {
  it('lo que llegue en la dirección no decide ni el rol ni el correo', async () => {
    const who = person()
    google.will(who)
    const { cookie, state } = await start(site)
    await back(`code=c&state=${state}&role=admin&rol=admin&email=otro@ejemplo.test&correo=otro@ejemplo.test`, cookie)
    const saved = (await rows('users')).find((u) => u.google_sub === who.sub)
    expect([saved?.role, saved?.email]).toEqual(['cliente', who.email])
  })

  it('al unir, el correo del formulario no cambia de cuenta', async () => {
    const [mine, other] = [await createUser(), await createUser({ password: 'frase de la otra' })]
    const cookie = `__Host-union=${await addLink('google', mine.id, { googleSub: 'sub-ajeno', expiresAt: LATER })}`
    const res = await site.post('/login/google/unir', { usuario: other.email, correo: other.email, clave: other.password, rol: 'admin' }, { cookie })
    expect(res.status).toBe(401)
    expect((await rows('users')).filter((u) => u.google_sub === 'sub-ajeno')).toEqual([])
  })
})

describe('límites (CA14)', () => {
  it('la sexta cuenta por hora desde una conexión no se crea; quien ya tiene cuenta entra', async () => {
    const ip = '198.51.100.40'
    const known = person()
    expect(sessionCookie(await enter(site, google, known, { ip }))).not.toBeNull()
    // Los registros con correo cuentan junto con los de Google.
    for (let i = 0; i < 2; i++) await site.post('/registro', { nombre: 'Ana', correo: `limite${i}@ejemplo.test`, clave: 'una frase propia' }, { ip })
    for (let i = 0; i < 2; i++) expect(sessionCookie(await enter(site, google, person(), { ip }))).not.toBeNull()
    const before = await users()
    const res = await enter(site, google, person(), { ip })
    expect([sessionCookie(res), await users()]).toEqual([null, before])
    expect(await noticeAfter(site, res)).toContain('Demasiados intentos.')
    expect(sessionCookie(await enter(site, google, known, { ip }))).not.toBeNull()
    expect(sessionCookie(await enter(site, google, person(), { ip: '198.51.100.41' }))).not.toBeNull()
  })

  it('el regreso 21 en 15 minutos no llama a Google, y la contraseña sigue sirviendo', async () => {
    const ip = '198.51.100.50'
    for (let i = 0; i < 20; i++) await enter(site, google, { failure: 'rejected' }, { ip })
    expect(google.calls).toHaveLength(20)
    const res = await enter(site, google, person(), { ip })
    expect(google.calls).toHaveLength(20)
    expect(await noticeAfter(site, res)).toContain('Demasiados intentos.')
    await site.login(await createUser(), { ip })
    clock.advance({ minutes: 16 })
    expect(sessionCookie(await enter(site, google, person(), { ip }))).not.toBeNull()
  })

  it('un regreso que nadie empezó no gasta los intentos de esa conexión', async () => {
    const ip = '198.51.100.60'
    for (let i = 0; i < 25; i++) await back('code=c&state=x', null, ip)
    expect(sessionCookie(await enter(site, google, person(), { ip }))).not.toBeNull()
  })

  it('fallar al unir cuenta junto con fallar al entrar, y al quinto se bloquea', async () => {
    const user = await createUser()
    const cookie = `__Host-union=${await addLink('google', user.id, { googleSub: 'sub-limite', expiresAt: LATER })}`
    const unir = (clave: string, ip: string) => site.post('/login/google/unir', { clave }, { cookie, ip })
    for (let i = 0; i < 2; i++) expect((await site.post('/login', { correo: user.email, clave: 'no es' }, { ip: `198.51.100.${70 + i}` })).status).toBe(401)
    for (let i = 0; i < 3; i++) expect((await unir('no es', `198.51.100.${80 + i}`)).status).toBe(401)
    const res = await unir(user.password, '198.51.100.90')
    expect([res.status, res.headers.get('Retry-After')]).toEqual([429, '900'])
    expect(await res.text()).toContain('Demasiados intentos.')
    expect((await site.post('/login', { correo: user.email, clave: user.password }, { ip: '198.51.100.91' })).status).toBe(429)
    expect((await env.DB.prepare('SELECT google_sub FROM users WHERE id = ?').bind(user.id).first())?.google_sub).toBeNull()
  })
})
