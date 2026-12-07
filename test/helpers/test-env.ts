import { env } from 'cloudflare:test'
import type { Bindings } from '../../src/server/env'

/** Archivo servido por el `ASSETS` simulado. */
export const STATIC_PATH = '/styles/prueba.css'

/** `ASSETS` simulado: sirve `STATIC_PATH` y devuelve 404 para lo demás. */
export const assetsMock = {
  fetch: async (input: RequestInfo | URL) => {
    const url = new URL(input instanceof Request ? input.url : String(input))
    if (url.pathname === STATIC_PATH) {
      return new Response('body { margin: 0; }', { headers: { 'Content-Type': 'text/css' } })
    }
    return new Response('Not Found', { status: 404 })
  },
} as unknown as Fetcher

/** Entorno de prueba: D1 real de las pruebas, `ASSETS` simulado y variables a elegir. */
export function testEnv(overrides: Partial<Bindings> = {}): Bindings {
  return {
    DB: env.DB,
    ASSETS: assetsMock,
    ENVIRONMENT: 'local',
    LOG_LEVEL: 'debug',
    SITE_URL: '',
    ...overrides,
  }
}

export const BASE = 'https://refaccionaria.test'
