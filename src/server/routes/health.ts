import type { Handler } from 'hono'
import { HealthResponse } from '../../shared/schemas/health'
import type { AppEnv } from '../env'
import { errorResponse } from '../errors'

/** Salud: comprueba que la base está migrada; no revela versiones ni configuración (TM8). */
export const health: Handler<AppEnv> = async (c) => {
  try {
    await c.env.DB.prepare('SELECT COUNT(*) AS n FROM app_meta').first()
  } catch {
    c.get('log').warn('health.db_unavailable')
    return errorResponse(c, 503, 'service_unavailable')
  }
  return c.json(HealthResponse.parse({ status: 'ok', db: 'ok' }))
}
