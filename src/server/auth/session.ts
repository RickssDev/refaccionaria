import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { AccountRow, type Role } from '../../shared/schemas/auth'
import type { AppEnv } from '../env'

// Sesiones (spec 004, ADR 0009; TM7, TM9): token al azar en la cookie y solo su SHA-256 en D1.

export const SESSION_COOKIE = '__Host-sesion'
const HOUR = 3_600_000
/** Cliente: 30 días desde el último uso. Personal: 12 horas desde que entró, sin renovarse (CA4). */
const LIFETIME: Record<Role, number> = { cliente: 30 * 24 * HOUR, empleado: 12 * HOUR, admin: 12 * HOUR }
/** La de cliente se renueva como mucho una vez por hora, para no escribir en cada visita. */
const RENEW_AFTER = HOUR
const TOKEN = /^[A-Za-z0-9_-]{43}$/

export type Account = AccountRow
export type Session = { account: Account; tokenHash: string; expiresAt: string; renewed: boolean }
/** Cuenta tal como estaba al comprobar su contraseña o su cuenta de Google. */
export type Verified = { id: string; role: Role } & ({ passwordHash: string } | { googleSub: string })

export const maxAgeFor = (role: Role): number => LIFETIME[role] / 1000
const expiry = (role: Role, now: Date) => new Date(now.getTime() + LIFETIME[role]).toISOString()

export async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

/** 32 bytes al azar en base64url: sesiones, enlaces e intentos con Google. */
export const newToken = (): string => base64url(crypto.getRandomValues(new Uint8Array(32)))

/**
 * Abre una sesión solo si la cuenta sigue activa, con el mismo rol y con la contraseña o la cuenta de Google que se verificó;
 * si algo cambió mientras tanto, `null`. Cierra la sesión que traía el navegador (TM7).
 */
export async function createSession(db: D1Database, verified: Verified, now: Date, previousToken?: string | null): Promise<{ token: string; maxAge: number } | null> {
  const token = newToken()
  const at = now.toISOString()
  // Lo que no se comprobó va nulo, y nulo no es igual a nada.
  const [passwordHash, googleSub] = 'passwordHash' in verified ? [verified.passwordHash, null] : [null, verified.googleSub]
  const created = await db
    .prepare(
      `INSERT INTO sessions (token_hash, user_id, created_at, last_seen_at, expires_at)
       SELECT ?, id, ?, ?, ? FROM users WHERE id = ? AND active = 1 AND role = ? AND (password_hash = ? OR google_sub = ?)`,
    )
    .bind(await hashToken(token), at, at, expiry(verified.role, now), verified.id, verified.role, passwordHash, googleSub)
    .run()
  if (created.meta.changes !== 1) return null
  if (previousToken) await closeSession(db, previousToken)
  return { token, maxAge: maxAgeFor(verified.role) }
}

/** Sesión vigente de una cuenta activa, con su rol y estado de este momento; `null` si no sirve. */
export async function readSession(db: D1Database, token: string, now: Date): Promise<Session | null> {
  if (!TOKEN.test(token)) return null
  const tokenHash = await hashToken(token)
  const at = now.toISOString()
  const row = await db
    .prepare(
      `SELECT u.id, u.email, u.name, u.role, u.active, u.must_change_password, u.temp_expires_at, s.last_seen_at, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? AND u.active = 1`,
    )
    .bind(tokenHash, at)
    .first<Record<string, unknown> & { last_seen_at: string; expires_at: string }>()
  if (row === null) return null
  const account = AccountRow.parse(row)
  const renewed = account.role === 'cliente' && now.getTime() - Date.parse(row.last_seen_at) >= RENEW_AFTER
  if (!renewed) return { account, tokenHash, expiresAt: row.expires_at, renewed }
  const expiresAt = expiry(account.role, now)
  await db.prepare('UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE token_hash = ?').bind(at, expiresAt, tokenHash).run()
  return { account, tokenHash, expiresAt, renewed }
}

export async function closeSession(db: D1Database, token: string): Promise<void> {
  if (!TOKEN.test(token)) return
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await hashToken(token)).run()
}

/** Token de la cookie que llegó; `null` si no trae. */
export const sessionToken = (c: Context<AppEnv>): string | null => getCookie(c, SESSION_COOKIE) || null

const COOKIE = { path: '/', httpOnly: true, secure: true, sameSite: 'Lax' } as const
/** `Max-Age` explícito: cerrar el navegador no cierra la sesión. */
export const setSessionCookie = (c: Context<AppEnv>, token: string, maxAge: number) => setCookie(c, SESSION_COOKIE, token, { ...COOKIE, maxAge })
export const clearSessionCookie = (c: Context<AppEnv>) => setCookie(c, SESSION_COOKIE, '', { ...COOKIE, maxAge: 0 })
