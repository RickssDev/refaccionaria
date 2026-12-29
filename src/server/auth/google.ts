import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import { GoogleAttempt, GoogleClaims, GoogleTokens } from '../../shared/schemas/auth'
import type { AppEnv, Bindings } from '../env'
import { linkOrigin } from '../mail/site-url'
import type { GoogleClient, GoogleFailure } from '../ports'
import { newToken } from './session'

// Entrar con Google (spec 005, ADR 0011; TM1, TM2, TM10): código de autorización con PKCE, `state` y `nonce`.

const AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN = 'https://oauth2.googleapis.com/token'
const RETURN_PATH = '/login/google/regreso'
const TIMEOUT_MS = 10_000

const COOKIE = '__Host-google'
const ATTEMPT_SECONDS = 600
const put = (c: Context<AppEnv>, value: string, maxAge: number) => setCookie(c, COOKIE, value, { path: '/', httpOnly: true, secure: true, sameSite: 'Lax', maxAge })

/** Empieza un intento y lo guarda en este navegador: solo aquí puede terminar (TM1). */
export function startAttempt(c: Context<AppEnv>, volver: string | null, now: Date): GoogleAttempt {
  const attempt = { state: newToken(), nonce: newToken(), verifier: newToken(), volver, expires: now.getTime() + ATTEMPT_SECONDS * 1000 }
  put(c, JSON.stringify(attempt), ATTEMPT_SECONDS)
  return attempt
}

/** Intento de este navegador; queda usado. `null`: ausente, vencido o mal formado. */
export function takeGoogleAttempt(c: Context<AppEnv>, now: Date): GoogleAttempt | null {
  const value = getCookie(c, COOKIE)
  if (value === undefined) return null
  put(c, '', 0)
  const attempt = GoogleAttempt.safeParse(parseJson(value))
  return attempt.success && attempt.data.expires > now.getTime() ? attempt.data : null
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return undefined
  }
}

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')

/** Datos del `id_token`, sin comprobar. Su firma no se revisa: llega de Google por HTTPS en el intercambio (ADR 0011). */
function payload(idToken: string): unknown {
  const parts = idToken.split('.')
  if (parts.length !== 3) return undefined
  try {
    const bytes = Uint8Array.from(atob((parts[1] ?? '').replaceAll('-', '+').replaceAll('_', '/')), (ch) => ch.charCodeAt(0))
    return parseJson(new TextDecoder().decode(bytes))
  } catch {
    return undefined
  }
}

const failed = (failure: GoogleFailure) => ({ failure })

export const googleClient = (clientId: string, clientSecret: string, origin: string): GoogleClient => ({
  async startUrl({ state, nonce, verifier }) {
    const challenge = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))
    const params = {
      client_id: clientId,
      redirect_uri: origin + RETURN_PATH,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      nonce,
      code_challenge: base64url(challenge),
      code_challenge_method: 'S256',
      // Siempre deja elegir: si la primera cuenta no sirvió, se puede probar con otra.
      prompt: 'select_account',
    }
    return `${AUTHORIZE}?${new URLSearchParams(params).toString()}`
  },

  async identify(code, { nonce, verifier }, now) {
    let body: string
    try {
      const res = await fetch(TOKEN, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: origin + RETURN_PATH,
          code_verifier: verifier,
        }).toString(),
        redirect: 'manual',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!res.ok) {
        await res.body?.cancel()
        return failed('rejected')
      }
      body = await res.text()
    } catch (err) {
      return failed(err instanceof Error && err.name === 'TimeoutError' ? 'timeout' : 'network')
    }
    const tokens = GoogleTokens.safeParse(parseJson(body))
    if (!tokens.success) return failed('invalid')
    const claims = GoogleClaims.safeParse(payload(tokens.data.id_token))
    if (!claims.success || claims.data.aud !== clientId || claims.data.nonce !== nonce || claims.data.exp * 1000 <= now.getTime()) return failed('invalid')
    const { sub, email, email_verified, name, hd } = claims.data
    return { sub, email, email_verified, name, hd }
  },
})

/** Google según las variables. `null`: no está configurado, y entonces no hay botón ni rutas (CA3). */
export function googleFor(env: Pick<Bindings, 'ENVIRONMENT' | 'SITE_URL' | 'GOOGLE_CLIENT_ID' | 'GOOGLE_CLIENT_SECRET'>): GoogleClient | null {
  const origin = linkOrigin(env)
  return env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && origin !== null ? googleClient(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, origin) : null
}
