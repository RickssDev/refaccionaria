import type { Mail, Mailer } from '../ports'

// Bandeja de correos simulados, en memoria y solo en desarrollo (spec 005, CA11; TM13): se vacía al reiniciar `pnpm dev`.

const MAX_MAILS = 50
export type OutboxMail = Mail & { id: number }
let last = 0
const mails: OutboxMail[] = []

export const outboxMailer: Mailer = {
  async send(mail) {
    mails.unshift({ ...mail, id: ++last })
    mails.length = Math.min(mails.length, MAX_MAILS)
  },
}

/** Del más reciente al más antiguo. */
export const outboxMails = (): readonly OutboxMail[] => mails
