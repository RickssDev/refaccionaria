import { describe, expect, it } from 'vitest'
import { createApp } from '../src/server/app'
import { BASE, STATIC_PATH, testEnv } from './helpers/test-env'

const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; " +
  "connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"

const PATHS = ['/', '/api/health', '/no-existe', STATIC_PATH]

describe('cabeceras de seguridad (CA14, TM7)', () => {
  it.each(PATHS)('%s lleva CSP, X-Frame-Options, nosniff y Referrer-Policy', async (path) => {
    const res = await createApp().request(`${BASE}${path}`, {}, testEnv())
    expect(res.headers.get('Content-Security-Policy')).toBe(CSP)
    expect(res.headers.get('X-Frame-Options')).toBe('DENY')
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
  })

  it.each(PATHS)('%s lleva Permissions-Policy y Cross-Origin-Opener-Policy (R23)', async (path) => {
    const res = await createApp().request(`${BASE}${path}`, {}, testEnv())
    expect(res.headers.get('Permissions-Policy')).toBe('camera=(), microphone=(), geolocation=()')
    expect(res.headers.get('Cross-Origin-Opener-Policy')).toBe('same-origin')
  })

  it('el estático conserva su contenido', async () => {
    const res = await createApp().request(`${BASE}${STATIC_PATH}`, {}, testEnv())
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('margin')
  })

  it('HSTS solo en producción', async () => {
    const local = await createApp().request(`${BASE}/`, {}, testEnv())
    expect(local.headers.get('Strict-Transport-Security')).toBeNull()
    const prod = await createApp().request(`${BASE}/`, {}, testEnv({ ENVIRONMENT: 'production' }))
    expect(prod.headers.get('Strict-Transport-Security')).toMatch(/^max-age=\d+; includeSubDomains$/)
  })

  it('staging y producción no relajan la CSP', async () => {
    for (const ENVIRONMENT of ['staging', 'production']) {
      const res = await createApp().request(`${BASE}/`, {}, testEnv({ ENVIRONMENT }))
      expect(res.headers.get('Content-Security-Policy')).toBe(CSP)
    }
  })

  it('sin CORS: un preflight desde otro origen no recibe Access-Control-Allow-Origin', async () => {
    const res = await createApp().request(
      `${BASE}/api/health`,
      {
        method: 'OPTIONS',
        headers: { Origin: 'https://otro.example', 'Access-Control-Request-Method': 'POST' },
      },
      testEnv(),
    )
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull()
  })
})
