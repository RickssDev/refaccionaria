import { PersonName } from '../../shared/schemas/auth'
import type { GoogleIdentity } from '../ports'
import { createGoogleClient, googleAccountByEmail, googleAccountBySub } from './users'

// Qué hacer con quien llega de Google (spec 005, CA1 a CA3 y CA13; TM3, TM4, TM5, TM18).

export type GoogleDecision =
  | { result: 'ok' | 'created' | 'linked'; id: string; email: string; name: string }
  /** Hay una cuenta con ese correo, pero falta saber que es suya. */
  | { result: 'password_required'; id: string }
  | { result: 'failed'; reason: 'email_unverified' | 'inactive' | 'staff' | 'other_google' | 'limit' | 'changed'; id?: string }

const NAME_MAX = 120

/** Nombre para la cuenta: el de Google, cortado sin partir un carácter; si no trae, lo de antes de la arroba. */
export function nameFor({ name, email }: Pick<GoogleIdentity, 'name' | 'email'>): string {
  const clean = (name ?? '').replace(/\s+/g, ' ').trim()
  let short = ''
  for (const { segment } of new Intl.Segmenter('es').segment(clean)) {
    if (short.length + segment.length > NAME_MAX) break
    short += segment
  }
  const parsed = PersonName.safeParse(short)
  return parsed.success ? parsed.data : email.slice(0, email.lastIndexOf('@')).slice(0, NAME_MAX)
}

/** Google responde por el dueño del correo solo si es de Gmail o de Workspace; otro pudo cambiar de dueño (TM4). */
const vouched = ({ email, hd }: GoogleIdentity) => email.endsWith('@gmail.com') || hd !== undefined

/** Si la base cambió entre leer y escribir, se decide otra vez con lo que haya. */
const TRIES = 3

/** `admitSignup`: anota el alta en su límite; solo se llama si hay que crear la cuenta. */
export async function decideGoogle(db: D1Database, who: GoogleIdentity, admitSignup: () => Promise<boolean>, now: Date): Promise<GoogleDecision> {
  if (!who.email_verified) return { result: 'failed', reason: 'email_unverified' }
  let admitted = false
  for (let i = 0; i < TRIES; i++) {
    const known = await googleAccountBySub(db, who.sub)
    if (known !== null) {
      if (known.role !== 'cliente') return { result: 'failed', reason: 'staff', id: known.id }
      return known.active ? { result: 'ok', id: known.id, email: known.email, name: known.name } : { result: 'failed', reason: 'inactive', id: known.id }
    }

    const account = await googleAccountByEmail(db, who.email)
    if (account === null) {
      admitted ||= await admitSignup()
      if (!admitted) return { result: 'failed', reason: 'limit' }
      const name = nameFor(who)
      const id = await createGoogleClient(db, { name, email: who.email, googleSub: who.sub }, now)
      if (id !== null) return { result: 'created', id, email: who.email, name }
      continue
    }

    const { id, email, name } = account
    if (account.role !== 'cliente') return { result: 'failed', reason: 'staff', id }
    if (!account.active) return { result: 'failed', reason: 'inactive', id }
    if (account.con_google) return { result: 'failed', reason: 'other_google', id }
    if (!account.confirmado || !vouched(who)) return { result: 'password_required', id }
    if (await linkVouched(db, { userId: id, googleSub: who.sub }, now)) return { result: 'linked', id, email, name }
  }
  return { result: 'failed', reason: 'changed' }
}

/** Une sin contraseña: solo un correo ya confirmado aquí. */
export async function linkVouched(db: D1Database, { userId, googleSub }: { userId: string; googleSub: string }, now: Date): Promise<boolean> {
  const [linked] = await db.batch([
    db
      .prepare(
        `UPDATE users SET google_sub = ?2, updated_at = ?3
         WHERE id = ?1 AND active = 1 AND role = 'cliente' AND google_sub IS NULL AND email_verified_at IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM users WHERE google_sub = ?2)`,
      )
      .bind(userId, googleSub, now.toISOString()),
    db.prepare("DELETE FROM account_links WHERE user_id = ?1 AND kind = 'google' AND EXISTS (SELECT 1 FROM users WHERE id = ?1 AND google_sub = ?2)").bind(userId, googleSub),
  ])
  return linked?.meta.changes === 1
}

/**
 * Une con la contraseña ya comprobada, confirma el correo y gasta la unión, en una transacción (CA2; TM18). Si al
 * escribir cambió la contraseña, la cuenta o esa cuenta de Google ya es de alguien, no cambia nada y devuelve `false`.
 */
export async function linkGoogle(db: D1Database, input: { userId: string; googleSub: string; linkHash: string; verifiedHash: string }, now: Date): Promise<boolean> {
  const [linked] = await db.batch([
    db
      .prepare(
        `UPDATE users SET google_sub = ?2, email_verified_at = COALESCE(email_verified_at, ?3), updated_at = ?3
         WHERE id = ?1 AND active = 1 AND role = 'cliente' AND google_sub IS NULL AND password_hash = ?4
           AND NOT EXISTS (SELECT 1 FROM users WHERE google_sub = ?2)
           AND EXISTS (SELECT 1 FROM account_links WHERE token_hash = ?5 AND kind = 'google' AND user_id = ?1 AND google_sub = ?2 AND expires_at > ?3)`,
      )
      .bind(input.userId, input.googleSub, now.toISOString(), input.verifiedHash, input.linkHash),
    // El correo quedó confirmado: su enlace de confirmar tampoco hace falta.
    db
      .prepare("DELETE FROM account_links WHERE user_id = ?1 AND kind IN ('google', 'confirmar') AND EXISTS (SELECT 1 FROM users WHERE id = ?1 AND google_sub = ?2)")
      .bind(input.userId, input.googleSub),
  ])
  return linked?.meta.changes === 1
}
