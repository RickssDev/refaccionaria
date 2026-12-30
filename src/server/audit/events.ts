// Auditoría de solo anexar (spec 004, CA13; P13, TM10). Las specs de dinero e inventario la reutilizan.

import { uuidv7 } from '../../shared/domain/id'

export type AuditAction = 'staff.created' | 'staff.role_changed' | 'staff.deactivated' | 'staff.reactivated' | 'staff.temp_password_issued' | 'staff.password_recovered'

export type AuditEvent = {
  /** Para que otras sentencias de la misma transacción dependan de que se haya anexado. */
  id?: string
  /** `null`: script de instalación. */
  actorId: string | null
  requestId: string | null
  action: AuditAction
  /** Cuenta afectada. */
  resourceId: string
  /** Solo rol o estado: nunca correo, nombre ni contraseña. */
  before: Record<string, string | boolean> | null
  after: Record<string, string | boolean> | null
  result: 'hecho' | 'rechazado'
  now: Date
}

/** Cambio de una pieza o moto nueva (spec 007, CA14). Dinero en centavos. */
export type PieceAction = 'product.created' | 'product.updated' | 'product.price_changed' | 'product.hidden' | 'product.shown' | 'moto.created'
export type Values = Record<string, string | number | boolean | null>
export type PieceEvent = { id: string; actorId: string; requestId: string | null; action: PieceAction; resourceId: string; before: Values | null; after: Values; now: Date }

const json = (value: Values | null) => (value === null ? null : JSON.stringify(value))

// En todas las sentencias con condición, quien actúa (`a`) sigue siendo un admin activo, con contraseña propia y con la sesión que
// envió la petición abierta (TM7).

/** Lo que debe seguir siendo cierto al escribir: quien actúa puede hacerlo y la cuenta es otra de personal, sin cambios. */
export type StaffCondition = { actorId: string; tokenHash: string; role: string; active: boolean }

/** Como `auditStatement`, pero solo anexa si la condición se cumple; si no, 0 filas. */
export function auditStaffStatement(db: D1Database, event: AuditEvent & { id: string }, only: StaffCondition): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, ?, ?, 'user', u.id, ?, ?, ? FROM users u
       WHERE u.id = ? AND u.id <> ? AND u.role = ? AND u.role <> 'cliente' AND u.active = ?
         AND EXISTS (
           SELECT 1 FROM users a JOIN sessions s ON s.user_id = a.id
           WHERE a.id = ? AND a.role = 'admin' AND a.active = 1 AND a.must_change_password = 0 AND s.token_hash = ? AND s.expires_at > ?)`,
    )
    .bind(
      ...[event.id, event.now.toISOString(), event.requestId, event.actorId, event.action, json(event.before), json(event.after), event.result],
      ...[event.resourceId, only.actorId, only.role, only.active ? 1 : 0, only.actorId, only.tokenHash, event.now.toISOString()],
    )
}

/** Alta de personal: solo anexa si quien actúa puede hacerlo y el correo sigue libre. */
export function auditNewStaffStatement(db: D1Database, event: AuditEvent & { id: string }, only: { actorId: string; tokenHash: string; email: string }): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, a.id, ?, 'user', ?, ?, ?, ? FROM users a JOIN sessions s ON s.user_id = a.id
       WHERE a.id = ? AND a.role = 'admin' AND a.active = 1 AND a.must_change_password = 0 AND s.token_hash = ? AND s.expires_at > ?
         AND NOT EXISTS (SELECT 1 FROM users WHERE email = ?)`,
    )
    .bind(
      ...[event.id, event.now.toISOString(), event.requestId, event.action, event.resourceId, json(event.before), json(event.after), event.result],
      ...[only.actorId, only.tokenHash, event.now.toISOString(), only.email],
    )
}

/** Cambio de una pieza: solo anexa si quien actúa puede hacerlo y la pieza sigue en la versión que vio (007 CA11, TM8). */
export function auditPieceStatement(db: D1Database, event: PieceEvent, only: { tokenHash: string; version: number }): D1PreparedStatement {
  const at = event.now.toISOString()
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, a.id, ?, 'product', p.id, ?, ?, 'hecho' FROM products p, users a JOIN sessions s ON s.user_id = a.id
       WHERE p.id = ? AND p.version = ?
         AND a.id = ? AND a.role = 'admin' AND a.active = 1 AND a.must_change_password = 0 AND s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(event.id, at, event.requestId, event.action, json(event.before), json(event.after), event.resourceId, only.version, event.actorId, only.tokenHash, at)
}

/** Pieza nueva: solo anexa si quien actúa puede hacerlo y su identificador y su dirección siguen libres (007 CA4, TM8). */
export function auditNewPieceStatement(db: D1Database, event: PieceEvent, only: { tokenHash: string; slug: string }): D1PreparedStatement {
  const at = event.now.toISOString()
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, a.id, ?, 'product', ?, NULL, ?, 'hecho' FROM users a JOIN sessions s ON s.user_id = a.id
       WHERE a.id = ? AND a.role = 'admin' AND a.active = 1 AND a.must_change_password = 0 AND s.token_hash = ? AND s.expires_at > ?
         AND NOT EXISTS (SELECT 1 FROM products WHERE id = ?) AND NOT EXISTS (SELECT 1 FROM products WHERE slug = ?)`,
    )
    .bind(event.id, at, event.requestId, event.action, event.resourceId, json(event.after), event.actorId, only.tokenHash, at, event.resourceId, only.slug)
}

/** Moto nueva: solo anexa si quien actúa puede hacerlo y esa marca todavía no tiene ese modelo (007 CA9). */
export function auditNewMotoStatement(db: D1Database, event: PieceEvent, only: { tokenHash: string; brandKey: string; modelKey: string }): D1PreparedStatement {
  const at = event.now.toISOString()
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, a.id, ?, 'moto', ?, NULL, ?, 'hecho' FROM users a JOIN sessions s ON s.user_id = a.id
       WHERE a.id = ? AND a.role = 'admin' AND a.active = 1 AND a.must_change_password = 0 AND s.token_hash = ? AND s.expires_at > ?
         AND NOT EXISTS (
           SELECT 1 FROM moto_models m JOIN moto_brands b ON b.id = m.brand_id WHERE REPLACE(b.slug, '-', '') = ? AND REPLACE(m.slug, '-', '') = ?)`,
    )
    .bind(event.id, at, event.requestId, event.action, event.resourceId, json(event.after), event.actorId, only.tokenHash, at, only.brandKey, only.modelKey)
}

/** Recuperación de una cuenta de personal (005 CA15): solo anexa si el enlace sigue vigente y la cuenta activa. */
export function auditRecoveryStatement(db: D1Database, event: Pick<AuditEvent, 'requestId' | 'now'> & { id: string }, tokenHash: string): D1PreparedStatement {
  const at = event.now.toISOString()
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, u.id, 'staff.password_recovered', 'user', u.id, NULL, NULL, 'hecho'
       FROM account_links l JOIN users u ON u.id = l.user_id
       WHERE l.token_hash = ? AND l.kind = 'recuperar' AND l.expires_at > ? AND u.active = 1 AND u.role <> 'cliente'`,
    )
    .bind(event.id, at, event.requestId, tokenHash, at)
}

/** Sentencia que anexa el evento, para ir en la misma transacción que el cambio. */
export function auditStatement(db: D1Database, event: AuditEvent): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       VALUES (?, ?, ?, ?, ?, 'user', ?, ?, ?, ?)`,
    )
    .bind(event.id ?? uuidv7(event.now), event.now.toISOString(), event.requestId, event.actorId, event.action, event.resourceId, json(event.before), json(event.after), event.result)
}
