import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from './helpers'

function tokens(): Map<string, string> {
  const root = read('public/styles/tokens.css').match(/:root\s*\{([^}]*)\}/)?.[1] ?? ''
  return new Map([...root.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]))
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0)
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)
}

// Spec 006 (CA9, P20): los pares de texto y fondo de cada hoja que exista.
const t = tokens()
const hex = (name: string) => t.get(name) ?? ''
const SHEETS = readdirSync(join(ROOT, 'public/styles')).filter((f) => f.endsWith('.css') && f !== 'tokens.css').sort()
type Pair = { sheet: string; sel: string; fg: string; bg: string; min: number }

const rulesOf = (sheet: string) =>
  [...read(`public/styles/${sheet}`).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: (m[1] ?? '').trim().replace(/\s+/g, ' '), body: m[2] ?? '' }))
const colorOf = (body: string) => body.match(/(?:^|[;\s])color\s*:\s*var\((--[\w-]+)\)/)?.[1]
const backgroundOf = (body: string) => body.match(/background(?:-color)?\s*:\s*var\((--[\w-]+)\)/)?.[1]
/** Colores de texto que solo se usan sobre la barra, el pie o las cajas negras. */
const ON_BAR = /^--(color-on-bar(-muted)?|sol-\d)$/

function pairsOf(sheet: string): Pair[] {
  const rules = rulesOf(sheet)
  return rules.flatMap(({ sel, body }): Pair[] => {
    const fg = colorOf(body)
    // La "/" o "›" entre migas es un adorno (WCAG 1.4.3 lo exime).
    if (fg === undefined || /\.migas li \+ li::before/.test(sel)) return []
    const bg = backgroundOf(body) ?? (ON_BAR.test(fg) ? '--color-bar' : '--color-bg')
    // Sobre las franjas solo va la "R" grande de la marca: texto grande, 3:1 contra cada color.
    if (bg === '--franjas' || bg === '--cielo') return ['--sol-1', '--sol-2', '--sol-3', '--sol-4'].map((sol) => ({ sheet, sel, fg, bg: sol, min: 3 }))
    return [{ sheet, sel, fg, bg, min: 4.5 }]
  })
}

describe('contraste de cada hoja (P20, 006 CA9)', () => {
  const pairs = SHEETS.flatMap(pairsOf)

  it('base.css existe y cada hoja aporta pares de texto y fondo', () => {
    expect(SHEETS).toContain('base.css')
    for (const s of SHEETS) expect(pairs.filter((p) => p.sheet === s).length, s).toBeGreaterThan(0)
    expect(pairs.some((p) => p.bg === '--color-bar')).toBe(true)
    expect(pairs.filter((p) => p.bg.startsWith('--sol-')).length).toBeGreaterThanOrEqual(4)
  })

  it.each(pairs)('$sheet · $sel: $fg sobre $bg ≥ $min:1', ({ fg, bg, min }) => {
    expect(contrast(hex(fg), hex(bg))).toBeGreaterThanOrEqual(min)
  })

  it('el foco se distingue sobre blanco y sobre negro (≥ 3:1)', () => {
    const outline = (sel: string) => (rulesOf('base.css').find((r) => r.sel.split(',').some((s) => s.trim() === sel))?.body ?? '').match(/outline(?:-color)?\s*:[^;]*var\((--(?:color|sol)-[\w-]+)\)/)?.[1] ?? ''
    expect(contrast(hex(outline(':focus-visible')), hex('--color-bg'))).toBeGreaterThanOrEqual(3)
    expect(contrast(hex(outline('.oscuro :focus-visible')), hex('--color-bar'))).toBeGreaterThanOrEqual(3)
  })
})

describe('contrastes declarados en system.md', () => {
  const declared = [...read('docs/design/system.md').matchAll(/^\| `(--color-[\w-]+)` \| `#[0-9A-F]{6}` \|(.*)$/gm)].flatMap((m) =>
    [...(m[2] ?? '').matchAll(/([\d.]+):1 con (--[\w-]+)/g)].map((d) => ({ a: m[1] ?? '', b: d[2] ?? '', ratio: Number(d[1]) })),
  )

  it('hay contrastes declarados', () => {
    expect(declared.length).toBeGreaterThan(20)
  })

  it.each(declared)('$a con $b: $ratio:1', ({ a, b, ratio }) => {
    expect(contrast(hex(a), hex(b))).toBeCloseTo(ratio, 0)
    expect(Math.abs(contrast(hex(a), hex(b)) - ratio)).toBeLessThan(0.1)
  })
})
