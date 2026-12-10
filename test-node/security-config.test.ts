import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import * as security from '../scripts/security.mjs'

const { IMAGES } = security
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

describe('configuración de secretos (CA7, TM3, R15, R22)', () => {
  const gitleaksConfig = read('.gitleaks.toml')

  it('la única excepción global de gitleaks es el archivo de la clave ficticia', () => {
    const globalBlock = gitleaksConfig.slice(gitleaksConfig.indexOf('\n[[allowlists]]'))
    const paths = [...globalBlock.matchAll(/'''([^']+)'''/g)].map((m) => m[1])
    expect(paths).toEqual(['(^|/)test-node/fixtures/secrets/fake-key\\.env$'])
  })

  it.each([
    ['.dev.vars', true],
    ['.dev.vars.staging', true],
    ['.dev.vars.production', true],
    ['.dev.vars.example', false],
  ])('git ignora %s: %s', (file, ignored) => {
    const r = spawnSync('git', ['check-ignore', '-q', file], { cwd: ROOT })
    expect(r.status).toBe(ignored ? 0 : 1)
  })
})

describe('los escaneos no se cuelgan (CA7, R9)', () => {
  // Se leen del módulo como valores opcionales: antes de la corrección no existen.
  const mod = security as Record<string, unknown>

  it('todo `docker run` pasa por un solo ayudante con --rm, --init y nombre propio', () => {
    expect(securityScript.match(/\['run'/g) ?? []).toHaveLength(1)
    const dockerRun = mod.dockerRun as ((name: string, args: string[]) => string[]) | undefined
    expect(typeof dockerRun).toBe('function')
    const args = dockerRun?.('refa-semgrep-1', ['imagen', 'scan']) ?? []
    expect(args.slice(0, 5)).toEqual(['run', '--rm', '--init', '--name', 'refa-semgrep-1'])
    expect(args.slice(-2)).toEqual(['imagen', 'scan'])
  })

  it('semgrep escanea una copia de los archivos del repo, no la carpeta montada (OneDrive)', () => {
    // Montar la carpeta del repo (sincronizada por OneDrive) cuelga a semgrep en Docker Desktop;
    // sobre una copia temporal (versionados y nuevos no ignorados) termina en segundos, como gitleaks (R9).
    const step = securityScript.slice(securityScript.indexOf("['semgrep (reglas propias)'"))
    const body = step.slice(0, step.indexOf("['pnpm audit'"))
    expect(body).toContain('workingTreeCopy(')
    expect(body).not.toContain('`${ROOT}:/repo:ro`')
    expect(body).toMatch(/'-w', '\/repo'/)
    expect(body).toMatch(/finally[\s\S]*rmSync\(dir/)
  })

  it('cada herramienta tiene un límite de tiempo de 5 minutos como máximo', () => {
    expect(mod.STEP_TIMEOUT_MS).toEqual(expect.any(Number))
    expect(mod.STEP_TIMEOUT_MS as number).toBeGreaterThan(0)
    expect(mod.STEP_TIMEOUT_MS as number).toBeLessThanOrEqual(5 * 60 * 1000)
  })

  type Call = { cmd: string; args: string[]; opts: { timeout?: number } }
  type Runner = (cmd: string, args: string[], opts?: { timeout?: number }) => { status: number | null; error?: { code?: string } }
  type DockerStep = (tool: string, args: string[], runner: Runner) => unknown

  function fakeRunner(first: { status: number | null; error?: { code?: string } }) {
    const calls: Call[] = []
    const runner: Runner = (cmd, args, opts = {}) => {
      calls.push({ cmd, args, opts })
      return calls.length === 1 ? first : { status: 0 }
    }
    return { calls, runner }
  }

  it('el contenedor corre con el límite de tiempo y se borra por nombre si lo excede (R28)', () => {
    const docker = mod.docker as DockerStep | undefined
    expect(typeof docker).toBe('function')
    const { calls, runner } = fakeRunner({ status: null, error: { code: 'ETIMEDOUT' } })
    docker?.('semgrep', ['imagen'], runner)
    expect(calls[0]?.cmd).toBe('docker')
    expect(calls[0]?.opts.timeout).toBe(mod.STEP_TIMEOUT_MS)
    const name = calls[0]?.args[calls[0].args.indexOf('--name') + 1]
    expect(name).toMatch(/^refa-semgrep-/)
    expect(calls[1]).toMatchObject({ cmd: 'docker', args: ['rm', '-f', name] })
  })

  it('si la herramienta termina a tiempo, no se borra nada a mano (R28)', () => {
    const docker = mod.docker as DockerStep | undefined
    const { calls, runner } = fakeRunner({ status: 0 })
    docker?.('osv', ['imagen'], runner)
    expect(calls).toHaveLength(1)
  })

  it('la copia temporal se borra si falla a medio copiar (R30)', () => {
    const copy = mod.workingTreeCopy as ((files: string[], copyFile: (src: string, dest: string) => void) => string) | undefined
    expect(typeof copy).toBe('function')
    const dests: string[] = []
    expect(() =>
      copy?.(['a.txt'], (_src, dest) => {
        dests.push(dest)
        throw Object.assign(new Error('disco lleno'), { code: 'ENOSPC' })
      }),
    ).toThrow('disco lleno')
    expect(dests).toHaveLength(1)
    expect(existsSync(dirname(dests[0] ?? ''))).toBe(false)
    expect(basename(dirname(dests[0] ?? ''))).toMatch(/^refa-scan-/)
  })

  it('si se excede el límite, el mensaje nombra la herramienta y el tiempo', () => {
    const stepFailure = mod.stepFailure as
      | ((name: string, r: { status: number | null; error?: { code?: string } }) => string | null)
      | undefined
    expect(typeof stepFailure).toBe('function')
    const timedOut = { status: null, error: Object.assign(new Error('spawnSync docker ETIMEDOUT'), { code: 'ETIMEDOUT' }) }
    expect(stepFailure?.('semgrep (reglas propias)', timedOut)).toMatch(/semgrep \(reglas propias\).*límite de 5 min/)
    expect(stepFailure?.('osv-scanner', { status: 0 })).toBeNull()
    expect(stepFailure?.('osv-scanner', { status: 1 })).toMatch(/osv-scanner/)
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
    // Copia de las reglas y la fixture fuera del repo: montar la carpeta en OneDrive cuelga a semgrep (R9).
    const scan = join(tmp, 'semgrep')
    cpSync(join(ROOT, '.semgrep'), join(scan, '.semgrep'), { recursive: true })
    cpSync(join(ROOT, 'test-node', 'fixtures', 'lint', 'bad-sql.ts'), join(scan, 'bad-sql.ts'))
    const r = docker([
      '-v', `${scan}:/repo:ro`, '-w', '/repo', IMAGES.semgrep, 'semgrep', 'scan', '--config', '/repo/.semgrep',
      '--metrics=off', '--error', '--json', '/repo/bad-sql.ts',
    ])
    expect(r.status, r.stderr).not.toBe(0)
    const lines = (JSON.parse(r.stdout) as { results: { start: { line: number } }[] }).results.map((x) => x.start.line)
    expect(lines).toEqual(expect.arrayContaining([5, 6, 8]))
  }, 240_000)
})
