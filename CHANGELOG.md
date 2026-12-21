# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y
[SemVer](https://semver.org/lang/es/). Lo mantiene `/release`.

## [Unreleased]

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
