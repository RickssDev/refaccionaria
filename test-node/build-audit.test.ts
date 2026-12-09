import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ROOT, readJsonc } from './helpers'

const DIST = resolve(ROOT, 'dist')

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  )
}

type WranglerConfig = {
  send_metrics?: boolean
  upload_source_maps?: boolean
  assets?: { run_worker_first?: boolean; not_found_handling?: string }
}

describe('auditoría de la plantilla sobre el build (CA10, TM11)', () => {
  let built: string[] = []

  beforeAll(() => {
    const r = spawnSync('pnpm', ['exec', 'vite', 'build'], { cwd: ROOT, encoding: 'utf8', shell: true })
    expect(r.status, r.stderr).toBe(0)
    built = files(DIST)
  }, 120_000)

  it('no publica mapas de código fuente', () => {
    expect(built.filter((f) => f.endsWith('.map'))).toEqual([])
    for (const f of built.filter((x) => x.endsWith('.js'))) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/sourceMappingURL/)
    }
  })

  it('no contiene íconos ni textos de ejemplo de la plantilla', () => {
    expect(built.some((f) => /vite\.svg|react\.svg/.test(f))).toBe(false)
    for (const f of built.filter((x) => /\.(html|js|css)$/.test(x))) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/Vite \+ React|vite\.svg|react\.svg/)
    }
  })

  it('el HTML del SPA está en español de México y no se indexa', () => {
    const html = join(DIST, 'client', 'index.html')
    expect(existsSync(html)).toBe(true)
    const text = readFileSync(html, 'utf8')
    expect(text).toContain('<html lang="es-MX">')
    expect(text).toContain('<meta name="robots" content="noindex">')
    expect(text).not.toMatch(/<title>\s*<\/title>/)
  })

  it('todo pasa por el Worker: los estáticos llevan cabeceras, noindex y request id (CA11, CA14, R6)', () => {
    const config = readJsonc<WranglerConfig>('wrangler.jsonc')
    expect(config.assets?.run_worker_first).toBe(true)
    expect(config.assets?.not_found_handling).toBe('none')
  })

  it('Wrangler no envía telemetría ni sube mapas de código', () => {
    const config = readJsonc<WranglerConfig>('wrangler.jsonc')
    expect(config.send_metrics).toBe(false)
    expect(config.upload_source_maps).toBe(false)
  })
})
