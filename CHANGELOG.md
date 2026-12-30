# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y
[SemVer](https://semver.org/lang/es/). Lo mantiene `/release`.

## [Unreleased]
### Added
- Recuperar la contraseña con un enlace por correo que vence en 30 minutos y sirve una sola vez, para clientes y personal
  (spec 005).
- "Continuar con Google" para clientes, en "Entrar" y "Crear cuenta"; si ya había cuenta con ese correo, se une a ella
  (spec 005). Aparece solo si Google está configurado.
- Confirmar el correo al registrarse, con recordatorio en "Mi cuenta", y "Crear contraseña" para quien solo entra con
  Google (spec 005).
- Correos simulados en `/correos-locales`, solo en el equipo local (spec 005).
- "Productos" en el panel: lista con precio, costo y existencia, y búsqueda por nombre, nº de parte y tipo; el empleado
  consulta y el admin administra (spec 007).
- Agregar y editar piezas con las motos a las que les quedan, y agregar una moto que no está en la lista (spec 007).
- Cambiar un precio desde la lista, con aviso si queda por debajo del costo (spec 007).
- Ocultar una pieza de la tienda y volver a mostrarla, sin perder sus datos (spec 007).

### Changed
- "Mi cuenta" dice si el correo está confirmado y con qué se entra (spec 005).
- El menú de los paneles en celular lleva el ícono arriba del texto (spec 007).

### Security
- Aviso por correo al dueño cuando cambia su contraseña o su cuenta se une con Google, límites en la recuperación y en los
  cambios de contraseña (3 por hora), y registro de auditoría cuando la recupera alguien del personal (spec 005).
- Cada cambio de pieza, precio o costo queda en la auditoría, con quién y el valor de antes y después (spec 007).

## [0.5.0] - 2026-12-28
### Added
- Buscador, tipos de pieza y WhatsApp arriba en todas las páginas de la tienda (spec 006).
- "Marcas de moto" en la portada, con sus logotipos, y número de piezas por tipo (spec 006).

### Changed
- Diseño nuevo en la tienda, las cuentas y los paneles: fondo claro, barra negra, botones rojos y franjas de
  atardecer (spec 006).
- Catálogo y resultados en tarjetas con dibujo, "Le queda a", número de parte y precio, con "Tu moto" a un lado
  (spec 006).
- Panel con menú a la vista, estados con ícono y texto, y confirmación antes de quitar un acceso (spec 006).
- "Mi cuenta" del cliente es su propio panel, aparte de la tienda, como el de admin y el de empleado (spec 006).
- Una búsqueda vacía lleva al catálogo completo (spec 006).
- Ícono del sitio e imágenes al compartir con el diseño nuevo (spec 006).

### Removed
- Movimiento y escenas de la portada (spec 006).

## [0.4.0] - 2026-12-24
### Added
- Cuentas de cliente: registro con correo, entrar, salir, datos propios y cambio de contraseña (spec 004).
- Inicio propio para admin y empleado, y "Personal": el admin da de alta con una contraseña temporal de 72
  horas, cambia roles, desactiva y reactiva cuentas (spec 004).
- `pnpm admin:crear` para el primer admin y `pnpm cuentas:prueba` para probar en local (spec 004).
- "Mi cuenta" en la barra de la tienda (spec 004).

### Security
- Bloqueo temporal tras varios intentos fallidos, sesiones que el servidor puede cerrar, permisos por rol en
  cada página y registro de auditoría de los cambios de personal (spec 004).

## [0.3.0] - 2026-12-23
### Added
- Portada de la tienda: presenta el negocio con su horario, dirección, teléfono y WhatsApp, lo que
  vende, sus promesas y los servicios del taller (spec 002).
- Buscador en la portada por moto, por nombre o por número de parte; funciona también sin
  JavaScript (spec 002).
- "Lo que más se pide": hasta 6 piezas disponibles, primero las más vendidas de los últimos 30 días y
  después las destacadas; si no hay, la sección no aparece (spec 002).
- Íconos del sitio, color de tema, imagen al compartir y datos del negocio para buscadores (spec 002).

### Changed
- La búsqueda por texto con una moto elegida muestra solo las piezas que le quedan a esa moto, con un
  enlace para ver las de todas (spec 002).

### Fixed
- La prueba de Lighthouse ya no falla a veces en Windows al borrar su perfil temporal
  (fix 2026-12-22-fix-limpieza-lighthouse).

### Security
- pnpm 12.29.0 y Hono 4.13.27 corrigen vulnerabilidades publicadas
  (chore 2026-12-22-chore-pnpm-hono).

### Removed
- Página "Sitio en construcción", sustituida por la portada (spec 002).

## [0.2.0] - 2026-12-21
### Added
- Catálogo de refacciones con nombre, número de parte, precio y disponibilidad, por tipo de pieza
  y por marca de moto (spec 003).
- Filtro "Tu moto" por marca, modelo y año: muestra las piezas que le quedan y las universales, y
  funciona también sin JavaScript (spec 003).
- Búsqueda por nombre o número de parte sin importar acentos, guiones ni espacios (spec 003).
- Ficha de cada pieza con las motos en las que entra y enlace a WhatsApp (spec 003).
- Páginas propias para direcciones que no existen y para cuando el catálogo no está disponible
  (spec 003).
- `robots.txt`, mapa del sitio, datos de producto para buscadores e imágenes al compartir
  (spec 003).
- Datos de prueba rotulados, solo en local y staging (spec 003).

### Changed
- Fuera de la API, una dirección inexistente muestra una página en lugar de un error en JSON
  (spec 003).

### Security
- El catálogo público no muestra costos, existencias exactas ni productos inactivos, y los datos de
  prueba nunca aparecen en producción (spec 003).

## [0.1.0] - 2026-12-09
### Added
- Proyecto base de la tienda en línea: servidor con base de datos local, página "Sitio en
  construcción" y verificación de salud del servicio con su base de datos (spec 001).
- Comandos de desarrollo, pruebas, lint, tipos y build, con integración continua en GitHub que
  los exige antes de integrar cambios a la rama principal (spec 001).

### Security
- Cabeceras de seguridad en todas las respuestas (CSP, `X-Frame-Options`, `Permissions-Policy`,
  `Cross-Origin-Opener-Policy` y HSTS en producción), sin CORS (spec 001).
- Solo la portada en producción es indexable: errores, API, staging y métodos de escritura llevan
  `noindex` (spec 001).
- Registros con identificador de petición y sin datos personales, secretos ni mensajes de error
  internos (spec 001).
- Escaneo de secretos, análisis estático y revisión de dependencias en local y en CI (spec 001).
