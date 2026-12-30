import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { type Clock, type SendOptions, type TestUser, authApp, createUser, fixedClock, rows } from './helpers/auth'

// Spec 004, CA10 y CA11 (TM1, TM2, TM12): límites de intentos y de registros.

type Attempt = { scope: string; key_hash: string }
type Block = { scope: string; key_hash: string; blocked_until: string }
let clock: Clock
let site: Awaited<ReturnType<typeof authApp>>
let user: TestUser
beforeEach(async () => {
  await env.DB.batch([env.DB.prepare('DELETE FROM sessions'), env.DB.prepare('DELETE FROM auth_attempts'), env.DB.prepare('DELETE FROM auth_blocks')])
  clock = fixedClock()
  site = await authApp({ clock })
  user = await createUser()
})
let ipSeq = 0
/** Una conexión distinta cada vez, para medir solo el límite por correo. */
const newIp = () => `198.51.${Math.floor(++ipSeq / 250)}.${(ipSeq % 250) + 1}`
const fail = (correo = user.email, opts: SendOptions = {}) => site.post('/login', { correo, clave: 'no es la buena' }, { ip: newIp(), ...opts })
const enter = (opts: SendOptions = {}) => site.post('/login', { correo: user.email, clave: user.password }, { ip: newIp(), ...opts })
const times = async (n: number, run: (i: number) => Promise<Response>) => {
  const out: number[] = []
  for (let i = 0; i < n; i++) out.push((await run(i)).status)
  return out
}
const hashes = () => site.passwords.calls.hash + site.passwords.calls.verify

describe('por correo (CA10)', () => {
  it('a los 5 fallos se cierra 15 minutos, aun con la correcta, y después abre', async () => {
    expect(await times(5, () => fail())).toEqual([401, 401, 401, 401, 401])
    expect((await enter()).status).toBe(429)
    clock.advance({ minutes: 14 })
    expect((await enter()).status).toBe(429)
    clock.advance({ minutes: 1.1 })
    expect((await enter()).status).toBe(303)
  })

  it('cuenta los de los últimos 15 minutos, no por tramos fijos', async () => {
    await times(4, () => fail())
    clock.advance({ minutes: 16 })
    expect(await times(4, () => fail())).toEqual([401, 401, 401, 401])
    expect((await enter()).status).toBe(303)
  })

  it('cuatro fallos y un acierto no bloquean, y los aciertos no cuentan', async () => {
    await times(4, () => fail())
    expect(await times(6, () => enter())).toEqual([303, 303, 303, 303, 303, 303])
    expect(await rows('auth_blocks')).toHaveLength(0)
    expect((await fail()).status).toBe(401)
    expect((await enter()).status).toBe(429)
  })

  it('no afecta a otro correo', async () => {
    const other = await createUser()
    await times(5, () => fail())
    expect((await site.post('/login', { correo: other.email, clave: other.password }, { ip: newIp() })).status).toBe(303)
  })

  it('10 intentos a la vez calculan como mucho 5 hashes', async () => {
    const res = await Promise.all(Array.from({ length: 10 }, () => fail()))
    expect(res.filter((r) => r.status === 429)).toHaveLength(5)
    expect(res.filter((r) => r.status === 401)).toHaveLength(5)
    expect(hashes()).toBe(5)
  })

  it('el aviso dice cuánto esperar', async () => {
    await times(5, () => fail())
    clock.advance({ minutes: 5 })
    const res = await enter()
    const html = await res.text()
    expect(html).toContain('Demasiados intentos')
    expect(html).toContain('10 minutos')
    expect(Number(res.headers.get('Retry-After'))).toBe(600)
  })

  it('durante el bloqueo no hay hash ni escrituras, y seguir probando no lo alarga (TM12)', async () => {
    await times(5, () => fail())
    const before = [hashes(), await rows('auth_attempts'), await rows('auth_blocks')]
    expect(before[0]).toBe(5)
    expect(before[1]).toHaveLength(10)
    expect(before[2]).toHaveLength(1)
    expect(new Set(await times(8, () => fail()))).toEqual(new Set([429]))
    expect([hashes(), await rows('auth_attempts'), await rows('auth_blocks')]).toEqual(before)
  })
})

describe('el bloqueo no delata nada (CA11, TM2)', () => {
  it('los cuatro fallos dejan las mismas anotaciones y se cierran en el mismo intento', async () => {
    const expired = await createUser({ role: 'empleado', mustChange: true, tempExpiresAt: new Date(clock.now().getTime() - 1).toISOString() })
    const off = await createUser({ role: 'empleado', active: false })
    const cases = [
      ['inexistente', 'nadie@ejemplo.test', 'cualquier cosa'],
      ['incorrecta', user.email, 'no es la buena'],
      ['temporal vencida', expired.email, expired.password],
      ['desactivada', off.email, off.password],
    ] as const
    for (const [label, correo, clave] of cases) {
      const ip = newIp()
      const before = (await rows('auth_attempts')).length
      expect(await times(6, () => site.post('/login', { correo, clave }, { ip })), label).toEqual([401, 401, 401, 401, 401, 429])
      const added = (await rows<Attempt>('auth_attempts')).slice(before).map((a) => a.scope).sort()
      expect(added, label).toEqual([...Array<string>(5).fill('login_email'), ...Array<string>(5).fill('login_ip')])
    }
  })
})

describe('por conexión (CA10)', () => {
  it('a los 20 fallos con correos distintos se cierra esa conexión y no las demás', async () => {
    const ip = newIp()
    expect(new Set(await times(20, (i) => fail(`persona${i}@ejemplo.test`, { ip })))).toEqual(new Set([401]))
    expect((await enter({ ip })).status).toBe(429)
    expect((await enter()).status).toBe(303)
  })

  it('en IPv6 cuentan juntas las direcciones de la misma red de 64 bits', async () => {
    await times(20, (i) => fail(`persona${i}@ejemplo.test`, { ip: `2001:db8:1:2::${(i + 1).toString(16)}` }))
    expect((await enter({ ip: '2001:db8:1:2:ffff::9' })).status).toBe(429)
    expect((await enter({ ip: '2001:db8:1:3::1' })).status).toBe(303)
  })

  it('sin la cabecera de conexión también hay límite', async () => {
    await times(20, (i) => fail(`persona${i}@ejemplo.test`, { ip: null }))
    expect((await enter({ ip: null })).status).toBe(429)
    expect((await enter()).status).toBe(303)
  })
})

describe('registros (CA10)', () => {
  const signup = (i: number, ip: string) => site.post('/registro', { nombre: 'Nueva', correo: `alta${ipSeq}-${i}@ejemplo.test`, clave: 'una frase propia' }, { ip })

  it('5 por hora desde una conexión; al salir el más antiguo cabe otro', async () => {
    const ip = newIp()
    for (let i = 0; i < 5; i++) {
      expect((await signup(i, ip)).status).toBe(303)
      clock.advance({ minutes: 5 })
    }
    expect((await signup(5, ip)).status).toBe(429)
    expect((await signup(6, newIp())).status).toBe(303)
    clock.advance({ minutes: 36 })
    expect((await signup(7, ip)).status).toBe(303)
    expect((await signup(8, ip)).status).toBe(429)
  })

  it('preguntar por correos que ya existen también cuenta', async () => {
    const ip = newIp()
    const ask = () => site.post('/registro', { nombre: 'Curioso', correo: user.email, clave: 'una frase propia' }, { ip })
    expect(await times(6, ask)).toEqual([409, 409, 409, 409, 409, 429])
  })
})

describe('contraseña actual (plan, "Límites")', () => {
  it('5 fallos al cambiarla la cierran 15 minutos, sin cerrar la sesión', async () => {
    const cookie = await site.login(user)
    const change = (actual: string) => site.post('/contrasena', { actual, nueva: 'otra frase distinta' }, { cookie, ip: newIp() })
    expect(await times(5, () => change('no es la buena'))).toEqual([422, 422, 422, 422, 422])
    expect((await change(user.password)).status).toBe(429)
    expect((await site.get('/cuenta', { cookie })).status).toBe(200)
    clock.advance({ minutes: 15.1 })
    expect((await change(user.password)).status).toBe(303)
  })
})

describe('cambios correctos de contraseña (005 CA10, TM11)', () => {
  it('3 por hora, cada uno con su aviso; el cuarto espera sin cambiar nada, sin avisar y sin bloquear la entrada', async () => {
    const cookie = await site.login(user)
    const claves = [user.password, 'segunda frase', 'tercera frase', 'cuarta frase', 'quinta frase'] as const
    const change = (i: number) => site.post('/contrasena', { actual: claves[i] ?? '', nueva: claves[i + 1] ?? '' }, { cookie, ip: newIp() })
    for (let i = 0; i < 3; i++) expect((await change(i)).status).toBe(303)
    const res = await change(3)
    expect([res.status, res.headers.get('Retry-After')]).toEqual([429, '3600'])
    expect(site.mail.to(user.email)).toHaveLength(3)
    expect((await site.post('/login', { correo: user.email, clave: claves[4] }, { ip: newIp() })).status).toBe(401)
    expect((await site.post('/login', { correo: user.email, clave: claves[3] }, { ip: newIp() })).status).toBe(303)
    clock.advance({ minutes: 61 })
    expect((await change(3)).status).toBe(303)
  })

  it('de 5 a la vez se guardan 3, con un aviso cada uno', async () => {
    const cookie = await site.login(user)
    // Con la misma contraseña el hash de prueba no cambia: solo el límite puede detener a las demás.
    const all = await Promise.all(Array.from({ length: 5 }, () => site.post('/contrasena', { actual: user.password, nueva: user.password }, { cookie })))
    expect(all.map((r) => r.status).sort()).toEqual([303, 303, 303, 429, 429])
    expect(site.mail.to(user.email)).toHaveLength(3)
  })

  it('no gasta los envíos de "Enviar otra vez"', async () => {
    const cookie = await site.login(user)
    for (const [actual, nueva] of [[user.password, 'segunda frase'], ['segunda frase', 'tercera frase'], ['tercera frase', 'cuarta frase']] as const) await site.post('/contrasena', { actual, nueva }, { cookie })
    expect((await site.post('/cuenta/confirmacion', {}, { cookie })).status).toBe(303)
  })
})

describe('lo que se guarda', () => {
  it('ni el correo ni la conexión quedan legibles, ni como hash sin sal', async () => {
    const ip = '198.51.100.77'
    await times(5, () => fail(user.email, { ip }))
    const saved = [...(await rows<Attempt>('auth_attempts')), ...(await rows<Block>('auth_blocks'))]
    expect(saved.length).toBeGreaterThan(5)
    const sha = async (v: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)))].map((b) => b.toString(16).padStart(2, '0')).join('')
    const text = JSON.stringify(saved)
    for (const secret of [user.email, ip, await sha(user.email), await sha(ip)]) expect(text).not.toContain(secret)
    expect(saved.every((r) => /^[0-9a-f]{64}$/.test(r.key_hash))).toBe(true)
  })

  it('la sal es la de la base: con otra, el mismo correo deja otra clave', async () => {
    const saved = await env.DB.prepare("SELECT value FROM app_meta WHERE key = 'throttle_salt'").first<{ value: string }>()
    const setSalt = (value: string) => env.DB.prepare("UPDATE app_meta SET value = ? WHERE key = 'throttle_salt'").bind(value).run()
    const keys = async () => (await rows<Attempt>('auth_attempts')).filter((a) => a.scope === 'login_email').map((a) => a.key_hash)
    await fail()
    await fail()
    await setSalt('otra sal')
    await fail()
    await setSalt(saved?.value ?? '')
    const [first, second, other] = await keys()
    expect(first).toBe(second)
    expect(other).not.toBe(first)
  })

  it('al entrar se borran las anotaciones, los bloqueos y las sesiones vencidos', async () => {
    const staff = await createUser({ role: 'empleado' })
    await site.login(staff)
    await times(5, () => fail('nadie@ejemplo.test'))
    clock.advance({ days: 1 })
    const cookie = await site.login(user)
    expect(await rows('auth_attempts')).toHaveLength(0)
    expect(await rows('auth_blocks')).toHaveLength(0)
    expect(await rows('sessions')).toHaveLength(1)
    expect((await site.get('/cuenta', { cookie })).status).toBe(200)
  })
})
