import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { ROLE_HOME } from '../../shared/auth/permissions'
import { OwnPasswordForm, PasswordForm } from '../../shared/schemas/auth'
import { normalizeTempPassword } from '../auth/password'
import { isCommonPassword } from '../auth/password-policy'
import { type Session, createSession, readSession, sessionToken, setSessionCookie } from '../auth/session'
import { releaseAttempt, takeAttempt } from '../auth/throttle'
import { changePassword, credentialById, isTempExpired, listStaff } from '../auth/users'
import type { AppEnv } from '../env'
import { type PrivateHandler, afterSaving, readForm } from '../middleware/access'
import type { Errores } from '../pages/acceso/campos'
import { ContrasenaPage } from '../pages/acceso/contrasena'
import { tooLargePage } from '../pages/acceso/no-disponible'
import { CuentaPage, type EstadoClave } from '../pages/panel/cuenta'
import { InicioAdminPage } from '../pages/panel/inicio-admin'
import { InicioEmpleadoPage } from '../pages/panel/inicio-empleado'
import { COMMON_PASSWORD_ERROR, blocked, fieldErrors } from './auth'

// Cuenta, inicios y contraseña (spec 004, CA3, CA4, CA7).

/** Sesión que dejó el control de acceso. Sin ella la ruta se registró mal: error, nunca acceso. */
export function requireSession(c: Context<AppEnv>): Session {
  const session = c.get('session')
  if (session === undefined) throw new Error('ruta privada sin control de acceso')
  return session
}

/** ¿Sigue abierta la sesión que envió la petición? Pudo cerrarse después del control de acceso (TM7). */
export async function isSessionOpen(c: Context<AppEnv>): Promise<boolean> {
  const token = sessionToken(c)
  return token !== null && (await readSession(c.env.DB, token, c.get('now')())) !== null
}

/** Aviso de un solo uso: la dirección se puede escribir a mano, así que no lo decide ella. */
const NOTICE_COOKIE = '__Host-aviso'
const setNotice = (c: Context<AppEnv>, value: string, maxAge: number) => setCookie(c, NOTICE_COOKIE, value, { path: '/', httpOnly: true, secure: true, sameSite: 'Lax', maxAge })

function claveCambiada(c: Context<AppEnv>): EstadoClave {
  if (getCookie(c, NOTICE_COOKIE) !== 'contrasena') return {}
  setNotice(c, '', 0)
  return { cambiada: true }
}

const showAccount = (c: Context<AppEnv>, clave: EstadoClave, status: 200 | 422 | 429 = 200) =>
  c.html(<CuentaPage env={c.env} url={c.req.url} account={requireSession(c).account} clave={clave} />, status)

const showStaffHome = (c: Context<AppEnv>, clave: EstadoClave, status: 200 | 422 | 429 = 200) =>
  c.html(<InicioEmpleadoPage env={c.env} url={c.req.url} session={requireSession(c)} now={c.get('now')()} clave={clave} />, status)

async function showAdminHome(c: Context<AppEnv>, clave: EstadoClave, status: 200 | 422 | 429 = 200) {
  const now = c.get('now')()
  const staff = await listStaff(c.env.DB, now)
  return c.html(<InicioAdminPage env={c.env} url={c.req.url} session={requireSession(c)} now={now} clave={clave} staff={staff} />, status)
}

const HOMES = { cliente: showAccount, empleado: showStaffHome, admin: showAdminHome }

/** Contraseña propia tras entrar con la temporal: cierra todas las sesiones y abre una nueva (CA5). */
async function setOwnPassword(c: Context<AppEnv>, form: Record<string, string>) {
  const { account, tokenHash } = requireSession(c)
  const page = (nueva: Errores[string]) => c.html(<ContrasenaPage env={c.env} url={c.req.url} account={account} errores={{ nueva }} />, 422)
  const parsed = OwnPasswordForm.safeParse({ nueva: form.nueva ?? '' })
  if (!parsed.success) return page(fieldErrors(parsed.error).nueva)
  const { nueva } = parsed.data
  if (isCommonPassword(nueva)) return page(COMMON_PASSWORD_ERROR)

  const now = c.get('now')()
  if (isTempExpired(account, now)) return page('Tu contraseña temporal ya venció. Pide otra al admin.')
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'password_user', value: account.id }], now)
  if (!attempt.admitted) return c.html(<ContrasenaPage env={c.env} url={c.req.url} account={account} espera={blocked(c, attempt)} />, 429)

  const current = (await credentialById(c.env.DB, account.id))?.password_hash ?? null
  const passwords = c.get('passwords')
  if (passwords.verify(normalizeTempPassword(nueva) ?? nueva, current).ok) return page('Esa es la contraseña temporal. Escribe una tuya.')

  const newHash = passwords.hash(nueva)
  const changed = current !== null && (await changePassword(c.env.DB, { id: account.id, tokenHash, verifiedHash: current, newHash, temporary: true }, now))
  if (!changed) return c.redirect('/login', 303)
  c.get('log').info('auth.password_changed', { account_id: account.id })
  const session = await createSession(c.env.DB, { id: account.id, role: account.role, passwordHash: newHash }, now)
  if (session === null) return c.redirect('/login', 303)
  setSessionCookie(c, session.token, session.maxAge)
  await afterSaving(c, () => releaseAttempt(c.env.DB, attempt, now))
  return c.redirect(ROLE_HOME[account.role], 303)
}

/** Cambio con la contraseña actual: cierra las demás sesiones y conserva esta (CA7). */
async function replacePassword(c: Context<AppEnv>, form: Record<string, string>) {
  const { account, tokenHash } = requireSession(c)
  const show = HOMES[account.role]
  const parsed = PasswordForm.safeParse({ actual: form.actual ?? '', nueva: form.nueva ?? '' })
  const errores = parsed.success ? {} : fieldErrors(parsed.error)
  if (!('nueva' in errores) && isCommonPassword(form.nueva ?? '')) errores.nueva = COMMON_PASSWORD_ERROR
  if (!parsed.success || Object.keys(errores).length > 0) return show(c, { errores }, 422)

  const now = c.get('now')()
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'password_user', value: account.id }], now)
  if (!attempt.admitted) return show(c, { espera: blocked(c, attempt) }, 429)

  const current = (await credentialById(c.env.DB, account.id))?.password_hash ?? null
  const passwords = c.get('passwords')
  if (current === null || !passwords.verify(parsed.data.actual, current).ok) return show(c, { errores: { actual: 'No es tu contraseña actual. No cambió nada.' } }, 422)
  const input = { id: account.id, tokenHash, verifiedHash: current, newHash: passwords.hash(parsed.data.nueva), temporary: false }
  if (!(await changePassword(c.env.DB, input, now))) {
    if (!(await isSessionOpen(c))) return c.redirect('/login', 303)
    return show(c, { errores: { actual: 'Tu contraseña cambió mientras tanto. No se guardó esta.' } }, 422)
  }
  c.get('log').info('auth.password_changed', { account_id: account.id })
  await afterSaving(c, () => releaseAttempt(c.env.DB, attempt, now))
  setNotice(c, 'contrasena', 60)
  return c.redirect(ROLE_HOME[account.role], 303)
}

export const accountHandlers: Record<string, PrivateHandler> = {
  'GET /cuenta': (c) => showAccount(c, claveCambiada(c)),
  'GET /empleado': (c) => showStaffHome(c, claveCambiada(c)),
  'GET /admin': (c) => showAdminHome(c, claveCambiada(c)),
  'GET /contrasena': (c) => {
    const { account } = requireSession(c)
    if (!account.must_change_password) return c.redirect(ROLE_HOME[account.role], 302)
    return c.html(<ContrasenaPage env={c.env} url={c.req.url} account={account} />)
  },
  'POST /contrasena': async (c) => {
    const form = await readForm(c)
    if (form === null) return tooLargePage(c)
    return requireSession(c).account.must_change_password ? setOwnPassword(c, form) : replacePassword(c, form)
  },
}
