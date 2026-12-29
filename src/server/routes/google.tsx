import type { Context, Hono } from 'hono'
import { GoogleReturn, LinkForm } from '../../shared/schemas/auth'
import { startAttempt, takeGoogleAttempt } from '../auth/google'
import { type GoogleDecision, decideGoogle, linkGoogle } from '../auth/google-accounts'
import { type Link, clearLinkCookie, createLink, linkToken, readLink, setLinkCookie } from '../auth/links'
import { type GoogleNotice, setNotice } from '../auth/notice'
import { createSession, sessionToken, setSessionCookie } from '../auth/session'
import { cleanExpired, connectionKey, takeAttempt } from '../auth/throttle'
import { credentialById } from '../auth/users'
import type { AppEnv } from '../env'
import { sendMail } from '../mail/send'
import { correoAviso } from '../mail/templates'
import { type PrivateHandler, afterSaving, readForm, sameOrigin } from '../middleware/access'
import { tooLargePage } from '../pages/acceso/no-disponible'
import { UnirGooglePage, type UnirEstado } from '../pages/acceso/unir-google'
import type { GoogleClient } from '../ports'
import { ACCESS_PAGES, blocked, currentAccount, destination, fieldErrors, finishLogin, loginPage, safeReturn } from './auth'

// Entrar con Google (spec 005, CA1 a CA3, CA14 y CA16). Públicas; sin configurar, no existen.

type Person = { id: string; email: string; name: string }
const withReturn = (path: string, volver: string | null) => (volver === null ? path : `${path}?volver=${encodeURIComponent(volver)}`)
const failedLog = (c: Context<AppEnv>, reason: string, id?: string) => c.get('log').info('auth.google', { result: 'failed', reason, ...(id === undefined ? {} : { account_id: id }) })

/** Vuelve a "Entrar" con su aviso, sin perder la página a la que iba. */
function toLogin(c: Context<AppEnv>, notice: GoogleNotice, volver: string | null) {
  setNotice(c, notice)
  return c.redirect(withReturn('/login', volver), 302)
}

async function start(c: Context<AppEnv>, google: GoogleClient) {
  const volver = c.req.query('volver')
  const { account } = await currentAccount(c)
  if (account !== null) return c.redirect(destination(account, volver), 302)
  return c.redirect(await google.startUrl(startAttempt(c, safeReturn(volver), c.get('now')())), 302)
}

const NOTICE: Record<Extract<GoogleDecision, { result: 'failed' }>['reason'], GoogleNotice> = {
  staff: 'google-personal',
  limit: 'google-espera',
  email_unverified: 'google-falla',
  inactive: 'google-falla',
  other_google: 'google-falla',
  changed: 'google-falla',
}

async function finish(c: Context<AppEnv>, google: GoogleClient) {
  const now = c.get('now')()
  const attempt = takeGoogleAttempt(c, now)
  // La respuesta tiene que ser del intento que empezó este navegador (TM1).
  if (attempt === null || c.req.query('state') !== attempt.state) {
    failedLog(c, 'state')
    return toLogin(c, 'google-falla', null)
  }
  // La cookie la guarda el visitante: el regreso se comprueba otra vez (TM14).
  const volver = safeReturn(attempt.volver ?? undefined)
  const reply = GoogleReturn.safeParse({ code: c.req.query('code'), state: attempt.state })
  if (!reply.success) {
    const cancelled = c.req.query('error') === 'access_denied'
    failedLog(c, cancelled ? 'cancelled' : 'rejected')
    return toLogin(c, cancelled ? 'google-cancelada' : 'google-falla', volver)
  }

  const ip = connectionKey(c.req.header('CF-Connecting-IP'))
  /** Anota en el límite; sin la espera en la respuesta, que es una redirección. */
  const admit = async (scope: 'google_ip' | 'signup_ip') => {
    const taken = await takeAttempt(c.env.DB, [{ scope, value: ip }], now)
    if (!taken.admitted) c.get('log').warn('auth.blocked', { scope })
    return taken.admitted
  }
  if (!(await admit('google_ip'))) {
    failedLog(c, 'limit')
    return toLogin(c, 'google-espera', volver)
  }
  const who = await google.identify(reply.data.code, attempt, now)
  if ('failure' in who) {
    failedLog(c, who.failure)
    return toLogin(c, 'google-falla', volver)
  }

  const decision = await decideGoogle(c.env.DB, who, () => admit('signup_ip'), now)
  if (decision.result === 'failed') {
    failedLog(c, decision.reason, decision.id)
    return toLogin(c, NOTICE[decision.reason], volver)
  }
  if (decision.result === 'password_required') {
    setLinkCookie(c, 'google', await createLink(c.env.DB, { kind: 'google', userId: decision.id, googleSub: who.sub }, now))
    c.get('log').info('auth.google', { result: 'password_required', account_id: decision.id })
    return c.redirect(withReturn('/login/google/unir', volver), 302)
  }
  const done = () => c.get('log').info('auth.google', { result: decision.result, account_id: decision.id })
  // Un alta o una unión ya quedó guardada, se abra o no la sesión.
  if (decision.result !== 'ok') done()
  if (decision.result === 'linked') notifyLinked(c, decision, now)
  if (!(await openSession(c, decision.id, who.sub, now))) {
    failedLog(c, 'changed', decision.id)
    return toLogin(c, 'google-falla', volver)
  }
  if (decision.result === 'ok') done()
  await afterSaving(c, () => cleanExpired(c.env.DB, now))
  return c.redirect(destination({ role: 'cliente', must_change_password: false }, volver ?? undefined), 302)
}

async function openSession(c: Context<AppEnv>, id: string, googleSub: string, now: Date): Promise<boolean> {
  const session = await createSession(c.env.DB, { id, role: 'cliente', googleSub }, now, sessionToken(c))
  if (session === null) return false
  setSessionCookie(c, session.token, session.maxAge)
  return true
}

/** Avisa al dueño que su cuenta ya entra con Google, después de responder (CA10). */
const notifyLinked = (c: Context<AppEnv>, { id, email, name }: Person, now: Date) => c.get('defer')(sendMail(c, id, correoAviso({ to: email, name, cambio: 'google', at: now })))

/** La unión venció, se usó o algo cambió: "Entrar" con el aviso de falla, sin decir qué pasó. */
function expiredUnion(c: Context<AppEnv>, volver: string | null) {
  clearLinkCookie(c, 'google')
  return loginPage(c, 410, { tipo: 'google-falla' }, volver)
}

const pendingUnion = (c: Context<AppEnv>, now: Date) => readLink(c.env.DB, 'google', linkToken(c, 'google'), now)

function unionPage(c: Context<AppEnv>, link: Link, status: 200 | 401 | 422 | 429, estado: UnirEstado, volver: string | null) {
  return c.html(<UnirGooglePage env={c.env} url={c.req.url} correo={link.email} confirmado={link.confirmado} estado={estado} volver={volver} />, status)
}

async function showUnion(c: Context<AppEnv>) {
  const volver = safeReturn(c.req.query('volver'))
  const link = await pendingUnion(c, c.get('now')())
  return link === null ? expiredUnion(c, volver) : unionPage(c, link, 200, { tipo: 'reposo' }, volver)
}

/** Une con la contraseña de la cuenta (CA2). El correo sale de la unión pendiente, nunca del formulario (TM5). */
async function union(c: Context<AppEnv>) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const volver = safeReturn(form.volver)
  const now = c.get('now')()
  const link = await pendingUnion(c, now)
  if (link === null || link.google_sub === null) {
    failedLog(c, 'invalid_link')
    return expiredUnion(c, volver)
  }
  const parsed = LinkForm.safeParse({ clave: form.clave ?? '' })
  if (!parsed.success) return unionPage(c, link, 422, { tipo: 'errores', errores: fieldErrors(parsed.error) }, volver)

  // Los mismos límites que entrar: esta página también comprueba una contraseña (CA14).
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'login_email', value: link.email }, { scope: 'login_ip', value: connectionKey(c.req.header('CF-Connecting-IP')) }], now)
  if (!attempt.admitted) {
    failedLog(c, 'limit', link.user_id)
    return unionPage(c, link, 429, { tipo: 'espera', segundos: blocked(c, attempt) }, volver)
  }

  const verifiedHash = (await credentialById(c.env.DB, link.user_id))?.password_hash ?? null
  if (!c.get('passwords').verify(parsed.data.clave, verifiedHash).ok || verifiedHash === null) {
    failedLog(c, 'wrong_password', link.user_id)
    return unionPage(c, link, 401, { tipo: 'incorrecta' }, volver)
  }
  const linked = await linkGoogle(c.env.DB, { userId: link.user_id, googleSub: link.google_sub, linkHash: link.tokenHash, verifiedHash }, now)
  if (linked) {
    c.get('log').info('auth.google', { result: 'linked', account_id: link.user_id })
    notifyLinked(c, { id: link.user_id, email: link.email, name: link.name }, now)
  }
  if (!linked || !(await openSession(c, link.user_id, link.google_sub, now))) {
    failedLog(c, 'changed', link.user_id)
    return expiredUnion(c, volver)
  }
  clearLinkCookie(c, 'google')
  await afterSaving(c, () => finishLogin(c, attempt, now))
  return c.redirect(destination({ role: 'cliente', must_change_password: false }, volver ?? undefined), 303)
}

/** Sin Google configurado, la ruta no existe (CA3). */
const configured =
  (handler: (c: Context<AppEnv>, google: GoogleClient) => Promise<Response>): PrivateHandler =>
  async (c) => {
    const google = c.get('google')
    return google === null ? c.notFound() : handler(c, google)
  }

export function googleRoutes(app: Hono<AppEnv>): void {
  app.get('/login/google', sameOrigin('/login/google', ACCESS_PAGES, configured(start)))
  app.get('/login/google/regreso', sameOrigin('/login/google/regreso', ACCESS_PAGES, configured(finish)))
  app.get('/login/google/unir', sameOrigin('/login/google/unir', ACCESS_PAGES, configured(showUnion)))
  app.post('/login/google/unir', sameOrigin('/login/google/unir', ACCESS_PAGES, configured(union)))
}
