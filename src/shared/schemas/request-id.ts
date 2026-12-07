import { z } from 'zod'

/** Identificador de petición (`X-Request-Id`): solo un UUID se acepta del cliente. */
export const RequestId = z.uuid()
export type RequestId = z.infer<typeof RequestId>
