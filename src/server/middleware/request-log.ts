import type { MiddlewareHandler } from 'hono'
import type { AppEnv } from '../env'
import { createLogger, parseLogLevel } from '../observability/logger'

/** Crea el logger de la petición y registra una línea al terminar (ruta sin query string). */
export const requestLog: MiddlewareHandler<AppEnv> = async (c, next) => {
  c.set('log', createLogger({ level: parseLogLevel(c.env.LOG_LEVEL), requestId: c.get('requestId') }))
  const start = Date.now()
  await next()
  // El vigente: el control de acceso lo cambia por uno con `actor_id` (spec 004).
  c.get('log').info('request.completed', {
    method: c.req.method,
    path: new URL(c.req.url).pathname,
    status: c.res.status,
    duration_ms: Date.now() - start,
  })
}
