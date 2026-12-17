import { Hono } from 'hono'
import { serveAssets } from './assets'
import type { AppEnv } from './env'
import { notFound, onError } from './errors'
import { requestId } from './middleware/request-id'
import { requestLog } from './middleware/request-log'
import { robots } from './middleware/robots'
import { securityHeaders } from './middleware/security-headers'
import { construccionPage } from './pages/construccion'
import { catalogRoutes } from './routes/catalog'
import { health } from './routes/health'
import { seoFileRoutes } from './routes/seo-files'

export type CreateAppOptions = {
  /** Solo pruebas: rutas extra que se registran después de las de la app (p. ej. una que lanza). */
  extraRoutes?: (app: Hono<AppEnv>) => void
}

/** Crea la app con su cadena de middleware y rutas. */
export function createApp(options: CreateAppOptions = {}): Hono<AppEnv> {
  const app = new Hono<AppEnv>()
  app.use('/*', requestId)
  app.use('/*', requestLog)
  app.use('/*', securityHeaders)
  app.use('/*', robots)
  app.onError(onError)
  app.notFound(notFound)

  // Rutas públicas: cada una declarada en routes/public-routes.ts (P9).
  app.get('/', construccionPage)
  app.get('/api/health', health)
  catalogRoutes(app)
  seoFileRoutes(app)

  options.extraRoutes?.(app)
  app.all('/*', serveAssets)
  return app
}
