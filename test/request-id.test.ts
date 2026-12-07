import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/server/app'
import { RequestId } from '../src/shared/schemas/request-id'
import { BASE, testEnv } from './helpers/test-env'

afterEach(() => vi.restoreAllMocks())

async function requestWith(header?: string) {
  const app = createApp()
  const headers = header === undefined ? undefined : { 'X-Request-Id': header }
  return app.request(`${BASE}/api/health?correo=ana@example.com&folio=privado-7731`, { headers }, testEnv())
}

describe('identificador de petición (CA11, TM4)', () => {
  it('conserva un UUID válido enviado por el cliente', async () => {
    const id = crypto.randomUUID()
    const res = await requestWith(id)
    expect(res.headers.get('X-Request-Id')).toBe(id)
  })

  it('genera un UUID si el cliente no envía ninguno', async () => {
    const res = await requestWith()
    expect(RequestId.safeParse(res.headers.get('X-Request-Id')).success).toBe(true)
  })

  it.each([
    ['texto arbitrario', 'hola-mundo'],
    ['demasiado largo', 'a'.repeat(200)],
    ['con caracteres de control', 'abc\tdef'],
    ['UUID con texto añadido', `${crypto.randomUUID()}-extra`],
  ])('descarta un identificador inválido (%s) y genera uno nuevo', async (_caso, value) => {
    const res = await requestWith(value)
    const id = res.headers.get('X-Request-Id')
    expect(id).not.toBe(value)
    expect(RequestId.safeParse(id).success).toBe(true)
  })

  it('el mismo identificador aparece en todas las líneas de log de la petición', async () => {
    const lines: string[] = []
    vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
      lines.push(String(line))
    })
    const id = crypto.randomUUID()
    const res = await requestWith(id)
    expect(res.headers.get('X-Request-Id')).toBe(id)
    expect(lines.length).toBeGreaterThan(0)
    for (const line of lines) {
      const entry = JSON.parse(line) as { request_id: string; context?: { path?: string } }
      expect(entry.request_id).toBe(id)
    }
    // El log de la petición registra la ruta sin la query string (puede llevar datos personales).
    // El folio no tiene forma de correo: solo no aparece si la query string no se registra.
    expect(lines.join('\n')).not.toContain('ana@example.com')
    expect(lines.join('\n')).not.toContain('privado-7731')
  })
})
