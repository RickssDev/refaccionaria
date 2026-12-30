import { describe, expect, it } from 'vitest'
import { LOCAL_ROUTES, PUBLIC_ROUTES } from '../src/server/routes/public-routes'
import app from '../src/server/index'
import { createApp } from '../src/server/app'
import { BASE, testEnv } from './helpers/test-env'

type Route = { method: string; path: string }
/** Rutas que no son públicas declaradas ni privadas con permiso (P9, 004 CA8). */
async function undeclared(routes: readonly Route[]): Promise<string[]> {
  const { PRIVATE_ROUTES } = await import('../src/server/routes/private-routes')
  const known = new Set([...PUBLIC_ROUTES, ...LOCAL_ROUTES, ...PRIVATE_ROUTES.filter((r) => r.permission.length > 0)].map((r) => `${r.method} ${r.path}`))
  return routes.filter((r) => r.method !== 'ALL').map((r) => `${r.method} ${r.path}`).filter((r) => !known.has(r))
}

describe('registro de rutas (P9)', () => {
  const routes = app.routes.filter((r) => r.method !== 'ALL')

  it('toda ruta registrada en la app real es pública declarada o privada con permiso', async () => {
    expect(await undeclared(routes)).toEqual([])
  })

  it('una ruta sin declarar se detecta', async () => {
    const extra = createApp({ extraRoutes: (a) => a.get('/__prueba/sin-permiso', (c) => c.text('x')) })
    expect(await undeclared(extra.routes)).toEqual(['GET /__prueba/sin-permiso'])
  })

  it('toda ruta declarada está registrada, y ninguna es pública y privada a la vez', async () => {
    const { PRIVATE_ROUTES } = await import('../src/server/routes/private-routes')
    const registered = new Set(routes.map((r) => `${r.method} ${r.path}`))
    const declared = [...PUBLIC_ROUTES, ...LOCAL_ROUTES, ...PRIVATE_ROUTES].map((r) => `${r.method} ${r.path}`)
    for (const d of declared) expect(registered, d).toContain(d)
    expect(new Set(declared).size).toBe(declared.length)
  })

  it('todo POST, público o privado, responde 403 si viene de otro sitio (004 TM6)', async () => {
    const posts = routes.filter((r) => r.method !== 'GET')
    expect(posts.length).toBeGreaterThanOrEqual(8)
    for (const { method, path } of posts) {
      const headers = { 'Sec-Fetch-Site': 'cross-site', 'Content-Type': 'application/x-www-form-urlencoded' }
      const res = await app.request(BASE + path.replace(':id', 'x'), { method, headers, body: '' }, testEnv())
      expect(res.status, `${method} ${path}`).toBe(403)
    }
  })

  it('los middlewares y el paso a estáticos son los únicos registros ALL, sobre /*', () => {
    for (const r of app.routes.filter((x) => x.method === 'ALL')) expect(r.path).toBe('/*')
  })

  it('la app real no tiene rutas de prueba', () => {
    expect(app.routes.some((r) => r.path.includes('__prueba'))).toBe(false)
  })
})
