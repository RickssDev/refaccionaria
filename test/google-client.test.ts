import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Bindings } from '../src/server/env'
import { authApp } from './helpers/auth'

// Spec 005, CA1, CA3 y CA14 (TM2, TM10): lo que se le pide a Google y qué respuestas se aceptan.

const ID = 'cliente-de-prueba.apps.googleusercontent.com'
const ENV = { ENVIRONMENT: 'production', SITE_URL: 'https://refaccionaria.example/', GOOGLE_CLIENT_ID: ID, GOOGLE_CLIENT_SECRET: 'secreto-de-prueba' }
const RETURN = 'https://refaccionaria.example/login/google/regreso'
const ATTEMPT = { state: 's'.repeat(43), nonce: 'n'.repeat(43), verifier: 'v'.repeat(43), volver: null, expires: 0 }
const NOW = new Date('2026-12-29T18:00:00.000Z')
const exp = NOW.getTime() / 1000 + 3600
const CLAIMS = { iss: 'https://accounts.google.com', aud: ID, exp, nonce: ATTEMPT.nonce, sub: '1234567890', email: 'Daniel@Gmail.com', email_verified: true, name: 'Daniel Muñoz 🏍️' }

const b64 = (v: unknown) => btoa(String.fromCharCode(...new TextEncoder().encode(typeof v === 'string' ? v : JSON.stringify(v)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const token = (claims: unknown) => `${b64({ alg: 'RS256' })}.${b64(claims)}.firma`
const clientFor = async (env: Partial<Bindings> = {}) => (await import('../src/server/auth/google')).googleFor({ ...ENV, ...env })
async function identify(reply: () => Promise<Response>) {
  const fetchMock = vi.fn<typeof fetch>(reply)
  vi.stubGlobal('fetch', fetchMock)
  const client = await clientFor()
  if (client === null) throw new Error('sin configurar')
  return { fetchMock, result: await client.identify('codigo-de-google', ATTEMPT, NOW) }
}
const answer = (claims: unknown) => identify(() => Promise.resolve(Response.json({ access_token: 'otro', id_token: token(claims) })))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('dirección de inicio (CA1)', () => {
  it('lleva PKCE S256, `state`, `nonce`, los tres alcances y ningún secreto', async () => {
    const url = new URL((await (await clientFor())?.startUrl(ATTEMPT)) ?? '')
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ATTEMPT.verifier)))
    expect(Object.fromEntries(url.searchParams)).toEqual({
      client_id: ID,
      redirect_uri: RETURN,
      response_type: 'code',
      scope: 'openid email profile',
      state: ATTEMPT.state,
      nonce: ATTEMPT.nonce,
      code_challenge: btoa(String.fromCharCode(...digest)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', ''),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    })
    expect(url.href).not.toContain(ATTEMPT.verifier)
    expect(url.href).not.toContain('secreto')
  })
})

describe('intercambio (CA1, CA14)', () => {
  it('envía el código, el verificador y la misma dirección de regreso, con tope de 10 segundos', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    const { fetchMock, result } = await answer(CLAIMS)
    expect(result).toEqual({ sub: '1234567890', email: 'daniel@gmail.com', email_verified: true, name: 'Daniel Muñoz 🏍️', hd: undefined })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect([url, init?.method, init?.redirect]).toEqual(['https://oauth2.googleapis.com/token', 'POST', 'manual'])
    expect(Object.fromEntries(new URLSearchParams(String(init?.body)))).toEqual({
      grant_type: 'authorization_code',
      code: 'codigo-de-google',
      client_id: ID,
      client_secret: 'secreto-de-prueba',
      redirect_uri: RETURN,
      code_verifier: ATTEMPT.verifier,
    })
    expect(timeout).toHaveBeenCalledWith(10_000)
    expect(init?.signal).toBe(timeout.mock.results[0]?.value)
  })

  it('trae el dominio de Workspace, el emisor corto sirve y un nombre raro se descarta', async () => {
    expect((await answer({ ...CLAIMS, iss: 'accounts.google.com', hd: 'taller.example', name: 7 })).result).toMatchObject({ hd: 'taller.example', name: undefined })
  })

  it.each([
    ['otro emisor', { iss: 'https://accounts.google.com.atacante.test' }],
    ['otra aplicación', { aud: 'otra.apps.googleusercontent.com' }],
    ['varios destinatarios', { aud: [ID, 'otra'] }],
    ['otro `nonce`', { nonce: 'x'.repeat(43) }],
    ['sin `nonce`', { nonce: undefined }],
    ['vencido', { exp: NOW.getTime() / 1000 }],
    ['sin vencimiento', { exp: undefined }],
    ['sin `sub`', { sub: '' }],
    ['correo mal formado', { email: 'daniel' }],
    ['confirmación que no es booleana', { email_verified: 'true' }],
  ])('rechaza un `id_token` con %s (TM2)', async (_, change) => {
    expect((await answer({ ...CLAIMS, ...change })).result).toEqual({ failure: 'invalid' })
  })

  it.each([
    ['cuerpo que no es JSON', '<html>'],
    ['sin `id_token`', '{}'],
    ['dos partes', JSON.stringify({ id_token: `a.${b64(CLAIMS)}` })],
    ['base64 roto', JSON.stringify({ id_token: 'a.%%%.c' })],
    ['datos que no son JSON', JSON.stringify({ id_token: `a.${b64('hola')}.c` })],
    ['nulo', 'null'],
  ])('rechaza una respuesta mal formada: %s', async (_, body) => {
    expect((await identify(() => Promise.resolve(new Response(body)))).result).toEqual({ failure: 'invalid' })
  })

  it.each([302, 400, 401, 500])('un %i de Google es un rechazo, aunque traiga un `id_token`', async (status) => {
    expect((await identify(() => Promise.resolve(Response.json({ id_token: token(CLAIMS) }, { status })))).result).toEqual({ failure: 'rejected' })
  })

  it('distingue el corte por tiempo de una falla de red, también a media respuesta', async () => {
    const late = new DOMException('tarde', 'TimeoutError')
    expect((await identify(() => Promise.reject(late))).result).toEqual({ failure: 'timeout' })
    expect((await identify(() => Promise.resolve(new Response(new ReadableStream({ start: (c) => c.error(late) }))))).result).toEqual({ failure: 'timeout' })
    expect((await identify(() => Promise.reject(new TypeError('red')))).result).toEqual({ failure: 'network' })
  })
})

describe('configuración (CA3, TM10)', () => {
  it('sin sus dos variables, o fuera de local sin SITE_URL, no está configurado', async () => {
    expect(await clientFor()).not.toBeNull()
    for (const change of [{ GOOGLE_CLIENT_ID: '' }, { GOOGLE_CLIENT_SECRET: undefined }, { SITE_URL: '' }, { ENVIRONMENT: 'staging', SITE_URL: 'x' }]) expect(await clientFor(change), JSON.stringify(change)).toBeNull()
  })

  it('en local vuelve al equipo', async () => {
    const url = new URL((await (await clientFor({ ENVIRONMENT: 'local', SITE_URL: '' }))?.startUrl(ATTEMPT)) ?? '')
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:5173/login/google/regreso')
  })

  it('la app usa sus variables, y otro `Host` no cambia la dirección de regreso', async () => {
    const site = await authApp({ bindings: ENV, google: undefined })
    const res = await site.get('/login/google', { headers: { Host: 'atacante.test', 'X-Forwarded-Host': 'atacante.test' } })
    expect(res.status).toBe(302)
    const url = new URL(res.headers.get('Location') ?? '')
    expect(url.origin).toBe('https://accounts.google.com')
    expect(url.searchParams.get('redirect_uri')).toBe(RETURN)
  })
})
