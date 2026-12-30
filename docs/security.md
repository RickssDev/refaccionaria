---
status: proposed
updated: 2026-12-30
---

# Seguridad de Refaccionaria Web

## Referencias
- OWASP Top 10: edición 2025 (la vigente al inicializar; actualizar al cambiar de edición)
- Nivel ASVS objetivo: 2 (confirmado por el usuario, 2026-12-03)
- Adicionales: OWASP API Security Top 10 · OWASP Top 10 para aplicaciones LLM (chatbot)
- Compliance: LFPDPPP (México: aviso de privacidad, derechos ARCO). PCI DSS: fuera de alcance
  directo porque el sistema nunca toca datos de tarjeta (Checkout Pro redirige a Mercado Pago).

## Clasificación de datos
| Dato | Clasificación | Dónde vive | Protección |
|---|---|---|---|
| Contraseñas | restringida | D1 | solo hash (scrypt o argon2id); nunca en logs |
| Enlaces de recuperar y confirmar, y uniones con Google (spec 005) | restringida | D1 (solo su SHA-256) + cookie | 32 bytes al azar, un solo uso, de 10 minutos a 24 horas; fuera de logs |
| Identificador de la cuenta de Google (`sub`) | confidencial | D1 | fuera de logs; los tokens de Google no se guardan |
| Tokens de sesión | restringida | cookie + tabla de sesiones (hash) | `HttpOnly`, `Secure`, expiración, rotación al iniciar sesión |
| Secretos de API (Anthropic, Mercado Pago, Google, sesión) | restringida | secretos de Wrangler / `.dev.vars` | fuera del repo (P4) |
| Nombre, correo, teléfono y dirección de clientes | confidencial | D1 | acceso solo del propio cliente y admin; fuera de logs |
| Datos de empleados y salarios | confidencial | D1 | solo admin |
| Ventas, gastos, ganancias, nómina | confidencial | D1 | solo admin (empleado: sus ventas del día) |
| ID de pago de Mercado Pago | interna | D1 | — |
| Datos de tarjeta | **no se almacenan** | Mercado Pago | fuera del sistema (P15) |
| Costo y existencia exacta de cada pieza (en uso, spec 007) | confidencial | D1 | solo admin y empleado; la tienda solo dice si hay o no; fuera de logs |
| Catálogo, precios públicos, promociones | pública | D1 | solo lectura para visitantes |

## Autenticación y autorización
- **Sesión:** sesión propia en cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, expiración y
  revocación en servidor) + **Google OIDC** (con `state`, `nonce` y PKCE). Correo y contraseña con
  recuperación por correo (token de un solo uso, corto, guardado como hash). Bloqueo temporal y
  límite de intentos en login.
- En uso (spec 004, [ADR 0009](adr/0009-autenticacion-propia.md)): correo y contraseña con scrypt
  (N=2^14, r=8, p=5, sal por cuenta; `src/server/auth/password.ts`), token de sesión al azar en la
  cookie `__Host-sesion` y solo su SHA-256 en D1; una operación en curso se detiene si esa sesión se cierra antes de guardar.
- En uso (spec 005): recuperación por correo ([ADR 0012](adr/0012-correo-transaccional.md)) y Google solo para clientes
  ([ADR 0011](adr/0011-google-oidc-sin-libreria.md)), con código de autorización, PKCE, `state` y `nonce`. Google se une solo a un correo ya
  confirmado y de Gmail o Workspace; en otro caso pide la contraseña. Recuperar cierra todas las sesiones y desconecta Google.
  Todo cambio de contraseña o unión avisa al dueño por correo; una cuenta cambia su contraseña como mucho 3 veces por hora, y
  hacerlo no anula un enlace de recuperar ya pedido, que solo recibe el dueño. Los correos saludan por su nombre solo si es una
  palabra normal.
- Modelo de autorización: roles `admin`, `empleado`, `cliente`; permisos por acción y,
  para clientes, por recurso propio (solo sus pedidos).
- Dónde se aplica: middleware Hono por ruta (P9). Matriz en `src/shared/auth/permissions.ts`.
- "Productos" (spec 007): el empleado consulta piezas activas, con costo y existencia; solo el admin agrega, edita, cambia
  precios, oculta y ve las ocultas. El permiso se comprueba al entrar y otra vez dentro de la transacción que guarda.

## Superficie de ataque
| Punto de entrada | Tipo | Autenticado | Notas |
|---|---|---|---|
| Páginas públicas (landing, catálogo, ficha) | HTTP público | no | solo lectura |
| `/login`, `/registro` (formularios, spec 004) | HTTP público | no | límite por correo y por conexión, origen propio, 16 KB por envío, respuesta igual exista o no la cuenta al entrar |
| `/salir`, `/contrasena`, `/cuenta`, `/empleado` (spec 004) | HTTP | según el rol | origen propio; límite al probar la contraseña actual |
| `/admin`, `/admin/personal/*` (spec 004) | HTTP | admin | cambio y auditoría en la misma transacción; nadie opera sobre su propia cuenta |
| `/productos`, `/productos/:slug` (spec 007) | HTTP | admin / empleado | las ocultas y abrir un precio, solo admin: 403 y `access.denied` |
| `/productos/nueva`, `/productos/:slug/editar` (spec 007) | HTTP | admin | origen propio; 32 KB por envío, 60 motos y límites por campo; cambio y auditoría en la misma transacción |
| `/productos/:slug/precio`, `/productos/:slug/estado` (spec 007) | HTTP | admin | origen propio; 16 KB por envío; una versión vieja no pisa el cambio de otra persona |
| `/recuperar`, `/recuperar/enlace`, `/recuperar/nueva` (spec 005) | HTTP público | no; con el enlace del correo | misma respuesta y duración exista o no la cuenta; 10 por conexión y 3 por correo cada hora |
| `/confirmar`, `/confirmar-correo`, `/cuenta/confirmacion`, `/cuenta/crear-contrasena` (spec 005) | HTTP | cliente (`/confirmar` solo pasa el enlace a una cookie) | confirma solo la cuenta de la sesión abierta; 3 envíos por hora |
| `/login/google`, `/login/google/regreso`, `/login/google/unir` (spec 005) | HTTP público | no | solo termina en el navegador que empezó; 20 regresos en 15 minutos; unir usa los límites de entrar |
| `/correos-locales` (spec 005) | HTTP | no | solo en desarrollo: no va en la build y además da 404 fuera de local |
| `/api/cart`, `/api/checkout` | HTTP | sesión de cliente (carrito anónimo por cookie) | validación zod, CSRF por origen |
| `/api/admin/*`, `/api/staff/*` | HTTP | admin / empleado | 401/403 |
| `/api/webhooks/mercadopago` | HTTP público | firma de Mercado Pago | idempotente; se confirma consultando la API (P15) |
| `/api/chat` | HTTP público | no (sesión opcional) | límite por IP/sesión y de gasto; inyección de prompt |

## Manejo de secretos
- Dónde se guardan: `.dev.vars` (local, ignorado por git) y `wrangler secret` por entorno.
- Rotación: al sospechar una fuga y al pasar de sandbox a producción en Mercado Pago; TODO(init): periodicidad.

## Herramientas
| Tipo | Herramienta | Comando | Estado | Cuándo corre |
|---|---|---|---|---|
| Secretos | gitleaks v8.30.1 (Docker, por digest) | `pnpm security` (historial y árbol; `.gitleaks.toml`) | en-ci | /implement, CI (`security`) |
| SAST | semgrep 1.187.0 (Docker, por digest) con reglas propias | `pnpm security` (`--config .semgrep/ --metrics=off`) | en-ci | /implement, /review, CI (`security`) |
| SCA (dependencias) | pnpm audit + osv-scanner v2.7.1 (Docker, por digest) | `pnpm security` (`pnpm audit --audit-level=high` + `osv-scanner` sobre `pnpm-lock.yaml`) | en-ci | /review, /release, CI (`security`) |
| Contenedores / IaC | — | — | no-aplica | no hay contenedores (Workers) |
| DAST | OWASP ZAP baseline | TODO | propuesta | /release, solo contra staging |

Ninguna herramienta envía código a un servicio no aprobado abajo ("Servicios externos
aprobados"): semgrep usa solo las reglas propias de `.semgrep/rules.yml` (SQL armado con texto,
`dangerouslySetInnerHTML`, `innerHTML`, `eval`/`new Function`, `child_process` con texto
interpolado) y `--metrics=off`. `pnpm security` exige Docker y falla con un mensaje claro si no
responde; `.gitleaks.toml` añade una regla que falla con `.dev.vars` o `.env*` versionados (salvo
`.example`) y solo permite la fixture `test-node/fixtures/secrets/`. Instaladas en la spec 001.

## Permisos del agente
Reglas base en `shared/agent-security.md` del plugin. Específicas de este proyecto:
- Antigüedad mínima de paquetes nuevos: 7 días (pnpm `minimumReleaseAge`)
- Rutas protegidas adicionales: `wrangler.jsonc`
- Servicios externos aprobados para enviar código o datos: ninguno (la API de Anthropic recibe
  solo mensajes del chatbot en tiempo de ejecución, no código). Para metadatos de dependencias
  (nombres y versiones del lockfile, nunca código): el registro de npm (`pnpm audit`) y osv.dev
  (osv-scanner).
- Dominios de red que el agente necesita: registry.npmjs.org, github.com, developers.cloudflare.com, mercadopago.com.mx (docs)

## Excepciones aceptadas
| ID | Hallazgo | Severidad | Motivo | Aprobado por | Vence |
|---|---|---|---|---|---|
| EX1 | gitleaks, `generic-api-key` en la línea 29 de `test/access-matrix.test.ts` del commit `cc6c099` | falsa alarma | Contraseña temporal inventada para una prueba (la misma de los diseños de la spec 004); no abre ninguna cuenta y ya no está en el archivo. `.gitleaksignore` excluye solo esa línea de ese commit | usuario, 2026-12-23 | no vence: es una línea fija del historial |

## Riesgos conocidos

### RS1 · Alta — Pedido marcado como pagado sin pago real (A06/A08: diseño inseguro, integridad)
Si el pedido se confirma por la redirección del navegador o por un webhook sin verificar, se
puede obtener mercancía sin pagar.

Correcciones:
- RS1.a Verificar la firma `x-signature` del webhook de Mercado Pago — estado: pendiente
- RS1.b Confirmar consultando el pago en la API (estado, importe, moneda, referencia externa) — estado: pendiente
- RS1.c Procesamiento idempotente por ID de pago — estado: pendiente

### RS2 · Alta — Escalada de privilegios de empleado o cliente (A01: control de acceso roto)
El empleado tiene permisos limitados y el cliente solo debe ver sus pedidos.

Correcciones:
- RS2.a Matriz de permisos por rol en `src/shared` usada por la API y la SPA — estado: mitigada en las páginas del servidor (v0.4.0) y en "Productos" (spec 007); pendiente en la API y la SPA hasta la primera spec que las use
- RS2.b Tests 401/403 por ruta (P9) — estado: mitigada (v0.4.0; `test/access-matrix.test.ts`, `test/routes-registry.test.ts`), también en "Productos" (spec 007; `test/products-abuse.test.ts`)
- RS2.c Comprobación de propiedad en recursos del cliente (pedidos, direcciones) — estado: pendiente

### RS3 · Alta — Inyección de prompt y fuga de datos por el chatbot (LLM01, LLM02, LLM06 del Top 10 para LLM)
Un usuario puede intentar que el bot revele datos de otros clientes, invente precios o gaste tokens.

Correcciones:
- RS3.a Herramientas de solo lectura que filtran por la sesión del usuario, nunca por parámetros del modelo — estado: pendiente
- RS3.b Límite de mensajes por IP/sesión y tope de gasto diario — estado: pendiente
- RS3.c La salida del modelo se muestra como texto, nunca como HTML — estado: pendiente

### RS4 · Media — Abuso de login y recuperación en la web (A07: fallas de autenticación)
Fuerza bruta, enumeración de cuentas y abuso del correo de recuperación.

Correcciones:
- RS4.a Límite por IP y por cuenta con bloqueo temporal (429) — estado: mitigada (v0.4.0; `test/auth-throttle.test.ts`, `test/auth-abuse.test.ts`), también en la recuperación y Google (spec 005; `test/recover-abuse.test.ts`, `test/google-abuse.test.ts`)
- RS4.b Mensajes genéricos que no revelan si la cuenta existe — estado: mitigada al entrar (v0.4.0) y en la recuperación (spec 005; `test/recover-abuse.test.ts`)
- RS4.c Tokens de recuperación de un solo uso, con vencimiento de 30 min y guardados como hash — estado: mitigada (spec 005; `test/recover-abuse.test.ts`)
