import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Bindings } from '../src/server/env'
import { type Mail, MailError } from '../src/server/ports'
import { attr, decode, tags, text } from './helpers/catalog-fixture'
import { authApp, clearAccess, createUser } from './helpers/auth'
import { linkIn } from './helpers/correo'

// Spec 005, CA10 y CA11 (TM10, TM15; ADR 0012): qué dicen los correos, con qué dirección y por dónde salen.

const templates = () => import('../src/server/mail/templates')
const TOKEN = 'a'.repeat(43)
const AT = new Date('2026-12-29T00:42:00.000Z')
const PERSONA = { to: 'daniel@ejemplo.test', name: 'Daniel Ortega' }

type Entry = { level: string; message: string; request_id: string; context?: Record<string, unknown> }
let lines: string[] = []
beforeEach(async () => {
  await clearAccess()
  lines = []
  vi.spyOn(console, 'log').mockImplementation((l: unknown) => void lines.push(String(l)))
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const entries = (message: string) => lines.map((l) => JSON.parse(l) as Entry).filter((e) => e.message === message)

describe('los tres correos (CA10)', () => {
  it('recuperar: qué pasó, el botón, cuándo vence y qué hacer si no lo pidió, en HTML y en texto', async () => {
    const { correoRecuperar } = await templates()
    const url = `https://refaccionaria.example/recuperar/enlace?t=${TOKEN}`
    const mail = correoRecuperar({ ...PERSONA, url })
    expect([mail.kind, mail.to, mail.subject]).toEqual(['recuperar', PERSONA.to, 'Pon tu contraseña nueva'])
    for (const body of [text(mail.html), mail.text.replace(/\s+/g, ' ')]) {
      expect(body).toContain('Hola, Daniel. Recibimos una solicitud para cambiar la contraseña de tu cuenta.')
      expect(body).toMatch(/Vence en 30 minutos y sirve una sola vez/)
      expect(body).toContain('¿No lo pediste? No hagas nada: tu contraseña sigue igual.')
      expect(body).toContain(url)
    }
    expect(tags(mail.html, 'a').map((a) => attr(a, 'href'))).toEqual([url])
    expect(mail.html).toMatch(/^<!doctype html>/i)
  })

  it('confirmar: para qué sirve, el botón y las 24 horas', async () => {
    const { correoConfirmar } = await templates()
    const url = `https://refaccionaria.example/confirmar?t=${TOKEN}`
    const mail = correoConfirmar({ ...PERSONA, url })
    expect([mail.kind, mail.subject]).toEqual(['confirmar', 'Confirma tu correo'])
    for (const body of [text(mail.html), mail.text.replace(/\s+/g, ' ')]) {
      expect(body).toContain('Confirma que este correo es tuyo')
      expect(body).toContain('Vence en 24 horas.')
      expect(body).toContain('¿No creaste esta cuenta? No la confirmes.')
      expect(body).toContain(url)
    }
  })

  it.each([
    ['clave', 'Cambió tu contraseña', 'La contraseña de tu cuenta cambió el 28 de diciembre de 2026 a las 18:42.'],
    ['temporal', 'Cambió tu contraseña', 'La cambió un admin'],
    ['google', 'Tu cuenta ya entra con Google', '28 de diciembre de 2026 a las 18:42'],
  ] as const)('aviso "%s": qué cambió, cuándo y qué hacer, sin enlaces', async (cambio, subject, dice) => {
    const { correoAviso } = await templates()
    const mail = correoAviso({ ...PERSONA, cambio, at: AT })
    expect([mail.kind, mail.subject]).toEqual(['aviso', subject])
    for (const body of [text(mail.html), mail.text.replace(/\s+/g, ' ')]) {
      expect(body).toContain(dice)
      expect(body).toContain('28 de diciembre de 2026 a las 18:42')
      expect(body).toContain('¿No fuiste tú?')
      expect(body).toContain('Si tienes tu cuenta abierta, sal primero. En "Entrar", elige "¿Olvidaste tu contraseña?"')
      expect(body).not.toContain('También desconectamos Google')
    }
    expect(mail.html + mail.text).not.toMatch(/<a\b|https?:|[?&]t=/)
  })

  it('el aviso de una recuperación dice que Google se desconectó, solo si la cuenta entraba con él', async () => {
    const { correoAviso } = await templates()
    const con = correoAviso({ ...PERSONA, cambio: 'clave', at: AT, googleDesconectado: true })
    for (const body of [text(con.html), con.text.replace(/\s+/g, ' ')]) expect(body).toContain('También desconectamos Google de tu cuenta. Para volver a usarlo, elige "Continuar con Google" al entrar.')
  })

  it.each(['https://malo.example/premio', 'malo.example', 'www.malo.example Pérez', 'ana@malo.example', 'Gana$1000', 'x'.repeat(60)])('el nombre "%s" no llega al correo de nadie (TM15)', async (name) => {
    const { correoAviso, correoConfirmar, correoRecuperar } = await templates()
    const url = `https://refaccionaria.example/x?t=${TOKEN}`
    for (const mail of [correoRecuperar({ to: 'a@b.test', name, url }), correoConfirmar({ to: 'a@b.test', name, url }), correoAviso({ to: 'a@b.test', name, cambio: 'clave', at: AT })]) {
      for (const body of [text(mail.html), mail.text]) {
        expect(body).toContain('Hola. ')
        expect(body).not.toContain(name.split(' ')[0])
      }
    }
  })

  it.each([['José Luis', 'José'], ["D'Angelo Ruiz", "D'Angelo"], ['Ana-Sofía', 'Ana-Sofía'], ['Ma. Elena', 'Ma.'], ['Nu\u0301ria', 'Nu\u0301ria']])('el nombre "%s" sí saluda', async (name, corto) => {
    const { correoAviso } = await templates()
    expect(correoAviso({ to: 'a@b.test', name, cambio: 'clave', at: AT }).text).toContain(`Hola, ${corto}. `)
  })

  it('un nombre con marcado no llega al correo, y el asunto no lleva datos (TM15)', async () => {
    const { correoAviso, correoConfirmar, correoRecuperar } = await templates()
    const name = '<img/src=x/onerror=alert(1)>'
    const url = `https://refaccionaria.example/x?t=${TOKEN}`
    for (const mail of [correoRecuperar({ to: 'a@b.test', name, url }), correoConfirmar({ to: 'a@b.test', name, url }), correoAviso({ to: 'a@b.test', name, cambio: 'clave', at: AT })]) {
      expect(mail.html).not.toContain('<img')
      expect(decode(mail.html) + mail.text).not.toContain('onerror')
      expect(mail.subject).not.toMatch(/img|a@b/)
    }
  })

  it('sin imágenes ni scripts: nada avisa que se abrió', async () => {
    const { correoRecuperar } = await templates()
    expect(correoRecuperar({ ...PERSONA, url: 'https://x.test/?t=a' }).html).not.toMatch(/<img|<script|<link|url\(/i)
  })
})

describe('dirección de los enlaces (TM10)', () => {
  const send = async (bindings: Partial<Bindings>) => {
    const user = await createUser()
    const site = await authApp({ bindings })
    await site.post('/recuperar', { correo: user.email }, { headers: { Host: 'atacante.test', 'X-Forwarded-Host': 'atacante.test' } })
    return { site, user }
  }

  it('sale de SITE_URL, no de donde llegó la petición', async () => {
    const { site } = await send({ ENVIRONMENT: 'production', SITE_URL: 'https://refaccionaria.example/' })
    expect(site.mail.sent[0]?.text).toMatch(/https:\/\/refaccionaria\.example\/recuperar\/enlace\?t=/)
    expect(JSON.stringify(site.mail.sent)).not.toMatch(/atacante|refaccionaria\.test/)
  })

  it('en local, sin SITE_URL, es la del equipo', async () => {
    const { site } = await send({})
    expect(site.mail.sent[0]?.text).toMatch(/http:\/\/localhost:5173\/recuperar\/enlace\?t=/)
  })

  it.each(['staging', 'production'])('en %s sin SITE_URL no se envía nada y queda la falla', async (ENVIRONMENT) => {
    const { site, user } = await send({ ENVIRONMENT, SITE_URL: '' })
    expect(site.mail.sent).toHaveLength(0)
    expect(entries('mail.failed')).toMatchObject([{ level: 'error', context: { kind: 'recuperar', account_id: user.id, error_name: 'sin_direccion' } }])
  })
})

describe('por dónde salen (CA11, ADR 0012)', () => {
  it('fuera de local sin proveedor: la persona ve lo mismo y queda la falla', async () => {
    const user = await createUser()
    const site = await authApp({ mailer: null, bindings: { ENVIRONMENT: 'staging', SITE_URL: 'https://refaccionaria.example' } })
    const res = await site.post('/recuperar', { correo: user.email })
    expect(res.status).toBe(200)
    expect(entries('mail.failed')).toMatchObject([{ level: 'error', request_id: res.headers.get('X-Request-Id'), context: { kind: 'recuperar', account_id: user.id, error_name: 'sin_proveedor' } }])
    expect(entries('mail.sent')).toHaveLength(0)
  })

  it('la salida depende del entorno: bandeja en local, Resend con sus dos variables y ninguna sin ellas', async () => {
    const { mailerFor } = await import('../src/server/mail/mailer')
    const keys = { MAIL_API_KEY: 're_prueba', MAIL_FROM: 'Refaccionaria <hola@refaccionaria.example>' }
    expect(mailerFor({ ENVIRONMENT: 'local' })).not.toBeNull()
    for (const ENVIRONMENT of ['staging', 'production', 'otro']) {
      expect(mailerFor({ ENVIRONMENT }), ENVIRONMENT).toBeNull()
      expect(mailerFor({ ENVIRONMENT, MAIL_API_KEY: keys.MAIL_API_KEY }), ENVIRONMENT).toBeNull()
      expect(mailerFor({ ENVIRONMENT, MAIL_FROM: keys.MAIL_FROM }), ENVIRONMENT).toBeNull()
      expect(mailerFor({ ENVIRONMENT, ...keys }), ENVIRONMENT).not.toBeNull()
    }
    // Aunque haya llaves, en local no sale ningún correo de verdad.
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await mailerFor({ ENVIRONMENT: 'local', ...keys })?.send({ kind: 'aviso', to: 'a@b.test', subject: 's', html: 'h', text: 't' })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('Resend', () => {
  const MAIL: Mail = { kind: 'aviso', to: 'daniel@ejemplo.test', subject: 'Cambió tu contraseña', html: '<p>hola</p>', text: 'hola' }
  const send = async (reply: () => Promise<Response>) => {
    const fetchMock = vi.fn<typeof fetch>(reply)
    vi.stubGlobal('fetch', fetchMock)
    const { resendMailer } = await import('../src/server/mail/resend')
    const result = await resendMailer('re_prueba', 'Refaccionaria <hola@refaccionaria.example>').send(MAIL).then(
      () => null,
      (e: unknown) => e,
    )
    return { fetchMock, result }
  }

  it('recibe lo que pide su API', async () => {
    const { fetchMock, result } = await send(() => Promise.resolve(Response.json({ id: 'x' })))
    expect(result).toBeNull()
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.resend.com/emails')
    expect(init?.method).toBe('POST')
    const headers = new Headers(init?.headers)
    expect(headers.get('Authorization')).toBe('Bearer re_prueba')
    expect(headers.get('Content-Type')).toBe('application/json')
    // Sin agente, Resend responde 403.
    expect(headers.get('User-Agent')?.length).toBeGreaterThan(0)
    expect(JSON.parse(String(init?.body))).toEqual({ from: 'Refaccionaria <hola@refaccionaria.example>', to: ['daniel@ejemplo.test'], subject: MAIL.subject, html: MAIL.html, text: MAIL.text })
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it.each([422, 429, 500])('un %i es una falla con su estado y sin el cuerpo', async (status) => {
    const { result } = await send(() => Promise.resolve(new Response('daniel@ejemplo.test no existe', { status })))
    expect(result).toBeInstanceOf(MailError)
    expect((result as MailError).status).toBe(status)
    expect(JSON.stringify([String(result), (result as MailError).stack])).not.toContain('daniel@')
  })

  it('un corte también falla', async () => {
    const { result } = await send(() => Promise.reject(new DOMException('daniel@ejemplo.test', 'TimeoutError')))
    expect(result).toBeInstanceOf(MailError)
    expect(String(result)).not.toContain('daniel@')
  })
})

describe('registros del envío (CA11, CA16)', () => {
  it('`mail.sent` y `mail.failed` dicen el tipo y la cuenta, y la falla su estado', async () => {
    const user = await createUser()
    const site = await authApp()
    const ok = await site.post('/recuperar', { correo: user.email })
    expect(entries('mail.sent')).toMatchObject([{ level: 'info', request_id: ok.headers.get('X-Request-Id'), context: { kind: 'recuperar', account_id: user.id } }])
    site.mail.fail()
    const ko = await site.post('/recuperar', { correo: user.email })
    expect(ko.status).toBe(200)
    expect(entries('mail.failed')).toMatchObject([{ level: 'error', context: { kind: 'recuperar', account_id: user.id, error_name: 'proveedor', status: 500 } }])
    expect(linkIn(site.mail.sent[0])).toMatch(/^\/recuperar\/enlace\?t=/)
  })
})
