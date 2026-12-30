import type { Context } from 'hono'
import type { AppEnv } from '../env'
import { type Mail, MailError, type MailKind } from '../ports'
import { linkOrigin } from './site-url'
import { correoConfirmar, correoRecuperar } from './templates'

// Envío con su registro (spec 005, CA11 y CA16; TM9): tipo, cuenta y falla; nunca el correo, el enlace ni el cuerpo.

type Person = { id: string; name: string; email: string }

function failed(c: Context<AppEnv>, kind: MailKind, accountId: string, name: string, status?: number): false {
  c.get('log').error('mail.failed', { kind, account_id: accountId, error_name: name, ...(status === undefined ? {} : { status }) })
  return false
}

/** Envía y registra. Nunca lanza: una falla de correo no deshace lo que ya se hizo. */
export async function sendMail(c: Context<AppEnv>, accountId: string, mail: Mail): Promise<boolean> {
  const mailer = c.get('mailer')
  if (mailer === null) return failed(c, mail.kind, accountId, 'sin_proveedor')
  try {
    await mailer.send(mail)
  } catch (err) {
    return err instanceof MailError ? failed(c, mail.kind, accountId, err.name, err.status) : failed(c, mail.kind, accountId, 'desconocido')
  }
  c.get('log').info('mail.sent', { kind: mail.kind, account_id: accountId })
  return true
}

const LINK = {
  recuperar: { path: '/recuperar/enlace', template: correoRecuperar },
  confirmar: { path: '/confirmar', template: correoConfirmar },
}

/** Envía un correo con su enlace. Sin dirección del sitio no se envía (TM10). */
export async function sendLinkMail(c: Context<AppEnv>, person: Person, kind: keyof typeof LINK, token: string): Promise<boolean> {
  const origin = linkOrigin(c.env)
  if (origin === null) return failed(c, kind, person.id, 'sin_direccion')
  const { path, template } = LINK[kind]
  return sendMail(c, person.id, template({ to: person.email, name: person.name, url: `${origin}${path}?t=${token}` }))
}
