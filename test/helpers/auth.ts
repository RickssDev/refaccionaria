import { env } from 'cloudflare:test'
import type { Bindings } from '../../src/server/env'
import type { GoogleClient, Mailer } from '../../src/server/ports'
import { fakeMailer } from './correo'
import { BASE, testEnv } from './test-env'

// Ayudas de las pruebas de cuentas (spec 004). Los módulos que aún no existen se cargan dentro de cada función.

export type TestRole = 'admin' | 'empleado' | 'cliente'

/** Contraseña de las cuentas de prueba, salvo que se pida otra. */
export const PASSWORD = 'una frase de prueba'
/** Contraseña temporal en una página: no confunde los identificadores, que también llevan grupos de cuatro. */
export const TEMP = /(?<![\w-])[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}(?![\w-])/
export const SESSION_COOKIE = '__Host-sesion'

/** Hora fija que solo cambia cuando la prueba la adelanta. */
export function fixedClock(start = '2026-12-23T18:00:00.000Z') {
  let ms = Date.parse(start)
  return {
    now: () => new Date(ms),
    advance: (step: { minutes?: number; hours?: number; days?: number }) => {
      ms += ((step.days ?? 0) * 1440 + (step.hours ?? 0) * 60 + (step.minutes ?? 0)) * 60_000
    },
  }
}
export type Clock = ReturnType<typeof fixedClock>

/** Hash instantáneo, solo para pruebas: `v1` es el formato vigente y `v0`, uno viejo. Cuenta sus llamadas. */
export function fastHasher() {
  const calls = { hash: 0, verify: 0 }
  return {
    calls,
    hash: (plain: string) => {
      calls.hash += 1
      return fastHash(plain)
    },
    verify: (plain: string, stored: string | null) => {
      calls.verify += 1
      const ok = stored !== null && (stored === fastHash(plain) || stored === fastHash(plain, 'v0'))
      return { ok, rehash: ok && stored.startsWith('v0$') }
    },
  }
}
export const fastHash = (plain: string, version: 'v0' | 'v1' = 'v1') => `${version}$${plain.normalize('NFKC')}`

export type TestUser = { id: string; email: string; name: string; role: TestRole; password: string }

let userSeq = 0
/** Crea una cuenta directamente en D1, con el hash rápido. */
export async function createUser(
  input: Partial<TestUser> & { active?: boolean; passwordHash?: string | null; mustChange?: boolean; tempExpiresAt?: string | null; createdAt?: string; confirmed?: boolean; googleSub?: string } = {},
): Promise<TestUser> {
  userSeq += 1
  const role = input.role ?? 'cliente'
  const user: TestUser = {
    id: input.id ?? `019b4000-0000-7000-8000-${String(userSeq).padStart(12, '0')}`,
    email: input.email ?? `${role}${userSeq}@ejemplo.test`,
    name: input.name ?? `Persona ${userSeq}`,
    role,
    password: input.password ?? PASSWORD,
  }
  const at = input.createdAt ?? '2026-12-01T00:00:00.000Z'
  await env.DB.prepare(
    `INSERT INTO users (id, email, name, role, active, password_hash, must_change_password, temp_expires_at, email_verified_at, google_sub, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      user.id,
      user.email,
      user.name,
      user.role,
      input.active === false ? 0 : 1,
      input.passwordHash === undefined ? fastHash(user.password) : input.passwordHash,
      input.mustChange ? 1 : 0,
      input.tempExpiresAt ?? null,
      input.confirmed ? at : null,
      input.googleSub ?? null,
      at,
      at,
    )
    .run()
  return user
}

export type Origin = 'same' | 'other' | 'none'
const ORIGIN_HEADERS: Record<Origin, Record<string, string>> = {
  same: { 'Sec-Fetch-Site': 'same-origin', Origin: BASE },
  other: { 'Sec-Fetch-Site': 'cross-site', Origin: 'https://otro-sitio.test' },
  none: {},
}

/** `wait: false`: no espera el trabajo que sigue después de responder (correos). */
export type SendOptions = { wait?: boolean; cookie?: string | null; ip?: string | null; origin?: Origin; headers?: Record<string, string> }

function headersFor({ cookie, ip = '203.0.113.7', headers }: SendOptions): Record<string, string> {
  return { ...(ip === null ? {} : { 'CF-Connecting-IP': ip }), ...(cookie ? { Cookie: cookie } : {}), ...headers }
}

/** App de prueba con reloj fijo, hash rápido y correo sustituto, y atajos para pedir páginas y enviar formularios. */
export async function authApp(options: { clock?: Clock; bindings?: Partial<Bindings>; mailer?: Mailer | null; google?: GoogleClient | null } = {}) {
  const { createApp } = await import('../../src/server/app')
  const clock = options.clock ?? fixedClock()
  const passwords = fastHasher()
  const mail = fakeMailer()
  const pending: Promise<unknown>[] = []
  /** Espera lo que la app dejó para después de responder. */
  const settle = async () => {
    while (pending.length > 0) await Promise.all(pending.splice(0))
  }
  const app = createApp({
    now: clock.now,
    passwords,
    mailer: options.mailer === undefined ? mail.mailer : options.mailer,
    // `google: undefined` escrito a propósito usa las variables del entorno, como la app real.
    google: 'google' in options ? options.google : null,
    defer: (work) => void pending.push(work),
  })
  const bindings = testEnv(options.bindings)

  const request = async (path: string, init: RequestInit, wait = true) => {
    const res = await app.request(BASE + path, init, bindings)
    if (wait) await settle()
    return res
  }
  const get = async (path: string, opts: SendOptions = {}) => request(path, { headers: headersFor(opts) }, opts.wait)
  const post = async (path: string, fields: Record<string, string> = {}, opts: SendOptions = {}) =>
    request(
      path,
      {
        method: 'POST',
        body: new URLSearchParams(fields).toString(),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...ORIGIN_HEADERS[opts.origin ?? 'same'], ...headersFor(opts) },
      },
      opts.wait,
    )
  /** Entra y devuelve la cookie para las siguientes peticiones. Falla si no se pudo entrar. */
  const login = async (user: Pick<TestUser, 'email' | 'password'>, opts: SendOptions = {}) => {
    const res = await post('/login', { correo: user.email, clave: user.password }, opts)
    const cookie = sessionCookie(res)
    if (res.status !== 303 || cookie === null) throw new Error(`no se pudo entrar: ${res.status}`)
    return cookie
  }
  return { app, clock, passwords, get, post, login, settle, mail }
}

/** `<nombre>=<valor>` de la respuesta; `null` si no trae esa cookie o la borra. */
export function cookieOf(res: Response, name: string): string | null {
  const value = res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`))?.split(';')[0]
  return value === undefined || value === `${name}=` ? null : value
}
export const sessionCookie = (res: Response): string | null => cookieOf(res, SESSION_COOKIE)

/** Deja vacías las tablas de sesiones, límites y enlaces. */
export const clearAccess = () =>
  env.DB.batch([
    env.DB.prepare('DELETE FROM sessions'),
    env.DB.prepare('DELETE FROM auth_attempts'),
    env.DB.prepare('DELETE FROM auth_blocks'),
    env.DB.prepare('DELETE FROM account_links'),
  ])

/** Filas de una tabla de cuentas, para comprobar qué se guardó. */
export async function rows<T = Record<string, unknown>>(table: 'users' | 'sessions' | 'auth_attempts' | 'auth_blocks' | 'audit_events' | 'account_links'): Promise<T[]> {
  const queries = {
    users: 'SELECT * FROM users ORDER BY id',
    sessions: 'SELECT * FROM sessions ORDER BY created_at',
    auth_attempts: 'SELECT * FROM auth_attempts ORDER BY created_at',
    auth_blocks: 'SELECT * FROM auth_blocks ORDER BY scope',
    audit_events: 'SELECT * FROM audit_events ORDER BY created_at, id',
    account_links: 'SELECT * FROM account_links ORDER BY user_id, kind',
  }
  return (await env.DB.prepare(queries[table]).all<T>()).results
}
