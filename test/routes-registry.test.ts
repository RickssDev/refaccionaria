import { describe, expect, it } from 'vitest'
import { PUBLIC_ROUTES } from '../src/server/routes/public-routes'
import app from '../src/server/index'

describe('registro de rutas (P9)', () => {
  const routes = app.routes.filter((r) => r.method !== 'ALL')

  it('toda ruta registrada en la app real es pública declarada', () => {
    for (const r of routes) {
      expect(PUBLIC_ROUTES, `${r.method} ${r.path}`).toContainEqual({ method: r.method, path: r.path })
    }
  })

  it('toda ruta pública declarada está registrada', () => {
    for (const p of PUBLIC_ROUTES) {
      expect(routes.map((r) => ({ method: r.method, path: r.path }))).toContainEqual(p)
    }
  })

  it('los middlewares y el paso a estáticos son los únicos registros ALL, sobre /*', () => {
    for (const r of app.routes.filter((x) => x.method === 'ALL')) expect(r.path).toBe('/*')
  })

  it('la app real no tiene rutas de prueba', () => {
    expect(app.routes.some((r) => r.path.includes('__prueba'))).toBe(false)
  })
})
