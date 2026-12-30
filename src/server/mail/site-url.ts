import type { Bindings } from '../env'
import { siteUrl } from '../middleware/robots'

/** Dirección del servidor de desarrollo (`pnpm dev`). */
const LOCAL_ORIGIN = 'http://localhost:5173'

/**
 * Origen de los enlaces de los correos y del regreso de Google (spec 005, TM10). Nunca sale de la petición: un
 * `Host` ajeno pondría el token en el sitio de otro. `null`: falta `SITE_URL` fuera de local.
 */
export function linkOrigin(env: Pick<Bindings, 'ENVIRONMENT' | 'SITE_URL'>): string | null {
  return siteUrl(env.SITE_URL) ?? (env.ENVIRONMENT === 'local' ? LOCAL_ORIGIN : null)
}
