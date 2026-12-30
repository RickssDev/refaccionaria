import type { Context } from 'hono'
import { AccountId, type CredentialRow, StaffForm, StaffRoleForm, StaffStateForm } from '../../shared/schemas/auth'
import { tempPassword } from '../auth/password'
import { type Actor, type StaffChange, type StaffResult, changeStaff, createStaff, credentialById, listStaff } from '../auth/users'
import type { AppEnv } from '../env'
import { sendMail } from '../mail/send'
import { correoAviso } from '../mail/templates'
import { type PrivateHandler, readForm } from '../middleware/access'
import type { Errores } from '../pages/acceso/campos'
import { tooLargePage } from '../pages/acceso/no-disponible'
import { notFoundPage } from '../pages/no-encontrado'
import { AltaPage } from '../pages/panel/alta'
import { PersonalPage, type PersonalProps } from '../pages/panel/personal'
import { esConfirmacion } from '../pages/panel/personal-acciones'
import { TemporalPage } from '../pages/panel/temporal'
import { isSessionOpen, requireSession } from './account'
import { fieldErrors } from './auth'

// "Personal" (spec 004, CA5, CA6, CA13): solo un admin llega aquí (`personal:administrar`).

const actorOf = (c: Context<AppEnv>): Actor => ({ id: requireSession(c).account.id, tokenHash: requireSession(c).tokenHash, requestId: c.get('requestId'), now: c.get('now')() })

type Aviso = NonNullable<PersonalProps['aviso']>

async function showStaff(c: Context<AppEnv>, extra: { aviso?: Aviso; abrir?: string } = {}, status: 200 | 409 | 422 = 200) {
  const staff = await listStaff(c.env.DB, c.get('now')())
  const confirmar = c.req.query('confirmar')
  return c.html(
    <PersonalPage
      env={c.env}
      url={c.req.url}
      account={requireSession(c).account}
      staff={staff}
      abrir={extra.abrir ?? c.req.query('abrir')}
      confirmar={status === 200 && esConfirmacion(confirmar) ? confirmar : undefined}
      aviso={extra.aviso ?? savedNotice(c, staff)}
    />,
    status,
  )
}

/** Aviso tras una operación. Solo dice lo que la cuenta muestra ahora: la dirección se puede escribir a mano. */
function savedNotice(c: Context<AppEnv>, staff: PersonalProps['staff']): Aviso | null {
  const m = staff.find((s) => s.id === c.req.query('de'))
  if (m === undefined) return null
  switch (c.req.query('aviso')) {
    case 'rol':
      return { tono: 'bien', titulo: `${m.name} ahora es ${m.role}.`, texto: 'Tendrá que entrar otra vez.' }
    case 'estado':
      if (!m.active) return { tono: 'bien', titulo: `Desactivaste la cuenta de ${m.name}.`, texto: 'Ya no puede entrar.' }
      if (m.status === 'vencida') return { tono: 'ojo', titulo: `Reactivaste la cuenta de ${m.name}.`, texto: 'Su contraseña temporal ya venció: genera otra para que pueda entrar.' }
      return { tono: 'bien', titulo: `Reactivaste la cuenta de ${m.name}.`, texto: 'Ya puede volver a entrar.' }
    case 'igual':
      return { tono: undefined, titulo: 'No cambió nada.', texto: `La cuenta de ${m.name} ya estaba así.` }
    default:
      return null
  }
}

const REJECTIONS: Record<'self' | 'inactive' | 'conflict', Aviso> = {
  self: { tono: 'mal', titulo: 'No puedes hacer eso con tu propia cuenta.', texto: 'Pídelo a otro admin.' },
  inactive: { tono: 'mal', titulo: 'Esa cuenta está desactivada.', texto: 'Reactívala primero y después genera su contraseña.' },
  conflict: { tono: 'mal', titulo: 'La cuenta cambió mientras tanto.', texto: 'No se guardó nada. Revisa cómo quedó y vuelve a intentar.' },
}

/** Cuenta de personal de la ruta; un cliente o un identificador que no existe dan `null` (404, TM5). */
async function targetOf(c: Context<AppEnv>): Promise<CredentialRow | null> {
  const id = AccountId.safeParse(c.req.param('id'))
  const target = id.success ? await credentialById(c.env.DB, id.data) : null
  return target === null || target.role === 'cliente' ? null : target
}

const INVALID: Aviso = { tono: 'mal', titulo: 'No entendimos la operación.', texto: 'No cambió nada. Vuelve a elegirla en la lista.' }

/** Operación sobre una cuenta: la valida, la aplica y vuelve a la lista con su aviso. */
async function change(c: Context<AppEnv>, aviso: 'rol' | 'estado', parse: (form: Record<string, string>) => StaffChange | null) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const target = await targetOf(c)
  if (target === null) return notFoundPage(c)
  const requested = parse(form)
  if (requested === null) return showStaff(c, { aviso: INVALID, abrir: target.id }, 422)
  const { result } = await changeStaff(c.env.DB, actorOf(c), target, requested)
  if (result === 'done' || result === 'same') return c.redirect(`/admin/personal?aviso=${result === 'done' ? aviso : 'igual'}&de=${target.id}`, 303)
  return rejected(c, result, target.id)
}

async function rejected(c: Context<AppEnv>, result: Exclude<StaffResult['result'], 'done' | 'same'>, id: string) {
  // Si el conflicto es que su sesión se cerró mientras tanto, ya no ve la lista: a entrar otra vez (TM7).
  if (result === 'conflict' && !(await isSessionOpen(c))) return c.redirect('/login', 303)
  return showStaff(c, { aviso: REJECTIONS[result], abrir: id }, 409)
}

async function newTemporary(c: Context<AppEnv>) {
  const target = await targetOf(c)
  if (target === null) return notFoundPage(c)
  const temporal = tempPassword()
  const outcome = await changeStaff(c.env.DB, actorOf(c), target, { kind: 'temporary', passwordHash: c.get('passwords').hash(temporal) })
  if (outcome.result === 'done' && outcome.expiresAt !== null) {
    // Su dueño se entera aunque no la haya pedido (005 CA10).
    c.get('defer')(sendMail(c, target.id, correoAviso({ to: target.email, name: target.name, cambio: 'temporal', at: c.get('now')() })))
    return entregar(c, 'Contraseña nueva', target, temporal, outcome.expiresAt)
  }
  return rejected(c, outcome.result === 'done' || outcome.result === 'same' ? 'conflict' : outcome.result, target.id)
}

const entregar = (c: Context<AppEnv>, titulo: 'Cuenta creada' | 'Contraseña nueva', persona: { name: string; email: string }, temporal: string, expiresAt: string) =>
  c.html(<TemporalPage env={c.env} url={c.req.url} account={requireSession(c).account} titulo={titulo} persona={persona} temporal={temporal} expiresAt={expiresAt} />)

async function create(c: Context<AppEnv>) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const page = (status: 409 | 422, errores: Errores) =>
    c.html(<AltaPage env={c.env} url={c.req.url} account={requireSession(c).account} nombre={form.nombre} correo={form.correo} rol={form.rol} errores={errores} />, status)
  const parsed = StaffForm.safeParse({ nombre: form.nombre ?? '', correo: form.correo ?? '', rol: form.rol ?? '' })
  if (!parsed.success) return page(422, fieldErrors(parsed.error))
  const { nombre, correo, rol } = parsed.data
  const temporal = tempPassword()
  const created = await createStaff(c.env.DB, actorOf(c), { name: nombre, email: correo, role: rol, passwordHash: c.get('passwords').hash(temporal) })
  if (created.result === 'conflict') return c.redirect('/login', 303)
  if (created.result === 'email_taken') return page(409, { correo: 'Ese correo ya tiene cuenta. No cambió nada: usa otro.' })
  return entregar(c, 'Cuenta creada', { name: nombre, email: correo }, temporal, created.expiresAt)
}

export const staffHandlers: Record<string, PrivateHandler> = {
  'GET /admin/personal': (c) => showStaff(c),
  'GET /admin/personal/alta': (c) => c.html(<AltaPage env={c.env} url={c.req.url} account={requireSession(c).account} />),
  'POST /admin/personal/alta': create,
  'POST /admin/personal/:id/temporal': newTemporary,
  'POST /admin/personal/:id/rol': (c) =>
    change(c, 'rol', (form) => {
      const parsed = StaffRoleForm.safeParse(form)
      return parsed.success ? { kind: 'role', role: parsed.data.rol } : null
    }),
  'POST /admin/personal/:id/estado': (c) =>
    change(c, 'estado', (form) => {
      const parsed = StaffStateForm.safeParse(form)
      return parsed.success ? { kind: 'active', active: parsed.data.activa } : null
    }),
}
