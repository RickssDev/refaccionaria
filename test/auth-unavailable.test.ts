import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { authApp } from './helpers/auth'

// Spec 004, CA8: con la base caída nadie entra ni pasa, y la página lo dice sin detalles.

const SECRET = 'D1_ERROR: SQLITE_BUSY database is locked at users.ts:42'
const fail = () => Promise.reject(new Error(SECRET))
const stmt = { bind: () => stmt, all: fail, first: fail, run: fail, raw: fail }
const DB = { prepare: () => stmt, batch: fail, exec: fail } as unknown as D1Database
const cookie = `__Host-sesion=${'A'.repeat(43)}`

let lines: string[] = []
beforeEach(() => {
  lines = []
  vi.spyOn(console, 'log').mockImplementation((l: unknown) => void lines.push(String(l)))
})
afterEach(() => vi.restoreAllMocks())

it.each([
  ['POST', '/login', { correo: 'ana@ejemplo.test', clave: 'una frase propia' }],
  ['POST', '/registro', { nombre: 'Ana', correo: 'ana@ejemplo.test', clave: 'una frase propia' }],
  ['POST', '/salir', {}],
  ['GET', '/cuenta', {}],
  ['GET', '/empleado', {}],
  ['GET', '/admin/personal', {}],
  ['POST', '/contrasena', { actual: 'una frase propia', nueva: 'otra frase distinta' }],
] as [string, string, Record<string, string>][])('%s %s → 503 con página propia', async (method, path, fields) => {
  const site = await authApp({ bindings: { DB } })
  const res = method === 'GET' ? await site.get(path, { cookie }) : await site.post(path, fields, { cookie })
  expect(res.status).toBe(503)
  expect(res.headers.get('Retry-After')).toBe('60')
  expect(res.headers.get('Cache-Control')).toBe('no-store')
  const html = await res.text()
  expect(html).toContain('<h1>')
  expect(html).not.toMatch(/SQLITE|D1_ERROR|locked|users\.ts/)
  const failed = lines.map((l) => JSON.parse(l) as { level: string; message: string; context?: unknown }).filter((e) => e.message === 'auth.unavailable')
  expect(failed).toMatchObject([{ level: 'error', context: { route: path, error_name: 'Error' } }])
  expect(lines.join('\n')).not.toMatch(/database is locked|ana@/)
})

it('sin cookie, la página de entrar sigue abriendo', async () => {
  const site = await authApp({ bindings: { DB } })
  expect((await site.get('/login')).status).toBe(200)
})
