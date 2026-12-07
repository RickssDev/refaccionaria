/** Rutas públicas (sin autenticación) declaradas. Toda ruta nueva se declara aquí o exige sesión (P9). */
export const PUBLIC_ROUTES = [
  { method: 'GET', path: '/' },
  { method: 'GET', path: '/api/health' },
] as const satisfies readonly { method: string; path: string }[]
