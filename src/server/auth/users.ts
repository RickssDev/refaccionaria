import { uuidv7 } from '../../shared/domain/id'
import { AccessRow, AccountRow, CredentialRow, GoogleAccountRow, type StaffRole } from '../../shared/schemas/auth'
import { type AuditAction, type AuditEvent, auditNewStaffStatement, auditStaffStatement, auditStatement } from '../audit/events'

// Consultas de cuentas y operaciones de personal con su auditoría (spec 004, CA1, CA5, CA6, CA7 y CA13).

/** Vigencia de una contraseña temporal: 72 horas (CA5). */
const TEMP_MS = 259_200_000

export async function credentialByEmail(db: D1Database, email: string): Promise<CredentialRow | null> {
  const row = await db
    .prepare('SELECT id, email, name, role, active, must_change_password, temp_expires_at, password_hash FROM users WHERE email = ?')
    .bind(email)
    .first()
  return row === null ? null : CredentialRow.parse(row)
}

export async function credentialById(db: D1Database, id: string): Promise<CredentialRow | null> {
  const row = await db
    .prepare('SELECT id, email, name, role, active, must_change_password, temp_expires_at, password_hash FROM users WHERE id = ?')
    .bind(id)
    .first()
  return row === null ? null : CredentialRow.parse(row)
}

/** Cómo entra una cuenta (005 CA7 y CA9). */
export async function accessOf(db: D1Database, id: string): Promise<AccessRow> {
  const row = await db
    .prepare('SELECT email_verified_at IS NOT NULL AS confirmado, password_hash IS NOT NULL AS con_clave, google_sub IS NOT NULL AS con_google FROM users WHERE id = ?')
    .bind(id)
    .first()
  return AccessRow.parse(row)
}

/** Crea un cliente. `null` si el correo ya tiene cuenta, también si se registró a la vez (CA1). El rol es fijo (TM3). */
export async function createClient(db: D1Database, input: { name: string; email: string; passwordHash: string }, now: Date): Promise<string | null> {
  const [id, at] = [uuidv7(now), now.toISOString()]
  const res = await db
    .prepare(
      `INSERT INTO users (id, email, name, role, password_hash, created_at, updated_at)
       VALUES (?, ?, ?, 'cliente', ?, ?, ?) ON CONFLICT (email) DO NOTHING`,
    )
    .bind(id, input.email, input.name, input.passwordHash, at, at)
    .run()
  return res.meta.changes === 1 ? id : null
}

/** Cuenta que ya entra con esa cuenta de Google. */
export async function googleAccountBySub(db: D1Database, googleSub: string): Promise<GoogleAccountRow | null> {
  const row = await db
    .prepare('SELECT id, email, name, role, active, email_verified_at IS NOT NULL AS confirmado, google_sub IS NOT NULL AS con_google FROM users WHERE google_sub = ?')
    .bind(googleSub)
    .first()
  return row === null ? null : GoogleAccountRow.parse(row)
}

export async function googleAccountByEmail(db: D1Database, email: string): Promise<GoogleAccountRow | null> {
  const row = await db
    .prepare('SELECT id, email, name, role, active, email_verified_at IS NOT NULL AS confirmado, google_sub IS NOT NULL AS con_google FROM users WHERE email = ?')
    .bind(email)
    .first()
  return row === null ? null : GoogleAccountRow.parse(row)
}

/**
 * Crea un cliente que entra con Google: sin contraseña y con el correo ya confirmado (005 CA1). `null` si ese correo o
 * esa cuenta de Google ya tienen cuenta, también si se creó a la vez. El rol es fijo (TM5).
 */
export async function createGoogleClient(db: D1Database, input: { name: string; email: string; googleSub: string }, now: Date): Promise<string | null> {
  const [id, at] = [uuidv7(now), now.toISOString()]
  const res = await db
    .prepare(
      `INSERT INTO users (id, email, name, role, email_verified_at, google_sub, created_at, updated_at)
       VALUES (?, ?, ?, 'cliente', ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
    )
    .bind(id, input.email, input.name, at, input.googleSub, at, at)
    .run()
  return res.meta.changes === 1 ? id : null
}

/** Rehace un hash con los parámetros vigentes, solo si nadie cambió la contraseña mientras tanto. */
export async function refreshHash(db: D1Database, id: string, verifiedHash: string, newHash: string): Promise<void> {
  await db.prepare('UPDATE users SET password_hash = ? WHERE id = ? AND password_hash = ?').bind(newHash, id, verifiedHash).run()
}

export type PasswordChange = {
  id: string
  /** Sesión que actúa: si se cerró mientras tanto, no cambia nada (TM7). */
  tokenHash: string
  verifiedHash: string
  newHash: string
  /** `true`: reemplaza una temporal y cierra también la sesión que actúa (CA5). */
  temporary: boolean
}

/**
 * Pone la contraseña propia y cierra las demás sesiones de la cuenta (CA7). Solo si la cuenta sigue activa, con
 * la contraseña que se verificó y con la sesión que actúa abierta; si no, no cambia nada y devuelve `false`.
 */
export async function changePassword(db: D1Database, input: PasswordChange, now: Date): Promise<boolean> {
  const at = now.toISOString()
  const [changed] = await db.batch([
    db
      .prepare(
        `UPDATE users SET password_hash = ?1, must_change_password = 0, temp_expires_at = NULL, updated_at = ?2
         WHERE id = ?3 AND active = 1 AND password_hash = ?4 AND must_change_password = ?5
           AND EXISTS (SELECT 1 FROM sessions WHERE token_hash = ?6 AND user_id = ?3 AND expires_at > ?2)`,
      )
      .bind(input.newHash, at, input.id, input.verifiedHash, input.temporary ? 1 : 0, input.tokenHash),
    // El hash nuevo lleva sal propia: solo está si el cambio de arriba se hizo.
    db
      .prepare('DELETE FROM sessions WHERE user_id = ?1 AND token_hash <> ?2 AND EXISTS (SELECT 1 FROM users WHERE id = ?1 AND password_hash = ?3)')
      .bind(input.id, input.temporary ? '' : input.tokenHash, input.newHash),
    // La unión pendiente se comprobó con la contraseña anterior. Los enlaces de los correos siguen: solo los recibe el dueño,
    // y anularlos dejaría que quien ocupa su cuenta le impidiera recuperarla (005 CA13, TM3).
    db
      .prepare("DELETE FROM account_links WHERE user_id = ?1 AND kind = 'google' AND EXISTS (SELECT 1 FROM users WHERE id = ?1 AND password_hash = ?2)")
      .bind(input.id, input.newHash),
  ])
  return changed?.meta.changes === 1
}

export type StaffStatus = 'activa' | 'pendiente' | 'vencida' | 'desactivada'
export type StaffMember = AccountRow & { status: StaffStatus }

function statusOf(a: AccountRow, now: Date): StaffStatus {
  if (!a.active) return 'desactivada'
  if (!a.must_change_password) return 'activa'
  return isTempExpired(a, now) ? 'vencida' : 'pendiente'
}

/** Contraseña temporal sin cambiar y ya vencida: no sirve para entrar (CA5). */
export const isTempExpired = (a: Pick<AccountRow, 'must_change_password' | 'temp_expires_at'>, now: Date): boolean =>
  a.must_change_password && (a.temp_expires_at === null || a.temp_expires_at <= now.toISOString())

/** Personal, sin clientes, del más antiguo al más reciente. */
export async function listStaff(db: D1Database, now: Date): Promise<StaffMember[]> {
  const { results } = await db
    .prepare("SELECT id, email, name, role, active, must_change_password, temp_expires_at FROM users WHERE role IN ('admin', 'empleado') ORDER BY created_at, id")
    .all()
  return results.map((r) => {
    const account = AccountRow.parse(r)
    return { ...account, status: statusOf(account, now) }
  })
}

/** Quién actúa, con qué sesión y en qué petición. */
export type Actor = { id: string; tokenHash: string; requestId: string | null; now: Date }

export type NewStaff = { result: 'done'; id: string; expiresAt: string } | { result: 'email_taken' } | { result: 'conflict' }

/** Alta de personal con contraseña temporal (CA5). `conflict`: quien actúa dejó de poder hacerlo. */
export async function createStaff(db: D1Database, actor: Actor, input: { name: string; email: string; role: StaffRole; passwordHash: string }): Promise<NewStaff> {
  const [id, auditId, at] = [uuidv7(actor.now), uuidv7(actor.now), actor.now.toISOString()]
  const expiresAt = new Date(actor.now.getTime() + TEMP_MS).toISOString()
  const event = { id: auditId, actorId: actor.id, requestId: actor.requestId, action: 'staff.created', resourceId: id, before: null, after: { role: input.role }, result: 'hecho', now: actor.now } as const
  const [audited] = await db.batch([
    auditNewStaffStatement(db, event, { actorId: actor.id, tokenHash: actor.tokenHash, email: input.email }),
    db
      .prepare(
        `INSERT INTO users (id, email, name, role, password_hash, must_change_password, temp_expires_at, created_at, updated_at)
         SELECT ?, ?, ?, ?, ?, 1, ?, ?, ? WHERE EXISTS (SELECT 1 FROM audit_events WHERE id = ?)`,
      )
      .bind(id, input.email, input.name, input.role, input.passwordHash, expiresAt, at, at, auditId),
  ])
  if (audited?.meta.changes === 1) return { result: 'done', id, expiresAt }
  return { result: (await credentialByEmail(db, input.email)) === null ? 'conflict' : 'email_taken' }
}

export type StaffChange = { kind: 'role'; role: StaffRole } | { kind: 'active'; active: boolean } | { kind: 'temporary'; passwordHash: string }
export type StaffResult =
  | { result: 'done'; expiresAt: string | null }
  /** Ya tenía ese valor: no se audita ni se cierran sus sesiones. */
  | { result: 'same' }
  | { result: 'self' }
  /** Temporal para una cuenta desactivada. */
  | { result: 'inactive' }
  /** La cuenta, o quien actúa, cambió mientras tanto. */
  | { result: 'conflict' }

function describeChange(target: AccountRow, change: StaffChange): Pick<AuditEvent, 'before' | 'after'> & { action: AuditAction } {
  if (change.kind === 'role') return { action: 'staff.role_changed', before: { role: target.role }, after: { role: change.role } }
  if (change.kind === 'active') return { action: change.active ? 'staff.reactivated' : 'staff.deactivated', before: { active: target.active }, after: { active: change.active } }
  return { action: 'staff.temp_password_issued', before: null, after: null }
}

/**
 * Cambia una cuenta de personal en una transacción: anexa la auditoría, cierra sus sesiones y cambia la cuenta.
 * La condición va en la auditoría y lo demás depende de que se haya anexado: sin evento no hay cambio, y si la
 * auditoría falla no cambia nada (CA6, CA13). Como quien actúa es un admin activo, con su sesión abierta y distinto del afectado,
 * siempre queda al menos uno.
 */
export async function changeStaff(db: D1Database, actor: Actor, target: AccountRow, change: StaffChange): Promise<StaffResult> {
  const auditId = uuidv7(actor.now)
  const event = { id: auditId, actorId: actor.id, requestId: actor.requestId, resourceId: target.id, now: actor.now, ...describeChange(target, change) }
  if (target.id === actor.id) {
    await auditStatement(db, { ...event, result: 'rechazado' }).run()
    return { result: 'self' }
  }
  if ((change.kind === 'role' && change.role === target.role) || (change.kind === 'active' && change.active === target.active)) return { result: 'same' }
  if (change.kind === 'temporary' && !target.active) return { result: 'inactive' }

  const at = actor.now.toISOString()
  const expiresAt = change.kind === 'temporary' ? new Date(actor.now.getTime() + TEMP_MS).toISOString() : null
  const [audited] = await db.batch([
    auditStaffStatement(db, { ...event, result: 'hecho' }, { actorId: actor.id, tokenHash: actor.tokenHash, role: target.role, active: target.active }),
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)').bind(target.id, auditId),
    db.prepare("DELETE FROM account_links WHERE user_id = ? AND kind IN ('recuperar', 'google') AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)").bind(target.id, auditId),
    changeStatement(db, target.id, change, { at, expiresAt, auditId }),
  ])
  return audited?.meta.changes === 1 ? { result: 'done', expiresAt } : { result: 'conflict' }
}

function changeStatement(db: D1Database, id: string, change: StaffChange, { at, expiresAt, auditId }: { at: string; expiresAt: string | null; auditId: string }): D1PreparedStatement {
  if (change.kind === 'role') {
    return db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)').bind(change.role, at, id, auditId)
  }
  if (change.kind === 'active') {
    return db.prepare('UPDATE users SET active = ?, updated_at = ? WHERE id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)').bind(change.active ? 1 : 0, at, id, auditId)
  }
  return db
    .prepare(
      `UPDATE users SET password_hash = ?, must_change_password = 1, temp_expires_at = ?, updated_at = ?
       WHERE id = ? AND EXISTS (SELECT 1 FROM audit_events WHERE id = ?)`,
    )
    .bind(change.passwordHash, expiresAt, at, id, auditId)
}
