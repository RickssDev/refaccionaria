import type { PasswordHasher } from './auth/password'
import type { Session } from './auth/session'
import type { Logger } from './observability/logger'
import type { GoogleClient, Mailer } from './ports'

/** Entornos de despliegue reconocidos (`vars.ENVIRONMENT` en wrangler.jsonc). */
export type Environment = 'local' | 'staging' | 'production'

/** Bindings y variables del Worker. Se declaran aquí, no desde los tipos generados. */
export type Bindings = {
  DB: D1Database
  ASSETS: Fetcher
  ENVIRONMENT: string
  LOG_LEVEL: string
  SITE_URL: string
  /** Opcionales (spec 005): sin las de Google no hay botón; sin las de correo, fuera de local no se envía nada. */
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  MAIL_API_KEY?: string
  MAIL_FROM?: string
}

/** Variables por petición que fijan los middlewares. */
export type Variables = {
  requestId: string
  log: Logger
  /** Hora de la petición; las pruebas la fijan. */
  now: () => Date
  passwords: PasswordHasher
  /** `null`: no hay por dónde enviar. */
  mailer: Mailer | null
  /** `null`: Google no está configurado. */
  google: GoogleClient | null
  /** Termina un trabajo después de responder. */
  defer: (work: Promise<unknown>) => void
  /** Solo en rutas privadas, después del control de acceso. */
  session?: Session
}

export type AppEnv = { Bindings: Bindings; Variables: Variables }

declare global {
  /** Lo que Vite pone en `import.meta.env`: en la build, `DEV` es `false` y lo que depende de él se elimina. */
  interface ImportMetaEnv {
    DEV: boolean
  }
  interface ImportMeta {
    readonly env: ImportMetaEnv
  }
}
