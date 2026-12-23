// Primer admin (spec 004, CA15): crea la cuenta en la base de este equipo y muestra su contraseña temporal una vez.
// Uso: pnpm admin:crear                                        → pregunta nombre y correo
//      node scripts/create-admin.ts --nombre "…" --correo "…"
import { resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { passwordHasher, tempPassword } from '../src/server/auth/password.ts'
import { uuidv7 } from '../src/shared/domain/id.ts'
import { StaffForm } from '../src/shared/schemas/auth.ts'
import { type Args, type Db, parseOptions, withLocalDb } from './local-db.ts'

const TEMP_HOURS = 72

export type Created = { ok: true; correo: string; temporal: string; expiresAt: string } | { ok: false; message: string }

export const parseArgs = (argv: string[]): Args => parseOptions(argv, ['nombre', 'correo'])

const ALREADY = 'Ya hay un admin: las demás cuentas se dan de alta en "Personal", desde la página.'

/**
 * Crea el primer admin. Si el único que hay nunca puso su contraseña (por ejemplo, la temporal venció), le da
 * otra. Las sentencias repiten la condición: si algo cambia mientras tanto, no se escribe nada.
 */
export async function createAdmin(db: Db, input: { nombre: string; correo: string }, now: Date): Promise<Created> {
  const parsed = StaffForm.safeParse({ ...input, rol: 'admin' })
  if (!parsed.success) return { ok: false, message: `Revisa ${parsed.error.issues.map((i) => String(i.path[0])).join(' y ')}: no se creó nada.` }
  const { nombre, correo } = parsed.data

  const admin = await db
    .prepare("SELECT id, email, active, must_change_password FROM users WHERE role = 'admin' ORDER BY must_change_password, active DESC LIMIT 1")
    .first<{ id: string; email: string; active: number; must_change_password: number }>()
  const temporal = tempPassword()
  const [at, expiresAt] = [now.toISOString(), new Date(now.getTime() + TEMP_HOURS * 3_600_000).toISOString()]
  const created: Created = { ok: true, correo, temporal, expiresAt }

  if (admin !== null) {
    if (admin.active !== 1 || admin.must_change_password !== 1) return { ok: false, message: ALREADY }
    if (admin.email !== correo) return { ok: false, message: 'Ya hay un admin que aún no pone su contraseña. Usa su correo para darle otra temporal.' }
    return (await reissue(db, admin.id, passwordHasher.hash(temporal), now, expiresAt)) ? created : { ok: false, message: ALREADY }
  }

  const id = uuidv7(now)
  const [inserted] = await db.batch([
    db
      .prepare(
        `INSERT INTO users (id, email, name, role, password_hash, must_change_password, temp_expires_at, created_at, updated_at)
         SELECT ?, ?, ?, 'admin', ?, 1, ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM users WHERE role = 'admin' OR email = ?)`,
      )
      .bind(id, correo, nombre, passwordHasher.hash(temporal), expiresAt, at, at, correo),
    db
      .prepare(
        `INSERT INTO audit_events (id, created_at, action, resource_type, resource_id, after_json, result)
         SELECT ?, ?, 'staff.created', 'user', id, '{"role":"admin"}', 'hecho' FROM users WHERE id = ?`,
      )
      .bind(uuidv7(now), at, id),
  ])
  return inserted?.meta.changes === 1 ? created : { ok: false, message: 'Ese correo ya tiene cuenta: usa otro.' }
}

async function reissue(db: Db, id: string, hash: string, now: Date, expiresAt: string): Promise<boolean> {
  const at = now.toISOString()
  const [audited] = await db.batch([
    db
      .prepare(
        `INSERT INTO audit_events (id, created_at, action, resource_type, resource_id, result)
         SELECT ?, ?, 'staff.temp_password_issued', 'user', id, 'hecho' FROM users WHERE id = ? AND must_change_password = 1`,
      )
      .bind(uuidv7(now), at, id),
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND EXISTS (SELECT 1 FROM users WHERE id = ? AND must_change_password = 1)').bind(id, id),
    db.prepare('UPDATE users SET password_hash = ?, temp_expires_at = ?, updated_at = ? WHERE id = ? AND must_change_password = 1').bind(hash, expiresAt, at, id),
  ])
  return audited?.meta.changes === 1
}

async function ask(values: Record<string, string>): Promise<{ nombre: string; correo: string }> {
  if (values.nombre !== undefined && values.correo !== undefined) return { nombre: values.nombre, correo: values.correo }
  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  try {
    return { nombre: values.nombre ?? (await terminal.question('Nombre: ')), correo: values.correo ?? (await terminal.question('Correo: ')) }
  } finally {
    terminal.close()
  }
}

async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv)
  if (!args.ok) {
    console.error(`admin:crear: ${args.message}`)
    return 1
  }
  const input = await ask(args.values)
  const res = await withLocalDb(args.values['persist-to'], (db) => createAdmin(db, input, new Date()))
  if (!res.ok) {
    console.error(`admin:crear: ${res.message}`)
    return 1
  }
  console.log(`\nAdmin listo: ${res.correo}\nContraseña temporal: ${res.temporal}\n\nSe muestra una sola vez y vence en ${TEMP_HOURS} horas. Al entrar pondrás la tuya.`)
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2))
}
