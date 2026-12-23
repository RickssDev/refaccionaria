---
id: 0009
status: accepted
date: 2026-12-23
---

# ADR 0009 · Autenticación propia: scrypt, sesiones y límites en D1

## Contexto
La spec 004 necesita contraseñas, sesiones que se puedan cortar al instante y límites de intentos exactos.
`docs/security.md` ya fijaba sesión propia en cookie y hash con scrypt o argon2id, sin servicios de pago
(P17). El plan gratuito de Workers da 10 ms de procesador por petición y dice tolerar excesos poco
frecuentes, sin dar cifra (documentación de Cloudflare, consultada el 2026-12-23).

Medido el 2026-12-23 en el motor local de Workers (mediana de 5, laptop de desarrollo; la petición vacía
tarda 8 ms):

| Hash | Tiempo | ¿Cumple el mínimo de OWASP? |
|---|---|---|
| scrypt N=2^14, r=8, p=1 | 34 ms | no |
| scrypt N=2^14, r=8, p=5 (16 MiB) | 130 ms | sí |
| scrypt N=2^15, r=8, p=3 (32 MiB) | 161 ms | sí |
| scrypt N=2^17, r=8, p=1 (128 MiB) | 261 ms | sí, pero ocupa toda la memoria del Worker |
| PBKDF2-SHA256, 600,000 vueltas | 605 ms | sí |
| argon2id | — | no existe en `node:crypto` de Workers |

## Decisión
- **Hash:** scrypt con N=2^14, r=8, p=5 y sal de 16 bytes, de `node:crypto` (incluido en el motor con la
  `compatibility_date` actual, sin dependencias). Los parámetros se guardan con cada hash, para poder
  subirlos o cambiar de algoritmo al entrar. Vive aislado en `src/server/auth/password.ts`.
- **Procesador en producción** (decisión del usuario, 2026-12-23): no se debilita el hash. Antes de
  publicar se mide en Cloudflare (queda como corrección RD2.c de `docs/deployment.md`). Si no cabe, se prueba el mismo módulo dentro de un Durable
  Object, gratuito con SQLite; su documentación cita 30 s por petición, pero no aclara si vale para el
  plan gratuito. Si tampoco cabe, el usuario decide si paga el plan (excepción a P17).
- **Sesión:** token aleatorio de 32 bytes en la cookie `__Host-sesion`; en D1 solo su SHA-256. El rol y el
  estado se leen de la cuenta en cada petición.
- **Límites:** filas en D1 con escritura condicionada, que da un conteo exacto. El correo y la IP se
  guardan como hash con una sal aleatoria de la instalación.
- **Contraseñas comunes:** las 10,000 más usadas de 8 o más caracteres de la lista
  `100k-most-used-passwords-NCSC.txt` de SecLists (MIT, commit `913b327317496d062bcc7cace524aaad8a693be2`, SHA-256 del original
  `c2e5696882c603b76bb67a47ee970897e5a76fc4c3f5547abe3d0ca340c576e0`), guardadas en el repositorio con
  su licencia. Es un dato, no un paquete.

## Alternativas consideradas
- **scrypt con p=1 o PBKDF2 con menos vueltas** — más cerca de los 10 ms, pero bajo el mínimo de OWASP.
- **Hash en el navegador** — exige JavaScript, y lo que se envía pasa a ser la contraseña.
- **JWT sin tabla de sesiones** — no se puede cortar al instante una sesión copiada (CA4, CA6).
- **Límite de peticiones de Cloudflare** (*rate limiting binding*) — solo ventanas de 10 o 60 s y conteo
  aproximado; la spec pide 15 minutos exactos.
- **Servicio de identidad externo** — datos personales fuera y otra dependencia.
- **Consultar las contraseñas filtradas en línea** — más completo, pero añade un servicio externo a cada
  registro.

## Consecuencias
- Positivas: sin costo ni paquetes nuevos; las sesiones se cortan de inmediato; el algoritmo se puede cambiar
  sin pedir contraseñas nuevas.
- Negativas: el código de autenticación es nuestro y exige pruebas de abuso; cada petición privada lee D1; no
  se puede publicar sin la medición de RD2.c.
