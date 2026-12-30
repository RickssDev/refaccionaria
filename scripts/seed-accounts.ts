// Cuentas de prueba con contraseña conocida (spec 004, CA15), solo en la base de este equipo.
// Uso: pnpm cuentas:prueba   → repetible: las deja como nuevas y borra los intentos anotados
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { passwordHasher } from '../src/server/auth/password.ts'
import { AccountRow } from '../src/shared/schemas/auth.ts'
import { type Args, type Db, parseOptions, withLocalDb } from './local-db.ts'

/** Contraseña de las cuentas activas, y la temporal de las que aún no ponen la suya. */
export const PASSWORD = 'moto de prueba'
export const TEMPORARY = 'TEMP-PRBA-2345'

type Seed = { id: string; name: string; email: string; role: 'admin' | 'empleado' | 'cliente'; active: boolean; tempHours: number | null; state: string; confirmed: boolean; googleSub: string | null }
const seed = (n: number, name: string, email: string, role: Seed['role'], state: string, extra: Partial<Seed> = {}): Seed => ({
  id: `019b4000-0001-7000-8000-${String(n).padStart(12, '0')}`,
  name,
  email,
  role,
  active: true,
  tempHours: null,
  confirmed: false,
  googleSub: null,
  state,
  ...extra,
})

export const ACCOUNTS: Seed[] = [
  seed(1, 'Marisol Vega', 'marisol.vega@ejemplo.test', 'admin', 'activa'),
  seed(2, 'Luis Ortega', 'luis.ortega@ejemplo.test', 'empleado', 'activa'),
  seed(3, 'Daniela Ruiz', 'daniela.ruiz@ejemplo.test', 'empleado', 'con temporal', { tempHours: 72 }),
  seed(4, 'Óscar Peña', 'oscar.pena@ejemplo.test', 'empleado', 'desactivada', { active: false }),
  seed(5, 'Rosa Mena', 'rosa.mena@ejemplo.test', 'empleado', 'con temporal vencida', { tempHours: -1 }),
  seed(6, 'Jorge Medina', 'jorge.medina@ejemplo.test', 'cliente', 'activa, sin confirmar su correo'),
  // Spec 005: cómo entra cada cliente. El de Google no tiene contraseña.
  seed(7, 'Sofía Luna', 'sofia.luna@ejemplo.test', 'cliente', 'activa, con el correo confirmado', { confirmed: true }),
  seed(8, 'Iván Soto', 'ivan.soto@ejemplo.test', 'cliente', 'activa, solo con Google', { confirmed: true, googleSub: 'cuenta-de-prueba-8' }),
]

export const parseArgs = (argv: string[]): Args => parseOptions(argv, [])

/** Crea las cuentas o las devuelve a su estado inicial. No toca ninguna otra. */
export async function seedAccounts(db: Db, now: Date): Promise<void> {
  const at = now.toISOString()
  const [hash, tempHash] = [passwordHasher.hash(PASSWORD), passwordHasher.hash(TEMPORARY)]
  const statements = ACCOUNTS.flatMap((a, i) => {
    const temp = a.tempHours === null ? null : new Date(now.getTime() + a.tempHours * 3_600_000).toISOString()
    const row = AccountRow.parse({ ...a, active: a.active ? 1 : 0, must_change_password: temp === null ? 0 : 1, temp_expires_at: temp })
    const password = a.googleSub !== null ? null : temp === null ? hash : tempHash
    return [
      db.prepare('DELETE FROM account_links WHERE user_id = ?').bind(row.id),
      db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.id),
      db
        .prepare(
          `INSERT INTO users (id, email, name, role, active, password_hash, must_change_password, temp_expires_at, email_verified_at, google_sub, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT (id) DO UPDATE SET email = excluded.email, name = excluded.name, role = excluded.role, active = excluded.active,
             password_hash = excluded.password_hash, must_change_password = excluded.must_change_password,
             temp_expires_at = excluded.temp_expires_at, email_verified_at = excluded.email_verified_at, google_sub = excluded.google_sub, updated_at = excluded.updated_at`,
        )
        .bind(row.id, row.email, row.name, row.role, row.active ? 1 : 0, password, temp === null ? 0 : 1, temp, a.confirmed ? at : null, a.googleSub, `2026-01-0${i + 1}T00:00:00.000Z`, at),
    ]
  })
  await db.batch([...statements, db.prepare('DELETE FROM auth_attempts'), db.prepare('DELETE FROM auth_blocks')])
}

async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv)
  if (!args.ok) {
    console.error(`cuentas:prueba: ${args.message}`)
    return 1
  }
  await withLocalDb(args.values['persist-to'], (db) => seedAccounts(db, new Date()))
  console.log(`Cuentas de prueba listas, solo en este equipo. Contraseña: "${PASSWORD}"; temporal: ${TEMPORARY}\n`)
  for (const a of ACCOUNTS) console.log(`  ${a.role.padEnd(9)} ${a.email.padEnd(28)} ${a.state}`)
  return 0
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2))
}
