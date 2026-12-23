import { z } from 'zod'

/** Códigos de error de la API. Cada spec que añade uno lo registra aquí (P19). */
export const ErrorCode = z.enum(['not_found', 'internal_error', 'service_unavailable', 'unauthorized', 'forbidden', 'too_many_requests'])
export type ErrorCode = z.infer<typeof ErrorCode>

/** Cuerpo de toda respuesta de error: sin trazas ni detalles internos. */
export const ErrorResponse = z
  .object({
    error: z.object({ code: ErrorCode, message: z.string().min(1) }).strict(),
    request_id: z.string().min(1),
  })
  .strict()
export type ErrorResponse = z.infer<typeof ErrorResponse>

/** Mensajes genéricos en español (MX), uno por código. */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  not_found: 'No encontrado',
  internal_error: 'Ocurrió un error inesperado',
  service_unavailable: 'Servicio no disponible',
  unauthorized: 'Inicia sesión para continuar',
  forbidden: 'No tienes permiso para hacer esto',
  too_many_requests: 'Demasiados intentos. Espera y vuelve a intentar',
}
