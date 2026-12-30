import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { ESLint } from 'eslint'
import stylelint from 'stylelint'
import { describe, expect, it } from 'vitest'
import { ROOT, read, readJsonc } from './helpers'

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
      // El SQL llega en una variable que la regla no revisaría por su nombre (/review 002 R4).
      ['no-restricted-syntax', 8],
    ])
  })

  // /review 002 R4: las consultas del repositorio se arman por partes antes de llegar a prepare.
  it('SQL armado por partes con un valor de entrada (P10), con línea', async () => {
    const errors = await eslintAs('bad-sql-parts.ts', 'src/server/fixture-sql-parts.ts')
    expect(errors.every((e) => e.ruleId === 'no-restricted-syntax')).toBe(true)
    expect([...new Set(errors.map((e) => e.line))]).toEqual([5, 6, 7, 8, 10, 11, 12, 14, 15, 17, 18, 19])
  })

  it('SQL armado solo con fragmentos fijos y marcadores no tiene errores', async () => {
    expect(await eslintAs('good-sql.ts', 'src/server/fixture-good-sql.ts')).toEqual([])
  })

  it('toFixed, parseFloat y Number.parseFloat (P11), con línea', async () => {
    const errors = await eslintAs('bad-money.ts', 'src/server/fixture-money.ts')
    expect(errors.map((e) => e.line)).toEqual([5, 6, 7, 8])
  })

  it('console fuera del logger y style= en JSX (P14, P21), con línea', async () => {
    const errors = await eslintAs('bad-ui.tsx', 'src/client/fixture-ui.tsx')
    expect(errors.map((e) => [e.ruleId, e.line])).toEqual([
      ['no-console', 3],
      ['no-restricted-syntax', 4],
    ])
  })

  // Spec 005: los programas de correo no leen hojas de estilo; `mail-tokens.test.ts` vigila esos valores.
  it('los estilos en línea se admiten solo en las plantillas de correo (P21)', async () => {
    const code = 'export const P = () => <p style="margin:0">hola</p>\n'
    const eslint = new ESLint({ cwd: ROOT })
    const errors = async (path: string, source = code) => ((await eslint.lintText(source, { filePath: resolve(ROOT, path) }))[0]?.messages ?? []).filter((m) => m.severity === 2)
    expect(await errors('src/server/mail/templates.tsx')).toEqual([])
    for (const path of ['src/server/mail/otra.tsx', 'src/server/pages/templates.tsx', 'src/server/routes/local-mail.tsx']) expect(await errors(path), path).toHaveLength(1)
    // Lo demás sigue vigilado también ahí.
    const sql = 'export const q = (db: { prepare: (s: string) => unknown }, id: string) => db.prepare(`SELECT ${id}`)\n'
    expect((await errors('src/server/mail/templates.tsx', sql)).length).toBeGreaterThan(0)
  })

  it('un archivo correcto no tiene errores', async () => {
    expect(await eslintAs('good.ts', 'src/server/fixture-good.ts')).toEqual([])
  })

  it('color, tamaño de fuente y espaciado literales (P21), con línea', async () => {
    const warnings = await stylelintFixture('bad.css')
    // Una línea por declaración literal, también en abreviadas y dimensiones (R4).
    expect([...new Set(warnings.map((w) => w.line))].sort((x, y) => x - y)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  })

  // /review 003 R2: un valor nuevo se añade primero al sistema, no a una hoja propia.
  it('propiedades personalizadas declaradas fuera de tokens.css (P21), con línea', async () => {
    const warnings = await stylelintFixture('custom-property.css')
    expect(warnings.map((w) => [w.rule, w.line])).toEqual([
      ['property-disallowed-list', 3],
      ['property-disallowed-list', 7],
    ])
  })
})

describe('revisión de tipos (CA5)', () => {
  /**
   * Compila un archivo con la configuración del Worker (`tsconfig.worker.json`), como `pnpm typecheck`,
   * no con opciones sueltas: si el proyecto pierde `strict` u otra opción, estas pruebas lo notan (R7).
   */
  function tsc(file: string) {
    // Dentro del repo (ignorado por git) para que `types` resuelva desde su `node_modules`.
    const base = resolve(ROOT, 'node_modules/.tmp')
    mkdirSync(base, { recursive: true })
    const dir = mkdtempSync(join(base, 'tsc-ca5-'))
    const slash = (p: string) => p.replaceAll('\\', '/')
    // Las entradas relativas de `types` (`./worker-configuration.d.ts`) se resolverían desde este
    // tsconfig temporal: se reescriben como absolutas, con los mismos valores del Worker.
    const worker = readJsonc<{ compilerOptions: { types?: string[] } }>('tsconfig.worker.json')
    const types = (worker.compilerOptions.types ?? []).map((t) => (t.startsWith('.') ? slash(resolve(ROOT, t)) : t))
    try {
      const config = join(dir, 'tsconfig.json')
      writeFileSync(
        config,
        JSON.stringify({
          extends: slash(resolve(ROOT, 'tsconfig.worker.json')),
          compilerOptions: { noEmit: true, tsBuildInfoFile: null, types },
          include: [slash(file)],
        }),
      )
      return spawnSync('pnpm', ['exec', 'tsc', '-p', config], { cwd: ROOT, encoding: 'utf8', shell: true })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  /** Archivo temporal con código que solo falla bajo las opciones estrictas del proyecto. */
  function scratch(name: string, code: string): { file: string; done: () => void } {
    const dir = mkdtempSync(join(tmpdir(), 'tsc-src-'))
    const file = join(dir, name)
    writeFileSync(file, code)
    return { file, done: () => rmSync(dir, { recursive: true, force: true }) }
  }

  it('un tipo incompatible hace fallar tsc indicando archivo y línea', () => {
    const r = tsc(resolve(ROOT, FIX, 'bad-types.ts'))
    expect(r.status).not.toBe(0)
    expect(r.stdout).toMatch(/bad-types\.ts\(2,/)
  })

  it('las opciones estrictas del proyecto aplican: parámetro sin tipo e índice sin comprobar fallan', () => {
    const { file, done } = scratch(
      'estricto.ts',
      [
        'export function f(x) {',
        '  return x',
        '}',
        'const xs: number[] = []',
        'export const n: number = xs[0]',
        '',
      ].join('\n'),
    )
    try {
      const r = tsc(file)
      expect(r.status).not.toBe(0)
      expect(r.stdout).toMatch(/estricto\.ts\(1,\d+\): error TS7006/)
      expect(r.stdout).toMatch(/estricto\.ts\(5,\d+\): error TS2322/)
    } finally {
      done()
    }
  })

  it('un archivo correcto pasa tsc', () => {
    const r = tsc(resolve(ROOT, FIX, 'good.ts'))
    expect(r.stdout).toBe('')
    expect(r.status).toBe(0)
  })
})
