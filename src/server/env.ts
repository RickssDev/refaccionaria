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
}

export type AppEnv = { Bindings: Bindings; Variables: Variables }
