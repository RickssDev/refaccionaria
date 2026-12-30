import type { Role } from '../schemas/auth'

/** Qué puede hacer cada rol (spec 004, CA8; RS2.a). Única definición: la usan el servidor y, cuando exista, la SPA. */
export const PERMISSIONS = {
  'cuenta:ver': ['cliente'],
  // Spec 005: el personal no confirma su correo y siempre tiene contraseña.
  'correo:confirmar': ['cliente'],
  'correo:reenviar': ['cliente'],
  'contrasena:crear': ['cliente'],
  'contrasena:cambiar': ['cliente', 'empleado', 'admin'],
  'panel_empleado:ver': ['empleado', 'admin'],
  'panel_admin:ver': ['admin'],
  'personal:administrar': ['admin'],
  // Spec 007: el empleado consulta las piezas activas, con su costo; solo el admin las cambia y ve las ocultas.
  'productos:ver': ['empleado', 'admin'],
  'productos:administrar': ['admin'],
} as const satisfies Record<string, readonly Role[]>

/** Página a la que llega cada rol al entrar (CA3). */
export const ROLE_HOME = { cliente: '/cuenta', empleado: '/empleado', admin: '/admin' } as const satisfies Record<Role, string>

export type Permission = keyof typeof PERMISSIONS

export const can = (role: Role, permission: Permission): boolean => (PERMISSIONS[permission] as readonly Role[]).includes(role)
