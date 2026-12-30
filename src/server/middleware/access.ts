import type { Context, Hono, MiddlewareHandler } from 'hono'
import { type Permission, can } from '../../shared/auth/permissions'
import { type Session, clearSessionCookie, maxAgeFor, readSession, sessionToken, setSessionCookie } from '../auth/session'
import type { AppEnv } from '../env'
import { createLogger, parseLogLevel } from '../observability/logger'
import type { PrivateRoute } from '../routes/private-routes'

// Control de acceso (spec 004, CA8 y CA12; TM4, TM6). Reglas en orden: origen, sesión, contraseña pendiente y rol.

type Page = Response | Promise<Response>
export type PrivateHandler = (c: Context<AppEnv>) => Page
/** Páginas de los rechazos. Se reciben para que el control no dependa de ellas. */
export type AccessPages = {
  /** Entrar, con 401: la sesión no existe o ya no sirve. `volver`: página a la que regresar. */
  login: (c: Context<AppEnv>, volver: string | null) => Page
  /** `permission`: el que le falta a su rol; sin él, el rechazo es por otra razón. */
  forbidden: (c: Context<AppEnv>, permission?: Permission) => Page
  unavailable: (c: Context<AppEnv>) => Page
}
export type AccessOptions = { pages: AccessPages; now?: () => Date }

type DeniedReason = 'no_login' | 'role' | 'origin' | 'must_change'
/** Ruta registrada, sin identificadores (P14). */
const denied = (c: Context<AppEnv>, route: string, reason: DeniedReason) => c.get('log').warn('access.denied', { route, reason })

/** Error de D1 que impide comprobar o guardar: 503, nunca acceso. */
export function unavailable(c: Context<AppEnv>, route: string, err: unknown, pages: Pick<AccessPages, 'unavailable'>): Page {
  c.get('log').error('auth.unavailable', { route, error_name: err instanceof Error ? err.name : 'unknown' })
  c.header('Retry-After', '60')
  return pages.unavailable(c)
}
const isDatabaseError = (err: unknown) => err instanceof Error && err.message.includes('D1_ERROR')

/** Limpieza después de guardar: si la base falla ahí, se registra y la respuesta sigue diciendo lo que sí pasó. */
export async function afterSaving(c: Context<AppEnv>, work: () => Promise<void>): Promise<void> {
  try {
    await work()
  } catch (err) {
    if (!isDatabaseError(err)) throw err
    c.get('log').warn('auth.cleanup_failed', { error_name: err instanceof Error ? err.name : 'unknown' })
  }
}

/** ¿La operación salió de este sitio? `Sec-Fetch-Site` y, si falta, el host de `Origin` (TM6). */
export function isSameOrigin(c: Context<AppEnv>): boolean {
  const site = c.req.header('Sec-Fetch-Site')
  if (site !== undefined) return site === 'same-origin'
  try {
    return new URL(c.req.header('Origin') ?? '').host === new URL(c.req.url).host
  } catch {
    return false
  }
}

/** Un formulario cabe de sobra en 16 KB (TM12); el que necesita más lo pide al leerlo. */
const MAX_FORM_BYTES = 16_384

/** Campos del formulario enviado, o `null` si pasa de su tamaño: deja de leer en cuanto lo sabe. */
export async function readForm(c: Context<AppEnv>, maxBytes = MAX_FORM_BYTES): Promise<Record<string, string> | null> {
  if (Number(c.req.header('Content-Length') ?? 0) > maxBytes) return null
  const reader = c.req.raw.body?.getReader()
  const decoder = new TextDecoder()
  let text = ''
  let size = 0
  for (let part = await reader?.read(); part?.value !== undefined; part = await reader?.read()) {
    size += part.value.byteLength
    if (size > maxBytes) {
      await reader?.cancel()
      return null
    }
    text += decoder.decode(part.value, { stream: true })
  }
  return Object.fromEntries(new URLSearchParams(text + decoder.decode()))
}

/** Rutas de acceso públicas: `no-store`, origen en todo `POST` y 503 si la base no responde. */
export function sameOrigin(route: string, pages: Pick<AccessPages, 'forbidden' | 'unavailable'>, handler: PrivateHandler): PrivateHandler {
  return async (c) => {
    c.header('Cache-Control', 'no-store')
    if (c.req.method === 'POST' && !isSameOrigin(c)) {
      denied(c, route, 'origin')
      return pages.forbidden(c)
    }
    try {
      return await handler(c)
    } catch (err) {
      if (!isDatabaseError(err)) throw err
      return unavailable(c, route, err, pages)
    }
  }
}

/** Página `GET` del registro a la que volver desde una ruta: ella misma, o la que la contiene. */
export function returnPage(table: readonly PrivateRoute[], path: string): string | null {
  const pages = table.filter((r) => r.method === 'GET' && !r.path.includes(':') && (path === r.path || path.startsWith(`${r.path}/`)))
  return pages.sort((a, b) => b.path.length - a.path.length)[0]?.path ?? null
}

function guard(route: PrivateRoute, table: readonly PrivateRoute[], { pages, now }: AccessOptions): MiddlewareHandler<AppEnv> {
  const isGet = route.method === 'GET'
  return async (c, next) => {
    c.header('Cache-Control', 'no-store')
    if (!isGet && !isSameOrigin(c)) {
      denied(c, route.path, 'origin')
      return pages.forbidden(c)
    }

    const token = sessionToken(c)
    let session: Session | null = null
    try {
      if (token !== null) session = await readSession(c.env.DB, token, (now ?? c.get('now'))())
    } catch (err) {
      return unavailable(c, route.path, err, pages)
    }
    if (session === null) {
      denied(c, route.path, 'no_login')
      const volver = returnPage(table, route.path)
      // En un GET la cookie vencida se queda: la página de entrar avisa que la sesión terminó y la borra.
      if (isGet) return c.redirect(volver === null ? '/login' : `/login?volver=${encodeURIComponent(volver)}`, 302)
      if (token !== null) clearSessionCookie(c)
      return pages.login(c, volver)
    }

    const { account } = session
    c.set('session', session)
    c.set('log', createLogger({ level: parseLogLevel(c.env.LOG_LEVEL), requestId: c.get('requestId'), actorId: account.id }))
    if (session.renewed && token !== null) setSessionCookie(c, token, maxAgeFor(account.role))

    if (account.must_change_password && route.permission !== 'contrasena:cambiar') {
      if (isGet) return c.redirect('/contrasena', 302)
      denied(c, route.path, 'must_change')
      return pages.forbidden(c)
    }
    if (!can(account.role, route.permission)) {
      denied(c, route.path, 'role')
      return pages.forbidden(c, route.permission)
    }
    await next()
  }
}

/** Rechazo por rol desde un manejador: la ruta la ven varios roles, pero no todo lo que se le puede pedir (007 TM2). */
class RoleDenied extends Error {
  constructor(readonly permission: Permission) {
    super('sin permiso')
  }
}
/** Detiene la petición con 403 y su registro si el rol de la sesión no tiene ese permiso. */
export function requirePermission(c: Context<AppEnv>, permission: Permission): void {
  const role = c.get('session')?.account.role
  if (role === undefined || !can(role, permission)) throw new RoleDenied(permission)
}

/** Da de alta las rutas de la tabla con su control. Una ruta sin permiso o sin manejador impide arrancar (CA8). */
export function registerPrivate(app: Hono<AppEnv>, table: readonly PrivateRoute[], handlers: Record<string, PrivateHandler>, options: AccessOptions): void {
  const declared = new Set(table.map((r) => `${r.method} ${r.path}`))
  for (const key of Object.keys(handlers)) if (!declared.has(key)) throw new Error(`Ruta privada sin permiso declarado: ${key}`)
  for (const route of table) {
    const handler = handlers[`${route.method} ${route.path}`]
    if (handler === undefined) throw new Error(`Ruta privada sin manejador: ${route.method} ${route.path}`)
    app.on(route.method, route.path, guard(route, table, options), async (c) => {
      try {
        return await handler(c)
      } catch (err) {
        if (err instanceof RoleDenied) {
          denied(c, route.path, 'role')
          return options.pages.forbidden(c, err.permission)
        }
        if (!isDatabaseError(err)) throw err
        return unavailable(c, route.path, err, options.pages)
      }
    })
  }
}
