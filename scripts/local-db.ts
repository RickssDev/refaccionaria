// D1 local para los scripts de cuentas (spec 004, CA15): la misma que usa `pnpm dev`, nunca una remota.
import { join } from 'node:path'
import { getPlatformProxy } from 'wrangler'

type Statement = { run: () => Promise<{ meta: { changes: number } }>; first: <T>() => Promise<T | null>; all: <T>() => Promise<{ results: T[] }> }
/** Lo que usan los scripts de D1; los tipos del Worker no están en el proyecto de Node. */
export type Db = {
  prepare: (sql: string) => Statement & { bind: (...values: (string | number | null)[]) => Statement }
  batch: (statements: Statement[]) => Promise<{ meta: { changes: number } }[]>
}

export type Args = { ok: true; values: Record<string, string> } | { ok: false; message: string }

/** Lee `--opcion valor`. Solo admite las indicadas y `--persist-to` (carpeta de la base, como en Wrangler). */
export function parseOptions(argv: string[], allowed: string[]): Args {
  const values: Record<string, string> = {}
  for (let i = 0; i < argv.length; i += 2) {
    const name = argv[i]?.replace(/^--/, '') ?? ''
    if (/^(remote|env)\b/.test(name)) return { ok: false, message: 'Solo funciona con la base de este equipo: no admite --remote ni --env.' }
    if (!argv[i]?.startsWith('--') || ![...allowed, 'persist-to'].includes(name)) return { ok: false, message: `Argumento desconocido: ${String(argv[i])}` }
    const value = argv[i + 1]
    if (value === undefined) return { ok: false, message: `Falta el valor de --${name}.` }
    values[name] = value
  }
  return { ok: true, values }
}

/** Abre la D1 local, hace el trabajo y la cierra siempre. */
export async function withLocalDb<T>(persistTo: string | undefined, work: (db: Db) => Promise<T>): Promise<T> {
  // `remoteBindings: false`: local aunque un día la configuración marque la base como remota (TM14).
  const proxy = await getPlatformProxy<{ DB: Db }>({ remoteBindings: false, ...(persistTo === undefined ? {} : { persist: { path: join(persistTo, 'v3') } }) })
  try {
    return await work(proxy.env.DB)
  } finally {
    await proxy.dispose()
  }
}
