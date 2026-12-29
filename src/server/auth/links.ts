import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { type LinkKind, LinkRow, LinkToken } from '../../shared/schemas/auth'
import type { AppEnv } from '../env'
import { hashToken, newToken } from './session'

// Enlaces de los correos y uniones pendientes (spec 005, CA4 a CA6; TM6, TM7, TM9): token al azar y solo su SHA-256 en
// D1. Abrirlos no gasta nada: cada operación los gasta en la misma transacción que su cambio.

const MINUTE = 60_000
const LIFETIME: Record<LinkKind, number> = { recuperar: 30 * MINUTE, confirmar: 24 * 60 * MINUTE, google: 10 * MINUTE }
/** Cookie que lleva el token a la página siguiente, para sacarlo de la dirección. */
const COOKIE: Record<LinkKind, { name: string; maxAge: number }> = {
  recuperar: { name: '__Host-recuperar', maxAge: 30 * 60 },
  confirmar: { name: '__Host-confirmar', maxAge: 60 * 60 },
  google: { name: '__Host-union', maxAge: 10 * 60 },
}
const OPTIONS = { path: '/', httpOnly: true, secure: true, sameSite: 'Lax' } as const

/** Crea un enlace y devuelve su token. Sustituye al anterior del mismo tipo de esa cuenta. */
export async function createLink(db: D1Database, { kind, userId, googleSub = null }: { kind: LinkKind; userId: string; googleSub?: string | null }, now: Date): Promise<string> {
  const token = newToken()
  await db
    .prepare('INSERT OR REPLACE INTO account_links (token_hash, kind, user_id, google_sub, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(await hashToken(token), kind, userId, googleSub, now.toISOString(), new Date(now.getTime() + LIFETIME[kind]).toISOString())
    .run()
  return token
}

export type Link = LinkRow & { tokenHash: string }

/** Enlace vigente de una cuenta activa. `null`: ausente, alterado, vencido, usado, anulado o de otro tipo; no se dice cuál. */
export async function readLink(db: D1Database, kind: LinkKind, token: string | null, now: Date): Promise<Link | null> {
  if (!LinkToken.safeParse(token).success || token === null) return null
  const tokenHash = await hashToken(token)
  const row = await db
    .prepare(
      `SELECT l.user_id, l.google_sub, u.email, u.name, u.role, u.email_verified_at IS NOT NULL AS confirmado
       FROM account_links l JOIN users u ON u.id = l.user_id
       WHERE l.token_hash = ? AND l.kind = ? AND l.expires_at > ? AND u.active = 1`,
    )
    .bind(tokenHash, kind, now.toISOString())
    .first()
  return row === null ? null : { ...LinkRow.parse(row), tokenHash }
}

export const linkToken = (c: Context<AppEnv>, kind: LinkKind): string | null => getCookie(c, COOKIE[kind].name) || null

export const setLinkCookie = (c: Context<AppEnv>, kind: LinkKind, token: string) => setCookie(c, COOKIE[kind].name, token, { ...OPTIONS, maxAge: COOKIE[kind].maxAge })

export const clearLinkCookie = (c: Context<AppEnv>, kind: LinkKind) => setCookie(c, COOKIE[kind].name, '', { ...OPTIONS, maxAge: 0 })

/** Pasa el token de la dirección a su cookie y sigue a la página, sin él. Uno mal escrito no llega a la cookie. */
export function openLink(c: Context<AppEnv>, kind: 'recuperar' | 'confirmar', page: string): Response {
  const token = LinkToken.safeParse(c.req.query('t'))
  if (token.success) setLinkCookie(c, kind, token.data)
  else clearLinkCookie(c, kind)
  return c.redirect(page, 302)
}

/**
 * Confirma el correo y gasta su enlace, en una transacción (005 CA8; TM3). Solo con la sesión de esa misma cuenta
 * abierta: quien recibe el enlace de una cuenta que no creó no se la confirma a otro.
 */
export async function confirmEmail(db: D1Database, input: { userId: string; sessionHash: string; linkHash: string }, now: Date): Promise<boolean> {
  const at = now.toISOString()
  const [spent] = await db.batch([
    db
      .prepare(
        `UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?1), updated_at = ?1
         WHERE id = ?2 AND active = 1
           AND EXISTS (SELECT 1 FROM account_links WHERE token_hash = ?3 AND kind = 'confirmar' AND user_id = ?2 AND expires_at > ?1)
           AND EXISTS (SELECT 1 FROM sessions WHERE token_hash = ?4 AND user_id = ?2 AND expires_at > ?1)`,
      )
      .bind(at, input.userId, input.linkHash, input.sessionHash),
    // Con el correo ya confirmado, ningún enlace de confirmar de la cuenta hace falta.
    db
      .prepare("DELETE FROM account_links WHERE user_id = ?1 AND kind = 'confirmar' AND EXISTS (SELECT 1 FROM users WHERE id = ?1 AND email_verified_at IS NOT NULL)")
      .bind(input.userId),
  ])
  return spent?.meta.changes === 1
}
