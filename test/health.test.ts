import { SELF, applyD1Migrations, env } from 'cloudflare:test'
import { afterEach, describe, expect, it } from 'vitest'
import { ErrorResponse } from '../src/shared/schemas/error'
import { HealthResponse } from '../src/shared/schemas/health'

const URL_HEALTH = 'https://refaccionaria.test/api/health'
const FORBIDDEN = /version|wrangler|miniflare|workerd|sqlite|d1_|stack|node_modules|\/src\/|app_meta/i

// La base es compartida en el archivo: tras cada caso se vuelve a crear `app_meta` con su migración.
afterEach(async () => {
  await env.DB.exec('DROP TABLE IF EXISTS app_meta')
  await env.DB.prepare('DELETE FROM d1_migrations WHERE name = ?').bind('0001_app_meta.sql').run()
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS)
})

describe('GET /api/health (CA3, TM8)', () => {
  it('responde 200 { status: ok, db: ok } con la base migrada', async () => {
    const res = await SELF.fetch(URL_HEALTH)
    expect(res.status).toBe(200)
    expect(HealthResponse.parse(await res.json())).toEqual({ status: 'ok', db: 'ok' })
  })

  it('responde 503 con el formato de error común si la base no está migrada', async () => {
    await env.DB.exec('DROP TABLE app_meta')
    const res = await SELF.fetch(URL_HEALTH)
    expect(res.status).toBe(503)
    const body = ErrorResponse.parse(await res.json())
    expect(body.error.code).toBe('service_unavailable')
    expect(body.request_id).toBe(res.headers.get('X-Request-Id'))
  })

  it('no revela versiones, rutas internas ni configuración', async () => {
    const ok = await (await SELF.fetch(URL_HEALTH)).text()
    await env.DB.exec('DROP TABLE app_meta')
    const fail = await (await SELF.fetch(URL_HEALTH)).text()
    expect(ok).not.toMatch(FORBIDDEN)
    expect(fail).not.toMatch(FORBIDDEN)
  })
})
