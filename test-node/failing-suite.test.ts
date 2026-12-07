import { spawnSync } from 'node:child_process'
import { expect, it } from 'vitest'
import { ROOT } from './helpers'

it('una prueba que falla hace que la suite termine con error (CA5)', () => {
  const r = spawnSync(
    'pnpm',
    ['exec', 'vitest', 'run', '--config', 'test-node/fixtures/failing/vitest.config.ts'],
    { cwd: ROOT, encoding: 'utf8', shell: true },
  )
  expect(r.status).not.toBe(0)
  expect(`${r.stdout}${r.stderr}`).toMatch(/falla a propósito/)
})
