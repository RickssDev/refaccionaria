// Servicios externos detrás de una interfaz (spec 005, ADR 0011 y 0012): las pruebas los sustituyen.

import type { GoogleAttempt, GoogleClaims } from '../shared/schemas/auth'

export type MailKind = 'recuperar' | 'confirmar' | 'aviso'
/** Correo listo para enviar. El asunto nunca lleva datos de la persona. */
export type Mail = { kind: MailKind; to: string; subject: string; html: string; text: string }

/** El envío falló. Solo el nombre y el estado HTTP llegan a los registros: nunca la respuesta del proveedor. */
export class MailError extends Error {
  readonly status: number | undefined
  constructor(name: string, status?: number) {
    super(name)
    this.name = name
    this.status = status
  }
}

export interface Mailer {
  /** Lanza `MailError` si no se pudo enviar. */
  send(mail: Mail): Promise<void>
}

export type GoogleIdentity = Pick<GoogleClaims, 'sub' | 'email' | 'email_verified' | 'name' | 'hd'>
/** Por qué no sirvió la respuesta de Google. */
export type GoogleFailure = 'timeout' | 'network' | 'rejected' | 'invalid'

export interface GoogleClient {
  /** Dirección de Google donde la persona elige su cuenta. */
  startUrl(attempt: GoogleAttempt): Promise<string>
  /** Cambia el código por la identidad de la persona, ya comprobada. */
  identify(code: string, attempt: GoogleAttempt, now: Date): Promise<GoogleIdentity | { failure: GoogleFailure }>
}
