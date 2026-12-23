/** Rutas públicas (sin autenticación) declaradas. Toda ruta nueva se declara aquí o exige sesión (P9). */
export const PUBLIC_ROUTES = [
  { method: 'GET', path: '/' },
  { method: 'GET', path: '/api/health' },
  // Spec 003: catálogo, ficha, búsqueda y archivos para buscadores.
  { method: 'GET', path: '/catalogo' },
  { method: 'GET', path: '/catalogo/marca/:marca' },
  { method: 'GET', path: '/catalogo/:categoria' },
  { method: 'GET', path: '/producto/:slug' },
  { method: 'GET', path: '/buscar' },
  { method: 'GET', path: '/robots.txt' },
  { method: 'GET', path: '/sitemap.xml' },
  // Spec 004: entrar, crear cuenta y salir.
  { method: 'GET', path: '/login' },
  { method: 'POST', path: '/login' },
  { method: 'GET', path: '/registro' },
  { method: 'POST', path: '/registro' },
  { method: 'POST', path: '/salir' },
] as const satisfies readonly { method: string; path: string }[]
