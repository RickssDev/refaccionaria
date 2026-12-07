import { z } from 'zod'

/** Respuesta de `GET /api/health`: solo el estado, nunca versiones ni configuración. */
export const HealthResponse = z.object({ status: z.literal('ok'), db: z.literal('ok') }).strict()
export type HealthResponse = z.infer<typeof HealthResponse>
