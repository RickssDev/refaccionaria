import { env } from 'cloudflare:test'
import { type Mail, MailError, type Mailer } from '../../src/server/ports'
import type { authApp } from './auth'
import { cookieOf } from './auth'

// Ayudas de las pruebas de correos y enlaces (spec 005).

/** Salida de correo que guarda lo enviado, falla cuando se le pide o se queda esperando. */
export function fakeMailer() {
  const sent: Mail[] = []
  const state: { error: MailError | null; hold: Promise<void> | null } = { error: null, hold: null }
  const mailer: Mailer = {
    send: async (mail) => {
      if (state.hold !== null) await state.hold
      if (state.error !== null) throw state.error
      sent.push(mail)
    },
  }
  return {
    mailer,
    sent,
    /** Correos que recibió una dirección. */
    to: (email: string) => sent.filter((m) => m.to === email),
    fail: () => {
      state.error = new MailError('proveedor', 500)
    },
    /** Deja el envío a medias hasta que se llame a lo que devuelve. */
    hold: () => {
      let release = () => {}
      state.hold = new Promise((resolve) => {
        release = resolve
      })
      return () => release()
    },
  }
}

/** Ruta del enlace de un correo, con su token. Falla si no hay exactamente uno. */
export function linkIn(mail: Mail | undefined): string {
  const urls = [...new Set(mail?.text.match(/https?:\/\/\S+\?t=[\w-]+/g) ?? [])]
  if (urls.length !== 1) throw new Error(`se esperaba un enlace y hay ${urls.length}`)
  const url = new URL(urls[0] ?? '')
  return url.pathname + url.search
}
export const tokenIn = (mail: Mail | undefined): string => linkIn(mail).split('?t=')[1] ?? ''

export const LINK_COOKIE = { recuperar: '__Host-recuperar', confirmar: '__Host-confirmar', google: '__Host-union' } as const

/** Abre el enlace de un correo y devuelve la cookie que lo lleva a la página siguiente. */
export async function openLink(site: Awaited<ReturnType<typeof authApp>>, link: string, kind: 'recuperar' | 'confirmar'): Promise<string> {
  const cookie = cookieOf(await site.get(link), LINK_COOKIE[kind])
  if (cookie === null) throw new Error('el enlace no dejó su cookie')
  return cookie
}

let linkSeq = 0
/** Pone un enlace directamente en D1 y devuelve su token. */
export async function addLink(kind: 'recuperar' | 'confirmar' | 'google', userId: string, { expiresAt, googleSub = null }: { expiresAt: string; googleSub?: string | null }): Promise<string> {
  const token = `${String(++linkSeq).padStart(4, '0')}${'x'.repeat(39)}`
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))
  const hash = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('')
  await env.DB.prepare('INSERT OR REPLACE INTO account_links (token_hash, kind, user_id, google_sub, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(hash, kind, userId, googleSub, '2026-12-01T00:00:00.000Z', expiresAt)
    .run()
  return token
}
