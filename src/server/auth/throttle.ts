// Límites de intentos y de registros (spec 004, CA10; TM1, TM2, TM12). Viven en D1: cada copia del Worker
// tiene su propia memoria y el conteo se perdería. Correos y conexiones se guardan como hash con sal.

import { uuidv7 } from '../../shared/domain/id'

const MINUTE = 60_000

export type Scope = 'login_email' | 'login_ip' | 'signup_ip' | 'password_user' | 'google_ip' | 'recover_ip' | 'recover_email' | 'confirm_user'
/** `blockMs` nulo: sin bloqueo aparte; se espera a que salga el intento más antiguo de la ventana. */
const LIMITS: Record<Scope, { max: number; windowMs: number; blockMs: number | null }> = {
  login_email: { max: 5, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE },
  login_ip: { max: 20, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE },
  signup_ip: { max: 5, windowMs: 60 * MINUTE, blockMs: null },
  password_user: { max: 5, windowMs: 15 * MINUTE, blockMs: 15 * MINUTE },
  // Spec 005 (TM11, TM12): sin bloqueo, para que nadie deje a otro sin entrar.
  google_ip: { max: 20, windowMs: 15 * MINUTE, blockMs: null },
  recover_ip: { max: 10, windowMs: 60 * MINUTE, blockMs: null },
  recover_email: { max: 3, windowMs: 60 * MINUTE, blockMs: null },
  // Correos que una cuenta se manda a sí misma: la confirmación y, con su propia clave, el aviso de cada cambio.
  confirm_user: { max: 3, windowMs: 60 * MINUTE, blockMs: null },
}
const LONGEST_WINDOW = Math.max(...Object.values(LIMITS).map((l) => l.windowMs))

export type Subject = { scope: Scope; value: string }
type Key = { scope: Scope; hash: string }
/** Intento admitido y anotado, para poder retirarlo si resulta correcto. */
export type Attempt = { admitted: true; id: string; keys: Key[] }
export type Rejection = { admitted: false; scope: Scope; waitSeconds: number }

const iso = (ms: number) => new Date(ms).toISOString()

/** Conexión que cuenta para el límite: la IPv4, o los primeros 64 bits de la IPv6. Sin cabecera, una clave fija. */
export function connectionKey(ip: string | undefined): string {
  const value = ip?.trim().toLowerCase()
  if (!value) return 'sin-conexion'
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(value)?.[1]
  if (mapped !== undefined) return mapped
  if (!value.includes(':')) return value
  const [head = '', tail] = value.split('::')
  const left = head === '' ? [] : head.split(':')
  const right = tail === undefined || tail === '' ? [] : tail.split(':')
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length)
  const groups = [...left, ...Array<string>(zeros).fill('0'), ...right]
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')
}

async function keysFor(db: D1Database, subjects: Subject[]): Promise<Key[]> {
  const row = await db.prepare("SELECT value FROM app_meta WHERE key = 'throttle_salt'").first<{ value: string }>()
  if (row === null) throw new Error('falta throttle_salt')
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(row.value), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return Promise.all(
    subjects.map(async ({ scope, value }) => {
      const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`${scope}:${value}`))
      return { scope, hash: [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('') }
    }),
  )
}

/**
 * Anota el intento antes de calcular el hash, o lo rechaza sin escribir nada. Todo va en una transacción:
 * muchos intentos a la vez no pasan el límite, y el que lo alcanza deja puesto el bloqueo.
 */
export async function takeAttempt(db: D1Database, subjects: [Subject] | [Subject, Subject], now: Date): Promise<Attempt | Rejection> {
  const keys = await keysFor(db, subjects)
  const [first, second = first] = keys as [Key, Key?]
  const [a, b] = [LIMITS[first.scope], LIMITS[second.scope]]
  const at = now.toISOString()
  const id = uuidv7(now)
  const statements = [
    db
      .prepare(
        `INSERT INTO auth_attempts (id, scope, key_hash, created_at)
         SELECT ?1, ?2, ?3, ?4
         WHERE NOT EXISTS (
             SELECT 1 FROM auth_blocks
             WHERE blocked_until > ?4 AND ((scope = ?2 AND key_hash = ?3) OR (scope = ?5 AND key_hash = ?6)))
           AND (SELECT COUNT(*) FROM auth_attempts WHERE scope = ?2 AND key_hash = ?3 AND created_at > ?7) < ?8
           AND (SELECT COUNT(*) FROM auth_attempts WHERE scope = ?5 AND key_hash = ?6 AND created_at > ?9) < ?10`,
      )
      .bind(`${id}:0`, first.scope, first.hash, at, second.scope, second.hash, iso(now.getTime() - a.windowMs), a.max, iso(now.getTime() - b.windowMs), b.max),
  ]
  if (second !== first) {
    statements.push(
      db
        .prepare('INSERT INTO auth_attempts (id, scope, key_hash, created_at) SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM auth_attempts WHERE id = ?)')
        .bind(`${id}:1`, second.scope, second.hash, at, `${id}:0`),
    )
  }
  for (const key of keys) {
    const { max, windowMs, blockMs } = LIMITS[key.scope]
    if (blockMs === null) continue
    statements.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO auth_blocks (scope, key_hash, blocked_until)
           SELECT ?1, ?2, ?3
           WHERE EXISTS (SELECT 1 FROM auth_attempts WHERE id = ?4)
             AND (SELECT COUNT(*) FROM auth_attempts WHERE scope = ?1 AND key_hash = ?2 AND created_at > ?5) >= ?6`,
        )
        .bind(key.scope, key.hash, iso(now.getTime() + blockMs), `${id}:0`, iso(now.getTime() - windowMs), max),
    )
  }
  const [taken] = await db.batch(statements)
  if (taken?.meta.changes === 1) return { admitted: true, id, keys }
  return rejection(db, keys, now)
}

/** Cuánto esperar: hasta que termine el bloqueo, o hasta que salga el intento más antiguo. */
async function rejection(db: D1Database, keys: Key[], now: Date): Promise<Rejection> {
  let worst: Rejection = { admitted: false, scope: keys[0]?.scope ?? 'login_email', waitSeconds: 60 }
  let until = 0
  for (const { scope, hash } of keys) {
    const { windowMs, blockMs } = LIMITS[scope]
    const row =
      blockMs === null
        ? await db.prepare('SELECT MIN(created_at) AS at FROM auth_attempts WHERE scope = ? AND key_hash = ? AND created_at > ?').bind(scope, hash, iso(now.getTime() - windowMs)).first<{ at: string | null }>()
        : await db.prepare('SELECT blocked_until AS at FROM auth_blocks WHERE scope = ? AND key_hash = ? AND blocked_until > ?').bind(scope, hash, now.toISOString()).first<{ at: string | null }>()
    if (!row?.at) continue
    const end = Date.parse(row.at) + (blockMs === null ? windowMs : 0)
    if (end > until) {
      until = end
      worst = { admitted: false, scope, waitSeconds: Math.max(1, Math.ceil((end - now.getTime()) / 1000)) }
    }
  }
  return worst
}

/** Retira un intento que resultó correcto y, si con eso el conteo baja del límite, también su bloqueo. */
export async function releaseAttempt(db: D1Database, attempt: Attempt, now: Date): Promise<void> {
  await db.batch([
    db.prepare('DELETE FROM auth_attempts WHERE id IN (?, ?)').bind(`${attempt.id}:0`, `${attempt.id}:1`),
    ...attempt.keys.map(({ scope, hash }) =>
      db
        .prepare(
          `DELETE FROM auth_blocks WHERE scope = ?1 AND key_hash = ?2
           AND (SELECT COUNT(*) FROM auth_attempts WHERE scope = ?1 AND key_hash = ?2 AND created_at > ?3) < ?4`,
        )
        .bind(scope, hash, iso(now.getTime() - LIMITS[scope].windowMs), LIMITS[scope].max),
    ),
  ])
}

/**
 * Levanta los intentos y el bloqueo de entrada de un correo, no los de la conexión (005 CA5). Para ir en la transacción
 * de la recuperación: solo si la cuenta quedó con la contraseña nueva.
 */
export async function liftLoginStatements(db: D1Database, { email, userId, newHash }: { email: string; userId: string; newHash: string }): Promise<D1PreparedStatement[]> {
  const [key] = await keysFor(db, [{ scope: 'login_email', value: email }])
  if (key === undefined) return []
  return [
    db.prepare('DELETE FROM auth_attempts WHERE scope = ? AND key_hash = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND password_hash = ?)').bind(key.scope, key.hash, userId, newHash),
    db.prepare('DELETE FROM auth_blocks WHERE scope = ? AND key_hash = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND password_hash = ?)').bind(key.scope, key.hash, userId, newHash),
  ]
}

/** Borra anotaciones, bloqueos, sesiones y enlaces ya vencidos. Se llama al entrar (TM12). */
export async function cleanExpired(db: D1Database, now: Date): Promise<void> {
  const at = now.toISOString()
  await db.batch([
    db.prepare('DELETE FROM auth_attempts WHERE created_at <= ?').bind(iso(now.getTime() - LONGEST_WINDOW)),
    db.prepare('DELETE FROM auth_blocks WHERE blocked_until <= ?').bind(at),
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').bind(at),
    db.prepare('DELETE FROM account_links WHERE expires_at <= ?').bind(at),
  ])
}
