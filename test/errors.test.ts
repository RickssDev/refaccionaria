import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/server/app'
import { ErrorResponse } from '../src/shared/schemas/error'
import { BASE, testEnv } from './helpers/test-env'

afterEach(() => vi.restoreAllMocks())

const SECRET_MESSAGE =
  'SELECT * FROM clientes WHERE password = hunter2 en C:/repo/src/server/clientes.ts:42'

function appWithThrowingRoute() {
  return createApp({
    extraRoutes: (app) => {
      app.get('/__prueba/lanza', () => {
        throw new Error(SECRET_MESSAGE)
      })
    },
  })
}

describe('errores comunes (CA12, TM5)', () => {
  it('un error inesperado responde 500 genérico, sin el mensaje, la traza ni rutas internas', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})
    const res = await appWithThrowingRoute().request(`${BASE}/__prueba/lanza`, {}, testEnv())
    expect(res.status).toBe(500)
    const text = await res.text()
    const body = ErrorResponse.parse(JSON.parse(text))
    expect(body.error.code).toBe('internal_error')
    expect(body.error.message).toBe('Ocurrió un error inesperado')
    expect(body.request_id).toBe(res.headers.get('X-Request-Id'))
    for (const leak of ['hunter2', 'clientes', 'SELECT', 'src/server', 'Error:', ' at ']) {
      expect(text).not.toContain(leak)
    }
  })

  it('una ruta inexistente responde 404 con el formato común', async () => {
    const res = await createApp().request(`${BASE}/no-existe`, {}, testEnv())
    expect(res.status).toBe(404)
    const body = ErrorResponse.parse(await res.json())
    expect(body.error).toEqual({ code: 'not_found', message: 'No encontrado' })
    expect(body.request_id).toBe(res.headers.get('X-Request-Id'))
  })

  it('el detalle del error va solo al log, como línea de nivel error con su request_id', async () => {
    const lines: string[] = []
    vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
      lines.push(String(line))
    })
    const res = await appWithThrowingRoute().request(`${BASE}/__prueba/lanza`, {}, testEnv())
    const failed = lines
      .map((l) => JSON.parse(l) as { level: string; message: string; request_id: string })
      .find((e) => e.message === 'request.failed')
    expect(failed?.level).toBe('error')
    expect(failed?.request_id).toBe(res.headers.get('X-Request-Id'))
  })

  it('el log del error lleva error_name y la traza, pero nunca el mensaje original (CA13, R3)', async () => {
    const lines: string[] = []
    vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
      lines.push(String(line))
    })
    await appWithThrowingRoute().request(`${BASE}/__prueba/lanza`, {}, testEnv())
    const failed = lines
      .map((l) => JSON.parse(l) as { message: string; context?: Record<string, unknown> })
      .find((e) => e.message === 'request.failed')
    expect(failed?.context).toMatchObject({ error_name: 'Error', stack: expect.any(String) })
    expect(failed?.context).not.toHaveProperty('message')
    const all = lines.join('\n')
    expect(all).not.toContain('hunter2')
    expect(all).not.toContain('SELECT * FROM clientes')
  })
})
