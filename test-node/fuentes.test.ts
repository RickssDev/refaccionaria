import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from './helpers'

// Letra de los títulos (spec 006, CA9; ADR 0010): los archivos son los que se verificaron del paquete
// `@fontsource/saira`, con su licencia, y ninguna letra se pide a otro sitio (P17).

const SAIRA = {
  'saira-latin-800-normal.woff2': 'ca7a9220a7b6e47bc36d6dfbee1eb11a6375c5aa4fc57c62b27f63ee05be1163',
  'saira-latin-800-normal.woff': 'd6cfbacfe514f9853a39cbcba9044c00ea38fd40e85809abd0425ac3b8fab5bf',
}

/** Botón de Google (spec 005, ADR 0013): única letra que admiten sus reglas de marca. */
const GOOGLE_SANS = 'google-sans-latin-500-normal.woff2'

const faces = () => [...read('public/styles/tokens.css').matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1] ?? '')

describe('letras del sitio (006 CA9)', () => {
  it.each(Object.entries(SAIRA))('%s es el archivo verificado en el ADR 0010', (name, sha) => {
    const file = join(ROOT, 'public/fonts', name)
    expect(existsSync(file), `falta public/fonts/${name}`).toBe(true)
    expect(createHash('sha256').update(readFileSync(file)).digest('hex')).toBe(sha)
    expect(read('docs/adr/0010-direccion-atardecer-y-saira.md')).toContain(sha)
  })

  it('Google Sans es el archivo verificado en el ADR 0013 (005 CA1)', () => {
    const file = join(ROOT, 'public/fonts', GOOGLE_SANS)
    expect(existsSync(file), `falta public/fonts/${GOOGLE_SANS}`).toBe(true)
    const sha = createHash('sha256').update(readFileSync(file)).digest('hex')
    expect(sha).toBe('d3b4783117b6edbed5844c88de043af44045bb6c9975e1c53d0da82f27fe9640')
    expect(read('docs/adr/0013-google-sans-y-logotipo.md')).toContain(sha)
  })

  it('Google Sans solo se usa en el botón de Google (005 CA1)', () => {
    const rules = readdirSync(join(ROOT, 'public/styles'))
      .filter((f) => f.endsWith('.css') && f !== 'tokens.css')
      .flatMap((f) => [...read(`public/styles/${f}`).matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: (m[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '').trim(), body: m[2] ?? '' })))
    expect(rules.filter((r) => /--font-google|Google Sans/.test(r.body)).map((r) => r.sel)).toEqual(['.btn-google'])
    const pages = readdirSync(join(ROOT, 'src/server'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx') && read(`src/server/${f}`).includes('btn-google'))
    expect(pages.map((f) => f.replaceAll('\\', '/')).filter((f) => f !== 'pages/parts/boton-google.tsx')).toEqual([])
  })

  it('OFL.txt lleva el aviso de cada familia', () => {
    const ofl = read('public/fonts/OFL.txt')
    for (const owner of ['The Atkinson Hyperlegible Next Project Authors', 'The Atkinson Hyperlegible Mono Project Authors', 'The Saira Project Authors', 'The Google Sans Project Authors']) expect(ofl).toContain(owner)
    expect(ofl).toContain('SIL OPEN FONT LICENSE Version 1.1')
  })

  it('cada letra declarada se muestra sin esperar a descargarse y sale de /fonts/', () => {
    expect(faces().length).toBeGreaterThanOrEqual(5)
    expect(faces().some((f) => f.includes("font-family: 'Saira'") && f.includes('font-weight: 800'))).toBe(true)
    for (const face of faces()) {
      expect(face).toMatch(/font-display:\s*swap/)
      const urls = [...face.matchAll(/url\(\s*['"]?([^'")]+)/g)].map((m) => m[1] ?? '')
      expect(urls.length).toBeGreaterThan(0)
      for (const u of urls) {
        expect(u).toMatch(/^\/fonts\/[\w-]+\.woff2?$/)
        expect(existsSync(join(ROOT, 'public', u)), u).toBe(true)
      }
    }
  })

  it('no sobra ni falta ninguna: cada archivo de letra está declarado', () => {
    const files = readdirSync(join(ROOT, 'public/fonts')).filter((f) => /\.woff2?$/.test(f))
    expect(files.length).toBeGreaterThan(0)
    for (const f of files) expect(faces().join('\n'), f).toContain(`/fonts/${f}`)
  })

  it('ninguna hoja de estilos pide algo a otro sitio', () => {
    const sheets = readdirSync(join(ROOT, 'public/styles')).filter((f) => f.endsWith('.css'))
    expect(sheets.length).toBeGreaterThan(0)
    for (const f of sheets) expect(read(`public/styles/${f}`), f).not.toMatch(/@import|url\(\s*['"]?(?:https?:)?\/\//i)
  })
})
