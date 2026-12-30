import { MailError, type Mailer } from '../ports'

const TIMEOUT_MS = 10_000

/** Salida por la API de Resend (ADR 0012), sin librería. La respuesta del proveedor nunca sale de aquí. */
export const resendMailer = (apiKey: string, from: string): Mailer => ({
  async send({ to, subject, html, text }) {
    let res: Response
    try {
      res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'User-Agent': 'refaccionaria-web' },
        body: JSON.stringify({ from, to: [to], subject, html, text }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (err) {
      throw new MailError(err instanceof Error && err.name === 'TimeoutError' ? 'sin_respuesta' : 'conexion')
    }
    await res.body?.cancel()
    if (!res.ok) throw new MailError('proveedor', res.status)
  },
})
