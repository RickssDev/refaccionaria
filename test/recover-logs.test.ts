import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authApp, clearAccess, cookieOf, createUser, sessionCookie } from './helpers/auth'
import { linkIn, openLink, tokenIn } from './helpers/correo'
import { enter, fakeGoogle, person } from './helpers/google'

// Spec 005, CA16 (TM9): qué queda en los registros técnicos y qué nunca.

type Entry = { level: string; message: string; request_id: string; actor_id?: string; context?: Record<string, unknown> }
let site: Awaited<ReturnType<typeof authApp>>
let lines: string[] = []
beforeEach(async () => {
  await clearAccess()
  site = await authApp()
  lines = []
  vi.spyOn(console, 'log').mockImplementation((l: unknown) => void lines.push(String(l)))
})
afterEach(() => vi.restoreAllMocks())
const entries = (message: string) => lines.map((l) => JSON.parse(l) as Entry).filter((e) => e.message === message)

describe('recuperar (CA16)', () => {
  it('cada solicitud dice su resultado con el identificador de su petición, y la cuenta solo si se conoce', async () => {
    const [user, off] = [await createUser(), await createUser({ active: false })]
    const ids: (string | null)[] = []
    const ask = async (correo: string, n: number) => ids.push((await site.post('/recuperar', { correo }, { ip: `198.51.100.${n}` })).headers.get('X-Request-Id'))
    await ask(user.email, 1)
    await ask('nadie@ejemplo.test', 2)
    await ask(off.email, 3)
    await ask(user.email, 4)
    await ask(user.email, 5)
    await ask(user.email, 6)
    site.mail.fail()
    const other = await createUser()
    await ask(other.email, 7)
    const seen = entries('auth.recover_requested')
    expect(seen.map((e) => e.context)).toEqual([
      { result: 'sent', account_id: user.id },
      { result: 'skipped', reason: 'unknown_account' },
      { result: 'skipped', reason: 'inactive', account_id: off.id },
      { result: 'sent', account_id: user.id },
      { result: 'sent', account_id: user.id },
      { result: 'skipped', reason: 'limit' },
      { result: 'failed', account_id: other.id },
    ])
    expect(seen.map((e) => e.request_id)).toEqual(ids)
    expect(seen.every((e) => e.level === 'info')).toBe(true)
  })

  it('usar el enlace dice si sirvió; el límite por conexión queda como bloqueo', async () => {
    const user = await createUser()
    await site.post('/recuperar', { correo: user.email })
    const cookie = await openLink(site, linkIn(site.mail.sent[0]), 'recuperar')
    const ok = await site.post('/recuperar/nueva', { nueva: 'otra frase distinta' }, { cookie })
    const ko = await site.post('/recuperar/nueva', { nueva: 'otra frase distinta' }, { cookie })
    expect(entries('auth.recovered')).toMatchObject([
      { level: 'info', request_id: ok.headers.get('X-Request-Id'), context: { result: 'ok', account_id: user.id } },
      { level: 'info', request_id: ko.headers.get('X-Request-Id'), context: { result: 'failed', reason: 'invalid_link' } },
    ])
    for (let i = 0; i < 10; i++) await site.post('/recuperar', { correo: 'x@ejemplo.test' })
    expect(entries('auth.blocked')).toMatchObject([{ level: 'warn', context: { scope: 'recover_ip' } }])
  })

  it('si la base falla después de responder, queda la falla y la persona ve lo mismo', async () => {
    const user = await createUser()
    const { env } = await import('cloudflare:test')
    await env.DB.prepare('ALTER TABLE account_links RENAME TO account_links_fuera').run()
    try {
      const res = await site.post('/recuperar', { correo: user.email })
      expect(res.status).toBe(200)
    } finally {
      await env.DB.prepare('ALTER TABLE account_links_fuera RENAME TO account_links').run()
    }
    expect(entries('auth.recover_requested')).toMatchObject([{ context: { result: 'failed' } }])
  })
})

it('ninguna línea lleva correo, nombre, contraseña, enlace, conexión ni parámetros de la dirección (TM9)', async () => {
  const [ip, nueva] = ['198.51.100.77', 'frase nueva secreta']
  const user = await createUser({ name: 'Nombre Privado', email: 'privado@ejemplo.test', role: 'empleado' })
  await site.post('/recuperar', { correo: user.email }, { ip })
  const link = linkIn(site.mail.sent[0])
  const token = tokenIn(site.mail.sent[0])
  const opened = await site.get(link, { ip })
  const cookie = await openLink(site, link, 'recuperar')
  const page = await site.get(opened.headers.get('Location') ?? '', { ip, cookie })
  await site.post('/recuperar/nueva', { nueva: 'corta' }, { ip, cookie })
  await site.post('/recuperar/nueva', { nueva }, { ip, cookie })
  site.mail.fail()
  await site.post('/recuperar', { correo: user.email }, { ip })
  const count = (m: string) => entries(m).length
  expect([count('auth.recover_requested'), count('auth.recovered'), count('mail.sent'), count('mail.failed')]).toEqual([2, 1, 2, 1])
  const all = lines.join('\n')
  for (const secret of ['privado@', 'Nombre Privado', nueva, ip, token, '?t=', '"t"']) expect(all).not.toContain(secret)
  // Tampoco pasa a la página siguiente: ni en su dirección ni en su contenido.
  expect(opened.headers.get('Location')).toBe('/recuperar/nueva')
  expect(await page.text()).not.toContain(token)
})

it('confirmar el correo dice su resultado y la cuenta, sin datos personales (CA16)', async () => {
  const signup = await site.post('/registro', { nombre: 'Nombre Privado', correo: 'confirma@ejemplo.test', clave: 'una frase propia' })
  const session = sessionCookie(signup) ?? ''
  const link = await openLink(site, linkIn(site.mail.sent[0]), 'confirmar')
  const token = tokenIn(site.mail.sent[0])
  const other = await createUser()
  const wrong = await site.post('/confirmar-correo', {}, { cookie: `${await site.login(other)}; ${link}` })
  const ok = await site.post('/confirmar-correo', {}, { cookie: `${session}; ${link}` })
  const ko = await site.post('/confirmar-correo', {}, { cookie: `${session}; ${link}` })
  const id = entries('auth.signup')[0]?.context?.account_id
  expect(entries('auth.email_confirmed')).toMatchObject([
    { request_id: wrong.headers.get('X-Request-Id'), context: { result: 'failed', reason: 'other_account', account_id: other.id } },
    { request_id: ok.headers.get('X-Request-Id'), context: { result: 'ok', account_id: id } },
    { request_id: ko.headers.get('X-Request-Id'), context: { result: 'failed', reason: 'invalid_link', account_id: id } },
  ])
  const all = lines.join('\n')
  for (const secret of ['confirma@', 'Nombre Privado', token, '?t=']) expect(all).not.toContain(secret)
})

it('Google dice cada resultado y la cuenta si se conoce, sin datos de Google (CA16)', async () => {
  const google = fakeGoogle()
  site = await authApp({ google: google.client })
  const [plain, joined, staff] = [await createUser({ email: 'pide@otro.example' }), await createUser({ email: 'une.logs@gmail.com', confirmed: true }), await createUser({ role: 'empleado', email: 'personal.logs@gmail.com' })]
  const ids: (string | null)[] = []
  const go = async (who: Parameters<typeof enter>[2]) => {
    const res = await enter(site, google, who)
    ids.push(res.headers.get('X-Request-Id'))
    return res
  }
  const fresh = person({ email: 'alta.logs@gmail.com', sub: 'sub-secreto-1', name: 'Nombre Privado' })
  await go(fresh)
  await go(fresh)
  await go(person({ email: joined.email, sub: 'sub-secreto-2' }))
  const union = cookieOf(await go(person({ email: plain.email, sub: 'sub-secreto-3' })), '__Host-union') ?? ''
  await go(person({ email: staff.email, sub: 'sub-secreto-4' }))
  await go({ failure: 'timeout' })
  ids.push((await site.get('/login/google/regreso?code=codigo-secreto&state=estado-secreto')).headers.get('X-Request-Id'))
  ids.push((await site.post('/login/google/unir', { clave: 'clave-incorrecta' }, { cookie: union })).headers.get('X-Request-Id'))
  ids.push((await site.post('/login/google/unir', { clave: plain.password }, { cookie: union })).headers.get('X-Request-Id'))
  ids.push((await site.post('/login/google/unir', { clave: plain.password }, { cookie: union })).headers.get('X-Request-Id'))
  const created = entries('auth.google')[0]?.context?.account_id
  expect(created).toMatch(/^[0-9a-f-]{36}$/)
  expect(entries('auth.google').map((e) => e.context)).toEqual([
    { result: 'created', account_id: created },
    { result: 'ok', account_id: created },
    { result: 'linked', account_id: joined.id },
    { result: 'password_required', account_id: plain.id },
    { result: 'failed', reason: 'staff', account_id: staff.id },
    { result: 'failed', reason: 'timeout' },
    { result: 'failed', reason: 'state' },
    { result: 'failed', reason: 'wrong_password', account_id: plain.id },
    { result: 'linked', account_id: plain.id },
    { result: 'failed', reason: 'invalid_link' },
  ])
  expect(entries('auth.google').map((e) => e.request_id)).toEqual(ids)
  const all = lines.join('\n')
  for (const secret of ['sub-secreto', 'Nombre Privado', '@gmail.com', '@otro.example', 'codigo-secreto', 'estado-secreto', 'clave-incorrecta', union.split('=')[1] ?? 'x']) expect(all).not.toContain(secret)
})

it('al unir, el límite de intentos también dice de qué cuenta (CA14, CA16)', async () => {
  const google = fakeGoogle()
  site = await authApp({ google: google.client })
  const user = await createUser({ email: 'limite.union@otro.example' })
  const union = cookieOf(await enter(site, google, person({ email: user.email })), '__Host-union') ?? ''
  for (let i = 0; i < 5; i++) await site.post('/login/google/unir', { clave: 'no es esta' }, { cookie: union })
  const res = await site.post('/login/google/unir', { clave: user.password }, { cookie: union })
  expect(res.status).toBe(429)
  expect(entries('auth.google').at(-1)).toMatchObject({ request_id: res.headers.get('X-Request-Id'), context: { result: 'failed', reason: 'limit', account_id: user.id } })
})
