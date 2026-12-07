import type { MiddlewareHandler } from 'hono'
import { RequestId } from '../../shared/schemas/request-id'
import type { AppEnv } from '../env'

export const REQUEST_ID_HEADER = 'X-Request-Id'

/** Conserva el `X-Request-Id` del cliente solo si es un UUID; si no, genera uno (TM4). */
export const requestId: MiddlewareHandler<AppEnv> = async (c, next) => {
  const incoming = RequestId.safeParse(c.req.header(REQUEST_ID_HEADER))
  const id = incoming.success ? incoming.data : crypto.randomUUID()
  c.set('requestId', id)
  await next()
  c.res.headers.set(REQUEST_ID_HEADER, id)
}
