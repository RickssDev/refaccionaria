import { uuidv7 } from '../../shared/domain/id'
import { auditRecoveryStatement } from '../audit/events'
import type { Link } from './links'
import { liftLoginStatements } from './throttle'

export type Recovery = { done: false } | { done: true; googleDisconnected: boolean }

/**
 * Pone la contraseña nueva con un enlace de recuperar, en una transacción (spec 005, CA5, CA6, CA13 y CA15; TM3, TM7,
 * TM16). Quien tiene el enlace tiene el correo: por eso confirma el correo, desconecta Google y cierra toda sesión.
 * El cambio depende de que el enlace siga vigente y la cuenta activa, y lo demás, de que el cambio se haya hecho.
 */
export async function recoverPassword(db: D1Database, link: Link, newHash: string, { now, requestId }: { now: Date; requestId: string | null }): Promise<Recovery> {
  const at = now.toISOString()
  const lift = await liftLoginStatements(db, { email: link.email, userId: link.user_id, newHash })
  const results = await db.batch<{ con_google: number }>([
    db.prepare('SELECT google_sub IS NOT NULL AS con_google FROM users WHERE id = ?').bind(link.user_id),
    auditRecoveryStatement(db, { id: uuidv7(now), requestId, now }, link.tokenHash),
    // El hash nuevo lleva sal propia: las sentencias siguientes lo usan para saber que este cambio se hizo.
    db
      .prepare(
        `UPDATE users SET password_hash = ?1, must_change_password = 0, temp_expires_at = NULL, google_sub = NULL,
           email_verified_at = COALESCE(email_verified_at, ?2), updated_at = ?2
         WHERE id = ?3 AND active = 1
           AND EXISTS (SELECT 1 FROM account_links WHERE token_hash = ?4 AND kind = 'recuperar' AND user_id = ?3 AND expires_at > ?2)`,
      )
      .bind(newHash, at, link.user_id, link.tokenHash),
    db.prepare('DELETE FROM sessions WHERE user_id = ?1 AND EXISTS (SELECT 1 FROM users WHERE id = ?1 AND password_hash = ?2)').bind(link.user_id, newHash),
    ...lift,
    db.prepare('DELETE FROM account_links WHERE user_id = ?1 AND EXISTS (SELECT 1 FROM users WHERE id = ?1 AND password_hash = ?2)').bind(link.user_id, newHash),
  ])
  if (results[2]?.meta.changes !== 1) return { done: false }
  return { done: true, googleDisconnected: results[0]?.results[0]?.con_google === 1 }
}
