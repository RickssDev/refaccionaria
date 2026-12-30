import type { Context } from 'hono'
import { ROLE_HOME } from '../../shared/auth/permissions'
import { OwnPasswordForm, PasswordForm } from '../../shared/schemas/auth'
import { clearLinkCookie, confirmEmail, linkToken, readLink } from '../auth/links'
import { setNotice, takeNotice } from '../auth/notice'
import { normalizeTempPassword } from '../auth/password'
import { isCommonPassword } from '../auth/password-policy'
import { type Session, createSession, readSession, sessionToken, setSessionCookie } from '../auth/session'
import { releaseAttempt, takeAttempt } from '../auth/throttle'
import { type Actor, accessOf, changePassword, credentialById, isTempExpired, listStaff } from '../auth/users'
import type { AppEnv } from '../env'
import { sendMail } from '../mail/send'
import { correoAviso } from '../mail/templates'
import { type PrivateHandler, afterSaving, readForm } from '../middleware/access'
import type { Errores } from '../pages/acceso/campos'
import { ConfirmarCorreoPage } from '../pages/acceso/confirmar-correo'
import { ContrasenaPage } from '../pages/acceso/contrasena'
import { ConfirmacionNoSirvePage } from '../pages/acceso/enlace-no-sirve'
import { tooLargePage } from '../pages/acceso/no-disponible'
import { CuentaPage, type AvisoCorreo, type EstadoClave } from '../pages/panel/cuenta'
import { InicioAdminPage } from '../pages/panel/inicio-admin'
import { InicioEmpleadoPage } from '../pages/panel/inicio-empleado'
import { COMMON_PASSWORD_ERROR, blocked, fieldErrors, otherAccountPage, sendConfirmation } from './auth'
import { sendRecoveryLink } from './recover'

// Cuenta, inicios y contraseña (spec 004, CA3, CA4, CA7).

/** Sesión que dejó el control de acceso. Sin ella la ruta se registró mal: error, nunca acceso. */
export function requireSession(c: Context<AppEnv>): Session {
  const session = c.get('session')
  if (session === undefined) throw new Error('ruta privada sin control de acceso')
  return session
}

/** Quién actúa y con qué petición, para guardar y auditar. */
export const actorOf = (c: Context<AppEnv>): Actor => ({ id: requireSession(c).account.id, tokenHash: requireSession(c).tokenHash, requestId: c.get('requestId'), now: c.get('now')() })

/** ¿Sigue abierta la sesión que envió la petición? Pudo cerrarse después del control de acceso (TM7). */
export async function isSessionOpen(c: Context<AppEnv>): Promise<boolean> {
  const token = sessionToken(c)
  return token !== null && (await readSession(c.env.DB, token, c.get('now')())) !== null
}

const claveCambiada = (c: Context<AppEnv>): EstadoClave => (takeNotice(c, ['contrasena']) === null ? {} : { cambiada: true })

async function showAccount(c: Context<AppEnv>, clave: EstadoClave, status: 200 | 422 | 429 = 200, correo: AvisoCorreo = null) {
  const { account } = requireSession(c)
  const acceso = await accessOf(c.env.DB, account.id)
  return c.html(<CuentaPage env={c.env} url={c.req.url} account={account} clave={clave} acceso={acceso} correo={correo} />, status)
}

const showStaffHome = (c: Context<AppEnv>, clave: EstadoClave, status: 200 | 422 | 429 = 200) =>
  c.html(<InicioEmpleadoPage env={c.env} url={c.req.url} session={requireSession(c)} now={c.get('now')()} clave={clave} />, status)

async function showAdminHome(c: Context<AppEnv>, clave: EstadoClave, status: 200 | 422 | 429 = 200) {
  const now = c.get('now')()
  const staff = await listStaff(c.env.DB, now)
  return c.html(<InicioAdminPage env={c.env} url={c.req.url} session={requireSession(c)} now={now} clave={clave} staff={staff} />, status)
}

const HOMES = { cliente: showAccount, empleado: showStaffHome, admin: showAdminHome }

/** Avisa al dueño que su contraseña cambió, después de responder (005 CA10). */
const notifyChange = (c: Context<AppEnv>, { id, name, email }: Session['account'], now: Date) => c.get('defer')(sendMail(c, id, correoAviso({ to: email, name, cambio: 'clave', at: now })))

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
  notifyChange(c, account, now)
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
  // Cada cambio manda un aviso: sin tope, llenaría un buzón o gastaría los correos del día (005 TM11).
  const change = await takeAttempt(c.env.DB, [{ scope: 'confirm_user', value: `clave:${account.id}` }], now)
  if (!change.admitted) {
    await afterSaving(c, () => releaseAttempt(c.env.DB, attempt, now))
    return show(c, { espera: blocked(c, change) }, 429)
  }
  const input = { id: account.id, tokenHash, verifiedHash: current, newHash: passwords.hash(parsed.data.nueva), temporary: false }
  if (!(await changePassword(c.env.DB, input, now))) {
    await afterSaving(c, () => releaseAttempt(c.env.DB, change, now))
    if (!(await isSessionOpen(c))) return c.redirect('/login', 303)
    return show(c, { errores: { actual: 'Tu contraseña cambió mientras tanto. No se guardó esta.' } }, 422)
  }
  c.get('log').info('auth.password_changed', { account_id: account.id })
  notifyChange(c, account, now)
  await afterSaving(c, () => releaseAttempt(c.env.DB, attempt, now))
  setNotice(c, 'contrasena')
  return c.redirect(ROLE_HOME[account.role], 303)
}

async function invalidConfirmation(c: Context<AppEnv>) {
  const { account } = requireSession(c)
  const { confirmado } = await accessOf(c.env.DB, account.id)
  clearLinkCookie(c, 'confirmar')
  return c.html(<ConfirmacionNoSirvePage env={c.env} url={c.req.url} account={account} confirmado={confirmado} />, 410)
}

async function showConfirm(c: Context<AppEnv>) {
  const { account } = requireSession(c)
  const link = await readLink(c.env.DB, 'confirmar', linkToken(c, 'confirmar'), c.get('now')())
  if (link === null) return invalidConfirmation(c)
  return link.user_id === account.id ? c.html(<ConfirmarCorreoPage env={c.env} url={c.req.url} account={account} />) : otherAccountPage(c)
}

/** Confirma el correo de la cuenta que tiene la sesión abierta, y de ninguna otra (005 CA8, CA13). */
async function confirm(c: Context<AppEnv>) {
  const { account, tokenHash } = requireSession(c)
  const now = c.get('now')()
  const failed = (reason: 'invalid_link' | 'other_account') => c.get('log').info('auth.email_confirmed', { result: 'failed', reason, account_id: account.id })
  const link = await readLink(c.env.DB, 'confirmar', linkToken(c, 'confirmar'), now)
  if (link !== null && link.user_id !== account.id) {
    failed('other_account')
    return otherAccountPage(c)
  }
  if (link === null || !(await confirmEmail(c.env.DB, { userId: account.id, sessionHash: tokenHash, linkHash: link.tokenHash }, now))) {
    failed('invalid_link')
    return invalidConfirmation(c)
  }
  c.get('log').info('auth.email_confirmed', { result: 'ok', account_id: account.id })
  clearLinkCookie(c, 'confirmar')
  setNotice(c, 'confirmado')
  return c.redirect(ROLE_HOME.cliente, 303)
}

/** "Enviar otra vez" (005 CA7). Solo dice que se envió si salió; si no, dice que falló (CA11). */
async function resendConfirmation(c: Context<AppEnv>) {
  const { account } = requireSession(c)
  if ((await accessOf(c.env.DB, account.id)).confirmado) return c.redirect(ROLE_HOME.cliente, 303)
  const now = c.get('now')()
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'confirm_user', value: account.id }], now)
  if (!attempt.admitted) return showAccount(c, { espera: blocked(c, attempt) }, 429)
  setNotice(c, (await sendConfirmation(c, account, now)) ? 'confirmacion-enviada' : 'envio-fallido')
  return c.redirect(ROLE_HOME.cliente, 303)
}

/** Enlace para crear una contraseña (005 CA9): solo si no tiene, y con el mismo límite que "Recuperar" (TM12). */
async function createPassword(c: Context<AppEnv>) {
  const { account } = requireSession(c)
  if ((await accessOf(c.env.DB, account.id)).con_clave) return c.redirect(ROLE_HOME.cliente, 303)
  const now = c.get('now')()
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'recover_email', value: account.email }], now)
  if (!attempt.admitted) return showAccount(c, { espera: blocked(c, attempt) }, 429)
  const sent = await sendRecoveryLink(c, account, now)
  c.get('log').info('auth.recover_requested', { result: sent ? 'sent' : 'failed', account_id: account.id })
  setNotice(c, sent ? 'enlace-enviado' : 'envio-fallido')
  return c.redirect(ROLE_HOME.cliente, 303)
}

export const accountHandlers: Record<string, PrivateHandler> = {
  'GET /cuenta': (c) => {
    const notice = takeNotice(c, ['contrasena', 'confirmado', 'confirmacion-enviada', 'enlace-enviado', 'envio-fallido'])
    return notice === 'contrasena' ? showAccount(c, { cambiada: true }) : showAccount(c, {}, 200, notice)
  },
  'GET /confirmar-correo': showConfirm,
  'POST /confirmar-correo': confirm,
  'POST /cuenta/confirmacion': resendConfirmation,
  'POST /cuenta/crear-contrasena': createPassword,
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
