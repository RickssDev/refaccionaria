import { Hono } from 'hono'
import type { AppEnv } from './env'

export type CreateAppOptions = {
  /** Solo pruebas: rutas extra que se registran después de las de la app (p. ej. una que lanza). */
  extraRoutes?: (app: Hono<AppEnv>) => void
}

/** Crea la app con su cadena de middleware y rutas. */
export function createApp(options: CreateAppOptions = {}): Hono<AppEnv> {
  const app = new Hono<AppEnv>()
  options.extraRoutes?.(app)
  return app
}
