import type { Context, Hono } from 'hono'
import type { z } from 'zod'
import { ROLE_HOME, can } from '../../shared/auth/permissions'
import { type CredentialRow, LoginForm, PASSWORD_MAX, PASSWORD_MIN, SignupForm } from '../../shared/schemas/auth'
import { createLink } from '../auth/links'
import { takeNotice } from '../auth/notice'
import { isCommonPassword } from '../auth/password-policy'
import { normalizeTempPassword } from '../auth/password'
import { type Account, clearSessionCookie, closeSession, createSession, maxAgeFor, readSession, sessionToken, setSessionCookie } from '../auth/session'
import { type Attempt, type Rejection, cleanExpired, connectionKey, releaseAttempt, takeAttempt } from '../auth/throttle'
import { createClient, credentialByEmail, isTempExpired, refreshHash } from '../auth/users'
import type { AppEnv } from '../env'
import { sendLinkMail } from '../mail/send'
import { type AccessPages, afterSaving, readForm, sameOrigin } from '../middleware/access'
import type { Errores } from '../pages/acceso/campos'
import { EntrarPage, type EntrarEstado } from '../pages/acceso/entrar'
import { accountUnavailablePage, tooLargePage } from '../pages/acceso/no-disponible'
import { RegistroPage } from '../pages/acceso/registro'
import { forbiddenPage } from '../pages/acceso/sin-permiso'
import { PRIVATE_ROUTES } from './private-routes'

// Entrar, crear cuenta y salir (spec 004, CA1, CA3, CA4, CA10, CA11). Públicas, con su origen comprobado.

/** Regreso permitido: exactamente una página del registro privado (TM8). */
const returnRoute = (volver: string | undefined) => PRIVATE_ROUTES.find((r) => r.method === 'GET' && r.path === volver && r.path !== '/contrasena')
export const safeReturn = (volver: string | undefined): string | null => returnRoute(volver)?.path ?? null

/** A dónde llega la cuenta: a poner su contraseña, al regreso si su rol puede verlo, o a la página de su rol. */
export function destination(account: Pick<Account, 'role' | 'must_change_password'>, volver?: string): string {
  if (account.must_change_password) return '/contrasena'
  const route = returnRoute(volver)
  return route !== undefined && can(account.role, route.permission) ? route.path : ROLE_HOME[account.role]
}

export function loginPage(c: Context<AppEnv>, status: 200 | 401 | 403 | 410 | 422 | 429, estado: EntrarEstado, volver: string | null, correo?: string) {
  return c.html(<EntrarPage env={c.env} url={c.req.url} estado={estado} volver={volver} correo={correo} google={c.get('google') !== null} />, status)
}

/** El enlace de confirmar es de otra cuenta: se pide entrar en ella, sin decir cuál (005 CA8, TM3). */
export const otherAccountPage = (c: Context<AppEnv>) => loginPage(c, 403, { tipo: 'otra-cuenta' }, '/confirmar-correo')

/** Páginas de los rechazos del control de acceso. */
export const ACCESS_PAGES: AccessPages = {
  login: (c, volver) => loginPage(c, 401, { tipo: 'terminada' }, safeReturn(volver ?? undefined)),
  forbidden: (c, permission) => (permission === 'correo:confirmar' ? otherAccountPage(c) : forbiddenPage(c, permission)),
  unavailable: accountUnavailablePage,
}

/** Campos con error según el esquema, con su texto. */
export function fieldErrors(error: z.ZodError): Errores {
  const errores: Errores = {}
  for (const issue of error.issues) {
    const field = String(issue.path[0])
    if (field in errores) continue
    errores[field] = fieldMessage(field, issue)
  }
  return errores
}

function fieldMessage(field: string, issue: z.core.$ZodIssue): string {
  if (field === 'nombre') return 'Escribe un nombre de hasta 120 caracteres.'
  if (field === 'correo') return 'Completa tu correo, por ejemplo nombre@correo.com.'
  if (field === 'rol') return 'Elige empleado o admin.'
  const reason = issue.code === 'custom' ? (issue.params as { reason?: string } | undefined)?.reason : undefined
  if (reason === 'short') return `Usa al menos ${PASSWORD_MIN} caracteres.`
  if (reason === 'long') return `Usa como mucho ${PASSWORD_MAX} caracteres.`
  return 'Escribe tu contraseña.'
}

export const COMMON_PASSWORD_ERROR = 'Es una de las contraseñas más usadas. Escribe otra más difícil de adivinar.'

/** Registra el rechazo por demasiados intentos y dice cuánto esperar. */
export function blocked(c: Context<AppEnv>, rejection: Rejection): number {
  c.get('log').warn('auth.blocked', { scope: rejection.scope })
  c.header('Retry-After', String(rejection.waitSeconds))
  return rejection.waitSeconds
}

/** Sesión vigente de la petición, si trae. */
export async function currentAccount(c: Context<AppEnv>): Promise<{ account: Account | null; stale: boolean }> {
  const token = sessionToken(c)
  if (token === null) return { account: null, stale: false }
  const session = await readSession(c.env.DB, token, c.get('now')())
  if (session?.renewed) setSessionCookie(c, token, maxAgeFor(session.account.role))
  return { account: session?.account ?? null, stale: session === null }
}

async function showLogin(c: Context<AppEnv>) {
  const volver = c.req.query('volver')
  const { account, stale } = await currentAccount(c)
  if (account !== null) return c.redirect(destination(account, volver), 302)
  if (stale) clearSessionCookie(c)
  return loginPage(c, 200, { tipo: takeNotice(c, ['recuperada', 'google-falla', 'google-cancelada', 'google-personal', 'google-espera']) ?? (stale ? 'terminada' : 'reposo') }, safeReturn(volver))
}

type Failure = 'unknown_account' | 'wrong_password' | 'inactive' | 'temp_expired' | 'changed'

/** Comprueba la contraseña con exactamente un hash, exista o no la cuenta (TM2). */
function check(c: Context<AppEnv>, user: CredentialRow | null, plain: string): { failure: Failure | null; rehash: boolean } {
  const typed = user?.must_change_password ? (normalizeTempPassword(plain) ?? plain) : plain
  const { ok, rehash } = c.get('passwords').verify(typed, user?.password_hash ?? null)
  if (user === null) return { failure: 'unknown_account', rehash }
  if (!ok) return { failure: 'wrong_password', rehash }
  if (!user.active) return { failure: 'inactive', rehash }
  return { failure: isTempExpired(user, c.get('now')()) ? 'temp_expired' : null, rehash }
}

async function login(c: Context<AppEnv>) {
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const volver = safeReturn(form.volver)
  const parsed = LoginForm.safeParse({ correo: form.correo ?? '', clave: form.clave ?? '' })
  if (!parsed.success) return loginPage(c, 422, { tipo: 'errores', errores: fieldErrors(parsed.error) }, volver, form.correo)

  const { correo, clave } = parsed.data
  const now = c.get('now')()
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'login_email', value: correo }, { scope: 'login_ip', value: connectionKey(c.req.header('CF-Connecting-IP')) }], now)
  if (!attempt.admitted) return loginPage(c, 429, { tipo: 'espera', segundos: blocked(c, attempt) }, volver, form.correo)

  const user = await credentialByEmail(c.env.DB, correo)
  const { failure, rehash } = check(c, user, clave)
  const verifiedHash = user?.password_hash ?? null
  const session =
    failure === null && user !== null && verifiedHash !== null
      ? await createSession(c.env.DB, { id: user.id, role: user.role, passwordHash: verifiedHash }, now, sessionToken(c))
      : null
  if (user === null || verifiedHash === null || session === null) {
    c.get('log').info('auth.login', { result: 'failed', reason: failure ?? 'changed', ...(user === null ? {} : { account_id: user.id }) })
    return loginPage(c, 401, { tipo: 'incorrectos' }, volver, form.correo)
  }

  setSessionCookie(c, session.token, session.maxAge)
  c.get('log').info('auth.login', { result: 'ok', account_id: user.id })
  await afterSaving(c, () => finishLogin(c, attempt, now))
  // Una temporal se pudo escribir sin guiones: rehacer su hash con ese texto la dejaría inservible.
  if (rehash && !user.must_change_password) await afterSaving(c, () => refreshHash(c.env.DB, user.id, verifiedHash, c.get('passwords').hash(clave)))
  return c.redirect(destination(user, form.volver), 303)
}

export async function finishLogin(c: Context<AppEnv>, attempt: Attempt, now: Date) {
  await releaseAttempt(c.env.DB, attempt, now)
  await cleanExpired(c.env.DB, now)
}

async function showSignup(c: Context<AppEnv>) {
  const { account } = await currentAccount(c)
  if (account !== null) return c.redirect(destination(account), 302)
  return c.html(<RegistroPage env={c.env} url={c.req.url} google={c.get('google') !== null} />)
}

/** Correo para confirmar la dirección de la cuenta. Nunca lanza: la cuenta ya existe y se puede pedir otro (005 CA11). */
export async function sendConfirmation(c: Context<AppEnv>, person: { id: string; name: string; email: string }, now: Date): Promise<boolean> {
  try {
    return await sendLinkMail(c, person, 'confirmar', await createLink(c.env.DB, { kind: 'confirmar', userId: person.id }, now))
  } catch (err) {
    c.get('log').error('mail.failed', { kind: 'confirmar', account_id: person.id, error_name: err instanceof Error ? err.name : 'unknown' })
    return false
  }
}

async function signup(c: Context<AppEnv>) {
  const { account } = await currentAccount(c)
  if (account !== null) return c.redirect(destination(account), 303)
  const form = await readForm(c)
  if (form === null) return tooLargePage(c)
  const page = (status: 409 | 422 | 429, extra: { errores?: Errores; espera?: number }) =>
    c.html(<RegistroPage env={c.env} url={c.req.url} nombre={form.nombre} correo={form.correo} google={c.get('google') !== null} {...extra} />, status)

  const parsed = SignupForm.safeParse({ nombre: form.nombre ?? '', correo: form.correo ?? '', clave: form.clave ?? '' })
  const errores = parsed.success ? {} : fieldErrors(parsed.error)
  if (!('clave' in errores) && isCommonPassword(form.clave ?? '')) errores.clave = COMMON_PASSWORD_ERROR
  if (!parsed.success || Object.keys(errores).length > 0) return page(422, { errores })

  const now = c.get('now')()
  const attempt = await takeAttempt(c.env.DB, [{ scope: 'signup_ip', value: connectionKey(c.req.header('CF-Connecting-IP')) }], now)
  if (!attempt.admitted) return page(429, { espera: blocked(c, attempt) })

  const { nombre, correo, clave } = parsed.data
  const passwordHash = c.get('passwords').hash(clave)
  const id = await createClient(c.env.DB, { name: nombre, email: correo, passwordHash }, now)
  if (id === null) {
    c.get('log').info('auth.signup', { result: 'failed', reason: 'email_taken' })
    const enlace = (
      <>
        Ese correo ya tiene cuenta. <a href="/login">Entra con ella</a> o usa otro.
      </>
    )
    return page(409, { errores: { correo: enlace } })
  }
  c.get('log').info('auth.signup', { result: 'ok', account_id: id })
  c.get('defer')(sendConfirmation(c, { id, name: nombre, email: correo }, now))
  const session = await createSession(c.env.DB, { id, role: 'cliente', passwordHash }, now, sessionToken(c))
  if (session === null) return c.redirect('/login', 303)
  setSessionCookie(c, session.token, session.maxAge)
  return c.redirect(ROLE_HOME.cliente, 303)
}

/** Cierra la sesión que llegue; sin sesión, responde lo mismo (CA4). */
async function logout(c: Context<AppEnv>) {
  const token = sessionToken(c)
  if (token !== null) await closeSession(c.env.DB, token)
  clearSessionCookie(c)
  return c.redirect('/login', 303)
}

export function authRoutes(app: Hono<AppEnv>): void {
  app.get('/login', sameOrigin('/login', ACCESS_PAGES, showLogin))
  app.post('/login', sameOrigin('/login', ACCESS_PAGES, login))
  app.get('/registro', sameOrigin('/registro', ACCESS_PAGES, showSignup))
  app.post('/registro', sameOrigin('/registro', ACCESS_PAGES, signup))
  app.post('/salir', sameOrigin('/salir', ACCESS_PAGES, logout))
}
