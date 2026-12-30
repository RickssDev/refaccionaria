import { Hono } from 'hono'
import { serveAssets } from './assets'
import { googleFor } from './auth/google'
import { type PasswordHasher, passwordHasher } from './auth/password'
import type { AppEnv } from './env'
import { mailerFor } from './mail/mailer'
import { notFound, onError } from './errors'
import { registerPrivate } from './middleware/access'
import { requestId } from './middleware/request-id'
import { requestLog } from './middleware/request-log'
import { robots } from './middleware/robots'
import { securityHeaders } from './middleware/security-headers'
import { accountHandlers } from './routes/account'
import { ACCESS_PAGES, authRoutes } from './routes/auth'
import { catalogRoutes } from './routes/catalog'
import { health } from './routes/health'
import { home } from './routes/home'
import { localMailRoutes } from './routes/local-mail'
import { PRIVATE_ROUTES } from './routes/private-routes'
import { productFormHandlers } from './routes/product-form'
import { productHandlers } from './routes/products'
import { googleRoutes } from './routes/google'
import { recoverRoutes } from './routes/recover'
import { seoFileRoutes } from './routes/seo-files'
import type { GoogleClient, Mailer } from './ports'
import { staffHandlers } from './routes/staff'

export type CreateAppOptions = {
  /** Solo pruebas: rutas extra que se registran después de las de la app (p. ej. una que lanza). */
  extraRoutes?: (app: Hono<AppEnv>) => void
  /** Solo pruebas: reloj, para probar vencimientos sin esperar. */
  now?: () => Date
  /** Solo pruebas: hash rápido. */
  passwords?: PasswordHasher
  /** Solo pruebas: salida de correo y Google sustitutos; `null`, sin configurar. */
  mailer?: Mailer | null
  google?: GoogleClient | null
  /** Solo pruebas: trabajo diferido que se puede esperar. */
  defer?: (work: Promise<unknown>) => void
}

/** Crea la app con su cadena de middleware y rutas. */
export function createApp(options: CreateAppOptions = {}): Hono<AppEnv> {
  const app = new Hono<AppEnv>()
  const { now = () => new Date(), passwords = passwordHasher } = options
  app.use('/*', requestId)
  app.use('/*', requestLog)
  app.use('/*', securityHeaders)
  app.use('/*', async (c, next) => {
    c.set('now', now)
    c.set('passwords', passwords)
    c.set('mailer', options.mailer === undefined ? mailerFor(c.env) : options.mailer)
    c.set('google', options.google === undefined ? googleFor(c.env) : options.google)
    c.set('defer', options.defer ?? ((work) => c.executionCtx.waitUntil(work)))
    await next()
  })
  app.use('/*', robots)
  app.onError(onError)
  app.notFound(notFound)

  // Rutas públicas: cada una declarada en routes/public-routes.ts (P9).
  app.get('/', home)
  app.get('/api/health', health)
  catalogRoutes(app)
  seoFileRoutes(app)
  authRoutes(app)
  recoverRoutes(app)
  googleRoutes(app)
  // Solo en desarrollo: la build no lleva la bandeja de correos simulados (005 CA11, TM13).
  if (import.meta.env.DEV) localMailRoutes(app)

  // Rutas privadas: cada una con su permiso en routes/private-routes.ts (P9, 004 CA8).
  registerPrivate(app, PRIVATE_ROUTES, { ...accountHandlers, ...staffHandlers, ...productHandlers, ...productFormHandlers }, { pages: ACCESS_PAGES })

  options.extraRoutes?.(app)
  app.all('/*', serveAssets)
  return app
}
