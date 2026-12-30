import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'
import type { AppEnv } from '../env'

/** Por qué no se entró con Google (005 CA3, CA14). */
export type GoogleNotice = 'google-falla' | 'google-cancelada' | 'google-personal' | 'google-espera'

/** Lo que pasó antes de llegar a la página. */
export type Notice = 'contrasena' | 'recuperada' | GoogleNotice | 'confirmado' | 'confirmacion-enviada' | 'enlace-enviado' | 'envio-fallido'

/** Aviso de un solo uso: la dirección se puede escribir a mano, así que no lo decide ella. */
const NOTICE_COOKIE = '__Host-aviso'
const put = (c: Context<AppEnv>, value: string, maxAge: number) => setCookie(c, NOTICE_COOKIE, value, { path: '/', httpOnly: true, secure: true, sameSite: 'Lax', maxAge })

export const setNotice = (c: Context<AppEnv>, notice: Notice) => put(c, notice, 60)

/** Aviso pendiente, si es de los que muestra esta página; queda usado. */
export function takeNotice<N extends Notice>(c: Context<AppEnv>, shown: readonly N[]): N | null {
  const value = getCookie(c, NOTICE_COOKIE)
  const notice = shown.find((n) => n === value)
  if (notice === undefined) return null
  put(c, '', 0)
  return notice
}
