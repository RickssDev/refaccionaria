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
  // Spec 005: recuperar la contraseña con un enlace del correo.
  { method: 'GET', path: '/recuperar' },
  { method: 'POST', path: '/recuperar' },
  { method: 'GET', path: '/recuperar/enlace' },
  { method: 'GET', path: '/recuperar/nueva' },
  { method: 'POST', path: '/recuperar/nueva' },
  // Solo pasa el token a su cookie; confirmar exige la sesión de la cuenta.
  { method: 'GET', path: '/confirmar' },
  // Entrar con Google; unir pide la contraseña de la cuenta. Sin configurar, 404.
  { method: 'GET', path: '/login/google' },
  { method: 'GET', path: '/login/google/regreso' },
  { method: 'GET', path: '/login/google/unir' },
  { method: 'POST', path: '/login/google/unir' },
] as const satisfies readonly { method: string; path: string }[]

/** Solo en desarrollo y con `ENVIRONMENT` local: en la build no se registran (spec 005, TM13). */
export const LOCAL_ROUTES = [
  { method: 'GET', path: '/correos-locales' },
  { method: 'GET', path: '/correos-locales/:id' },
] as const satisfies readonly { method: string; path: string }[]
