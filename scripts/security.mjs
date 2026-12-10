// Escaneos de seguridad en Docker (ADR 0004): secretos, SAST y dependencias. Igual en local y en CI.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Imágenes por versión y digest (tabla "Herramientas de seguridad" del ADR 0004). */
export const IMAGES = {
  gitleaks:
    'ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f',
  semgrep:
    'semgrep/semgrep:1.187.0@sha256:0c8dfa7aa1ca8c50233ec9110e8cd88d139dedd603d56507493f74c6f4b3e062',
  osvScanner:
    'ghcr.io/google/osv-scanner:v2.7.1@sha256:a70ffffc2bfd33482953e5d6b64c6fcdb30239717a07b0f0d3ab2859ce3e4cde',
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

/** Lo que semgrep no analiza: fixtures con fallos a propósito y artefactos generados. */
const SEMGREP_ARGS = [
  'semgrep', 'scan',
  '--config', '/repo/.semgrep',
  '--metrics=off',
  '--error',
  '--exclude', 'test-node/fixtures',
  '--exclude', 'node_modules',
  '--exclude', 'dist',
  '--exclude', '.wrangler',
  '--exclude', '.ai',
  '/repo',
]

/** Git dentro del contenedor: el repo montado pertenece a otro usuario. */
const GIT_SAFE = ['-e', 'GIT_CONFIG_COUNT=1', '-e', 'GIT_CONFIG_KEY_0=safe.directory', '-e', 'GIT_CONFIG_VALUE_0=*']

/** Límite por herramienta: si se excede, la herramienta falla con un mensaje claro (R9). */
export const STEP_TIMEOUT_MS = 5 * 60 * 1000

/**
 * @param {string} cmd
 * @param {string[]} args
 * @param {{ capture?: boolean, timeout?: number }} [opts]
 */
function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: opts.capture ? 'pipe' : 'inherit',
    shell: cmd === 'pnpm' && process.platform === 'win32',
    timeout: opts.timeout,
  })
}

/**
 * Argumentos de `docker run`: el contenedor se borra al terminar (`--rm`), recibe las señales con un
 * init propio (`--init`) y lleva nombre para poder forzar su borrado si se excede el límite.
 * @param {string} name
 * @param {string[]} args
 */
export function dockerRun(name, args) {
  return ['run', '--rm', '--init', '--name', name, ...args]
}

/**
 * Mensaje de fallo de una herramienta, o `null` si terminó bien.
 * @param {string} name
 * @param {{ status: number | null, error?: Error & { code?: string } }} result
 */
export function stepFailure(name, result) {
  if (result.error?.code === 'ETIMEDOUT') {
    return `${name}: superó el límite de ${STEP_TIMEOUT_MS / 60_000} min; se detuvo su contenedor`
  }
  if (result.status !== 0) return `${name}: terminó con hallazgos o error (código ${String(result.status)})`
  return null
}

/**
 * @typedef {{ status: number | null, error?: Error & { code?: string } }} StepResult
 * @typedef {(cmd: string, args: string[], opts?: { capture?: boolean, timeout?: number }) => StepResult} Runner
 */

/**
 * Corre una herramienta en Docker con límite de tiempo. Matar el cliente de Docker no detiene el
 * contenedor (en Windows no se reenvían señales), así que al exceder el límite se borra por nombre.
 * `runner` se sustituye en las pruebas (R28).
 * @param {string} tool
 * @param {string[]} args
 * @param {Runner} [runner]
 * @returns {StepResult}
 */
export function docker(tool, args, runner = run) {
  const name = `refa-${tool}-${process.pid}-${Date.now()}`
  const result = runner('docker', dockerRun(name, args), { timeout: STEP_TIMEOUT_MS })
  if (result.error?.code === 'ETIMEDOUT') runner('docker', ['rm', '-f', name], { capture: true })
  return result
}

/** Archivos versionados y nuevos no ignorados del árbol de trabajo. */
function trackedAndNewFiles() {
  const list = run('git', ['ls-files', '-co', '--exclude-standard', '-z'], { capture: true })
  if (list.status !== 0) throw new Error('git ls-files falló')
  return list.stdout.split('\0').filter(Boolean)
}

/**
 * Copia los archivos (versionados y nuevos no ignorados) a una carpeta temporal para escanear el
 * árbol actual. Si la copia falla, la carpeta se borra antes de propagar el error (R30).
 * @param {string[]} [files]
 * @param {(src: string, dest: string) => void} [copyFile]
 */
export function workingTreeCopy(files = trackedAndNewFiles(), copyFile = cpSync) {
  const dir = mkdtempSync(join(tmpdir(), 'refa-scan-'))
  try {
    for (const file of files) {
      mkdirSync(dirname(join(dir, file)), { recursive: true })
      try {
        copyFile(join(ROOT, file), join(dir, file))
      } catch (error) {
        // Archivo borrado en el árbol de trabajo: no hay nada que escanear.
        if (/** @type {{ code?: string }} */ (error).code !== 'ENOENT') throw error
      }
    }
  } catch (error) {
    rmSync(dir, { recursive: true, force: true })
    throw error
  }
  return dir
}

function main() {
  if (run('docker', ['info'], { capture: true }).status !== 0) {
    console.error('security: Docker no responde. Enciende Docker Desktop y vuelve a correr `pnpm security`.')
    process.exit(1)
  }
  /** @type {[string, () => StepResult][]} */
  const steps = [
    ['gitleaks (historial)', () =>
      docker('gitleaks', [...GIT_SAFE, '-v', `${ROOT}:/repo:ro`, IMAGES.gitleaks,
        'git', '/repo', '--config', '/repo/.gitleaks.toml', '--no-banner', '--redact'])],
    ['gitleaks (árbol de trabajo)', () => {
      const dir = workingTreeCopy()
      try {
        return docker('gitleaks', ['-v', `${dir}:/scan:ro`, '-v', `${ROOT}/.gitleaks.toml:/config/.gitleaks.toml:ro`,
          IMAGES.gitleaks, 'dir', '/scan', '--config', '/config/.gitleaks.toml', '--no-banner', '--redact'])
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }],
    // Sobre una copia temporal: montar la carpeta del repo (en OneDrive) cuelga a semgrep (R9).
    ['semgrep (reglas propias)', () => {
      const dir = workingTreeCopy()
      try {
        return docker('semgrep', ['-v', `${dir}:/repo:ro`, '-w', '/repo', IMAGES.semgrep, ...SEMGREP_ARGS])
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }],
    ['pnpm audit', () => run('pnpm', ['audit', '--audit-level=high'], { timeout: STEP_TIMEOUT_MS })],
    ['osv-scanner', () =>
      docker('osv-scanner', ['-v', `${ROOT}:/repo:ro`, IMAGES.osvScanner,
        'scan', 'source', '--lockfile', '/repo/pnpm-lock.yaml'])],
  ]
  const failed = []
  for (const [name, step] of steps) {
    console.log(`\n== ${name}`)
    const message = stepFailure(name, step())
    if (message !== null) failed.push(message)
  }
  if (failed.length > 0) {
    console.error(`\nsecurity: fallaron\n- ${failed.join('\n- ')}`)
    process.exit(1)
  }
  console.log('\nsecurity: sin hallazgos')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
