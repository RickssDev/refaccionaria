// Auditoría de solo anexar (spec 004, CA13; P13, TM10). Las specs de dinero e inventario la reutilizan.

import { uuidv7 } from '../../shared/domain/id'

export type AuditAction = 'staff.created' | 'staff.role_changed' | 'staff.deactivated' | 'staff.reactivated' | 'staff.temp_password_issued'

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

const json = (value: AuditEvent['before']) => (value === null ? null : JSON.stringify(value))

/** Lo que debe seguir siendo cierto al escribir: quien actúa es un admin activo y la cuenta, otra de personal sin cambios. */
export type StaffCondition = { actorId: string; role: string; active: boolean }

/** Como `auditStatement`, pero solo anexa si la condición se cumple; si no, 0 filas. */
export function auditStaffStatement(db: D1Database, event: AuditEvent & { id: string }, only: StaffCondition): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, ?, ?, 'user', u.id, ?, ?, ? FROM users u
       WHERE u.id = ? AND u.id <> ? AND u.role = ? AND u.role <> 'cliente' AND u.active = ?
         AND EXISTS (SELECT 1 FROM users a WHERE a.id = ? AND a.role = 'admin' AND a.active = 1)`,
    )
    .bind(
      ...[event.id, event.now.toISOString(), event.requestId, event.actorId, event.action, json(event.before), json(event.after), event.result],
      ...[event.resourceId, only.actorId, only.role, only.active ? 1 : 0, only.actorId],
    )
}

/** Alta de personal: solo anexa si quien actúa es un admin activo y el correo sigue libre. */
export function auditNewStaffStatement(db: D1Database, event: AuditEvent & { id: string }, only: { actorId: string; email: string }): D1PreparedStatement {
  return db
    .prepare(
      `INSERT INTO audit_events (id, created_at, request_id, actor_id, action, resource_type, resource_id, before_json, after_json, result)
       SELECT ?, ?, ?, a.id, ?, 'user', ?, ?, ?, ? FROM users a
       WHERE a.id = ? AND a.role = 'admin' AND a.active = 1 AND NOT EXISTS (SELECT 1 FROM users WHERE email = ?)`,
    )
    .bind(event.id, event.now.toISOString(), event.requestId, event.action, event.resourceId, json(event.before), json(event.after), event.result, only.actorId, only.email)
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
