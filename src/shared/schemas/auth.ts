import { z } from 'zod'

// Contrato de cuentas y acceso (spec 004, P19). Solo importa `zod`: también lo usan los scripts de Node.

export const Role = z.enum(['admin', 'empleado', 'cliente'])
export type Role = z.infer<typeof Role>

/** Rol que puede dar un admin; `cliente` solo nace del registro (TM3). */
export const StaffRole = z.enum(['admin', 'empleado'])
export type StaffRole = z.infer<typeof StaffRole>

/** Correo como se guarda y se busca: sin espacios a los lados y en minúsculas. */
export const Email = z
  .string()
  .transform((v) => v.trim().toLowerCase())
  .pipe(z.email().max(254))

export const PersonName = z
  .string()
  .transform((v) => v.trim())
  .pipe(z.string().min(1).max(120))

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128
const characters = (v: string) => [...v].length

/** Contraseña nueva: NFKC y de 8 a 128 caracteres. Los espacios cuentan. Las comunes las rechaza el servidor. */
export const NewPassword = z
  .string()
  .transform((v) => v.normalize('NFKC'))
  .refine((v) => characters(v) >= PASSWORD_MIN, { params: { reason: 'short' } })
  .refine((v) => characters(v) <= PASSWORD_MAX, { params: { reason: 'long' } })

/** Contraseña escrita para comprobarla: NFKC como la nueva, sin reglas y con tope para no calcular el hash de textos enormes (TM12). */
export const TypedPassword = z
  .string()
  .transform((v) => v.normalize('NFKC'))
  .refine((v) => v.length > 0 && characters(v) <= PASSWORD_MAX)

/** Formularios. Los campos que no están aquí se descartan (TM3, TM5). */
export const LoginForm = z.object({ correo: Email, clave: TypedPassword })
export const SignupForm = z.object({ nombre: PersonName, correo: Email, clave: NewPassword })
export const PasswordForm = z.object({ actual: TypedPassword, nueva: NewPassword })
export const OwnPasswordForm = z.object({ nueva: NewPassword })
export const StaffForm = z.object({ nombre: PersonName, correo: Email, rol: StaffRole })
export const StaffRoleForm = z.object({ rol: StaffRole })
export const StaffStateForm = z.object({ activa: z.enum(['0', '1']).transform((v) => v === '1') })
export const AccountId = z.uuid()

const Flag = z.union([z.literal(0), z.literal(1)]).transform((v) => v === 1)

/** Fila de `users`, sin la contraseña. */
export const AccountRow = z.object({
  id: z.string().min(1),
  email: z.string().min(1),
  name: z.string().min(1),
  role: Role,
  active: Flag,
  must_change_password: Flag,
  temp_expires_at: z.string().nullable(),
})
export type AccountRow = z.output<typeof AccountRow>

/** Fila de `users` para comprobar la contraseña; nunca sale del servidor. */
export const CredentialRow = AccountRow.extend({ password_hash: z.string().nullable() })
export type CredentialRow = z.output<typeof CredentialRow>
