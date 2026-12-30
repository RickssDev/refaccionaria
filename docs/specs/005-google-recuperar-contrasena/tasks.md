---
spec: 005-google-recuperar-contrasena
plan: plan.md
status: approved
impl_base: ea96b12
---

# Tareas · 005 Entrar con Google y recuperar la contraseña

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- `[P]` = paralelizable con las demás `[P]` de su grupo una vez cumplidas sus dependencias (no
  comparte archivos con otra tarea abierta).
- Lo generado por un comando cuenta como un archivo.
- `[-]` = obsoleta (`— obsoleta: <motivo> (AAAA-MM-DD)`): no cuenta como abierta ni como hecha.
- Bajo una tarea: `  - nota: …`, `  - bloqueo: AAAA-MM-DD — <qué falta> — <skill a ejecutar>`.
- La comprobación a mano va en la tarea que construye la pieza.
- `evaluate.mjs` es `design-spec/scripts/evaluate.mjs` del plugin AI-DD, con `design/criterios-<página>.json`
  sobre el HTML real que sirve la app. "Contra c2" es comparar con `design/candidatos/c2-<página>.html` a 390 y 1440 px.
- Las rutas, códigos, límites, reglas y eventos de cada tarea son los de [plan.md](plan.md); los textos y piezas, los de
  [design.md](design.md) y c2.
- Cada prueba va en el mismo commit que su código: ningún commit lleva pruebas en rojo.

## Constitution Check
Revisión del desglose contra cada principio (el análisis completo está en [plan.md](plan.md)).

| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec, diseño y plan aprobados | manual: `aidd.py status` |
| P2 Test primero | ✅ | Toda tarea que añade comportamiento `depende:` de su test | manual: dependencias de esta lista |
| P3 Dependencias | ✅ | Ninguna tarea instala paquetes; T004 copia un archivo con su licencia | test: T003, `test-node/deps.test.ts`; lint: `check-deps.mjs` |
| P4 Secretos | ✅ | T011 añade solo nombres de variables | lint: `pnpm security` |
| P5 Arquitectura con ADR | ✅ | ADR 0011, 0012 y 0013 aceptados antes de empezar | manual: `/review` |
| P6 Producción con aprobación | ✅ | T095–T098 son de `/release` | manual: `/release` |
| P7 Rollback | ✅ | T091 lo añade a `docs/deployment.md` | manual: T091 |
| P8 Migraciones | ✅ | T007 depende de T006 | test: T006 |
| P9 Autorización | ✅ | Las rutas se declaran en T032, T046 y T065, junto con su registro | test: T040, T042, `test/routes-registry.test.ts` |
| P10 Entrada validada | ✅ | T010 define los esquemas antes que las rutas | test: T024, T061; lint: regla de SQL |
| P11 Centavos | ➖ | Sin importes | — |
| P12 Existencias | ➖ | Sin inventario | — |
| P13 Auditoría | ✅ | T030 depende de T025 | test: T025 |
| P14 Logs | ✅ | T008 y T009 cuidan los registros de Cloudflare | test: T008, T026, T041, T062 |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Ningún servicio se contrata; T091 lo deja en "Antes de publicar" | manual: T091 |
| P18 Amenazas | ✅ | TM1–TM18 con test y control (Cobertura) | test: ver Cobertura |
| P19 Contrato | ✅ | T010 define esquemas y permisos una sola vez | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | axe y teclado en T071 | test: T071 |
| P21 Sistema de diseño | ✅ | T001 y T002 van antes que cualquier estilo; T012 vigila los correos | lint: stylelint, ESLint; test: T003, T012, `test-node/tokens.test.ts` |
| P22 SEO técnico | ✅ | Las páginas de T031, T045 y T066 dependen de T027, T040 y T063 | test: T027, T040, T063 |

## Preparación
- [x] T001 Incorporar al sistema los cambios del acta 005 y pasarlo a la versión 2.1.0: tokens, botón de Google, pasos, correo, datos apilados, foco sobre "Ver" y logotipo de Google — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: cada fila de "Cambios a incorporar al sistema" está en los dos, y `test-node/tokens.test.ts` falla solo por los tokens que faltan en `tokens.css`
- [x] T002 Añadir los tokens nuevos — `public/styles/tokens.css` — hecho cuando: `test-node/tokens.test.ts` pasa — depende: T001
- [x] T003 [P] Escribir el test de la letra y el logotipo: suma SHA-256 del ADR 0013, licencia en `OFL.txt`, logotipo igual al de `design/img/` y Google Sans usada solo en el botón de Google — `test-node/fuentes.test.ts`, `test-node/design-assets.test.ts` — hecho cuando: falla porque los archivos no existen — cubre: CA1
- [x] T004 Copiar la letra y el logotipo, y añadir la licencia — `public/fonts/google-sans-latin-500-normal.woff2`, `public/fonts/OFL.txt`, `public/img/google-g.png` — hecho cuando: pasa lo de T003, salvo la regla de uso, que cierra T066 — cubre: CA1 — depende: T003
  - nota: el logotipo lleva su fila en `006-rediseno-visual/design/img/LICENCIAS.md`, que exige `design-assets.test.ts`
- [x] T005 Añadir los estilos de c2: botón de Google, separador, pasos, cielo bajo, recordatorio, datos apilados y foco sobre "Ver" — `public/styles/acceso.css`, `public/styles/base.css` — hecho cuando: `pnpm lint` pasa sin valores literales — depende: T002, T004
- [x] T006 [P] Escribir el test de la migración 0005: es la última; las filas e índices de `auth_attempts` se conservan y admite los cuatro valores nuevos y ninguno más; `google_sub` no se repite pero admite varios nulos; un enlace por cuenta y tipo; `google_sub` del enlace solo con tipo `google`; las consultas de la versión anterior siguen sirviendo — `test/migrations.test.ts` — hecho cuando: falla porque la última es `0004_cuentas.sql` — cubre: CA1, CA4
- [x] T007 Crear la migración — `migrations/0005_google_y_enlaces.sql` — hecho cuando: T006 pasa — cubre: CA1, CA4 — depende: T006
- [x] T008 [P] Escribir el test de la build: `redact_query_string` activo, y ni la ruta `/correos-locales`, ni la bandeja, ni `unsafe-inline` en `dist/` — `test-node/build-audit.test.ts` — hecho cuando: falla porque `redact_query_string` no está — cubre: CA11, CA16
  - nota: la bandeja no existía al escribirla: se comprueba rompiéndola en T047
  - nota: comprobado: falló de verdad en T047, cuando la bandeja llegó a la build
- [x] T009 Activar `observability.redact_query_string` (ruta protegida: cambio aprobado con el plan el 2026-12-29) — `wrangler.jsonc` — hecho cuando: T008 pasa — cubre: CA16 — depende: T008
- [x] T010 [P] Definir los esquemas de formularios, enlaces, cookie del intento, `id_token` y filas nuevas, y los permisos `correo:confirmar`, `correo:reenviar` y `contrasena:crear`, solo de cliente — `src/shared/schemas/auth.ts`, `src/shared/auth/permissions.ts` — hecho cuando: `pnpm typecheck` pasa — cubre: CA8, CA14
- [x] T011 Definir las interfaces `Mailer` y `GoogleClient`, y declarar las variables opcionales y `mailer`, `google` y `defer` por petición, con los nombres en el ejemplo — `src/server/ports.ts`, `src/server/env.ts`, `.dev.vars.example` — hecho cuando: `pnpm typecheck` pasa y el ejemplo no lleva valores — cubre: CA3, CA11
- [x] T037 Admitir en la app correo, Google y trabajo diferido sustituibles; mientras no haya otra salida, el correo falla y Google no está configurado — `src/server/app.ts` — hecho cuando: `pnpm typecheck` y las pruebas de la 004 pasan — cubre: CA11, CA12 — depende: T011
- [x] T069 [P] Escribir el test de las cuentas de prueba nuevas: un cliente con correo confirmado y otro solo de Google, repetibles y sin enlaces pendientes — `test-node/seed-accounts.test.ts` — hecho cuando: falla porque no existen — cubre: CA7, CA9 — depende: T007
- [x] T070 Añadir esas cuentas — `scripts/seed-accounts.ts` — hecho cuando: T069 pasa — cubre: CA7, CA9 — depende: T069

## Bloque 1: correo y recuperación

### Tests (antes de implementar)
- [x] T020 Ampliar las ayudas de prueba: correo sustituto que guarda o falla, Google sustituto, trabajo diferido que se puede esperar, cuentas con correo confirmado o `google_sub`, y filas de `account_links` — `test/helpers/auth.ts`, `test/helpers/correo.ts` — hecho cuando: las pruebas de la 004 siguen pasando con ellas — depende: T007, T037
- [x] T021 [P] Escribir el test de correos: los tres en HTML y texto, con qué pasó, cuándo y qué hacer; el aviso sin enlaces ni contraseña; marcado en el nombre escapado y asunto sin datos; enlaces solo con `SITE_URL`, o `http://localhost:5173` en local, aunque llegue otro `Host`; fuera de local sin proveedor o sin `SITE_URL` no se envía y queda `mail.failed`; Resend recibe lo que pide su API, y un 4xx, un 5xx o un corte dejan `mail.failed` sin el cuerpo — `test/mail.test.ts` — hecho cuando: falla porque `src/server/mail/` no existe — cubre: CA10, CA11 — depende: T020
  - nota: comprobado rompiendo el escape del marcado y la exigencia de `SITE_URL`
- [x] T012 [P] Escribir el test de los estilos del correo: cada color, letra y medida de los tres correos es el valor de un token, y ESLint admite `style` solo en `templates.tsx` — `test-node/mail-tokens.test.ts`, `test-node/lint-rules.test.ts` — hecho cuando: falla porque los correos no existen — cubre: CA10 — depende: T002
  - nota: `tsconfig.node.json` admite el JSX de Hono, para revisar las plantillas desde Node
- [x] T022 [P] Escribir el test de la bandeja local: lista y muestra los correos en local, responde 404 con `staging` y `production`, y solo ahí se admiten estilos en línea — `test/local-mail.test.ts` — hecho cuando: falla porque la ruta no existe — cubre: CA11 — depende: T020
  - nota: comprobado rompiendo la condición de entorno y el alcance de los estilos en línea
- [x] T023 [P] Escribir el test de recuperar: enlace para los tres roles; vence a los 30 minutos; otro anula el anterior; abrirlo varias veces no lo gasta y el token sale de la dirección; al guardar sirve la nueva, falla la anterior o la temporal, se cierran las sesiones, queda confirmado, se borra `google_sub`, se levanta el bloqueo del correo y no el de la conexión, y llega a "Entrar" con aviso de un solo uso; errores de 004 CA2 con 422 sin gastar el enlace; aviso al dueño, que menciona a Google solo si la cuenta entraba con él; una cuenta sin contraseña crea la suya — `test/recover.test.ts` — hecho cuando: falla porque `/recuperar` responde 404 — cubre: CA4, CA5, CA9, CA10 — depende: T020
  - nota: comprobado rompiendo el cierre de sesiones, `google_sub`, la confirmación del correo, el desbloqueo y `HttpOnly`
- [x] T024 [P] Escribir el test de abusos: correo inexistente, desactivado o con 3 enlaces responden lo mismo antes de buscar la cuenta y no envían; la solicitud 11 de una conexión da 429 con espera; enlace vencido, usado, anulado, alterado, ausente o de otro tipo da el mismo 410 al abrir y al enviar, sin cambiar nada; dos usos a la vez cambian una sola vez; cuenta desactivada después de pedirlo; pedir no bloquea la entrada ni cierra sesiones; tras 3 solicitudes ajenas el último enlace sirve al dueño; otro sitio, 16 KB y campos de más; cambiar la contraseña o la cuenta de personal anula el enlace de recuperar y no el de confirmar — `test/recover-abuse.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA6, CA12 — depende: T020
  - nota: comprobado rompiendo vencimiento, tipo, cuenta activa, enlace vigente, gasto, los dos límites, el origen, la respuesta anticipada y la anulación desde contraseña y Personal
- [x] T025 [P] Escribir el test de auditoría: recuperar una cuenta de empleado y de admin deja `staff.password_recovered` con actor, cuenta, resultado y fecha; la de cliente no; si la auditoría falla no cambia la contraseña, ni las sesiones, ni el enlace — `test/audit.test.ts` — hecho cuando: falla porque el evento no existe — cubre: CA15 — depende: T020
  - nota: comprobado quitando la auditoría y su condición de rol
- [x] T026 [P] Escribir el test de logs de recuperar y enviar: cada evento con su resultado y `request_id`, y ninguna línea con correo, nombre, token ni parámetros de la dirección; la respuesta que abre el enlace no deja el token en la página siguiente — `test/recover-logs.test.ts` — hecho cuando: falla porque los eventos no existen — cubre: CA16 — depende: T020
  - nota: comprobado registrando la dirección completa al abrir el enlace
- [x] T027 [P] Escribir los tests de las páginas de recuperar: títulos, `noindex`, fuera del mapa del sitio, `autocomplete`, un `h1`, paso actual marcado, y pedir y completar en menos de 2 s en el 95 % de los casos con el hash real — `test/account-seo.test.ts`, `test/account-pages.test.ts`, `test/auth-performance.test.ts` — hecho cuando: fallan porque las páginas no existen — cubre: CA4, CA5 — depende: T020

### Implementación
- [x] T028 Crear la elección de la salida de correo por entorno, la dirección del sitio y el envío con su registro — `src/server/mail/mailer.ts`, `src/server/mail/site-url.ts`, `src/server/mail/send.ts` — hecho cuando: pasan los casos de T021 sobre dirección, falta de proveedor y registros — cubre: CA11, CA16 — depende: T010, T021
- [x] T029 Crear los tres correos y la salida de Resend, con la excepción de ESLint solo para las plantillas — `src/server/mail/templates.tsx`, `src/server/mail/resend.ts`, `eslint.config.js` — hecho cuando: T012, T021 y `pnpm lint` pasan · verificación manual: los tres correos contra c2 — cubre: CA10, CA11 — depende: T012, T028
  - nota: `fechaLarga` va en `pages/panel/fecha.ts`, con las demás fechas · los tres correos se compararon con c2; el de confirmar, en T048
- [x] T034 Añadir los cuatro límites, levantar el bloqueo de un correo y limpiar enlaces vencidos — `src/server/auth/throttle.ts` — hecho cuando: `test/auth-throttle.test.ts` sigue pasando y `pnpm typecheck` también — cubre: CA5, CA12, CA14 — depende: T007, T024
- [x] T030 Crear los enlaces y la transacción de recuperación con su auditoría — `src/server/auth/links.ts`, `src/server/auth/recovery.ts`, `src/server/audit/events.ts` — hecho cuando: `pnpm typecheck` pasa; T025 lo cierra T032 — cubre: CA4, CA5, CA6, CA13, CA15 — depende: T007, T010, T025, T034
  - nota: `newToken` de `session.ts` ahora se exporta
- [x] T031 Crear los pasos, el cielo bajo y las páginas de recuperar — `src/server/pages/parts/pasos.tsx`, `src/server/pages/parts/cielo.tsx`, `src/server/pages/acceso/recuperar.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA4 — depende: T005, T027
- [x] T033 Crear las páginas de "Revisa tu correo", contraseña nueva y enlace que no sirve — `src/server/pages/acceso/revisa-correo.tsx`, `src/server/pages/acceso/nueva.tsx`, `src/server/pages/acceso/enlace-no-sirve.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA4, CA5, CA6 — depende: T031
- [x] T035 Anular los enlaces de recuperar y de unir, no el de confirmar, al cambiar la contraseña o la cuenta de personal — `src/server/auth/users.ts` — hecho cuando: las pruebas de `test/staff.test.ts` y `test/auth-session.test.ts` siguen pasando; los casos de T024 los cierra T032 — cubre: CA6 — depende: T007, T024
- [x] T036 Sacar el aviso de un solo uso a su módulo, con los avisos nuevos — `src/server/auth/notice.ts`, `src/server/routes/account.tsx` — hecho cuando: las pruebas de la 004 siguen pasando — cubre: CA3, CA5 — depende: T023
- [x] T032 Crear y declarar las rutas de recuperar, con el aviso al dueño, y conectar la salida de correo según el entorno — `src/server/routes/recover.tsx`, `src/server/routes/public-routes.ts`, `src/server/app.ts` — hecho cuando: T024, T025, T026 y T027 pasan, y T023 salvo el aviso en "Entrar" · `evaluate.mjs` con `recuperar`, `revisa-correo`, `nueva`, `nueva-error` y `enlace-no-sirve`, con el enlace puesto en la base local · verificación manual: las cinco contra c2 — cubre: CA4, CA5, CA6, CA10, CA12, CA15, CA16 — depende: T024, T025, T026, T027, T029, T030, T033, T034, T035, T036, T037
  - nota: `evaluate.mjs` pasa en las cinco páginas · el texto de contraseña común es el de c2, también en registro y cuenta (`auth.tsx`, `test/auth-temporary.test.ts`) · verificación manual hecha por el agente a 390 y 1440 px contra c2; verificación manual OK 2026-12-29 (usuario)
- [x] T038 Enlazar "¿Olvidaste tu contraseña?" y mostrar el aviso de contraseña guardada — `src/server/pages/acceso/entrar.tsx`, `src/server/pages/acceso/campos.tsx`, `src/server/routes/auth.tsx` — hecho cuando: T023 pasa — cubre: CA4, CA5 — depende: T032
  - nota: enlace a crear cuenta bajo el título a 390 px (`public/styles/acceso.css`), decidido por el usuario el 2026-12-29: sin él fallaba 004 K2
  - nota: `evaluate.mjs` con `entrar-recuperada` queda para T066: solo falta la letra del botón de Google
- [x] T039 Crear la bandeja local y su ruta, solo en desarrollo — `src/server/mail/outbox.ts`, `src/server/routes/local-mail.tsx`, `src/server/middleware/security-headers.ts` — hecho cuando: `pnpm typecheck` pasa y `test/security-headers.test.ts` también — cubre: CA11 — depende: T022, T029
  - nota: los tipos de `import.meta.env` se declaran en `env.ts`
- [x] T047 Registrar la bandeja local y declararla en `LOCAL_ROUTES` — `src/server/app.ts`, `src/server/routes/public-routes.ts`, `test/routes-registry.test.ts` — hecho cuando: T022, T008 y el registro de rutas pasan · verificación manual: pedir una recuperación con `pnpm dev`, abrir `/correos-locales`, seguir el enlace y entrar con la nueva · `evaluate.mjs` con `mail-recuperar` — cubre: CA11 — depende: T032, T039
  - nota: `vite.config.ts` fuerza `NODE_ENV=production` al construir: con otro valor heredado, la bandeja llegaba a la build · recorrido completo hecho con `pnpm dev`: pedir, abrir, guardar, entrar; reusar el enlace da 410 · `evaluate.mjs` pasa con `mail-recuperar` y `mail-aviso`

## Bloque 2: confirmar el correo

### Tests (antes de implementar)
- [x] T040 [P] Escribir el test de confirmar: el registro entra y envía el correo, y si el envío falla la cuenta queda; vence a las 24 horas; recordatorio solo sin confirmar; "Enviar otra vez" anula el anterior y al cuarto en una hora da 429; sin sesión pide entrar y regresa; con otra cuenta abierta, de cliente, empleado o admin, 403 al abrir y al enviar, pide entrar en la correcta y nada cambia; dos envíos a la vez confirman una vez; cuenta desactivada entre abrir y enviar; cambiar la contraseña no anula el enlace; el correo del registro no cuenta para el límite; abrir no confirma y el botón sí; un `POST` sin sesión da 401; registrar un correo ajeno: el dueño no confirma sin entrar, y al recuperar el atacante pierde la sesión y la contraseña; página con `noindex` — `test/confirm-email.test.ts` — hecho cuando: falla porque `/confirmar-correo` no existe — cubre: CA7, CA8, CA13 — depende: T020
  - nota: comprobado rompiendo la sesión, el dueño y la vigencia del enlace al escribir, la otra cuenta al abrir y enviar, el 403, el gasto y el límite; una rotura no se detectaba y la prueba se corrigió
- [x] T041 Escribir los tests de "Mi cuenta" y sus registros: "Entras con", estado del correo, "Crear contraseña" en lugar de "Cambiar" sin contraseña, su envío y su límite; un cliente que ya tiene contraseña no recibe nada; `auth.email_confirmed` sin datos personales — `test/account-pages.test.ts`, `test/recover-logs.test.ts` — hecho cuando: fallan porque no existen — cubre: CA9, CA16 — depende: T026, T027
  - nota: comprobado rompiendo el límite de "Crear contraseña", su condición y el registro sin datos personales
- [x] T042 [P] Escribir los tests de avisos y permisos: el dueño recibe un correo al cambiar su contraseña, al poner la propia tras la temporal y cuando un admin le da una; la matriz incluye las rutas nuevas con cada rol, con la temporal pendiente y sin sesión — `test/staff.test.ts`, `test/auth-session.test.ts`, `test/access-matrix.test.ts` — hecho cuando: fallan porque no hay avisos ni rutas — cubre: CA8, CA10 — depende: T020
  - nota: comprobado quitando los dos avisos y abriendo un permiso al personal

### Implementación
- [x] T043 Leer cómo entra una cuenta (correo confirmado, contraseña, Google) y confirmar su correo con el enlace — `src/server/auth/users.ts`, `src/server/auth/links.ts` — hecho cuando: `pnpm typecheck` pasa — cubre: CA7, CA8, CA9 — depende: T030, T035, T040
- [x] T044 Mostrar en "Mi cuenta" el recordatorio, la forma de entrar y "Crear contraseña" — `src/server/pages/panel/cuenta.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA7, CA9 — depende: T005, T041, T043
- [x] T045 Crear la página de confirmar y su enlace vencido, y el aviso "Entra con la cuenta de ese correo" — `src/server/pages/acceso/confirmar-correo.tsx`, `src/server/pages/acceso/enlace-no-sirve.tsx`, `src/server/pages/acceso/entrar.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA8 — depende: T038, T040
  - nota: con el correo ya confirmado, la página del enlace que no sirve no ofrece enviar otro
- [x] T049 Responder el 403 de `correo:confirmar` con la página de "Entrar" y su aviso — `src/server/routes/auth.tsx` — hecho cuando: `pnpm typecheck` pasa y `test/access-guard.test.ts` también; los casos de T040 los cierra T048 — cubre: CA8 — depende: T040, T045
- [x] T046 Crear y declarar las rutas de confirmar, reenviar y crear contraseña, y avisar al cambiarla — `src/server/routes/account.tsx`, `src/server/routes/private-routes.ts`, `src/server/routes/public-routes.ts` — hecho cuando: T041 pasa, y T042 salvo la temporal que da un admin · `evaluate.mjs` con `cuenta`, `cuenta-reenviado`, `cuenta-google` y `confirmar-correo` · verificación manual: las cuatro contra c2 — cubre: CA7, CA8, CA9, CA10 — depende: T032, T036, T042, T043, T044, T045, T049, T070
  - nota: `GET /confirmar` se registra en `recover.tsx`, junto a `/recuperar/enlace` · si el reenvío falla no se dice que salió: el recordatorio sigue ahí · `evaluate.mjs` pasa en las tres de la cuenta; en `confirmar-correo` solo difiere el correo de ejemplo de la maqueta · comparadas por el agente con c2 a 390 y 1440 px; verificación manual OK 2026-12-29 (usuario)
- [x] T048 Enviar la confirmación al registrarse y el aviso de la temporal — `src/server/routes/auth.tsx`, `src/server/routes/staff.tsx` — hecho cuando: T040 y T042 pasan · `evaluate.mjs` con `mail-confirmar` y `mail-aviso` — cubre: CA7, CA10, CA13 — depende: T040, T046, T047
  - nota: `evaluate.mjs` pasa con `mail-confirmar` y `mail-aviso`

## Bloque 3: entrar con Google

### Tests (antes de implementar)
- [x] T060 [P] Escribir el test del cliente de Google con `fetch` simulado: dirección de inicio con PKCE S256, `state`, `nonce` y los tres alcances; el intercambio envía el verificador; se rechaza cada `id_token` con otro emisor, destinatario o `nonce`, vencido o mal formado; error de Google, cuerpo inválido y corte a los 10 s; la dirección de regreso es la misma al inicio y en el intercambio, sale de `SITE_URL` aunque llegue otro `Host`, y fuera de local sin `SITE_URL` Google no está configurado — `test/google-client.test.ts` — hecho cuando: falla porque `google.ts` no existe — cubre: CA1, CA3, CA14 — depende: T020
  - nota: comprobado rompiendo emisor, destinatario, `nonce`, vencimiento y PKCE · añade `prompt=select_account`: si la primera cuenta no sirvió, se puede elegir otra
- [x] T061 [P] Escribir el test de abusos: sin cookie, `state` distinto, vencido, repetido o de otro navegador; `volver` a otro sitio, también alterado en la cookie; rol o correo en los parámetros; la sexta alta por hora se rechaza; el regreso 21 en 15 minutos se rechaza sin llamar a Google y sin bloquear la contraseña; fallar al unir cuenta para los límites de entrar — `test/google-abuse.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA14 — depende: T020
  - nota: comprobado rompiendo `state`, vencimiento, un solo uso, `volver` y los tres límites; la rotura de `volver` no se detectaba por haber otra barrera, y se añadió su caso · un regreso que nadie empezó en ese navegador no gasta el límite de la conexión
- [x] T062 Escribir los tests de entrar con Google: alta de cliente confirmado, regreso a la página pedida, reconocido por `sub` aunque cambie el correo, dos altas a la vez dejan una cuenta; sin nombre, con espacios o de más de 120 caracteres; cancelar, falla, correo sin confirmar, desactivada, ya unida a otra cuenta de Google y personal vuelven a "Entrar" con su aviso; sin configurar no hay botón y la ruta da 404; una cuenta sin contraseña no entra por el formulario; `auth.google` con cada resultado y sin datos de Google; las rutas que redirigen llevan `noindex` — `test/google-login.test.ts`, `test/recover-logs.test.ts` — hecho cuando: fallan porque las rutas no existen — cubre: CA1, CA3, CA16 — depende: T041
  - nota: comprobado rompiendo cada rechazo y la sesión por Google; dos roturas no se detectaban por haber otra barrera, y se añadió su caso
- [x] T063 [P] Escribir el test de unir: confirmada se une sola con Gmail o con `hd`, y pide la contraseña con cualquier otro correo; tras recuperar, el dueño anterior del correo no entra con Google; sin confirmar pide la contraseña, y al acertar une, confirma y entra; incorrecta da 401 y no une; unión vencida o alterada da 410; contraseña cambiada, cuenta desactivada o `sub` ya usado mientras tanto; dos envíos a la vez unen una vez; nunca dos cuentas con un correo; aviso al dueño; página con `noindex` — `test/google-link.test.ts` — hecho cuando: falla porque la ruta no existe — cubre: CA2, CA10, CA13 — depende: T020
  - nota: comprobado rompiendo la contraseña, las condiciones al escribir, el gasto, el aviso y cuándo se une sola · la unión que ya no sirve responde 410 con "Entrar" y el aviso de falla de Google

### Implementación
- [x] T064 Crear el cliente de Google y la cookie del intento — `src/server/auth/google.ts` — hecho cuando: T060 pasa — cubre: CA1, CA3, CA14 — depende: T010, T028, T060
  - nota: la cookie del intento lleva también su vencimiento (`src/shared/schemas/auth.ts`)
- [x] T067 Crear las reglas de decisión, el alta con Google y las sesiones de cuentas sin contraseña — `src/server/auth/google-accounts.ts`, `src/server/auth/users.ts`, `src/server/auth/session.ts` — hecho cuando: `pnpm typecheck` y las pruebas de sesión de la 004 pasan — cubre: CA1, CA2, CA3 — depende: T043, T062, T063
  - nota: fila de cuenta nueva en `src/shared/schemas/auth.ts` · una sesión abierta con Google depende de que siga unido, no de la contraseña
- [x] T066 Crear el botón de Google y la página de unir, y poner el botón y sus avisos en "Entrar" — `src/server/pages/parts/boton-google.tsx`, `src/server/pages/acceso/unir-google.tsx`, `src/server/pages/acceso/entrar.tsx` — hecho cuando: `pnpm typecheck` y T003 pasan — cubre: CA1, CA2, CA3 — depende: T004, T005, T045, T063
  - nota: avisos "No entraste con Google" y espera por límite en `src/server/auth/notice.ts` · `test-node/fuentes.test.ts` vuelve a exigir que el botón viva en un solo archivo
- [x] T068 Poner el botón en "Crear cuenta" y pasar a las dos páginas si Google está configurado y el aviso — `src/server/pages/acceso/registro.tsx`, `src/server/routes/auth.tsx` — hecho cuando: `pnpm typecheck` pasa y `test/auth-signup.test.ts` también — cubre: CA1, CA3 — depende: T048, T066
- [x] T065 Crear y declarar las rutas de Google, y conectar su cliente — `src/server/routes/google.tsx`, `src/server/routes/public-routes.ts`, `src/server/app.ts` — hecho cuando: T061, T062 y T063 pasan · `evaluate.mjs` con `entrar`, `entrar-recuperada`, `entrar-google-falla`, `entrar-google-personal`, `registro` y `unir-google`, con credenciales ficticias aparte y la unión puesta en la base local · verificación manual: las seis contra c2 — cubre: CA1, CA2, CA3, CA14, CA16 — depende: T047, T061, T062, T063, T064, T067, T068
  - nota: `evaluate.mjs` pasa en las seis páginas, con credenciales ficticias en una configuración temporal ya borrada · comparadas por el agente con c2 a 390 y 1440 px; falta la revisión de las seis por el usuario

## Integración y documentación
- [x] T071 Probar en el navegador las páginas nuevas: axe, toque, desborde y orden del teclado a 390 y 1440 px, y recuperar completo sin JavaScript leyendo el enlace de la bandeja y abriéndolo en el puerto de la prueba — `test-node/account-pages.test.ts`, `test-node/html-crudo.test.ts` — hecho cuando: pasan · verificación manual: recorrido con teclado a 390 y 1440 px — cubre: CA4, CA5, CA8 — depende: T047, T048, T065, T070
  - nota: comprobado quitando el enlace de recuperar del orden del teclado y el aviso de contraseña guardada · `test-node/html-crudo.test.ts` no necesitó cambios: ninguna página nueva inserta HTML sin escapar · el orden con Tab lo recorre la prueba a 390 y 1440 px
- [x] T072 Escribir los pasos para crear la credencial de Google y ponerla en `.dev.vars`, con la dirección de regreso exacta — `docs/deployment.md` — hecho cuando: el usuario puede seguirlos sin preguntar · verificación manual: entrar con una cuenta real de Google en local; si aún no hay credencial, queda anotado en "Antes de publicar" — cubre: CA1 — depende: T065
  - nota: aún no hay credencial: la prueba con una cuenta real quedó en "Antes de publicar" y en el roadmap
- [x] T073 Actualizar seguridad (RS4.b y RS4.c → mitigadas; RS4.a → también en la recuperación), el inventario de SEO y el roadmap — `docs/security.md`, `docs/seo.md`, `docs/roadmap.md` — hecho cuando: la superficie de ataque lista las rutas nuevas y "Un segundo admin" queda cerrado — cubre: CA12 — depende: T065
- [x] T090 Actualizar la arquitectura con lo que lista "Impacto en arquitectura" del plan — `docs/architecture.md` — hecho cuando: módulos, diagrama, datos e integraciones describen el código — depende: T071
- [x] T091 Actualizar variables, migración, "Rollback" y "Antes de publicar" (dominio, Resend con el seguimiento apagado, credencial y prueba real de Google, aviso de privacidad), los eventos nuevos y el changelog — `docs/deployment.md`, `docs/observability.md`, `CHANGELOG.md` — hecho cuando: cada variable y evento del plan aparece — depende: T072
- [x] T092 Marcar la spec como `implemented` — `docs/specs/005-google-recuperar-contrasena/spec.md`, `docs/specs/README.md` — hecho cuando: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y `pnpm security` (o su job de CI) pasan, y los criterios están marcados — depende: T009, T071, T073, T090, T091
  - nota: `pnpm security` pasó en el job `security` del PR #19 (2026-12-29); en local no se corrió porque Docker está apagado

## Correcciones de la revisión
- [x] T074 Probar que los cambios correctos de contraseña tienen límite, que no anulan el enlace de recuperar del dueño y que la recuperación comprueba todo otra vez al escribir — `test/auth-throttle.test.ts`, `test/recover-abuse.test.ts` — hecho cuando: falla por el límite y por el enlace anulado; lo que ya pase, comprobado rompiéndolo — cubre: CA6, CA10, CA13
  - nota: añadida por /review: R1, R2, R12
  - nota: comprobado quitando el límite, compartiéndolo con "Enviar otra vez", anulando otra vez el enlace y quitando cada condición de la recuperación (cuenta activa, vencimiento, tipo y dueño)
- [x] T075 Limitar a 3 por hora los cambios correctos de contraseña y dejar de anular con ellos el enlace de recuperar — `src/server/routes/account.tsx`, `src/server/auth/users.ts`, `src/server/auth/throttle.ts` — hecho cuando: T074 pasa — cubre: CA10, CA13 — depende: T074
  - nota: añadida por /review: R1, R2
  - nota: decisión del usuario (2026-12-29): cambiar la contraseña ya no anula el enlace de recuperar; cambia lo que decía "Cambios por módulo" del plan sobre `users.ts`. Los cambios de personal sí lo siguen anulando
  - nota: usa el límite `confirm_user` con otra clave; un valor nuevo de `scope` obligaría a rehacer `auth_attempts` otra vez
- [x] T076 Probar que un nombre que no es una palabra normal no llega a ningún correo y que el aviso dice cómo llegar a "¿Olvidaste tu contraseña?" — `test/mail.test.ts` — hecho cuando: falla por el nombre y por el texto — cubre: CA10
  - nota: añadida por /review: R3, R19
  - nota: la prueba del nombre con marcado exigía verlo como texto; ahora exige que no aparezca, que es más estricto. Comprobado aceptando cualquier nombre
- [x] T077 Saludar por su nombre solo si es una palabra normal y corregir el texto del aviso — `src/server/mail/templates.tsx` — hecho cuando: T076 pasa — cubre: CA10 — depende: T076
  - nota: añadida por /review: R3, R19
- [x] T078 Probar el aviso cuando un correo no sale, el de correo confirmado y que la recuperación no se pierda si falla cerrar la sesión — `test/confirm-email.test.ts`, `test/account-pages.test.ts`, `test/auth-unavailable.test.ts` — hecho cuando: falla por cada uno — cubre: CA5, CA8, CA11
  - nota: añadida por /review: R4, R11, R15
- [x] T079 Mostrar esos avisos en "Mi cuenta", no afirmar el envío en el recordatorio y terminar la recuperación aunque falle ese cierre — `src/server/routes/account.tsx`, `src/server/pages/panel/cuenta.tsx`, `src/server/routes/recover.tsx`, `src/server/auth/notice.ts` — hecho cuando: T078 pasa · verificación manual: `evaluate.mjs` en `cuenta` y `cuenta-reenviado` — cubre: CA5, CA8, CA11 — depende: T078
  - nota: añadida por /review: R4, R11, R15
  - nota: cuarto archivo: `notice.ts` solo declara los dos avisos nuevos
  - nota: verificación manual: `evaluate.mjs` pasa en `cuenta`, `cuenta-reenviado` y `cuenta-google`
- [x] T080 Decir que se pidió otro enlace, anunciar los pasos como lista y quitar al unir la frase que no aplica, con su prueba primero — `src/server/pages/acceso/`, `src/server/pages/parts/pasos.tsx`, `test/recover.test.ts` — hecho cuando: sus pruebas fallan antes y pasan después · verificación manual: `evaluate.mjs` en `recuperar`, `revisa-correo` y `unir-google` — cubre: CA2, CA4
  - nota: añadida por /review: R14, R16, R18
  - nota: la frase al unir se prueba en `test/google-link.test.ts`
  - nota: `public/styles/acceso.css` separa ese aviso del párrafo que le sigue, visto en la captura a 390 px
  - nota: verificación manual: `evaluate.mjs` pasa en `recuperar`, `revisa-correo` y `unir-google`; capturas de los avisos nuevos a 390 px
- [x] T081 Distinguir el paso actual con colores forzados, con su prueba primero — `public/styles/acceso.css`, `test-node/account-pages.test.ts` — hecho cuando: la prueba falla antes y pasa después — cubre: CA4
  - nota: añadida por /review: R5
- [x] T082 Probar cada condición de la unión sin contraseña y que `/confirmar` no se guarda ni se indexa — `test/google-link.test.ts`, `test/account-seo.test.ts`, `src/server/auth/google-accounts.ts` — hecho cuando: pasa, y falla al quitar cada condición — cubre: CA2, CA8
  - nota: añadida por /review: R6, R13
  - nota: comprobado quitando cuenta activa, rol, ya unida y correo confirmado
- [x] T083 Registrar la cuenta en el límite al unir y el alta o la unión en cuanto se guardan, con su prueba primero, y dejar un solo base64url — `src/server/routes/google.tsx`, `src/server/auth/session.ts`, `src/server/auth/google.ts` — hecho cuando: sus pruebas fallan antes y pasan después — cubre: CA16
  - nota: añadida por /review: R7, R8, R9
  - nota: pruebas en `test/recover-logs.test.ts` y `test/auth-unavailable.test.ts`
- [x] T084 Quitar el doble punto al saludar a "Ma." y exigir cuántos cambios de contraseña simultáneos se guardan — `src/server/mail/templates.tsx`, `test/mail.test.ts`, `test/auth-throttle.test.ts` — hecho cuando: la prueba del saludo falla antes y pasa después, y la de los simultáneos falla sin el límite — cubre: CA10
  - nota: añadida por /review: R21, R22
  - nota: comprobado quitando el límite

## Despliegue (lo ejecuta `/release`)
Sin despliegue configurado (`deploy.strategy: none`): `/release` marca T095–T097 como no aplicables.
- [ ] T095 Desplegar a staging y verificar criterios de aceptación
  - Entrar con Google con una cuenta real: crea la cuenta, vuelve a "Mi cuenta" y la segunda vez entra a la misma.
  - Envío real con Resend: llegan los tres correos, el enlace abre el sitio y no pasa por otro dominio.
- [ ] T096 Aprobación humana para producción
- [ ] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
- [ ] T098 Marcar spec como `released`

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T003, T006, T060, T062 | T004, T007, T064, T065, T066, T067, T068 |
| CA2 | T063, T082 | T065, T066, T067 |
| CA3 | T060, T062 | T036, T064, T065, T066, T067, T068 |
| CA4 | T006, T023, T027, T071, T080, T081 | T007, T030, T031, T032, T033, T038, T080, T081 |
| CA5 | T023, T027, T071, T078 | T030, T032, T033, T034, T036, T038, T079 |
| CA6 | T024, T074 | T030, T032, T033, T035 |
| CA7 | T040, T069 | T043, T044, T046, T048, T070 |
| CA8 | T040, T042, T071, T078, T082 | T010, T043, T045, T046, T049, T079 |
| CA9 | T023, T041, T069 | T043, T044, T046, T070 |
| CA10 | T012, T021, T023, T042, T063, T074, T076, T084 | T029, T032, T046, T048, T065, T075, T077, T084 |
| CA11 | T008, T021, T022, T078 | T011, T028, T029, T037, T039, T047, T079 |
| CA12 | T024 | T032, T034, T037 |
| CA13 | T040, T063, T074 | T030, T046, T048, T067, T075 |
| CA14 | T060, T061 | T010, T034, T064, T065 |
| CA15 | T025 | T030, T032 |
| CA16 | T008, T026, T041, T062, T083 | T009, T028, T032, T046, T065, T083 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T064, T065 | T061 |
| TM2 | T064 | T060 |
| TM3 | T030, T046, T067, T075 | T040, T063, T074 |
| TM4 | T030, T067 | T062, T063 |
| TM5 | T067 | T061, T062 |
| TM6 | T030 | T024 |
| TM7 | T030 | T024 |
| TM8 | T032, T037 | T024 |
| TM9 | T009, T030, T032 | T008, T026 |
| TM10 | T028, T064 | T021, T060 |
| TM11 | T034, T075 | T024, T040, T074 |
| TM12 | T034 | T024 |
| TM13 | T039, T047 | T008, T022 |
| TM14 | T064, T065 | T061 |
| TM15 | T029, T077 | T021, T076 |
| TM16 | T030, T032 | T023, T025 |
| TM17 | T034 | T024 |
| TM18 | T043, T067 | T040, T063, T082 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `migrations/0005_google_y_enlaces.sql` | T007 |
| `src/shared/schemas/auth.ts`, `src/shared/auth/permissions.ts` | T010 |
| `src/server/ports.ts`, `src/server/env.ts`, `.dev.vars.example` | T011 |
| `eslint.config.js` | T029 |
| `src/server/app.ts` | T032, T037, T047, T065 |
| `src/server/auth/google.ts`, `google-accounts.ts` | T064, T067 |
| `src/server/auth/links.ts`, `recovery.ts`, `src/server/audit/events.ts` | T030, T043 |
| `src/server/auth/session.ts` | T067 |
| `src/server/auth/throttle.ts` | T034 |
| `src/server/auth/users.ts` | T035, T043, T067 |
| `src/server/auth/notice.ts` | T036 |
| `src/server/mail/` | T028, T029, T039 |
| `src/server/routes/google.tsx`, `recover.tsx`, `local-mail.tsx` | T032, T039, T065 |
| `src/server/routes/auth.tsx`, `account.tsx`, `staff.tsx` | T036, T038, T046, T048, T049, T068 |
| `src/server/routes/public-routes.ts`, `private-routes.ts` | T032, T046, T047, T065 |
| `src/server/middleware/security-headers.ts` | T039 |
| `src/server/pages/acceso/` | T031, T033, T038, T045, T066, T068 |
| `src/server/pages/panel/cuenta.tsx` | T044 |
| `src/server/pages/parts/` | T031, T066 |
| `public/styles`, `public/fonts`, `public/img` | T002, T004, T005 |
| `wrangler.jsonc` | T009 |
| `scripts/seed-accounts.ts` | T070 |
| `docs/` | T001, T072, T073, T090, T091 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| Accesibilidad WCAG 2.2 AA y gestores de contraseñas | T027, T071 |
| Sin JavaScript | T071 |
| Menos de 2 s en el 95 % | T027 |
| Tope de 10 s para Google | T060 |
| No indexable; enlaces sin compartir | T026, T027, T040, T063 |
| Costo cero | verificación manual en T091 |
| Diseño: K1 a K10 y puertas | T032, T038, T046, T047, T048, T065 |
