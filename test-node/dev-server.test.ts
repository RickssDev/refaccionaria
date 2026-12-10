import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { createServer } from 'node:net'
import { afterAll, describe, expect, it } from 'vitest'
import { ROOT } from './helpers'

/** Puerto libre del sistema para no chocar con un `pnpm dev` abierto. */
function freePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const server = createServer()
    server.unref()
    server.on('error', reject)
    server.listen(0, () => {
      const address = server.address()
      server.close(() => {
        if (address && typeof address === 'object') resolvePort(address.port)
        else reject(new Error('sin puerto'))
      })
    })
  })
}

/** Termina el proceso y sus hijos (pnpm → vite → workerd). */
function stop(child: ChildProcess): void {
  if (child.pid === undefined || child.exitCode !== null) return
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  } else {
    process.kill(-child.pid, 'SIGTERM')
  }
}

/** Espera a que la URL responda (cualquier estado); falla si pasa el plazo. */
async function waitFor(url: string, ms: number): Promise<Response> {
  const deadline = Date.now() + ms
  let last: unknown
  while (Date.now() < deadline) {
    try {
      return await fetch(url)
    } catch (error) {
      last = error
      await new Promise((r) => setTimeout(r, 500))
    }
  }
  throw new Error(`sin respuesta de ${url}: ${String(last)}`)
}

describe('comando de desarrollo (CA3)', () => {
  let child: ChildProcess | undefined
  let output = ''

  afterAll(() => {
    if (child) stop(child)
  })

  it('pnpm dev aplica las migraciones a la base que usa y la salud responde 200', async () => {
    const port = await freePort()
    child = spawn('pnpm', ['dev', '--port', String(port), '--strictPort'], {
      cwd: ROOT,
      shell: process.platform === 'win32',
      detached: process.platform !== 'win32',
      env: { ...process.env, CI: 'true', BROWSER: 'none' },
    })
    child.stdout?.on('data', (d: Buffer) => (output += d.toString()))
    child.stderr?.on('data', (d: Buffer) => (output += d.toString()))

    const res = await waitFor(`http://localhost:${port}/api/health`, 120_000)
    expect(res.status, output.slice(-2000)).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok', db: 'ok' })
  }, 150_000)
})
