import { spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { getPlatformProxy } from 'wrangler'
import type { Db } from '../scripts/local-db'
import { ROOT, removeDir } from './helpers'

export type Row = Record<string, string | number | null>
const node = (args: string[]) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 60_000 })

/** D1 local en una carpeta temporal, con las migraciones aplicadas: nunca la de `pnpm dev`. */
export async function temporaryDb() {
  const dir = mkdtempSync(join(tmpdir(), 'd1-cuentas-'))
  const wrangler = join(dirname(createRequire(import.meta.url).resolve('wrangler/package.json')), 'bin', 'wrangler.js')
  const applied = node([wrangler, 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', dir])
  if (applied.status !== 0) throw new Error(`migraciones: ${applied.stderr}`)
  const proxy = await getPlatformProxy<{ DB: Db }>({ persist: { path: join(dir, 'v3') } })
  const db = proxy.env.DB
  return {
    dir,
    db,
    rows: async (sql: string) => (await db.prepare(sql).all<Row>()).results,
    exec: (sql: string, ...values: (string | number | null)[]) => db.prepare(sql).bind(...values).run(),
    /** Ejecuta el script de verdad, como lo hace su comando de `package.json`. */
    script: (file: string, ...args: string[]) => node([file, ...args, '--persist-to', dir]),
    close: async () => {
      await proxy.dispose()
      await removeDir(dir)
    },
  }
}
