import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { ESLint } from 'eslint'
import stylelint from 'stylelint'
import { describe, expect, it } from 'vitest'
import { ROOT, read } from './helpers'

const FIX = 'test-node/fixtures/lint'

/** Lintea una fixture como si viviera en `src/` (donde aplican las reglas del proyecto). */
async function eslintAs(fixture: string, virtualPath: string) {
  const eslint = new ESLint({ cwd: ROOT })
  const [result] = await eslint.lintText(read(`${FIX}/${fixture}`), { filePath: resolve(ROOT, virtualPath) })
  return (result?.messages ?? []).filter((m) => m.severity === 2)
}

async function stylelintFixture(fixture: string) {
  const config = JSON.parse(read('.stylelintrc.json')) as Record<string, unknown>
  delete config.ignoreFiles
  const { results } = await stylelint.lint({
    code: read(`${FIX}/${fixture}`),
    codeFilename: resolve(ROOT, 'src/client/fixture.css'),
    config,
    configBasedir: ROOT,
  })
  return results[0]?.warnings.filter((w) => w.severity === 'error') ?? []
}

describe('reglas de la constitución en el lint (CA6, TM9)', () => {
  it('SQL interpolado o concatenado en prepare/exec (P10), con línea', async () => {
    const errors = await eslintAs('bad-sql.ts', 'src/server/fixture-sql.ts')
    expect(errors.map((e) => [e.ruleId, e.line])).toEqual([
      ['no-restricted-syntax', 5],
      ['no-restricted-syntax', 6],
    ])
  })

  it('toFixed, parseFloat y Number.parseFloat (P11), con línea', async () => {
    const errors = await eslintAs('bad-money.ts', 'src/server/fixture-money.ts')
    expect(errors.map((e) => e.line)).toEqual([5, 6, 7])
  })

  it('console fuera del logger y style= en JSX (P14, P21), con línea', async () => {
    const errors = await eslintAs('bad-ui.tsx', 'src/client/fixture-ui.tsx')
    expect(errors.map((e) => [e.ruleId, e.line])).toEqual([
      ['no-console', 3],
      ['no-restricted-syntax', 4],
    ])
  })

  it('un archivo correcto no tiene errores', async () => {
    expect(await eslintAs('good.ts', 'src/server/fixture-good.ts')).toEqual([])
  })

  it('color, tamaño de fuente y espaciado literales (P21), con línea', async () => {
    const warnings = await stylelintFixture('bad.css')
    // Una línea por declaración literal, también en abreviadas y dimensiones (R4).
    expect([...new Set(warnings.map((w) => w.line))].sort((x, y) => x - y)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })
})

describe('revisión de tipos (CA5)', () => {
  function tsc(file: string) {
    return spawnSync('pnpm', ['exec', 'tsc', '--ignoreConfig', '--noEmit', '--strict', '--skipLibCheck', `${FIX}/${file}`], {
      cwd: ROOT,
      encoding: 'utf8',
      shell: true,
    })
  }

  it('un tipo incompatible hace fallar tsc indicando archivo y línea', () => {
    const r = tsc('bad-types.ts')
    expect(r.status).not.toBe(0)
    expect(r.stdout).toMatch(/bad-types\.ts\(2,/)
  })

  it('un archivo correcto pasa tsc', () => {
    expect(tsc('good.ts').status).toBe(0)
  })
})
