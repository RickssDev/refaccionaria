import { env } from 'cloudflare:test'

// Ayudas de las pruebas de rendimiento (specs 003 y 007).

/** Tiempo que no pasa el 95 % de las mediciones. */
export function p95(ms: number[]): number {
  const sorted = [...ms].sort((a, b) => a - b)
  return sorted[Math.ceil(sorted.length * 0.95) - 1] ?? Number.POSITIVE_INFINITY
}

/** Base que anota cada consulta preparada con sus valores, para pedir su plan después. */
export function recordingDb(seen: { sql: string; binds: unknown[] }[]): D1Database {
  return new Proxy(env.DB, {
    get(target, key) {
      if (key === 'prepare') {
        return (sql: string) => {
          const stmt = target.prepare(sql)
          return new Proxy(stmt, {
            get(s, k) {
              if (k === 'bind') {
                return (...binds: unknown[]) => {
                  seen.push({ sql, binds })
                  return s.bind(...binds)
                }
              }
              const v: unknown = Reflect.get(s, k)
              return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(s) : v
            },
          })
        }
      }
      const v: unknown = Reflect.get(target, key)
      return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(target) : v
    },
  })
}
