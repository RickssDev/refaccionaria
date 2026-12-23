import type { PasswordHasher } from './auth/password'
import type { Session } from './auth/session'
import type { Logger } from './observability/logger'

/** Entornos de despliegue reconocidos (`vars.ENVIRONMENT` en wrangler.jsonc). */
export type Environment = 'local' | 'staging' | 'production'

/** Bindings y variables del Worker. Se declaran aquí, no desde los tipos generados. */
export type Bindings = {
  DB: D1Database
  ASSETS: Fetcher
  ENVIRONMENT: string
  LOG_LEVEL: string
  SITE_URL: string
}

/** Variables por petición que fijan los middlewares. */
export type Variables = {
  requestId: string
  log: Logger
  /** Hora de la petición; las pruebas la fijan. */
  now: () => Date
  passwords: PasswordHasher
  /** Solo en rutas privadas, después del control de acceso. */
  session?: Session
}

export type AppEnv = { Bindings: Bindings; Variables: Variables }
