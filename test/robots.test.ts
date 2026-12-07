import { describe, expect, it } from 'vitest'
import { createApp } from '../src/server/app'
import { BASE, STATIC_PATH, testEnv } from './helpers/test-env'
import type { Bindings } from '../src/server/env'

const SITE = 'https://refaccionaria.example'
const PATHS = ['/', '/api/health', '/no-existe', STATIC_PATH]

async function get(path: string, vars: Partial<Bindings>) {
  const res = await createApp().request(`${BASE}${path}`, {}, testEnv(vars))
  return { res, text: await res.text() }
}

const META_NOINDEX = /<meta name="robots" content="noindex">/
const CANONICAL = /<link rel="canonical" href="([^"]*)">/

describe('noindex (CA14, P22)', () => {
  it.each(['local', 'staging'])('fuera de producción (%s) todo lleva noindex', async (ENVIRONMENT) => {
    for (const path of PATHS) {
      const { res } = await get(path, { ENVIRONMENT, SITE_URL: SITE })
      expect(res.headers.get('X-Robots-Tag'), path).toBe('noindex')
    }
    const { text } = await get('/', { ENVIRONMENT, SITE_URL: SITE })
    expect(text).toMatch(META_NOINDEX)
    expect(text).not.toMatch(CANONICAL)
  })

  it.each([
    ['sin SITE_URL', ''],
    ['SITE_URL no absoluta', 'refaccionaria.example'],
    ['SITE_URL inválida', 'https://'],
    ['SITE_URL con esquema no web', 'ftp://refaccionaria.example'],
  ])('en producción %s, todo lleva noindex', async (_caso, SITE_URL) => {
    for (const path of PATHS) {
      const { res } = await get(path, { ENVIRONMENT: 'production', SITE_URL })
      expect(res.headers.get('X-Robots-Tag'), path).toBe('noindex')
    }
    const { text } = await get('/', { ENVIRONMENT: 'production', SITE_URL })
    expect(text).toMatch(META_NOINDEX)
    expect(text).not.toMatch(CANONICAL)
  })

  it('en producción con SITE_URL, la raíz es indexable y tiene canónica absoluta', async () => {
    const { res, text } = await get('/', { ENVIRONMENT: 'production', SITE_URL: SITE })
    expect(res.headers.get('X-Robots-Tag')).toBeNull()
    expect(text).not.toMatch(META_NOINDEX)
    expect(text.match(CANONICAL)?.[1]).toBe(`${SITE}/`)
    expect(text.match(/<link rel="canonical"/g)).toHaveLength(1)
  })

  it('una SITE_URL con barra final no produce doble barra en la canónica', async () => {
    const { text } = await get('/', { ENVIRONMENT: 'production', SITE_URL: `${SITE}/` })
    expect(text.match(CANONICAL)?.[1]).toBe(`${SITE}/`)
  })

  it.each(['/api/health', '/no-existe', STATIC_PATH])(
    'en producción con SITE_URL, %s sigue con noindex',
    async (path) => {
      const { res } = await get(path, { ENVIRONMENT: 'production', SITE_URL: SITE })
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex')
    },
  )
})
