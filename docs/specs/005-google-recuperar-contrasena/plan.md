---
spec: 005-google-recuperar-contrasena
status: approved
constitution_version: 1.0.1
created: 2026-12-29
---

# Plan · 005 Entrar con Google y recuperar la contraseña

## Enfoque técnico
Todo se apoya en las cuentas y sesiones de la 004 y sigue siendo HTML del servidor que funciona sin JavaScript. Google
usa el código de autorización con PKCE, hecho a mano ([ADR 0011](../../adr/0011-google-oidc-sin-libreria.md)). Los
enlaces de los correos son tokens al azar de los que D1 guarda solo el hash; al abrir uno, el token pasa a una cookie y
desaparece de la dirección, y solo se gasta al enviar el formulario. Los correos salen por una interfaz, simulada en
local y con Resend más adelante ([ADR 0012](../../adr/0012-correo-transaccional.md)). Buscar la cuenta y enviar ocurre
después de responder, para que la respuesta sea igual exista o no la cuenta.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec aprobada el 2026-12-28 y diseño el 2026-12-29 | manual: `python .ai/bin/aidd.py drift` |
| P2 Test primero | ✅ | Cada cambio tiene su test en Trazabilidad, que se escribe antes | manual: orden de `tasks.md` y `/review` |
| P3 Dependencias | ✅ | Ningún paquete nuevo. La letra se copia de una versión de 17 días (ADR 0013) | lint: `check-deps.mjs`; test: `test-node/deps.test.ts`, `test-node/fuentes.test.ts` |
| P4 Secretos | ✅ | `GOOGLE_CLIENT_SECRET` y `MAIL_API_KEY` solo en `.dev.vars` o `wrangler secret`; el ejemplo lleva los nombres sin valor | lint: gitleaks en `pnpm security` |
| P5 Arquitectura con ADR | ✅ | ADR 0011 (Google), 0012 (correo) y 0013 (letra y logotipo) | manual: `/analyze` |
| P6 Producción con aprobación | ✅ | Sin despliegue configurado; `/release` sigue exigiendo la aprobación | manual: `/release` |
| P7 Rollback | ✅ | Ver Rollout | manual: `/review` |
| P8 Migraciones | ✅ | `0005` añade una columna y una tabla, y rehace `auth_attempts` conservando sus filas y admitiendo más valores: la versión anterior sigue funcionando | test: `test/migrations.test.ts` |
| P9 Autorización | ✅ | Toda ruta nueva se declara pública o con permiso. Confirmar exige además que el enlace sea de esa cuenta; con otra, 403 | test: `test/routes-registry.test.ts`, `test/access-matrix.test.ts`, `test/confirm-email.test.ts` |
| P10 Entrada validada | ✅ | Formularios, consulta de regreso, cookies, `id_token` y filas con zod; SQL preparado | test: `test/google-abuse.test.ts`, `test/recover-abuse.test.ts`; lint: regla de SQL |
| P11 Centavos | ➖ | Sin importes | — |
| P12 Existencias por movimientos | ➖ | Sin inventario | — |
| P13 Auditoría | ✅ | `staff.password_recovered` en la misma transacción que el cambio | test: `test/audit.test.ts` |
| P14 Logs | ✅ | Eventos con `request_id` e identificador interno. Cloudflare deja de guardar los parámetros de las direcciones | test: `test/recover-logs.test.ts`, `test-node/build-audit.test.ts` |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Google no cobra; Resend, 100 correos al día gratis. Cloudflare Email se descarta por costar | manual: ADR 0012 y "Antes de publicar" |
| P18 Vulnerabilidades y amenazas | ✅ | Modelo de amenazas abajo; `pnpm audit` sin vulnerabilidades (2026-12-29) | test: TM1–TM18; SCA en CI |
| P19 Contrato | ✅ | Todo esquema nuevo, en `src/shared/schemas/auth.ts` | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | Según `design.md`: un `h1`, errores anunciados, pasos con `aria-current` | test: axe en `test-node/account-pages.test.ts`; manual: recorrido con teclado a 390 y 1440 px |
| P21 Solo el sistema de diseño | ✅ | La primera tarea lleva los cambios del acta a `system.md` 2.1.0. Los programas de correo no leen variables CSS: solo `mail/templates.tsx` puede llevar estilos en línea, y una prueba exige que cada color y medida sea el de un token | lint: stylelint, ESLint; test: `test-node/tokens.test.ts`, `test-node/design-assets.test.ts`, `test-node/mail-tokens.test.ts` |
| P22 SEO técnico | ✅ | Páginas nuevas con `noindex` y fuera del mapa del sitio | test: `test/account-seo.test.ts` |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `migrations/0005_google_y_enlaces.sql` (nuevo) | `users.google_sub`, tabla `account_links` y más valores en `auth_attempts.scope` | medio: rehace una tabla |
| `src/shared/schemas/auth.ts` | `RecoverForm`, `LinkForm`, y filas y datos de Google | bajo |
| `src/shared/auth/permissions.ts` | Permisos `correo:confirmar`, `correo:reenviar` y `contrasena:crear`, solo de `cliente` | bajo |
| `src/server/ports.ts` (nuevo) | Interfaces `Mailer` y `GoogleClient` | bajo |
| `eslint.config.js` | Admite estilos en línea solo en `src/server/mail/templates.tsx` | bajo |
| `src/server/env.ts` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `MAIL_API_KEY`, `MAIL_FROM`, todas opcionales; `google`, `mailer` y `defer` por petición | bajo |
| `src/server/app.ts` | Recibe `google` y `mailer` sustituibles en pruebas; registra las rutas nuevas y, solo en desarrollo, la bandeja | bajo |
| `src/server/auth/google.ts` (nuevo) | Dirección de inicio, cookie del intento, intercambio y comprobación del `id_token` | alto: identidad |
| `src/server/auth/google-accounts.ts` (nuevo) | Decide entrar, crear, unir, pedir contraseña o rechazar | alto: identidad |
| `src/server/auth/links.ts` (nuevo) | Crear, leer y gastar enlaces; cookies que los llevan | alto |
| `src/server/auth/recovery.ts` (nuevo) | Transacción de la recuperación | alto |
| `src/server/auth/session.ts` | `createSession` admite cuentas sin contraseña (`IS` en lugar de `=`) | medio |
| `src/server/auth/throttle.ts` | Cuatro límites nuevos; levantar el bloqueo de un correo; la limpieza incluye enlaces | medio |
| `src/server/auth/users.ts` | Alta con Google; cambiar la contraseña o la cuenta de personal anula sus enlaces de recuperar y de unir, no el de confirmar | medio |
| `src/server/auth/notice.ts` (nuevo) | El aviso de un solo uso, que hoy vive en `account.tsx` | bajo |
| `src/server/audit/events.ts` | `staff.password_recovered`, condicionado al enlace vigente | medio |
| `src/server/mail/` (nuevo) | `mailer.ts` (elección de la salida), `resend.ts`, `outbox.ts` (local), `send.ts` (enviar y registrar), `site-url.ts` (usa el `siteUrl()` que ya existe en `robots.ts`) y `templates.tsx` (tres correos, HTML y texto) | medio |
| `src/server/routes/google.tsx`, `recover.tsx`, `local-mail.tsx` (nuevos) | Rutas de "Contratos y datos" | alto |
| `src/server/routes/auth.tsx` | Avisos en "Entrar"; el registro envía la confirmación | medio |
| `src/server/routes/account.tsx` | Confirmar, reenviar, crear contraseña y avisos de cambio | medio |
| `src/server/routes/staff.tsx` | Aviso al dueño cuando un admin le da una temporal | bajo |
| `src/server/routes/public-routes.ts`, `private-routes.ts` | Declaran las rutas nuevas; las locales, en `LOCAL_ROUTES` | bajo |
| `src/server/middleware/security-headers.ts` | En desarrollo, y solo para ver un correo, admite estilos en línea | medio: ver TM13 |
| `src/server/pages/acceso/` | Cambian `entrar`, `registro` y `campos`; nuevas `recuperar`, `revisa-correo`, `nueva`, `enlace-no-sirve`, `unir-google` y `confirmar-correo` | bajo |
| `src/server/pages/panel/cuenta.tsx` | Recordatorio, forma de entrar y "Crear contraseña" | bajo |
| `src/server/pages/parts/` | `boton-google.tsx` y `pasos.tsx` (nuevos); cielo bajo en `cielo.tsx` | bajo |
| `public/styles`, `public/fonts`, `public/img` | Tokens y componentes del acta, `google-sans-latin-500-normal.woff2` y `google-g.png` | bajo |
| `wrangler.jsonc` (ruta protegida) | `observability.redact_query_string: true` | bajo; se aprueba con este plan |
| `scripts/seed-accounts.ts`, `.dev.vars.example` | Un cliente confirmado y otro solo de Google; nombres de las variables | bajo |
| `docs/` | `system.md` y `system.html` 2.1.0, arquitectura, seguridad, observabilidad, SEO, despliegue (con los pasos para crear la credencial de Google) y roadmap | bajo |

## Contratos y datos

### Rutas
Todas llevan `Cache-Control: no-store` y `noindex`; todo `POST` comprueba el origen.

| Ruta | Acceso | Qué hace | Respuestas |
|---|---|---|---|
| `GET /login/google` | público | Guarda el intento en la cookie y va a Google | 302; 404 si no está configurado |
| `GET /login/google/regreso` | público | Comprueba, intercambia y decide | 302 a la página de la cuenta, a unir, o a `/login` con aviso |
| `GET, POST /login/google/unir` | público, con la cookie de unión | Pide la contraseña y une | 200; 303; 401 si es incorrecta; 410 si venció; 422; 429 |
| `GET, POST /recuperar` | público | Pide el correo; el `POST` muestra "Revisa tu correo" | 200; 422; 429 |
| `GET /recuperar/enlace?t=` | público | Pasa el token a una cookie | 302 a `/recuperar/nueva` |
| `GET, POST /recuperar/nueva` | público, con el enlace | Pone la contraseña | 200; 303 a `/login`; 410; 422 |
| `GET /confirmar?t=` | público | Pasa el token a una cookie | 302 a `/confirmar-correo` |
| `GET, POST /confirmar-correo` | `correo:confirmar` | Confirma con un botón | 200; 303 a `/cuenta`; sin sesión, 302 a entrar o 401; con otra cuenta, 403; 410 |
| `POST /cuenta/confirmacion` | `correo:reenviar` | Envía otra confirmación | 303; 429 |
| `POST /cuenta/crear-contrasena` | `contrasena:crear` | Envía el enlace para crearla; si ya tiene contraseña, no envía nada | 303 a `/cuenta` con aviso; 403; 429 |
| `GET /correos-locales`, `/correos-locales/:id` | solo desarrollo local | Lista y muestra los correos simulados | 200; 404 en cualquier otro entorno |

- `410` responde igual para un enlace vencido, usado, anulado, alterado o ausente (CA6).
- `GET /login/google` con sesión abierta va a la página de su rol, como hoy `/login`.
- **Permisos:** los tres nuevos son solo de `cliente`. Con la sesión de otra cuenta, de cliente o de personal, confirmar
  responde 403 con la página de "Entrar" y "Entra con la cuenta de ese correo"; al entrar en ella, la sesión anterior se
  cierra y regresa a confirmar.
- **Enlaces de las maquetas:** c2 los dibuja con el token en la ruta; manda esta tabla (`?t=`), porque los registros anotan
  la ruta.
- **Regreso (`volver`):** se guarda en la cookie del intento y al volver pasa otra vez por la lista de páginas permitidas.

### Qué ve cada rol
| Pantalla | Cliente | Empleado y admin | Test |
|---|---|---|---|
| "Entrar" tras elegir Google | entra | "Esa cuenta es del personal", sin entrar | `test/google-login.test.ts` |
| Recordatorio de confirmar | en "Mi cuenta", si falta | nunca | `test/confirm-email.test.ts` |
| "Crear contraseña" | si no tiene | nunca: siempre tienen una | `test/account-pages.test.ts` |
| Pedir recuperación | sí | sí, con las mismas páginas | `test/recover.test.ts` |

### Datos (`0005_google_y_enlaces.sql`)
```sql
ALTER TABLE users ADD COLUMN google_sub TEXT;          -- NULL: no entra con Google
CREATE UNIQUE INDEX users_google ON users (google_sub);
CREATE TABLE account_links (
  token_hash TEXT PRIMARY KEY,                         -- SHA-256; el token nunca se guarda
  kind TEXT NOT NULL CHECK (kind IN ('recuperar', 'confirmar', 'google')),
  user_id TEXT NOT NULL REFERENCES users (id),
  google_sub TEXT,                                     -- solo con kind = 'google'
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  UNIQUE (user_id, kind),                              -- uno nuevo sustituye al anterior
  CHECK ((kind = 'google') = (google_sub IS NOT NULL))
);
```
`auth_attempts` se crea de nuevo con `google_ip`, `recover_ip`, `recover_email` y `confirm_user` en `scope`; se copian las
filas y se rehacen sus índices. `email_verified_at` y `password_hash` nulo ya existen desde `0004`.

| Token | Vigencia | Cookie que lo lleva |
|---|---|---|
| Intento con Google (`state`, `nonce`, verificador y `volver`) | 10 min | `__Host-google` |
| Unión pendiente | 10 min | `__Host-union` |
| Recuperar | 30 min | `__Host-recuperar` |
| Confirmar | 24 h | `__Host-confirmar`, de 1 h |

### Límites
| Clave | Máximo | Al pasarlo |
|---|---|---|
| `recover_ip` | 10 por hora | 429 con espera |
| `recover_email` | 3 por hora | mismo mensaje, sin envío. También cuenta "Crear contraseña", que ahí sí avisa la espera |
| `confirm_user` | 3 por hora, sin contar el correo del registro | 429 con espera |
| `google_ip` | 20 regresos en 15 min | vuelve a "Entrar" con aviso; no bloquea la contraseña |
| `signup_ip` (ya existe) | 5 por hora | también cuenta las altas con Google |
| `login_email` y `login_ip` (ya existen) | 5 y 20 en 15 min | también cuentan la contraseña al unir |

### Reglas de decisión con Google
En orden, con el `id_token` ya comprobado:
1. Correo de Google sin confirmar → aviso de falla.
2. `sub` conocido → entra, si la cuenta es de cliente y está activa.
3. Correo sin cuenta → crea el cliente, ya confirmado. Si otro alta se adelantó, se decide otra vez.
   Sin nombre de Google, o en blanco, se usa lo que va antes de la arroba; siempre cortado a 120 caracteres.
4. Correo de personal → aviso de personal. Cuenta desactivada, o ya unida a otra cuenta de Google → aviso de falla.
5. Correo confirmado, y de Gmail o Google Workspace (`hd`) → une, avisa y entra. En otro caso → pide la contraseña.

### Transacción de recuperación
Un solo `batch`, todo condicionado a que el enlace siga vigente y la cuenta activa: anexa la auditoría si es personal;
cambia el hash, quita la obligación y el vencimiento de la temporal, borra `google_sub` y confirma el correo; cierra sus sesiones; borra
los intentos y el bloqueo de su correo, y al final borra sus enlaces y uniones pendientes. Si algo falla, no cambia nada.

### Unir y confirmar
También van en un solo `batch` que gasta el enlace junto con el cambio, y no cambian nada si al escribir ya no se cumple
todo esto:
- **Unir:** enlace vigente, cuenta activa y de cliente, `google_sub` vacío, la misma contraseña que se comprobó y ese `sub`
  libre. Si el `sub` ya es de otra cuenta, se trata como falla de Google.
- **Confirmar:** enlace vigente, de la cuenta de la sesión, con la sesión abierta y la cuenta activa.

## Estrategia de pruebas
- **Worker (`test/`, D1 real en memoria):** rutas, reglas, límites, transacciones y correos, con Google y el correo
  sustituidos y reloj fijo. La interfaz de Google se prueba aparte con `fetch` simulado: cada comprobación del `id_token`
  tiene su caso que falla. Resend, igual.
- **Node (`test-node/`):** build sin la bandeja local, letra y recursos, axe, y las páginas con JavaScript apagado.
- **Diseño:** `evaluate.mjs` con `design/criterios-<página>.json` sobre las páginas servidas por la app, no las maquetas.
  Las páginas que piden un enlace, una unión o una sesión de solo Google se abren poniendo esas filas en la base local; el
  botón de Google, con credenciales ficticias en una configuración aparte, sin tocar `.dev.vars`. Como mucho 4 navegadores a la vez.
- **Google de verdad:** `verificación manual`, cuando el usuario cree la credencial. No bloquea la implementación, pero
  sí la publicación.

## Modelo de amenazas
| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Suplantación: respuesta de Google falsificada, repetida o empezada en otro navegador | A07:2025 | regreso de Google | `state` igual al de la cookie, de un uso; PKCE; `nonce` | `test/google-abuse.test.ts` |
| TM2 | Suplantación: `id_token` de otra aplicación, vencido o de otro emisor | A07:2025 | `google.ts` | Solo del intercambio; emisor, destinatario, vencimiento y `nonce` | `test/google-client.test.ts` |
| TM3 | Suplantación: registrar antes un correo ajeno | A07:2025 | unir, confirmar, recuperar | Unir pide la contraseña si no está confirmado; confirmar exige la sesión de esa cuenta; recuperar cierra sesiones y desconecta Google | `test/confirm-email.test.ts`, `test/google-link.test.ts` |
| TM4 | Suplantación: el correo de una cuenta de Google cambia de dueño | A07:2025 | `google-accounts.ts` | Unir sola solo con Gmail o Workspace; recuperar desconecta al anterior; una cuenta ya unida no se une a otra | `test/google-login.test.ts`, `test/google-link.test.ts` |
| TM5 | Elevación: entrar con Google como personal, o enviar otro rol o correo | A01:2025 | `google-accounts.ts` | Solo clientes; rol fijo; correo solo de Google o del enlace | `test/google-abuse.test.ts` |
| TM6 | Manipulación: adivinar, alterar o reutilizar un enlace | A07:2025 | `links.ts` | 32 bytes al azar, solo su hash, un uso en la misma transacción | `test/recover-abuse.test.ts` |
| TM7 | Manipulación: dos usos a la vez del mismo enlace | A06:2025 | `recovery.ts` | Todo condicionado al enlace en un `batch`; solo uno cambia algo | `test/recover-abuse.test.ts` |
| TM8 | Divulgación: saber qué correos tienen cuenta, por mensaje o duración | A07:2025 | `/recuperar` | Misma respuesta; la cuenta se busca después de responder | `test/recover-abuse.test.ts` |
| TM9 | Divulgación: enlaces en registros, historial o cabecera `Referer` | A09:2025 | enlaces | El token sale de la dirección con una redirección; logs sin parámetros, también los de Cloudflare | `test/recover-logs.test.ts`, `test-node/build-audit.test.ts` |
| TM10 | Manipulación: enlaces de correo o regreso de Google con el host de un atacante | A05:2025 | `site-url.ts` | Solo `SITE_URL`; en local, `http://localhost:5173`. Sin ella no se envía, y Google cuenta como no configurado | `test/mail.test.ts`, `test/google-client.test.ts` |
| TM11 | Denegación: llenar un buzón o agotar los 100 correos del día | A06:2025 | recuperar, confirmar | 3 por correo y 10 por conexión cada hora. Con muchas conexiones aún se puede agotar: límite de visitas antes de publicar | `test/recover-abuse.test.ts` |
| TM12 | Denegación: bloquear la entrada o cerrar sesiones de otro | A06:2025 | `throttle.ts` | Límites separados de los de entrar; pedir no cambia la cuenta | `test/recover-abuse.test.ts` |
| TM13 | Divulgación: leer los correos simulados fuera de local | A02:2025 | bandeja local | Fuera de la build y, además, 404 si el entorno no es local; los estilos en línea, igual | `test-node/build-audit.test.ts`, `test/local-mail.test.ts` |
| TM14 | Manipulación: salir a un sitio ajeno con el regreso | A01:2025 | `volver` | Lista de páginas permitidas, comprobada otra vez al volver | `test/google-abuse.test.ts` |
| TM15 | Manipulación: marcado en el nombre que llega al correo o a la página | A05:2025 | `templates.tsx` | JSX escapa; nombre validado y cortado a 120; el asunto no lleva datos | `test/mail.test.ts` |
| TM16 | Repudio: alguien con el buzón recupera la cuenta de un admin | A09:2025 | `recovery.ts` | Auditoría obligatoria y aviso al dueño | `test/audit.test.ts`, `test/recover.test.ts` |
| TM17 | Denegación: gastar las 3 solicitudes de un correo ajeno | A06:2025 | `recover_email` | Aceptado como límite conocido: el último enlace enviado sirve, y nada cambia en la cuenta | `test/recover-abuse.test.ts` |
| TM18 | Manipulación: dos envíos a la vez, o una cuenta que cambia entre abrir y enviar, al unir o confirmar | A06:2025 | `links.ts`, `google-accounts.ts` | Condiciones revisadas al escribir, en un `batch` | `test/google-link.test.ts`, `test/confirm-email.test.ts` |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: entrar o crear cuenta con Google | `google.ts`, `google-accounts.ts`, rutas, botón | `test/google-login.test.ts`, `test/google-client.test.ts` · verificación manual: con una cuenta real, al tener la credencial |
| CA2: unir con una cuenta que existe | `google-accounts.ts`, `unir-google.tsx` | `test/google-link.test.ts` |
| CA3: Google cancela, falla o no se puede usar | regreso, avisos de "Entrar" | `test/google-login.test.ts` |
| CA4: pedir recuperación | `recover.tsx`, `links.ts`, `recuperar.tsx`, `revisa-correo.tsx` | `test/recover.test.ts` |
| CA5: guardar la contraseña nueva | `recovery.ts`, `nueva.tsx` | `test/recover.test.ts` |
| CA6: enlace que no sirve | `links.ts`, `enlace-no-sirve.tsx` | `test/recover-abuse.test.ts` |
| CA7: confirmación al registrarse y recordatorio | `auth.tsx`, `cuenta.tsx` | `test/confirm-email.test.ts` |
| CA8: confirmar con botón y sesión | `account.tsx`, `confirmar-correo.tsx` | `test/confirm-email.test.ts` |
| CA9: crear contraseña con solo Google | `account.tsx`, `cuenta.tsx` | `test/account-pages.test.ts`, `test/recover.test.ts` |
| CA10: aviso de cambios | `mail/`, recuperar, cambiar, unir y temporal | `test/mail.test.ts`, `test/recover.test.ts`, `test/google-link.test.ts`, `test/staff.test.ts` |
| CA11: envío que falla y correos simulados | `mail/`, `local-mail.tsx` | `test/mail.test.ts`, `test/local-mail.test.ts`, `test-node/build-audit.test.ts` |
| CA12 (abuso): averiguar cuentas o llenar buzones | `throttle.ts`, envío diferido | `test/recover-abuse.test.ts` |
| CA13 (abuso): registrar un correo ajeno | recuperar, confirmar, unir | `test/confirm-email.test.ts`, `test/google-link.test.ts` |
| CA14 (abuso): manipular el regreso de Google | `google.ts`, límites | `test/google-abuse.test.ts` |
| CA15: auditoría de la recuperación de personal | `events.ts`, `recovery.ts` | `test/audit.test.ts` (también si la auditoría falla) |
| CA16: registros técnicos | todos los eventos | `test/recover-logs.test.ts` |
| TM1, TM5, TM14 | regreso de Google | `test/google-abuse.test.ts` |
| TM2 | `google.ts` | `test/google-client.test.ts` |
| TM3 | unir, confirmar, recuperar | `test/confirm-email.test.ts`, `test/google-link.test.ts` |
| TM4 | `google-accounts.ts`, `recovery.ts` | `test/google-login.test.ts`, `test/google-link.test.ts` |
| TM6, TM7, TM8, TM11, TM12, TM17 | enlaces y límites | `test/recover-abuse.test.ts` |
| TM9 | enlaces y registros | `test/recover-logs.test.ts`, `test-node/build-audit.test.ts` |
| TM10, TM15 | correos y regreso de Google | `test/mail.test.ts`, `test/google-client.test.ts` |
| TM18 | unir y confirmar | `test/google-link.test.ts`, `test/confirm-email.test.ts` |
| TM13 | bandeja local | `test/local-mail.test.ts`, `test-node/build-audit.test.ts` |
| TM16 | recuperación de personal | `test/audit.test.ts`, `test/recover.test.ts` |
| RNF: accesibilidad WCAG 2.2 AA y gestores de contraseñas | páginas nuevas | axe en `test-node/account-pages.test.ts`; `autocomplete` en `test/account-pages.test.ts` · verificación manual: teclado a 390 y 1440 px |
| RNF: sin JavaScript | páginas nuevas | `test-node/html-crudo.test.ts` |
| RNF: menos de 2 s en el 95 % | recuperar | `test/auth-performance.test.ts` |
| RNF: 10 s para Google | `google.ts` | `test/google-client.test.ts` |
| RNF: no indexable, enlaces sin compartir | páginas nuevas | `test/account-seo.test.ts`, `test/recover-logs.test.ts` |
| RNF: costo cero | ADR 0012 | verificación manual: plan gratuito al activar el proveedor |
| Diseño: K1 a K10 y puertas | páginas y correos | `evaluate.mjs` con `design/criterios-*.json` · verificación manual: comparar con `c2-*.html` a 390 y 1440 px |

## Observabilidad
- **Logs nuevos** (con `request_id`; nunca correo, nombre, enlace, IP ni datos de Google):

| Evento | Nivel | Contexto |
|---|---|---|
| `auth.google` | info | `result` (`ok`, `created`, `linked`, `password_required`, `failed`), `reason` si falló, `account_id` si se conoce |
| `auth.recover_requested` | info | `result` (`sent`, `skipped`, `failed`), `reason` (`unknown_account`, `inactive`, `limit`), `account_id` si se conoce |
| `auth.recovered` | info | `result`, `reason` si el enlace no sirvió, `account_id` si se conoce |
| `auth.email_confirmed` | info | `result`, `account_id` |
| `mail.sent` | info | `kind` (`recuperar`, `confirmar`, `aviso`), `account_id` |
| `mail.failed` | error | `kind`, `account_id`, `error_name` y estado HTTP, sin el cuerpo de la respuesta |

  `auth.blocked` admite los cuatro límites nuevos.
- **Eventos de auditoría:** `staff.password_recovered` → `recovery.ts`, en la transacción → `test/audit.test.ts`. El actor es
  la propia cuenta. Los demás sucesos van a los logs técnicos.
- **Métricas y alertas:** `mail.failed` y `auth.google` con `failed` quedan listos para alertar cuando haya canal.
- **Cómo se verifica tras el deploy:** sin despliegue configurado; en staging, pedir una recuperación y ver
  `auth.recover_requested` y `mail.sent` con el mismo `request_id`.

## Descubribilidad
| Ruta | Indexable | Título | Descripción | Canónica | Sitemap | Datos estructurados | Test |
|---|---|---|---|---|---|---|---|
| `/recuperar`, `/recuperar/nueva` | no (acceso) | el de cada maqueta | propia | — | no | — | `test/account-seo.test.ts` |
| `/login/google/unir`, `/confirmar-correo` | no (acceso) | el de cada maqueta | — | — | no | — | `test/account-seo.test.ts` |
| `/login/google`, `/login/google/regreso`, `/recuperar/enlace`, `/confirmar` | no (redirigen) | — | — | — | no | — | `test/account-seo.test.ts` |
| `/login`, `/registro`, `/cuenta` | sin cambios | sin cambios | sin cambios | sin cambios | sin cambios | — | `test/account-seo.test.ts` |

- Renderizado: HTML del servidor, como la 004 (ADR 0008). `robots.txt` no cambia.
- Imagen para compartir: no aplica.
- Brechas `SE` que atiende: ninguna.

## Rollout
Sin despliegue configurado (`deploy.strategy: none`). Para cuando exista:
- **Feature flag:** Google se enciende con sus dos variables; sin ellas el botón no aparece. La recuperación no lleva
  interruptor: sin proveedor muestra el mismo mensaje y deja `mail.failed`.
- **Orden de despliegue:** migración `0005` → variables → Worker.
- **Compatibilidad:** la versión anterior funciona con `0005`: no usa la columna ni la tabla nuevas y sus valores de
  `scope` siguen admitidos.
- **Rollback:** volver a la versión anterior del Worker; la migración se queda. Un cliente que solo entra con Google no
  podría entrar mientras tanto, y su cuenta se conserva.
- **Métricas a vigilar:** `mail.failed`, `auth.google` con `failed` y 5xx.

## Decisiones (→ ADR si son arquitectónicas)
- Google sin librería, iniciado con un enlace → [ADR 0011](../../adr/0011-google-oidc-sin-libreria.md).
- Resend detrás de una interfaz; en local, bandeja en memoria → [ADR 0012](../../adr/0012-correo-transaccional.md).
- Letra y logotipo de Google → [ADR 0013](../../adr/0013-google-sans-y-logotipo.md).
- **Comprobado con una prueba de concepto el 2026-12-29:** la política de contenido bloquea iniciar Google con un
  formulario; el Worker habla con Google y corta por tiempo; el trabajo puede terminar después de responder; la build
  elimina lo que depende de `import.meta.env.DEV`.
- **El token sale de la dirección:** evita que quede en el historial, y permite pasar por "Entrar" sin arrastrarlo.
- **Una tabla para los tres enlaces:** comparten vencimiento, uso único y sustitución.
- **`recover_email` se cuenta exista o no la cuenta**, para que el límite tampoco la delate.
- **La temporal que da un admin también avisa al dueño:** CA10 habla de todo cambio de contraseña.
- **Tamaño:** 16 criterios y más de 25 archivos. Se mantiene junta, como quedó en la spec; `/tasks` la divide en tres
  bloques que se prueban por separado: correo y recuperación, confirmación, y Google.
- **Google y los correos que cambian de dueño:** recuperar desconecta Google, y unir pide la contraseña si el correo no es de
  Gmail ni de Google Workspace (decisión del usuario, 2026-12-29).
- **Gastar las solicitudes de otro:** límite conocido (decisión del usuario, 2026-12-29).
- **RS4:** RS4.a, RS4.b y RS4.c quedan dentro y completas.

## Impacto en arquitectura
- `docs/architecture.md`: diagrama (Google y Resend en uso), módulos de Autenticación, Rutas, Páginas y Migraciones, módulo
  nuevo Correo, Datos, Integraciones externas y Backend.
- `docs/security.md`: clasificación (identificador de Google y enlaces), autenticación, superficie de ataque y RS4.
- `docs/observability.md`, `docs/seo.md`, `docs/deployment.md` ("Antes de publicar": dominio, proveedor, credencial de Google y
  aviso de privacidad) y `docs/roadmap.md` (cierra "Un segundo admin").

## Riesgos y mitigaciones
- **Google real sin probar** hasta tener la credencial: la interfaz se prueba contra respuestas simuladas según su
  documentación, y la prueba real es requisito para publicar.
- **Rehacer `auth_attempts`:** si se interrumpe, se pierden como mucho anotaciones de una hora; una prueba compara filas e
  índices antes y después.
- **`createSession` admite cuentas sin contraseña:** entrar con contraseña sigue rechazándolas; hay una prueba para eso.
- **100 correos al día:** suficiente para empezar; `mail.failed` avisa si se agota.
- **Los correos simulados se borran al reiniciar** `pnpm dev`: se pide otro.
