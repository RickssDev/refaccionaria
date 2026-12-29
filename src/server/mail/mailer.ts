import type { Bindings } from '../env'
import type { Mailer } from '../ports'
import { outboxMailer } from './outbox'
import { resendMailer } from './resend'

/**
 * Por dónde salen los correos (spec 005, CA11; ADR 0012): en local, la bandeja; en los demás entornos, Resend si
 * están sus dos variables. `null`: no se envía nada y queda la falla. En local nunca sale un correo de verdad.
 */
export function mailerFor(env: Pick<Bindings, 'ENVIRONMENT' | 'MAIL_API_KEY' | 'MAIL_FROM'>): Mailer | null {
  if (env.ENVIRONMENT === 'local') return import.meta.env.DEV ? outboxMailer : null
  return env.MAIL_API_KEY && env.MAIL_FROM ? resendMailer(env.MAIL_API_KEY, env.MAIL_FROM) : null
}
