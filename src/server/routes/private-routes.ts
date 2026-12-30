import type { Permission } from '../../shared/auth/permissions'

export type PrivateRoute = { method: 'GET' | 'POST'; path: string; permission: Permission }

/** Rutas privadas con el permiso que exigen (P9, spec 004 CA8). Única forma de darlas de alta: `registerPrivate`. */
export const PRIVATE_ROUTES = [
  { method: 'GET', path: '/cuenta', permission: 'cuenta:ver' },
  { method: 'GET', path: '/contrasena', permission: 'contrasena:cambiar' },
  { method: 'POST', path: '/contrasena', permission: 'contrasena:cambiar' },
  // Spec 005: confirmar el correo, pedir otro enlace y crear una contraseña.
  { method: 'GET', path: '/confirmar-correo', permission: 'correo:confirmar' },
  { method: 'POST', path: '/confirmar-correo', permission: 'correo:confirmar' },
  { method: 'POST', path: '/cuenta/confirmacion', permission: 'correo:reenviar' },
  { method: 'POST', path: '/cuenta/crear-contrasena', permission: 'contrasena:crear' },
  { method: 'GET', path: '/empleado', permission: 'panel_empleado:ver' },
  { method: 'GET', path: '/admin', permission: 'panel_admin:ver' },
  { method: 'GET', path: '/admin/personal', permission: 'personal:administrar' },
  { method: 'GET', path: '/admin/personal/alta', permission: 'personal:administrar' },
  { method: 'POST', path: '/admin/personal/alta', permission: 'personal:administrar' },
  { method: 'POST', path: '/admin/personal/:id/temporal', permission: 'personal:administrar' },
  { method: 'POST', path: '/admin/personal/:id/rol', permission: 'personal:administrar' },
  { method: 'POST', path: '/admin/personal/:id/estado', permission: 'personal:administrar' },
  // Spec 007: el empleado consulta; ver ocultas o cambiar un precio lo comprueba además el manejador.
  { method: 'GET', path: '/productos', permission: 'productos:ver' },
  // Antes que `/productos/:slug`: ninguna pieza recibe esa dirección.
  { method: 'GET', path: '/productos/nueva', permission: 'productos:administrar' },
  { method: 'POST', path: '/productos/nueva', permission: 'productos:administrar' },
  { method: 'GET', path: '/productos/:slug', permission: 'productos:ver' },
  { method: 'GET', path: '/productos/:slug/editar', permission: 'productos:administrar' },
  { method: 'POST', path: '/productos/:slug/editar', permission: 'productos:administrar' },
  { method: 'POST', path: '/productos/:slug/precio', permission: 'productos:administrar' },
  { method: 'POST', path: '/productos/:slug/estado', permission: 'productos:administrar' },
] as const satisfies readonly PrivateRoute[]
