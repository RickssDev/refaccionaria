import { readFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { resolve } from 'node:path'

export const ROOT = resolve(import.meta.dirname, '..')

export function read(path: string): string {
  return readFileSync(resolve(ROOT, path), 'utf8')
}

/** JSON con comentarios `//` de línea completa o al final (wrangler.jsonc). */
export function readJsonc<T = unknown>(path: string): T {
  const text = read(path)
    .split('\n')
    .map((line) => line.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/\s.*$/, ''))
    .join('\n')
  return JSON.parse(text) as T
}

/**
 * Borra una carpeta temporal. Reintenta (hasta ~14 s) porque en Windows los archivos siguen
 * bloqueados un momento después de cerrar el proceso que los usaba (003/R32).
 */
export async function removeDir(dir: string): Promise<void> {
  await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
