import { afterEach, describe, expect, it, vi } from 'vitest'
import { WA_GENERIC, attr, get, h1s, tags, text, waLink } from './helpers/catalog-fixture'

afterEach(() => vi.restoreAllMocks())

const SECRET = 'D1_ERROR: SQLITE_BUSY database is locked at repository.ts:42'

/** D1 que no responde: toda consulta falla con un mensaje interno. */
const failingDb = {
  prepare: () => {
    const stmt = {
      bind: () => stmt,
      all: () => Promise.reject(new Error(SECRET)),
      first: () => Promise.reject(new Error(SECRET)),
      run: () => Promise.reject(new Error(SECRET)),
      raw: () => Promise.reject(new Error(SECRET)),
    }
    return stmt
  },
  batch: () => Promise.reject(new Error(SECRET)),
  exec: () => Promise.reject(new Error(SECRET)),
} as unknown as D1Database

function captureLogs() {
  const lines: string[] = []
  vi.spyOn(console, 'log').mockImplementation((line: unknown) => {
    lines.push(String(line))
  })
  return lines
}

const PAGES = [
  '/catalogo',
  '/catalogo?marca=italika&modelo=ft150&anio=2020',
  '/catalogo/llantas',
  '/catalogo/marca/italika',
  '/producto/balatas-delanteras-ft150',
  '/buscar?q=balatas-secretas',
]

describe('catálogo no disponible (CA13, TM5)', () => {
  it.each(PAGES)('%s → 503 "No pudimos cargar el catálogo" con WhatsApp, noindex y sin detalles', async (path) => {
    captureLogs()
    const { res, html } = await get(path, { DB: failingDb })
    expect(res.status).toBe(503)
    expect(res.headers.get('Content-Type')).toMatch(/text\/html/)
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(html).toMatch(/<meta name="robots" content="noindex">/)
    expect(h1s(html)).toEqual(['No pudimos cargar el catálogo'])
    expect(tags(html, 'a').map((a) => attr(a, 'href'))).toContain(waLink(WA_GENERIC))
    for (const leak of ['SQLITE', 'D1_ERROR', 'locked', 'repository.ts', 'Error:']) expect(text(html)).not.toContain(leak)
  })

  it('deja una línea catalog.unavailable de nivel error con su request_id y sin el texto buscado', async () => {
    const lines = captureLogs()
    const { res } = await get('/buscar?q=balatas-secretas', { DB: failingDb })
    const entries = lines.map((l) => JSON.parse(l) as { level: string; message: string; request_id: string; context?: Record<string, unknown> })
    const failed = entries.filter((e) => e.message === 'catalog.unavailable')
    expect(failed).toHaveLength(1)
    expect(failed[0]?.level).toBe('error')
    expect(failed[0]?.request_id).toBe(res.headers.get('X-Request-Id'))
    expect(failed[0]?.context).toMatchObject({ route: '/buscar', error_name: 'Error' })
    const all = lines.join('\n')
    expect(all).not.toContain('balatas-secretas')
    expect(all).not.toContain('database is locked')
  })

  it('/sitemap.xml responde 503 en texto plano', async () => {
    captureLogs()
    const { res, html: body } = await get('/sitemap.xml', { DB: failingDb, ENVIRONMENT: 'production', SITE_URL: 'https://refaccionaria.example' })
    expect(res.status).toBe(503)
    expect(res.headers.get('Content-Type')).toMatch(/^text\/plain/)
    expect(body).not.toMatch(/SQLITE|D1_ERROR|locked/)
  })
})
