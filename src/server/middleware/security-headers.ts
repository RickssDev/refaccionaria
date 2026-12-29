import type { Context, MiddlewareHandler } from 'hono'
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

/** Correo simulado: lleva estilos en línea. Solo existe en desarrollo; en la build, esta excepción se elimina (TM13). */
const LOCAL_MAIL = /^\/correos-locales\/\d+$/
const policyFor = (c: Context<AppEnv>) =>
  import.meta.env.DEV && c.env.ENVIRONMENT === 'local' && LOCAL_MAIL.test(c.req.path)
    ? CONTENT_SECURITY_POLICY.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'")
    : CONTENT_SECURITY_POLICY

const HSTS = 'max-age=31536000; includeSubDomains'

/** Sin cámara, micrófono ni ubicación: la tienda no los usa (R23). */
const PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=()'

/** Cabeceras de seguridad en toda respuesta, también en estáticos y errores. Sin CORS. */
export const securityHeaders: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next()
  const h = c.res.headers
  h.set('Content-Security-Policy', policyFor(c))
  h.set('X-Frame-Options', 'DENY')
  h.set('X-Content-Type-Options', 'nosniff')
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  h.set('Permissions-Policy', PERMISSIONS_POLICY)
  h.set('Cross-Origin-Opener-Policy', 'same-origin')
  if (c.env.ENVIRONMENT === 'production') h.set('Strict-Transport-Security', HSTS)
}
