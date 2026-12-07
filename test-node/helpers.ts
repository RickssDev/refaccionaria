import { readFileSync } from 'node:fs'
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
