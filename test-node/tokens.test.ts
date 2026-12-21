import { describe, expect, it } from 'vitest'
import { read } from './helpers'

const system = read('docs/design/system.md')

/** Tokens de las tablas de `system.md`: `| `--x` | valor | …`. El primer valor es el base. */
function tableTokens(): Map<string, string> {
  const tokens = new Map<string, string>()
  for (const m of system.matchAll(/^\| `(--[\w-]+)` \| ([^|]+) \|(.*)$/gm)) {
    const name = m[1] ?? ''
    const rest = m[3] ?? ''
    // Tamaño fluido: el valor del token es su clamp().
    const fluid = rest.match(/`(clamp\([^`]+\))`/)
    tokens.set(name, (fluid?.[1] ?? m[2] ?? '').trim().replace(/^`|`$/g, ''))
  }
  return tokens
}

/** Tokens de la lista de espaciado, radios, bordes y medidas. */
function listTokens(): Map<string, string> {
  const tokens = new Map<string, string>()
  const spaces = system.match(/`--space-1` … `--space-8` = ([\d, ]+) px/)
  spaces?.[1]?.split(',').forEach((v, i) => tokens.set(`--space-${i + 1}`, `${v.trim()}px`))
  for (const m of system.matchAll(/`(--[\w-]+)` (?:= )?(\d+(?:px|rem))/g)) {
    if (m[1] && m[2]) tokens.set(m[1], m[2])
  }
  return tokens
}

function cssTokens(): Map<string, string> {
  const css = read('public/styles/tokens.css')
  const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? ''
  return new Map([...root.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]))
}

const norm = (v: string) => v.replace(/\s+/g, ' ').replace(/"/g, "'").toLowerCase()

describe('tokens.css = sistema de diseño (P21)', () => {
  const css = cssTokens()
  const expected = new Map([...tableTokens(), ...listTokens()])

  it('encuentra los tokens del sistema', () => {
    expect(expected.size).toBeGreaterThanOrEqual(40)
  })

  it.each([...expected])('%s = %s', (name, value) => {
    expect(css.has(name), `${name} falta en tokens.css`).toBe(true)
    expect(norm(css.get(name) ?? '')).toBe(norm(value))
  })
})

// /review 003 R2: ningún token de tokens.css existe sin estar en el sistema.
describe('sistema de diseño = tokens.css (P21)', () => {
  const named = new Set([...system.matchAll(/`(--[\w-]+)`/g)].map((m) => m[1]))
  for (let i = 1; i <= 8; i++) if (system.includes('`--space-1` … `--space-8`')) named.add(`--space-${i}`)

  it.each([...cssTokens().keys()])('%s está en system.md', (name) => {
    expect(named.has(name), `${name} no está en docs/design/system.md`).toBe(true)
  })
})
