import { env } from 'cloudflare:test'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NEGOCIO, direccionTexto } from '../src/shared/config/negocio'
import { WA_GENERIC, attr, get, loadCatalogFixture, options, tags, tarjetas, text, waLink } from './helpers/catalog-fixture'

// La portada con la base caída o muda (spec 002, CA10; TM4, TM5).
beforeAll(loadCatalogFixture)
afterEach(() => vi.restoreAllMocks())

const SECRET = 'D1_ERROR: SQLITE_BUSY database is locked at repository.ts:42'

/** D1 en la que toda consulta hace lo mismo: fallar o no contestar nunca. */
function brokenDb(answer: () => Promise<never>): D1Database {
  const stmt = { bind: () => stmt, all: answer, first: answer, run: answer, raw: answer }
  return { prepare: () => stmt, batch: answer, exec: answer } as unknown as D1Database
}
const CASES = [
  ['falla', brokenDb(() => Promise.reject(new Error(SECRET))), 'Error'],
  ['no contesta', brokenDb(() => new Promise<never>(() => {})), 'TimeoutError'],
] as const

function captureLogs() {
  const lines: string[] = []
  vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
    lines.push(String(line))
  })
  return lines
}

describe.each(CASES)('base que %s (CA10)', (_label, DB, errorName) => {
  it('la portada sale completa, sin productos ni mensajes técnicos, en menos de 3 s', async () => {
    vi.spyOn(NEGOCIO, 'servicios', 'get').mockReturnValue(['Un servicio'])
    captureLogs()
    const start = Date.now()
    const { res, html } = await get('/', { DB })
    expect(Date.now() - start).toBeLessThan(3000)
    expect(res.status).toBe(200)
    const t = text(html)
    for (const s of ['Refacciones para tu moto y cuatrimoto', direccionTexto(), NEGOCIO.telefono.texto, 'Elige tu moto', 'Ver piezas', 'Servicios del taller', ...NEGOCIO.promesas.map((p) => p.titulo)]) {
      expect(t).toContain(s)
    }
    expect(tags(html, 'a').map((a) => attr(a, 'href'))).toEqual(
      expect.arrayContaining([waLink(WA_GENERIC), ...NEGOCIO.tipos.map((t) => `/catalogo/${t.slug}`)]),
    )
    expect(html).toMatch(/<select[^>]*name="marca"/)
    expect(options(html, 'marca')).toEqual([])
    expect(tarjetas(html)).toHaveLength(0)
    expect(t).not.toContain('Lo que más se pide')
    expect(t).not.toContain('Marcas de moto')
    // Los 8 tipos salen de la configuración, sin inventar cuántas piezas hay.
    const tipos = html.slice(html.indexOf('class="tipos"'), html.indexOf('</ul>', html.indexOf('class="tipos"')))
    expect([...tipos.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => text(m[1] ?? ''))).toEqual(NEGOCIO.tipos.map((x) => x.nombre))
    expect(html).not.toMatch(/SQLITE|D1_ERROR|locked|repository|Timeout|no pudimos/i)
  })

  it('deja un log catalog.unavailable con su petición, sin parámetros ni el mensaje interno', async () => {
    const lines = captureLogs()
    const { res } = await get('/?busqueda=vacia&nombre=secreto-del-visitante', { DB })
    const entries = lines.map((l) => JSON.parse(l) as { level: string; message: string; request_id: string; context?: Record<string, unknown> })
    const failed = entries.filter((e) => e.message === 'catalog.unavailable')
    expect(failed).toHaveLength(1)
    expect(failed[0]).toMatchObject({ level: 'error', request_id: res.headers.get('X-Request-Id'), context: { route: '/', error_name: errorName } })
    expect(Object.keys(failed[0]?.context ?? {}).sort()).toEqual(['error_name', 'route'])
    expect(lines.join('\n')).not.toMatch(/secreto-del-visitante|database is locked/)
  })
})

describe('trabajo por visita (TM5, P17)', () => {
  it('el número de consultas no depende de los parámetros, y las piezas por tipo se cuentan en una sola', async () => {
    const count = async (path: string) => {
      const seen: string[] = []
      const DB = new Proxy(env.DB, {
        get(target, key) {
          if (key === 'prepare') return (sql: string) => (seen.push(sql), target.prepare(sql))
          const v: unknown = Reflect.get(target, key)
          return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v
        },
      })
      const { res } = await get(path, { DB })
      expect(res.status).toBe(200)
      expect(seen.filter((s) => /COUNT\(/i.test(s))).toHaveLength(1)
      return seen.length
    }
    const n = await count('/')
    expect(n).toBeGreaterThanOrEqual(3)
    expect(n).toBeLessThanOrEqual(5)
    expect(await count('/?busqueda=vacia')).toBe(n)
    expect(await count(`/?q=${'a'.repeat(500)}&pagina=99`)).toBe(n)
  })
})
