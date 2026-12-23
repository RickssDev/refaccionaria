import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import type { Context } from 'hono'
import type { AppEnv } from '../src/server/env'
import { type SendOptions, type TestUser, createUser, fastHash, fixedClock } from './helpers/auth'
import { BASE, testEnv } from './helpers/test-env'

// Spec 004, CA8 y CA12 (TM4, TM6): cada regla del control de acceso con una tabla propia, sin las páginas reales.

const TABLE = [
  { method: 'GET', path: '/zona/cliente', permission: 'cuenta:ver' },
  { method: 'GET', path: '/zona/admin', permission: 'personal:administrar' },
  { method: 'POST', path: '/zona/admin', permission: 'personal:administrar' },
  { method: 'POST', path: '/zona/clave', permission: 'contrasena:cambiar' },
] as const

const clock = fixedClock()
let ran: string[] = []
const mark = (name: string) => (c: Context<AppEnv>) => {
  ran.push(name)
  return c.text(`hecho ${name}`)
}
const HANDLERS = {
  'GET /zona/cliente': mark('ver-cliente'),
  'GET /zona/admin': mark('ver-admin'),
  'POST /zona/admin': mark('operar-admin'),
  'POST /zona/clave': mark('clave'),
}
const PAGES = {
  login: (c: Context<AppEnv>) => c.text('PAGINA-ENTRAR', 401),
  forbidden: (c: Context<AppEnv>) => c.text('PAGINA-SIN-PERMISO', 403),
  unavailable: (c: Context<AppEnv>) => c.text('PAGINA-NO-DISPONIBLE', 503),
}

async function zone(handlers: Record<string, (c: Context<AppEnv>) => Response> = HANDLERS) {
  const [{ createApp }, { registerPrivate }] = await Promise.all([import('../src/server/app'), import('../src/server/middleware/access')])
  return createApp({ extraRoutes: (app) => registerPrivate(app, TABLE, handlers, { now: clock.now, pages: PAGES }) })
}
async function cookieFor(user: TestUser): Promise<string> {
  const { createSession } = await import('../src/server/auth/session')
  const session = await createSession(env.DB, { id: user.id, role: user.role, passwordHash: fastHash(user.password) }, clock.now())
  if (session === null) throw new Error('sin sesión')
  return `__Host-sesion=${session.token}`
}
const SAME = { 'Sec-Fetch-Site': 'same-origin' }
async function send(method: 'GET' | 'POST', path: string, { cookie, headers = SAME }: SendOptions = {}, DB: D1Database = env.DB) {
  const app = await zone()
  return app.request(BASE + path, { method, headers: { ...headers, ...(cookie ? { Cookie: cookie } : {}) } }, testEnv({ DB }))
}

let admin: string
let cliente: string
beforeEach(async () => {
  ran = []
  admin = await cookieFor(await createUser({ role: 'admin' }))
  cliente = await cookieFor(await createUser({ role: 'cliente' }))
})

describe('sesión y rol (TM4)', () => {
  it('sin sesión, una página lleva a entrar con su regreso y una operación responde 401', async () => {
    const page = await send('GET', '/zona/admin')
    expect([page.status, page.headers.get('Location')]).toEqual([302, '/login?volver=%2Fzona%2Fadmin'])
    const op = await send('POST', '/zona/admin')
    expect([op.status, await op.text()]).toEqual([401, 'PAGINA-ENTRAR'])
    expect(ran).toEqual([])
  })

  it('una cookie que ya no sirve cuenta como no tener sesión y se borra', async () => {
    const res = await send('POST', '/zona/admin', { cookie: `__Host-sesion=${'x'.repeat(43)}` })
    expect(res.status).toBe(401)
    expect(res.headers.get('Set-Cookie')).toMatch(/^__Host-sesion=;.*Max-Age=0/i)
  })

  it('otro rol recibe 403 con la página "Sin permiso" y nada se ejecuta', async () => {
    for (const method of ['GET', 'POST'] as const) {
      const res = await send(method, '/zona/admin', { cookie: cliente })
      expect([res.status, await res.text()], method).toEqual([403, 'PAGINA-SIN-PERMISO'])
    }
    expect((await send('GET', '/zona/cliente', { cookie: admin })).status).toBe(403)
    expect(ran).toEqual([])
  })

  it('con permiso, corre el manejador', async () => {
    expect((await send('GET', '/zona/admin', { cookie: admin })).status).toBe(200)
    expect((await send('POST', '/zona/admin', { cookie: admin })).status).toBe(200)
    expect((await send('GET', '/zona/cliente', { cookie: cliente })).status).toBe(200)
    expect(ran).toEqual(['ver-admin', 'operar-admin', 'ver-cliente'])
  })
})

describe('origen de las operaciones (TM6)', () => {
  it.each([
    ['otro sitio', { 'Sec-Fetch-Site': 'cross-site' }],
    ['otro subdominio', { 'Sec-Fetch-Site': 'same-site', Origin: BASE }],
    ['sin ninguna cabecera', {}],
    ['Origin de otro sitio', { Origin: 'https://otro-sitio.test' }],
    ['Origin nulo', { Origin: 'null' }],
    ['host parecido', { Origin: `${BASE}.otro-sitio.test` }],
  ])('%s → 403 aunque haya sesión', async (_label, headers) => {
    expect((await send('POST', '/zona/admin', { cookie: admin, headers })).status).toBe(403)
    expect(ran).toEqual([])
  })

  it('sin Sec-Fetch-Site vale el Origin del propio sitio', async () => {
    expect((await send('POST', '/zona/admin', { cookie: admin, headers: { Origin: BASE } })).status).toBe(200)
  })

  it('una página se puede abrir desde un enlace de otro sitio', async () => {
    expect((await send('GET', '/zona/admin', { cookie: admin, headers: { 'Sec-Fetch-Site': 'cross-site' } })).status).toBe(200)
  })
})

describe('contraseña temporal pendiente (CA5)', () => {
  it('las páginas llevan a cambiarla, las operaciones se rechazan y cambiarla se permite', async () => {
    const tempExpiresAt = new Date(clock.now().getTime() + 3_600_000).toISOString()
    const cookie = await cookieFor(await createUser({ role: 'admin', mustChange: true, tempExpiresAt }))
    const page = await send('GET', '/zona/admin', { cookie })
    expect([page.status, page.headers.get('Location')]).toEqual([302, '/contrasena'])
    expect((await send('POST', '/zona/admin', { cookie })).status).toBe(403)
    expect(ran).toEqual([])
    expect((await send('POST', '/zona/clave', { cookie })).status).toBe(200)
  })
})

describe('respuestas y registro', () => {
  it('toda respuesta privada lleva no-store, también los rechazos', async () => {
    const seen = await Promise.all([
      send('GET', '/zona/admin'),
      send('POST', '/zona/admin'),
      send('GET', '/zona/admin', { cookie: cliente }),
      send('GET', '/zona/admin', { cookie: admin }),
      send('POST', '/zona/admin', { cookie: admin, headers: {} }),
    ])
    expect(seen.map((r) => r.status)).toEqual([302, 401, 403, 200, 403])
    for (const r of seen) expect(r.headers.get('Cache-Control'), String(r.status)).toBe('no-store')
  })

  it('si no se puede comprobar la sesión, 503 y nadie pasa', async () => {
    const down = () => Promise.reject(new Error('D1 caída'))
    const stmt = { bind: () => stmt, all: down, first: down, run: down, raw: down }
    const DB = { prepare: () => stmt, batch: down, exec: down } as unknown as D1Database
    const res = await send('GET', '/zona/admin', { cookie: admin }, DB)
    expect([res.status, await res.text()]).toEqual([503, 'PAGINA-NO-DISPONIBLE'])
    expect(ran).toEqual([])
  })

  it('un manejador sin fila en la tabla, o una fila sin manejador, impide arrancar', async () => {
    await expect(zone({ ...HANDLERS, 'GET /zona/nueva': mark('nueva') })).rejects.toThrow(/GET \/zona\/nueva/)
    const missing: Record<string, (c: Context<AppEnv>) => Response> = { ...HANDLERS }
    delete missing['POST /zona/clave']
    await expect(zone(missing)).rejects.toThrow(/POST \/zona\/clave/)
  })
})
