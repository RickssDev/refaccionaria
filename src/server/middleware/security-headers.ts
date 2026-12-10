import type { MiddlewareHandler } from 'hono'
import type { AppEnv } from '../env'

/** CSP única para todos los entornos: staging y producción nunca la relajan (TM7). */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ')

const HSTS = 'max-age=31536000; includeSubDomains'

/** Sin cámara, micrófono ni ubicación: la tienda no los usa (R23). */
const PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=()'

/** Cabeceras de seguridad en toda respuesta, también en estáticos y errores. Sin CORS. */
export const securityHeaders: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next()
  const h = c.res.headers
  h.set('Content-Security-Policy', CONTENT_SECURITY_POLICY)
  h.set('X-Frame-Options', 'DENY')
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  h.set('Permissions-Policy', PERMISSIONS_POLICY)
  h.set('Cross-Origin-Opener-Policy', 'same-origin')
  if (c.env.ENVIRONMENT === 'production') h.set('Strict-Transport-Security', HSTS)
}
