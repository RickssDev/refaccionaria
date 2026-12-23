import { describe, expect, it } from 'vitest'
import { read } from './helpers'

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

describe('contraste de la portada (P20)', () => {
  const t = tokens()
  // Los colores base (`body`) están en catalogo.css, que la portada también carga.
  const css = `${read('public/styles/catalogo.css')}\n${read('public/styles/portada.css')}`.replace(/\/\*[\s\S]*?\*\//g, '')
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map((m) => ({ sel: (m[1] ?? '').trim(), body: m[2] ?? '' }))
  const bodyBg = rules.map((r) => r.body.match(/background(?:-color)?\s*:\s*var\((--[\w-]+)\)/)?.[1]).find(Boolean)
  const pairs = rules
    .map((r) => ({
      sel: r.sel,
      fg: r.body.match(/(?:^|[;\s])color\s*:\s*var\((--[\w-]+)\)/)?.[1],
      bg: r.body.match(/background(?:-color)?\s*:\s*var\((--[\w-]+)\)/)?.[1] ?? bodyBg,
    }))
    .filter((p): p is { sel: string; fg: string; bg: string } => Boolean(p.fg && p.bg))
    // La "/" entre migas es un adorno (WCAG 1.4.3 lo exime) y la portada no tiene migas.
    .filter((p) => p.sel !== '.migas li + li::before')

  it('usa pares texto/fondo, también en la hoja de la portada', () => {
    expect(pairs.length).toBeGreaterThan(5)
    expect(read('public/styles/portada.css')).toMatch(/[^-]color\s*:\s*var\(--color-/)
  })

  it.each(pairs)('$sel: $fg sobre $bg ≥ 4.5:1', ({ fg, bg }) => {
    expect(contrast(t.get(fg) ?? '', t.get(bg) ?? '')).toBeGreaterThanOrEqual(4.5)
  })

  it('la fórmula reproduce los contrastes declarados en system.md', () => {
    expect(contrast('#1D1B17', '#F5EFE3')).toBeCloseTo(15.0, 0)
    expect(contrast('#5B554A', '#F5EFE3')).toBeCloseTo(6.5, 0)
  })
})
