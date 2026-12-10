# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y
[SemVer](https://semver.org/lang/es/). Lo mantiene `/release`.

## [Unreleased]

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
