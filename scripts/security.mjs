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

/**
 * @param {string} cmd
 * @param {string[]} args
 * @param {{ capture?: boolean }} [opts]
 */
function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: opts.capture ? 'pipe' : 'inherit',
    shell: cmd === 'pnpm' && process.platform === 'win32',
  })
}

/** Archivos versionados y nuevos no ignorados, copiados a una carpeta para escanear el árbol actual. */
function workingTreeCopy() {
  const list = run('git', ['ls-files', '-co', '--exclude-standard', '-z'], { capture: true })
  if (list.status !== 0) throw new Error('git ls-files falló')
  const dir = mkdtempSync(join(tmpdir(), 'refa-gitleaks-'))
  for (const file of list.stdout.split('\0').filter(Boolean)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true })
    try {
      cpSync(join(ROOT, file), join(dir, file))
    } catch {
      // Archivo borrado en el árbol de trabajo: no hay nada que escanear.
    }
  }
  return dir
}

function main() {
  if (run('docker', ['info'], { capture: true }).status !== 0) {
    console.error('security: Docker no responde. Enciende Docker Desktop y vuelve a correr `pnpm security`.')
    process.exit(1)
  }
  /** @type {[string, () => number | null][]} */
  const steps = [
    ['gitleaks (historial)', () =>
      run('docker', ['run', '--rm', ...GIT_SAFE, '-v', `${ROOT}:/repo:ro`, IMAGES.gitleaks,
        'git', '/repo', '--config', '/repo/.gitleaks.toml', '--no-banner', '--redact']).status],
    ['gitleaks (árbol de trabajo)', () => {
      const dir = workingTreeCopy()
      try {
        return run('docker', ['run', '--rm', '-v', `${dir}:/scan:ro`, '-v', `${ROOT}/.gitleaks.toml:/config/.gitleaks.toml:ro`,
          IMAGES.gitleaks, 'dir', '/scan', '--config', '/config/.gitleaks.toml', '--no-banner', '--redact']).status
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }],
    ['semgrep (reglas propias)', () =>
      run('docker', ['run', '--rm', '-v', `${ROOT}:/repo:ro`, IMAGES.semgrep, ...SEMGREP_ARGS]).status],
    ['pnpm audit', () => run('pnpm', ['audit', '--audit-level=high']).status],
    ['osv-scanner', () =>
      run('docker', ['run', '--rm', '-v', `${ROOT}:/repo:ro`, IMAGES.osvScanner,
        'scan', 'source', '--lockfile', '/repo/pnpm-lock.yaml']).status],
  ]
  const failed = []
  for (const [name, step] of steps) {
    console.log(`\n== ${name}`)
    if (step() !== 0) failed.push(name)
  }
  if (failed.length > 0) {
    console.error(`\nsecurity: fallaron ${failed.join(', ')}`)
    process.exit(1)
  }
  console.log('\nsecurity: sin hallazgos')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
