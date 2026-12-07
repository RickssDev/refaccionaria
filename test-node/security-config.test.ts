import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { IMAGES } from '../scripts/security.mjs'
import { ROOT, read } from './helpers'

type Step = { uses?: string; run?: string; with?: Record<string, unknown> }
type Job = { 'timeout-minutes'?: number; steps: Step[]; needs?: unknown }
type Workflow = {
  on: Record<string, unknown>
  permissions: Record<string, string>
  jobs: Record<string, Job>
}

const workflowText = read('.github/workflows/ai-dd.yml')
const workflow = parse(workflowText) as Workflow
const adr = read('docs/adr/0004-stack-base.md')
const securityScript = read('scripts/security.mjs')

/** Filas `| `acción` | vX | `sha` |` y `| herramienta | `imagen` | versión | `digest` |` del ADR. */
const adrActions = new Map(
  [...adr.matchAll(/^\| `([\w-]+\/[\w-]+)` \| (v[\d.]+) \| `([0-9a-f]{40})` \|/gm)].map((m) => [m[1], m[3]]),
)
const adrImages = [...adr.matchAll(/^\| [^|]+ \| `([^`]+)` \| (v?[\d.]+) \| `(sha256:[0-9a-f]{64})` \|/gm)].map(
  (m) => `${m[1]}:${m[2]}@${m[3]}`,
)

const allSteps = Object.values(workflow.jobs).flatMap((j) => j.steps)
const allRuns = allSteps.map((s) => s.run ?? '').join('\n')

describe('workflow de CI (CA8, TM10, TM12)', () => {
  it('se dispara en push y pull_request a main, nunca en pull_request_target', () => {
    expect(Object.keys(workflow.on).sort()).toEqual(['pull_request', 'push'])
    expect(workflowText).not.toMatch(/pull_request_target/)
  })

  it('permisos de solo lectura', () => {
    expect(workflow.permissions).toEqual({ contents: 'read' })
  })

  it('jobs validate, quality y security, en paralelo y con límite de 10 minutos', () => {
    expect(Object.keys(workflow.jobs).sort()).toEqual(['quality', 'security', 'validate'])
    for (const job of Object.values(workflow.jobs)) {
      expect(job.needs).toBeUndefined()
      expect(job['timeout-minutes']).toBeLessThanOrEqual(10)
    }
  })

  it('cada acción va fijada por el SHA registrado en el ADR', () => {
    const uses = allSteps.map((s) => s.uses).filter((u): u is string => Boolean(u))
    expect(uses.length).toBeGreaterThan(0)
    for (const u of uses) {
      const [name, ref] = u.split('@')
      expect(ref, u).toMatch(/^[0-9a-f]{40}$/)
      expect(adrActions.get(name ?? ''), u).toBe(ref)
    }
  })

  it('validate corre la validación y el drift del flujo; quality, lint, typecheck, test y build', () => {
    const validate = workflow.jobs.validate?.steps.map((s) => s.run ?? '').join('\n') ?? ''
    expect(validate).toMatch(/aidd\.py validate/)
    expect(validate).toMatch(/aidd\.py drift/)
    const quality = workflow.jobs.quality?.steps.map((s) => s.run ?? '').join('\n') ?? ''
    for (const cmd of ['--frozen-lockfile', 'pnpm lint', 'pnpm typecheck', 'pnpm test', 'pnpm build']) {
      expect(quality).toContain(cmd)
    }
  })

  it('security corre secretos, SAST y SCA con las imágenes por digest del ADR', () => {
    const security = workflow.jobs.security?.steps.map((s) => s.run ?? '').join('\n') ?? ''
    expect(security).toMatch(/pnpm security|node scripts\/security\.mjs/)
    expect(allRuns).not.toMatch(/curl[^\n]*\|\s*(ba)?sh/)
  })
})

describe('escaneos de seguridad (CA7, TM3, TM12, RNF)', () => {
  it('las imágenes coinciden en versión y digest con el ADR', () => {
    expect(adrImages).toHaveLength(3)
    expect(Object.values(IMAGES).sort()).toEqual([...adrImages].sort())
  })

  it('semgrep usa solo reglas locales, sin métricas y sin las fixtures', () => {
    expect(securityScript).toMatch(/--config['",\s]+\/repo\/\.semgrep/)
    expect(securityScript).toContain('--metrics=off')
    expect(securityScript).not.toMatch(/--config['",\s]+(p\/|auto)/)
    expect(securityScript).toMatch(/--exclude['",\s]+test-node\/fixtures/)
  })
})

const dockerUp = spawnSync('docker', ['info'], { encoding: 'utf8', shell: true }).status === 0
const inCI = process.env.CI === 'true'

describe('escaneos reales en Docker (CA7)', () => {
  it.runIf(!dockerUp && inCI)('en CI, Docker es obligatorio', () => {
    expect.fail('Docker no responde en CI: los escaneos no pueden saltarse')
  })

  const tmp = mkdtempSync(join(tmpdir(), 'refa-secrets-'))
  afterAll(() => rmSync(tmp, { recursive: true, force: true }))

  function docker(args: string[]) {
    return spawnSync('docker', ['run', '--rm', ...args], { encoding: 'utf8', shell: false })
  }

  it.skipIf(!dockerUp)('gitleaks sin allowlist detecta la clave ficticia', () => {
    const r = docker([
      '-v', `${join(ROOT, 'test-node', 'fixtures', 'secrets')}:/scan:ro`,
      IMAGES.gitleaks, 'detect', '--no-git', '--no-banner', '--source', '/scan',
    ])
    expect(r.status, r.stdout + r.stderr).not.toBe(0)
  })

  it.skipIf(!dockerUp)('gitleaks con la config del repo detecta un .dev.vars versionado', () => {
    writeFileSync(join(tmp, '.dev.vars'), 'ENVIRONMENT=local\n')
    const r = docker([
      '-v', `${tmp}:/scan:ro`, '-v', `${join(ROOT, '.gitleaks.toml')}:/config/.gitleaks.toml:ro`,
      IMAGES.gitleaks, 'detect', '--no-git', '--no-banner', '--source', '/scan', '--config', '/config/.gitleaks.toml',
    ])
    expect(r.status, r.stdout + r.stderr).not.toBe(0)
  })

  it.skipIf(!dockerUp)('semgrep con las reglas propias detecta SQL armado con texto', () => {
    const r = docker([
      '-v', `${ROOT}:/repo:ro`, IMAGES.semgrep, 'semgrep', 'scan', '--config', '/repo/.semgrep',
      '--metrics=off', '--error', '--json', '/repo/test-node/fixtures/lint/bad-sql.ts',
    ])
    expect(r.status, r.stderr).not.toBe(0)
    const lines = (JSON.parse(r.stdout) as { results: { start: { line: number } }[] }).results.map((x) => x.start.line)
    expect(lines).toEqual(expect.arrayContaining([5, 6, 8]))
  })
})
