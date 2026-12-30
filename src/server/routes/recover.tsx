import type { Context, Hono } from 'hono'
import { OwnPasswordForm, RecoverForm } from '../../shared/schemas/auth'
import { clearLinkCookie, createLink, linkToken, openLink, readLink } from '../auth/links'
import { setNotice } from '../auth/notice'
import { isCommonPassword } from '../auth/password-policy'
import { recoverPassword } from '../auth/recovery'
import { clearSessionCookie, closeSession, sessionToken } from '../auth/session'
import { connectionKey, takeAttempt } from '../auth/throttle'
import { credentialByEmail } from '../auth/users'
import type { AppEnv } from '../env'
import { sendLinkMail, sendMail } from '../mail/send'
import { correoAviso } from '../mail/templates'
import { afterSaving, readForm, sameOrigin } from '../middleware/access'
import { EnlaceNoSirvePage } from '../pages/acceso/enlace-no-sirve'
import { tooLargePage } from '../pages/acceso/no-disponible'
import { NuevaPage } from '../pages/acceso/nueva'
import { RecuperarPage } from '../pages/acceso/recuperar'
import { RevisaCorreoPage } from '../pages/acceso/revisa-correo'
import { ACCESS_PAGES, COMMON_PASSWORD_ERROR, blocked, fieldErrors } from './auth'

// Recuperar la contraseña (spec 005, CA4 a CA6, CA10 y CA12). Públicas, con su origen comprobado.

type Outcome = { result: 'sent' | 'failed'; account_id: string } | { result: 'skipped'; reason: 'limit' | 'unknown_account' | 'inactive'; account_id?: string }

/** Crea el enlace de una cuenta activa y lo envía. */
export async function sendRecoveryLink(c: Context<AppEnv>, user: { id: string; name: string; email: string }, now: Date): Promise<boolean> {
  return sendLinkMail(c, user, 'recuperar', await createLink(c.env.DB, { kind: 'recuperar', userId: user.id }, now))
}

async function sendRecovery(c: Context<AppEnv>, email: string, now: Date): Promise<Outcome> {
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'recover_email', value: email }], now)
  if (!attempt.admitted) return { result: 'skipped', reason: 'limit' }
  const user = await credentialByEmail(c.env.DB, email)
  if (user === null) return { result: 'skipped', reason: 'unknown_account' }
  if (!user.active) return { result: 'skipped', reason: 'inactive', account_id: user.id }
  return { result: (await sendRecoveryLink(c, user, now)) ? 'sent' : 'failed', account_id: user.id }
}

/** Después de responder: ni la respuesta ni lo que tarda dicen si el correo tiene cuenta (TM8). */
async function recoverLater(c: Context<AppEnv>, email: string, now: Date): Promise<void> {
  try {
    c.get('log').info('auth.recover_requested', await sendRecovery(c, email, now))
  } catch (err) {
    c.get('log').error('auth.recover_requested', { result: 'failed', error_name: err instanceof Error ? err.name : 'unknown' })
  }
}

async function ask(c: Context<AppEnv>) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const page = (status: 422 | 429, extra: { errores?: ReturnType<typeof fieldErrors>; espera?: number }) =>
    c.html(<RecuperarPage env={c.env} url={c.req.url} correo={form.correo} {...extra} />, status)
  const parsed = RecoverForm.safeParse({ correo: form.correo ?? '' })
  if (!parsed.success) return page(422, { errores: fieldErrors(parsed.error) })

  const now = c.get('now')()
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'recover_ip', value: connectionKey(c.req.header('CF-Connecting-IP')) }], now)
  if (!attempt.admitted) return page(429, { espera: blocked(c, attempt) })
  c.get('defer')(recoverLater(c, parsed.data.correo, now))
  return c.html(<RevisaCorreoPage env={c.env} url={c.req.url} correo={parsed.data.correo} otra={form.otra === '1'} />)
}

function expiredLink(c: Context<AppEnv>) {
  clearLinkCookie(c, 'recuperar')
  return c.html(<EnlaceNoSirvePage env={c.env} url={c.req.url} />, 410)
}

async function showNew(c: Context<AppEnv>) {
  const link = await readLink(c.env.DB, 'recuperar', linkToken(c, 'recuperar'), c.get('now')())
  return link === null ? expiredLink(c) : c.html(<NuevaPage env={c.env} url={c.req.url} correo={link.email} />)
}

async function saveNew(c: Context<AppEnv>) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const now = c.get('now')()
  const invalid = () => {
    c.get('log').info('auth.recovered', { result: 'failed', reason: 'invalid_link' })
    return expiredLink(c)
  }
  const link = await readLink(c.env.DB, 'recuperar', linkToken(c, 'recuperar'), now)
  if (link === null) return invalid()

  const parsed = OwnPasswordForm.safeParse({ nueva: form.nueva ?? '' })
  const errores = parsed.success ? {} : fieldErrors(parsed.error)
  if (!('nueva' in errores) && isCommonPassword(form.nueva ?? '')) errores.nueva = COMMON_PASSWORD_ERROR
  if (!parsed.success || Object.keys(errores).length > 0) return c.html(<NuevaPage env={c.env} url={c.req.url} correo={link.email} errores={errores} />, 422)

  const recovery = await recoverPassword(c.env.DB, link, c.get('passwords').hash(parsed.data.nueva), { now, requestId: c.get('requestId') })
  if (!recovery.done) return invalid()
  c.get('log').info('auth.recovered', { result: 'ok', account_id: link.user_id })
  c.get('defer')(sendMail(c, link.user_id, correoAviso({ to: link.email, name: link.name, cambio: 'clave', at: now, googleDesconectado: recovery.googleDisconnected })))

  // Se entra de nuevo con la contraseña nueva, también en este navegador.
  const session = sessionToken(c)
  if (session !== null) {
    await afterSaving(c, () => closeSession(c.env.DB, session))
    clearSessionCookie(c)
  }
  clearLinkCookie(c, 'recuperar')
  setNotice(c, 'recuperada')
  return c.redirect('/login', 303)
}

export function recoverRoutes(app: Hono<AppEnv>): void {
  app.get('/recuperar', sameOrigin('/recuperar', ACCESS_PAGES, (c) => c.html(<RecuperarPage env={c.env} url={c.req.url} />)))
  app.post('/recuperar', sameOrigin('/recuperar', ACCESS_PAGES, ask))
  app.get('/recuperar/enlace', sameOrigin('/recuperar/enlace', ACCESS_PAGES, (c) => openLink(c, 'recuperar', '/recuperar/nueva')))
  app.get('/confirmar', sameOrigin('/confirmar', ACCESS_PAGES, (c) => openLink(c, 'confirmar', '/confirmar-correo')))
  app.get('/recuperar/nueva', sameOrigin('/recuperar/nueva', ACCESS_PAGES, showNew))
  app.post('/recuperar/nueva', sameOrigin('/recuperar/nueva', ACCESS_PAGES, saveNew))
}
