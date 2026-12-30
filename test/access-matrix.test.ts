import { beforeAll, describe, expect, it } from 'vitest'
import { type TestRole, authApp, createUser, sessionCookie } from './helpers/auth'

// Spec 004, CA8 (TM4, RS2.b): cada ruta privada por cada rol. Copia escrita a mano de la tabla de la spec
// ("Seguridad y privacidad"), no la del código: si alguien cambia los permisos, esta prueba lo dice.

const ID = '019b4000-0000-7000-8000-00000000ffff'
const EXPECTED: [string, string, TestRole[]][] = [
  ['GET', '/cuenta', ['cliente']],
  ['GET', '/contrasena', ['cliente', 'empleado', 'admin']],
  ['POST', '/contrasena', ['cliente', 'empleado', 'admin']],
  // Spec 005: el personal no confirma su correo ni crea contraseña.
  ['GET', '/confirmar-correo', ['cliente']],
  ['POST', '/confirmar-correo', ['cliente']],
  ['POST', '/cuenta/confirmacion', ['cliente']],
  ['POST', '/cuenta/crear-contrasena', ['cliente']],
  ['GET', '/empleado', ['empleado', 'admin']],
  ['GET', '/admin', ['admin']],
  ['GET', '/admin/personal', ['admin']],
  ['GET', '/admin/personal/alta', ['admin']],
  ['POST', '/admin/personal/alta', ['admin']],
  ['POST', '/admin/personal/:id/temporal', ['admin']],
  ['POST', '/admin/personal/:id/rol', ['admin']],
  ['POST', '/admin/personal/:id/estado', ['admin']],
  // Spec 007: el empleado solo consulta.
  ['GET', '/productos', ['empleado', 'admin']],
  ['GET', '/productos/:slug', ['empleado', 'admin']],
  ['GET', '/productos/nueva', ['admin']],
  ['POST', '/productos/nueva', ['admin']],
  ['GET', '/productos/:slug/editar', ['admin']],
  ['POST', '/productos/:slug/editar', ['admin']],
  ['POST', '/productos/:slug/precio', ['admin']],
  ['POST', '/productos/:slug/estado', ['admin']],
]
const ROLES: TestRole[] = ['cliente', 'empleado', 'admin']

let site: Awaited<ReturnType<typeof authApp>>
const cookies = {} as Record<TestRole | 'temporal', string>
beforeAll(async () => {
  site = await authApp()
  for (const role of ROLES) cookies[role] = await site.login(await createUser({ role }))
  const tempExpiresAt = new Date(site.clock.now().getTime() + 3_600_000).toISOString()
  const pending = await createUser({ role: 'admin', mustChange: true, tempExpiresAt })
  cookies.temporal = sessionCookie(await site.post('/login', { correo: pending.email, clave: pending.password })) ?? ''
})
/** Una página con parámetro vuelve a la que la contiene: la pieza pudo dejar de existir. */
const volverA = (path: string) => (path.startsWith('/productos/:') ? '/productos' : path)
const send = (method: string, path: string, cookie?: string) => {
  const url = path.replace(':id', ID).replace(':slug', 'no-existe')
  return method === 'GET' ? site.get(url, { cookie }) : site.post(url, {}, { cookie })
}

it('el registro de rutas privadas tiene exactamente estas rutas', async () => {
  const { PRIVATE_ROUTES } = await import('../src/server/routes/private-routes')
  expect(PRIVATE_ROUTES.map((r) => `${r.method} ${r.path}`).sort()).toEqual(EXPECTED.map(([m, p]) => `${m} ${p}`).sort())
})

describe.each(EXPECTED)('%s %s', (method, path, allowed) => {
  it.each(ROLES)('como %s', async (role) => {
    const res = await send(method, path, cookies[role])
    if (!allowed.includes(role)) {
      expect(res.status).toBe(403)
      return
    }
    // Permitido: la ruta contesta lo suyo (200, 302 o 303 a su página, 404, 410 o 422 por lo que falta), nunca un rechazo.
    expect([200, 302, 303, 404, 410, 422]).toContain(res.status)
    expect(res.headers.get('Location') ?? '').not.toMatch(/^\/login/)
  })

  it('sin sesión', async () => {
    const res = await send(method, path)
    if (method === 'GET') expect([res.status, res.headers.get('Location')]).toEqual([302, `/login?volver=${encodeURIComponent(volverA(path))}`])
    else expect(res.status).toBe(401)
  })

  it('con contraseña temporal pendiente', async () => {
    const res = await send(method, path, cookies.temporal)
    if (path === '/contrasena') expect(res.status).toBe(method === 'GET' ? 200 : 422)
    else if (method === 'GET') expect([res.status, res.headers.get('Location')]).toEqual([302, '/contrasena'])
    else expect(res.status).toBe(403)
  })
})
