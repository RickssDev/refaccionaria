import type { Context, ErrorHandler, NotFoundHandler } from 'hono'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { ERROR_MESSAGES, type ErrorCode, type ErrorResponse } from '../shared/schemas/error'
import type { AppEnv } from './env'
import { notFoundPage } from './pages/no-encontrado'

/** Respuesta de error común: código, mensaje genérico y `request_id`; nunca detalles internos. */
export function errorResponse(c: Context<AppEnv>, status: ContentfulStatusCode, code: ErrorCode): Response {
  const body: ErrorResponse = { error: { code, message: ERROR_MESSAGES[code] }, request_id: c.get('requestId') }
  return c.json(body, status)
}

/** Solo los marcos `at …` de la traza: el encabezado repite el mensaje, que puede llevar datos (TM6). */
function stackFrames(stack: string | undefined): string | undefined {
  if (stack === undefined) return undefined
  return stack
    .split('\n')
    .filter((line) => /^\s+at /.test(line))
    .join('\n')
}

/** Error inesperado: el log lleva el tipo y la traza, sin el mensaje; el cliente recibe un 500 genérico (TM5). */
export const onError: ErrorHandler<AppEnv> = (err, c) => {
  c.get('log').error('request.failed', { error_name: err.name, stack: stackFrames(err.stack) })
  return errorResponse(c, 500, 'internal_error')
}

/** ¿La petición es de la API? Allí los errores son JSON; fuera, páginas HTML (spec 003). */
export const isApiPath = (url: string) => /^\/api(\/|$)/.test(new URL(url).pathname)

/** 404: JSON con el formato común bajo `/api`; la página propia en HTML fuera de ella. */
export const notFound: NotFoundHandler<AppEnv> = (c) => (isApiPath(c.req.url) ? errorResponse(c, 404, 'not_found') : notFoundPage(c))
