import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { checkDeps } from '../scripts/check-deps.mjs'
import { read } from './helpers'

type Pkg = {
  engines?: { node?: string }
  dependencies?: Record<string, string>
  devDependencies?: Record<string, string>
}
type Workspace = Record<string, unknown> & { allowBuilds?: Record<string, boolean> }

const pkg = JSON.parse(read('package.json')) as Pkg
const workspace = parse(read('pnpm-workspace.yaml')) as Workspace
const adr0004 = read('docs/adr/0004-stack-base.md')
const adr0006 = read('docs/adr/0006-dependencias-catalogo.md')
const adrText = `${adr0004}\n${adr0006}`

function check(p: Pkg = pkg, w: Workspace = workspace, adr = adrText): string[] {
  return checkDeps({ pkg: p, workspace: w, adrText: adr })
}

describe('check-deps contra el ADR 0004 (CA9, TM1, TM2)', () => {
  it('aprueba el repositorio', () => {
    expect(check()).toEqual([])
  })

  it('falla con una dependencia directa que no está en el ADR', () => {
    const p = { ...pkg, dependencies: { ...pkg.dependencies, 'left-pad': '1.3.0' } }
    expect(check(p).join('\n')).toMatch(/left-pad/)
  })

  it('falla con un rango en lugar de versión exacta', () => {
    const p = { ...pkg, dependencies: { ...pkg.dependencies, hono: '^4.13.23' } }
    expect(check(p).join('\n')).toMatch(/hono/)
  })

  it('falla con una versión distinta de la registrada', () => {
    const p = { ...pkg, devDependencies: { ...pkg.devDependencies, vite: '8.3.0' } }
    expect(check(p).join('\n')).toMatch(/vite/)
  })

  it('falla con una fila incompleta en el ADR', () => {
    const adr = adrText.replace(/^\| zod \| 4\.6\.7 \| [^|]+ \| MIT \|/m, '| zod | 4.6.7 | 2026-10-12 |  |')
    expect(adr).not.toBe(adrText)
    expect(check(pkg, workspace, adr).join('\n')).toMatch(/zod/)
  })

  it('falla con un allowBuilds que el ADR no aprueba', () => {
    const w = { ...workspace, allowBuilds: { ...workspace.allowBuilds, sharp: true } }
    expect(check(pkg, w).join('\n')).toMatch(/sharp/)
  })
})

describe('configuración de pnpm y del runtime (CA1, CA2, P3)', () => {
  it('antigüedad mínima de 7 días', () => {
    expect(Number(workspace.minimumReleaseAge)).toBeGreaterThanOrEqual(10080)
  })

  it('motor estricto y builds estrictos', () => {
    expect(workspace.engineStrict).toBe(true)
    expect(workspace.strictDepBuilds).toBe(true)
  })

  it('solo esbuild y workerd ejecutan scripts de instalación', () => {
    expect(workspace.allowBuilds).toEqual({ esbuild: true, workerd: true })
  })

  it('Node 24 LTS', () => {
    expect(pkg.engines?.node).toBe('>=24 <25')
    expect(read('.node-version').trim()).toBe('24')
  })
})

describe('dependencias de desarrollo del ADR 0006 (spec 003, TM9)', () => {
  const expected = {
    satori: '0.64.3',
    '@resvg/resvg-wasm': '2.6.2',
    lighthouse: '13.7.0',
    'chrome-launcher': '1.2.3',
  }

  it('están en devDependencies con versión exacta y no en dependencies', () => {
    for (const [name, version] of Object.entries(expected)) {
      expect(pkg.devDependencies?.[name], name).toBe(version)
      expect(pkg.dependencies?.[name], name).toBeUndefined()
    }
  })

  it('ninguna añade scripts de instalación permitidos', () => {
    for (const name of Object.keys(expected)) expect(workspace.allowBuilds?.[name], name).toBeUndefined()
  })

  // /analyze A16: check-deps valida la tabla del ADR 0006 igual que la del 0004.
  it('falla con una versión distinta en la tabla del ADR 0006', () => {
    const adr = adrText.replace('| satori | 0.64.3 |', '| satori | 0.64.2 |')
    expect(adr).not.toBe(adrText)
    expect(check(pkg, workspace, adr).join('\n')).toMatch(/satori/)
  })

  it('falla con una fila incompleta en el ADR 0006', () => {
    const adr = adrText.replace(/^\| lighthouse \| 13\.7\.0 \| [^|]+ \| Apache-2\.0 \|/m, '| lighthouse | 13.7.0 | 2026-12-02 |  |')
    expect(adr).not.toBe(adrText)
    expect(check(pkg, workspace, adr).join('\n')).toMatch(/lighthouse/)
  })
})
