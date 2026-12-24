---
spec: 004-acceso-roles
plan: plan.md
status: approved
impl_base: b1f4420
---

# Tareas · 004 Acceso y roles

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
  sobre una copia servida del HTML real de esa pantalla. "Contra c5" es comparar con
  `design/candidatos/c5-<página>.html` a 390 y 1440 px.
- Las rutas, códigos, textos, límites y reglas de cada tarea son los de "Contratos y datos" de [plan.md](plan.md).

## Constitution Check
Revisión del desglose contra cada principio (el análisis completo está en [plan.md](plan.md)).

| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec, diseño y plan aprobados | manual: `aidd.py status` |
| P2 Test primero | ✅ | Toda tarea que añade comportamiento `depende:` de su test | manual: dependencias de esta lista |
| P3 Dependencias | ✅ | Ninguna tarea instala paquetes; T006 trae un dato con su licencia | test: T005, `test-node/deps.test.ts`; lint: `check-deps.mjs` |
| P4 Secretos | ✅ | T052 no escribe la contraseña en disco ni en la base | test: T025; lint: `pnpm security` |
| P5 Arquitectura con ADR | ✅ | ADR 0008 y 0009 aceptados antes de empezar | manual: `/review` |
| P6 Producción con aprobación | ✅ | T095–T098 son de `/release` | manual: `/release` |
| P7 Rollback | ✅ | T091 lo añade a "Rollback" de `docs/deployment.md` | manual: T091 |
| P8 Migraciones | ✅ | T004 (solo añade) depende de T003 | test: T003 |
| P9 Autorización | ✅ | Ninguna ruta privada se registra fuera de T037 | test: T021, T022, T055 |
| P10 Entrada validada | ✅ | Formularios y scripts usan los esquemas de T030 y valores enlazados | test: T010, T016, T025; lint: regla de SQL en `src/`, semgrep en `scripts/` |
| P11 Centavos | ➖ | Sin importes | — |
| P12 Existencias | ➖ | Sin inventario | — |
| P13 Auditoría | ✅ | T048 depende de T024 y T034 | test: T003, T024 |
| P14 Logs | ✅ | T035, T037 y T042 dependen de T017 | test: T017 |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Sin servicios; T091 deja la medición del hash en "Antes de publicar" | manual: T091 |
| P18 Amenazas | ✅ | TM1–TM15 con test y control (Cobertura) | test: ver Cobertura |
| P19 Contrato | ✅ | T030 define esquemas y permisos una sola vez | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | axe, foco y teclado en T028 | test: T028 |
| P21 Sistema de diseño | ✅ | T001 y T002 van antes que cualquier estilo | lint: stylelint; test: T029, `test-node/tokens.test.ts` |
| P22 SEO técnico | ✅ | T039 y T040 dependen de T020 | test: T020 |

## Preparación
- [x] T001 Incorporar al sistema los cambios del acta 004: cada fila de "Cambios a incorporar al sistema" de `design.md`, la confirmación en el renglón en lugar del diálogo modal, el dibujo del local también en entrar y crear cuenta, y las medidas de c5 que stylelint no admite como literal — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: cada fila está en `system.md`, cada medida literal de c5 tiene token o una razón anotada, y `test-node/tokens.test.ts` falla solo por los tokens que faltan en `tokens.css`
  - nota: va en un solo commit con T002, como cada prueba con su código: AGENTS.md no permite commits con pruebas en rojo
- [x] T002 Añadir los tokens nuevos — `public/styles/tokens.css` — hecho cuando: `test-node/tokens.test.ts` pasa — depende: T001
- [x] T003 [P] Escribir el test de la migración 0004: es la última, N-1 → N deja el mismo esquema, `audit_events` rechaza `UPDATE`, `DELETE` y `INSERT OR REPLACE` de un id existente, el correo repetido o con mayúsculas se rechaza y la sal tiene 64 caracteres hexadecimales — `test/migrations.test.ts` — hecho cuando: falla porque la última es `0003_ventas_por_fecha.sql` — cubre: CA13
  - nota: comprobado quitando cada trigger de audit_events (modificar, borrar y reemplazar): la prueba falla en los tres casos
- [x] T004 Crear las tablas, índices, triggers y la sal — `migrations/0004_cuentas.sql` — hecho cuando: T003 pasa — cubre: CA13 — depende: T003
- [x] T005 [P] Escribir el test de la lista de contraseñas comunes: 10,000 entradas más las seis variantes del plan, en minúsculas, de 8 o más caracteres, sin repetidas, con el commit completo, la suma SHA-256 del original y el aviso de la licencia MIT, y una suma propia de la lista que detecta cambios — `test-node/common-passwords.test.ts` — hecho cuando: falla porque el archivo no existe — cubre: CA2
- [x] T006 Guardar las 10,000 contraseñas del ADR 0009, tras comprobar la suma del original, y las seis variantes — `src/server/auth/common-passwords.ts` — hecho cuando: T005 pasa y ESLint no lo marca — cubre: CA2 — depende: T005
  - nota: suma del original comprobada al descargarlo; gitleaks y semgrep corren en el CI (Docker apagado en local)

## Tests (antes de implementar)

### Bloque 1: cuentas y sesión
- [x] T010 [P] Escribir el test de contraseñas y esquemas, con cada módulo importado dentro de su `describe` para que un bloque corra sin los demás: 7, 8, 128 y 129 caracteres, acentos y emoji, espacios, común con mayúsculas, variante del negocio, NFKC, correo con mayúsculas y espacios, formato `scrypt$14$8$5$…`, sales distintas, hash de otros parámetros marcado para rehacer, y formato, alfabeto y lectura tolerante de la temporal — `test/auth-password.test.ts` — hecho cuando: falla porque los módulos no existen — cubre: CA2, CA7
- [x] T011 Crear las ayudas de prueba: hash rápido que cuenta sus llamadas, reloj fijo, alta de cuentas por SQL, entrar y conservar la cookie, y envío de formularios con cabeceras de origen (los módulos de `src/` que aún no existen se cargan dentro de cada función) — `test/helpers/auth.ts` — hecho cuando: una prueba propia y desechable crea una cuenta por SQL y envía un formulario a `/` con cabeceras de origen — depende: T004
- [x] T012 [P] Escribir el test de sesiones: atributos de la cookie, solo el hash en D1, token nuevo al entrar y la sesión fijada antes inservible, copia inservible tras salir, 30 días sin uso con renovación por hora, 12 horas fijas del personal, `Max-Age` al entrar y al renovar, cuenta desactivada, credencial sustituida entre la verificación y la creación (no queda sesión), y cambio de contraseña por HTTP: con la actual incorrecta, 422 con el mismo hash y las mismas sesiones; con la correcta, sirve la nueva, falla la vieja, se cierran las demás y sigue la actual — `test/auth-session.test.ts` — hecho cuando: falla porque el módulo no existe — cubre: CA4, CA7, CA12 — depende: T011
- [x] T013 [P] Escribir el test de límites: 5 por correo y 20 por conexión, ventana móvil, espera de 15 min aun con la correcta, 10 intentos a la vez calculan como mucho 5 hashes y el resto recibe 429, cuatro fallos y un acierto no bloquean, el aviso dice cuánto esperar, durante el bloqueo no hay hash ni escrituras, cinco intentos de cada uno de los cuatro fallos (correo inexistente, incorrecta, correcta con temporal vencida, correcta con cuenta desactivada) dejan las mismas anotaciones y el sexto da 429 en todos, 5 registros por hora, límite de la contraseña actual, con y sin cabecera de conexión, IPv6 por 64 bits, sin IP ni correo legibles en las tablas y limpieza de vencidos — `test/auth-throttle.test.ts` — hecho cuando: falla porque el módulo no existe — cubre: CA10, CA11 — depende: T011
  - nota: añadido un caso: la sal es la de la base (al fijarla en el código, ninguna prueba fallaba)
- [x] T014 [P] Escribir el test de entrar: página de cada rol, regreso permitido y no permitido, contraseña temporal que solo lleva a poner la propia y no se puede repetir (igual, sin guiones o en minúsculas → 422), entrar y registro con sesión abierta redirigen, hash con parámetros viejos: entra y queda rehecho, y si la contraseña se sustituye mientras tanto no hay sesión y se conserva la nueva; datos mal formados → 422 sin hash; regreso a una página `GET` tras un 401 en un `POST`; y los cuatro fallos (correo inexistente, incorrecta, temporal vencida, desactivada) con el mismo cuerpo, 401 y exactamente un hash — `test/auth-login.test.ts` — hecho cuando: falla porque `/login` responde 404 — cubre: CA3, CA5, CA11 — depende: T011
- [x] T015 [P] Escribir el test de registro: crea un cliente y lo deja dentro, errores por campo que conservan lo escrito menos la contraseña, y 409 con correo repetido que invita a entrar y no toca la cuenta, dos registros a la vez con el mismo correo (una cuenta y un 409), y con sesión abierta no crea nada — `test/auth-signup.test.ts` — hecho cuando: falla porque `/registro` responde 404 — cubre: CA1, CA2 — depende: T011
- [x] T016 [P] Escribir el test de abusos: `role` e `id` de más en registro y contraseña, `volver` a otro sitio, con `//`, `\` o ruta inexistente, cada `POST` desde otro sitio y sin cabeceras de origen, cuerpo de más de 16 KB, SQL y marcado en nombre y correo — `test/auth-abuse.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA12 — depende: T011
- [x] T017 [P] Escribir el test de logs: los seis eventos del plan con su nivel y contexto, `actor_id` en la línea final, y ninguna línea con correo, nombre, contraseña, IP ni token — `test/auth-logs.test.ts` — hecho cuando: falla porque los eventos no existen — cubre: CA14 — depende: T011
  - nota: la prueba de TM11 pasaba sin código; ahora exige que los eventos ocurran e incluye una entrada correcta
- [x] T018 [P] Escribir el test de base caída: 503 con página propia en acceso y rutas privadas, sin dar acceso y con `auth.unavailable` — `test/auth-unavailable.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA8 — depende: T011
- [x] T019 [P] Escribir el test de pantallas: qué ve cada rol (barra, menú y textos), etiquetas y `autocomplete`, errores con `role="alert"`, `aria-invalid` y `aria-describedby`, sesión terminada, sin permiso, "Personal" sin empleados, confirmaciones con su consecuencia, horas en la zona del negocio con el reloj cerca de la medianoche UTC, total que excluye clientes y cuenta activos y pendientes, "Ver" y "Copiar" ausentes del HTML y las tres observaciones del acta — `test/account-pages.test.ts` — hecho cuando: falla porque las páginas no existen — cubre: CA1, CA3, CA5, CA6 — depende: T011
- [x] T020 [P] Escribir el test de SEO y del enlace "Mi cuenta": páginas nuevas con `noindex`, `no-store`, sin canónica y fuera del mapa del sitio también en producción, y `robots.txt` de producción sin bloquearlas; el enlace a `/login` junto a "Catálogo" en las páginas públicas, igual con y sin sesión — `test/account-seo.test.ts`, `test/home-page.test.ts`, `test/catalog-pages.test.ts` — hecho cuando: falla porque el enlace y las páginas no existen — cubre: CA9 — depende: T011

### Bloque 2: permisos
- [x] T021 [P] Escribir la matriz de acceso: cada ruta privada por cada rol, sin sesión (302 a entrar en `GET`, 401 en `POST`) y con contraseña temporal pendiente, contra una copia de la tabla de la spec escrita en la prueba — `test/access-matrix.test.ts` — hecho cuando: falla porque el registro de rutas privadas no existe — cubre: CA8 — depende: T011
- [x] T055 [P] Escribir el test del control de acceso con una tabla propia, sin depender de las páginas: origen, sesión, contraseña pendiente, rol, `no-store`, y error al registrar un manejador sin fila en la tabla — `test/access-guard.test.ts` — hecho cuando: falla porque el módulo no existe — cubre: CA8, CA12 — depende: T011
- [x] T022 [P] Ampliar el test del registro de rutas: toda ruta es pública declarada o privada con permiso, una ruta de prueba sin permiso lo hace fallar, y todo `POST` registrado, público o privado, responde 403 desde otro sitio — `test/routes-registry.test.ts` — hecho cuando: falla porque `PRIVATE_ROUTES` no existe — cubre: CA8

### Bloque 3: "Personal"
- [x] T023 [P] Escribir el test de personal: alta con temporal de 72 h visible una vez, correo repetido, también con dos altas a la vez, cambio de rol, desactivar, reactivar, temporal nueva, 0 sesiones tras cada operación y cookie vieja inservible también después de reactivar, uno mismo (409), temporal para una cuenta desactivada (409), reactivar con la temporal vencida, cuenta de cliente o inexistente (404), valor sin cambio y dos admin que se desactivan a la vez — `test/staff.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA5, CA6 — depende: T011
- [x] T024 [P] Escribir el test de auditoría: la sentencia que anexa, probada sola y sin importar las operaciones en el encabezado; un evento por operación con actor, cuenta, antes, después, resultado y fecha; `rechazado` sobre uno mismo; sin correo, nombre ni contraseña; y si la auditoría falla, la cuenta y sus sesiones no cambian — `test/audit.test.ts` — hecho cuando: falla porque las operaciones no existen — cubre: CA13 — depende: T011

### Bloque 4: instalación, navegador y rendimiento
- [x] T025 [P] Escribir el test del primer admin: se niega si hay un admin que ya puso su contraseña y con `--remote` o `--env`; un nombre con `'`, `;`, `--` y salto de línea se guarda literal sin alterar otras filas; correo inválido rechazado; en la base solo queda el hash; auditoría sin actor; con el único admin pendiente y vencido, el comando le da otra temporal y lo audita; y el comando real corre con `node` sobre una D1 temporal — `test-node/create-admin.test.ts` — hecho cuando: falla porque el script no existe — cubre: CA15
- [x] T026 [P] Escribir el test de las cuentas de prueba: una por rol y estado, repetible, limpia los intentos anotados, se niega con `--remote` o `--env`, y el comando real corre con `node` sobre una D1 temporal — `test-node/seed-accounts.test.ts` — hecho cuando: falla porque el script no existe — cubre: CA15
- [x] T027 [P] Escribir el test de rendimiento con el hash real: 20 entradas y 20 registros, uno tras otro y cada uno desde otra conexión, con p95 menor de 2 s, y 10 entradas a la vez de cuentas y conexiones distintas sin error — `test/auth-performance.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA1, CA3 — depende: T011
  - nota: p95 con el hash real muy por debajo de 2 s (40 envíos en unos 9 s)
- [x] T028 [P] Escribir la prueba en navegador, en su propio grupo después de `lighthouse`: axe a 390 y 1440 px en cada pantalla, primera pantalla (K1, K2, K5, K6), foco en el error, pegar la contraseña, "Ver", "Copiar", "Guardando" sin doble envío, foco en la pregunta al confirmar y de vuelta en "Administrar", menú con teclado, formulario sin JavaScript y volver atrás tras salir — `test-node/account-pages.test.ts`, `vitest.node.config.ts` — hecho cuando: falla porque las páginas no existen — cubre: CA2, CA4, CA5
  - nota: `browser.ts` expone `send` para usar teclado, portapapeles y apagar JavaScript. Comprobado rompiendo `acceso.js` en 4 puntos (ocultar al enviar, doble envío, foco y copiar): fallan 6 casos. Corrida dos veces
- [x] T029 [P] Ampliar el test de recursos: `acceso.css` sin animaciones ni colores ajenos, y `acceso.js` sin `innerHTML` — `test-node/design-assets.test.ts` — hecho cuando: falla porque los archivos no existen

## Implementación

### Bloque 1: cuentas y sesión
- [x] T030 Definir los esquemas de acceso (importan solo `zod`: los usan los scripts de Node) y la tabla de permisos por rol — `src/shared/schemas/auth.ts`, `src/shared/auth/permissions.ts` — hecho cuando: la parte de esquemas de T010 pasa y `pnpm typecheck` no marca estos archivos — cubre: CA2, CA8, CA12 — depende: T010, T016, T021
- [x] T031 Implementar el hash, la verificación con relleno y la contraseña temporal, importando solo `node:crypto`, y aparte las reglas de la contraseña nueva — `src/server/auth/password.ts`, `src/server/auth/password-policy.ts` — hecho cuando: T010 pasa — cubre: CA2, CA5, CA11 — depende: T006, T010, T030
  - nota: el cálculo entra como opción (`createPasswordHasher`) para contarlo en la prueba; comprobado rompiendo el relleno (sin cuenta no se calcula hash → falla). El archivo declara los tipos de Node que usa: antes solo llegaban de rebote por las pruebas
- [x] T032 Implementar las sesiones y su cookie, creadas solo si la cuenta sigue activa con el mismo rol y el hash verificado — `src/server/auth/session.ts` — hecho cuando: pasan los casos de T012 que no usan rutas — cubre: CA4, CA6, CA7, CA12 — depende: T004, T012, T030
  - nota: comprobado rompiendo cada condición al crear la sesión (contraseña, rol y cuenta activa): falla en los tres casos. Su prueba, T012, entra con las rutas
- [x] T033 Implementar los límites de intentos y la limpieza — `src/server/auth/throttle.ts` — hecho cuando: pasan los casos de T013 que no usan rutas — cubre: CA10 — depende: T004, T013
  - nota: comprobado rompiendo el conteo, el bloqueo y la sal
- [x] T034 Implementar la sentencia que anexa un evento de auditoría — `src/server/audit/events.ts` — hecho cuando: pasa el caso de T024 que prueba la sentencia sola — cubre: CA13 — depende: T004, T024
  - nota: además, la variante con condición que usan las operaciones de personal
- [x] T035 Preparar la app: actor en el contexto, hash y reloj sustituibles en pruebas, y línea final con el logger vigente — `src/server/env.ts`, `src/server/app.ts`, `src/server/middleware/request-log.ts` — hecho cuando: las pruebas existentes de log siguen en verde y T011 no da errores de tipos — cubre: CA14 — depende: T011, T017, T031
- [x] T036 Añadir los códigos `unauthorized`, `forbidden` y `too_many_requests`, con sus casos en la prueba escritos antes — `test/errors.test.ts`, `src/shared/schemas/error.ts`, `src/server/errors.ts` — hecho cuando: los casos nuevos fallan antes y pasan después
  - nota: los mensajes viven en `src/shared/schemas/error.ts`; `src/server/errors.ts` no necesitó cambios

### Bloque 2: permisos
- [x] T037 Implementar `sameOrigin`, `guard(permiso)`, `registerPrivate` y la tabla `PRIVATE_ROUTES` completa; las páginas de 401, 403 y 503 se reciben como opción, para no depender de ellas — `src/server/middleware/access.ts`, `src/server/routes/private-routes.ts` — hecho cuando: T055 pasa — cubre: CA3, CA8, CA12, CA14 — depende: T055, T021, T022, T030, T032, T035, T036
  - nota: comprobado rompiendo origen, host parecido, contraseña pendiente, rol y `no-store`: falla en los cinco casos. T021 y T022 entran con las rutas
- [x] T056 Añadir la zona horaria del negocio y el formato de fecha y hora de los paneles — `src/shared/config/negocio.ts`, `src/server/pages/panel/fecha.ts` — hecho cuando: `pnpm typecheck` pasa y las pruebas de 002 siguen en verde; lo prueba T019 en T046 — cubre: CA5 — depende: T019

### Bloque 1 (continúa): páginas y rutas de acceso
- [x] T038 Escribir los estilos de c5 con los tokens del sistema — `public/styles/acceso.css` — hecho cuando: stylelint y la parte de CSS de T029 pasan — depende: T002, T029
  - nota: un correo largo baja completo a su renglón en vez de partirse a 390 px
- [x] T039 Añadir "Mi cuenta" a la barra pública, el lema en dos líneas a 390 px y la opción sin canónica — `src/server/pages/layout.tsx`, `public/styles/catalogo.css` — hecho cuando: pasan los casos de T020 de las páginas públicas y las pruebas de 002 y 003 siguen en verde · verificación manual: portada, catálogo, ficha y búsqueda a 390 y 1440 px, con `evaluate.mjs` y sus criterios de 002 y 003 — cubre: CA9 — depende: T002, T020
  - nota: verificación manual OK 2026-12-23 (usuario, sobre las capturas); `evaluate.mjs` pasa en las 7 páginas públicas
- [x] T040 Construir entrar y crear cuenta con sus estados (sesión terminada, datos incorrectos, bloqueo, errores por campo, correo repetido) — `src/server/pages/acceso/campos.tsx`, `src/server/pages/acceso/entrar.tsx`, `src/server/pages/acceso/registro.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan; se comprueban servidas en T042 — cubre: CA1, CA3, CA9 — depende: T019, T020, T030, T038, T039
- [x] T041 Construir "Pon tu propia contraseña" como continuación del talón, "Sin permiso" y la página de servicio no disponible — `src/server/pages/acceso/contrasena.tsx`, `src/server/pages/acceso/sin-permiso.tsx`, `src/server/pages/acceso/no-disponible.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan; se comprueban servidas en T046 — cubre: CA2, CA5, CA8 — depende: T019, T038, T040
- [x] T042 Implementar entrar, registro y salir, declararlas públicas y conectar la página de entrar (401) al control de acceso — `src/server/routes/auth.tsx`, `src/server/routes/public-routes.ts`, `src/server/app.ts` — hecho cuando: T015 pasa, T013 solo falla en el límite de la contraseña actual, y de T014, T016 y T017 solo falla lo que usa rutas de cuenta o personal · verificación manual: `evaluate.mjs` en entrar (4 estados) y registro (2 estados), contra c5 — cubre: CA1, CA3, CA4, CA10, CA11, CA12, CA14 — depende: T014, T015, T031, T033, T037, T040, T043
  - nota: verificación manual OK 2026-12-23 (usuario, sobre las capturas)
- [x] T043 Implementar las consultas de cuentas: buscar por correo, crear cliente (correo repetido a la vez → 409), rehacer hash, cambiar contraseña con cierre de sesiones (estos dos, solo si el hash verificado sigue vigente) y listar al personal con estado y vigencia — `src/server/auth/users.ts` — hecho cuando: `pnpm typecheck` y la regla de SQL pasan; su comportamiento lo prueban T042 y T046 — cubre: CA1, CA6, CA7 — depende: T012, T015, T031, T032
- [x] T044 Construir la estructura del panel, "Mi cuenta" y el inicio de empleado, con los datos en la hoja principal — `src/server/pages/panel-layout.tsx`, `src/server/pages/panel/cuenta.tsx`, `src/server/pages/panel/inicio-empleado.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan; se comprueban servidas en T046 — cubre: CA3, CA4, CA7 — depende: T019, T040, T056
- [x] T045 Construir la relación del personal con su total y el inicio de admin — `src/server/pages/panel/relacion.tsx`, `src/server/pages/panel/inicio-admin.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan; se comprueban servidas en T046 — cubre: CA3, CA6 — depende: T044
- [x] T046 Implementar cuenta, inicios y contraseña, y conectar "Sin permiso" (403) y no disponible (503) al control de acceso — `src/server/routes/account.tsx`, `src/server/app.ts` — hecho cuando: T012, T013 y T014 pasan, y T018 y T019 solo fallan por "Personal" · verificación manual: `evaluate.mjs` en contraseña, cuenta, empleado, admin y sin permiso, contra c5 y las observaciones 1 y 3 del acta — cubre: CA3, CA4, CA7, CA12 — depende: T018, T037, T041, T042, T043, T045, T053
  - nota: verificación manual OK 2026-12-23 (usuario, sobre las capturas)
- [x] T047 Escribir el script de mejoras: "Ver", "Copiar", evitar doble envío, foco en el error y recargar al volver atrás — `public/js/acceso.js` — hecho cuando: T029 pasa · verificación manual: guardar y rellenar con el gestor de contraseñas de Chrome — cubre: CA2, CA4, CA5 — depende: T028, T029, T042
  - nota: el registro de Chrome confirma que ofrece guardar (`Decision: ASK the user`, cliente y empleado); rellenar queda sin comprobar, aceptado por el usuario el 2026-12-23

### Bloque 3: "Personal"
- [x] T048 Implementar alta, rol, estado y contraseña temporal en una transacción, en el orden del plan: auditoría, cierre de sesiones y cambio de la cuenta — `src/server/auth/users.ts` — hecho cuando: pasan los casos de T023 y T024 que no usan rutas — cubre: CA5, CA6, CA13 — depende: T023, T024, T034, T043
  - nota: la condición va en la sentencia de auditoría y las demás exigen que ese evento exista: misma garantía que repetirla. Comprobado rompiendo: sin auditoría, sin cierre de sesiones, sin exigir admin activo, sobre uno mismo y sobre un cliente; falla en todos
- [x] T049 Construir "Personal" con acciones, confirmación en el renglón y estado sin empleados; la vigencia es "Vence el 26 dic, 10:15" sin partirse — `src/server/pages/panel/personal.tsx`, `src/server/pages/panel/personal-acciones.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan; se comprueba servida en T051 — cubre: CA5, CA6 — depende: T045
- [x] T050 Construir el alta y el talón con la contraseña temporal — `src/server/pages/panel/alta.tsx`, `src/server/pages/panel/talon.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan; se comprueban servidas en T051 — cubre: CA5 — depende: T044
- [x] T051 Implementar las rutas de "Personal" — `src/server/routes/staff.tsx`, `src/server/app.ts` — hecho cuando: T016 a T024 y T055 pasan completas · verificación manual: `evaluate.mjs` en personal (4 estados), alta y temporal, contra c5 y la observación 2 del acta a 390, 900 y 1440 px — cubre: CA5, CA6, CA8, CA13 — depende: T046, T048, T049, T050
  - nota: verificación manual OK 2026-12-23 (usuario, sobre las capturas); a pedido suyo la vigencia lleva "a. m." o "p. m.", y "Personal" usa columnas desde 1200 px

### Bloque 4: instalación, navegador y rendimiento
- [x] T052 Crear el script del primer admin y su comando `admin:crear`, con zod, `getPlatformProxy` y valores enlazados — `scripts/create-admin.ts`, `package.json` — hecho cuando: T025 pasa · verificación manual: en una D1 local vacía, crear el admin, entrar con la temporal y poner la propia — cubre: CA15 — depende: T004, T025, T031, T046, T053
  - nota: procedimiento seguido por el agente en una D1 local vacía el 2026-12-23: crear, entrar con la temporal, poner la propia y negarse la segunda vez
- [x] T053 Crear el script de cuentas de prueba locales y su comando `cuentas:prueba`, con zod, `getPlatformProxy` y valores enlazados — `scripts/seed-accounts.ts`, `package.json` — hecho cuando: T026 pasa — cubre: CA15 — depende: T004, T026, T030, T031
  - nota: `scripts/local-db.ts` (nuevo) reúne lo común de los dos scripts: abrir solo la base local y rechazar `--remote` y `--env`
- [x] T054 Pasar las pruebas de navegador y de rendimiento, corrigiendo estilos y script; si el fallo está en una página, se corrige ahí y se anota — `public/styles/acceso.css`, `public/js/acceso.js` — hecho cuando: T027 y T028 pasan · verificación manual: recorrido completo con teclado a 390 y 1440 px — cubre: CA2, CA4 — depende: T027, T028, T047, T051, T052, T053
  - nota: verificación manual OK 2026-12-23 (usuario): recorrido con teclado. Además la barra baja de renglón con una letra más ancha

## Correcciones de la revisión (ronda 1)
Añadidas por `/review` el 2026-12-23 y aprobadas por el usuario (R1 a R15). R16 a R20 quedan como pendientes.

- [x] T057 Probar en el navegador el nombre del botón "Ver" en sus dos estados y todas las pantallas a 320 px, sin desborde ni textos encimados o cortados en la barra — `test-node/account-pages.test.ts` — hecho cuando: falla hoy por el nombre, la barra del panel y el talón — cubre: CA2, CA5
  - nota: falla con el código anterior por el nombre del botón y en 8 pantallas a 320 px
  - nota: añadida por /review: R1, R2
- [x] T058 Cambiar juntos el texto y el nombre del botón, sin `aria-pressed` — `public/js/acceso.js`, `docs/design/system.md`, `docs/specs/004-acceso-roles/design.md` — hecho cuando: pasa el caso del botón de T057 — cubre: CA2 — depende: T057
  - nota: añadida por /review: R1
- [x] T059 Hacer que la barra del panel y el encabezado del talón bajen de renglón cuando no caben — `public/styles/acceso.css` — hecho cuando: pasan los casos a 320 px de T057 y `evaluate.mjs` en las pantallas de panel y contraseña · accesibilidad: WCAG 1.4.10 — cubre: CA5 — depende: T057
  - nota: añadida por /review: R2
- [x] T063 Probar que una sesión cerrada a mitad de una petición no cambia la contraseña ni a nadie en "Personal", el conflicto sin permiso o con la cuenta desactualizada, y la temporal vencida, repetida o con hash viejo — `test/auth-revoked.test.ts`, `test/auth-temporary.test.ts` — hecho cuando: fallan hoy por lo que describen R3, R4, R9, R10, R13 y R14 — cubre: CA5, CA6, CA13
  - nota: comprobado rompiendo cada condición de las transacciones (sesión, vencimiento, temporal pendiente, activo, rol, cuenta cambiada): falla siempre. Se añadió el caso de otra sesión abierta, que al principio no se detectaba
  - nota: añadida por /review: R3, R4, R6, R9, R10, R13, R14
- [x] T064 Exigir la sesión vigente al cambiar la contraseña, y la vigencia y el límite de intentos al reemplazar la temporal — `src/server/auth/users.ts`, `src/server/routes/account.tsx`, `src/server/pages/acceso/contrasena.tsx` — hecho cuando: pasan los casos de contraseña de T063 — cubre: CA5, CA6, CA7 — depende: T063
  - nota: el cambio se guarda antes de cerrar las demás sesiones, para poder exigir la que actúa
  - nota: añadida por /review: R3, R10, R14
- [x] T065 Exigir la sesión vigente en las operaciones de "Personal" y distinguir correo repetido de conflicto — `src/server/audit/events.ts`, `src/server/auth/users.ts`, `src/server/routes/staff.tsx` — hecho cuando: pasan los casos de "Personal" de T063 — cubre: CA5, CA6, CA13 — depende: T063, T064
  - nota: si la sesión se cerró, un conflicto lleva a entrar en vez de enseñar la lista
  - nota: añadida por /review: R4, R13
- [x] T066 Probar el texto del 403 por rol y página, el aviso de contraseña guardada y un fallo de la base después de guardar — `test/account-pages.test.ts`, `test/auth-unavailable.test.ts` — hecho cuando: fallan hoy por lo que describen R5, R7 y R12 — cubre: CA3, CA7, CA8
  - nota: añadida por /review: R5, R7, R12
- [x] T067 Decir en el 403 para quién es la página — `src/server/pages/acceso/sin-permiso.tsx`, `src/server/middleware/access.ts` — hecho cuando: pasan los casos del 403 de T066 — cubre: CA8 — depende: T066
  - nota: añadida por /review: R5
- [x] T068 Hacer que la limpieza posterior no haga fallar una operación ya guardada, quitar "no cambió nada" del 503 y no rehacer el hash de una temporal — `src/server/routes/auth.tsx`, `src/server/routes/account.tsx`, `src/server/pages/acceso/no-disponible.tsx` — hecho cuando: pasan los casos de fallo de T066 y el del hash de T063 — cubre: CA3, CA7 — depende: T063, T066
  - nota: log nuevo `auth.cleanup_failed`, en `docs/observability.md`. La función está en `middleware/access.ts`, junto a `isDatabaseError`
  - nota: añadida por /review: R7, R9
- [x] T069 Mostrar "Contraseña guardada" una sola vez y solo tras un cambio real, con una cookie de un uso — `src/server/routes/account.tsx` — hecho cuando: pasa el caso del aviso de T066 — cubre: CA7 — depende: T066, T068
  - nota: cookie `__Host-aviso`, de 60 segundos
  - nota: añadida por /review: R12
- [x] T070 Probar el alta con la auditoría caída, una contraseña común al reemplazar la temporal y el marcado en un nombre dentro de "Personal" — `test/audit.test.ts`, `test/auth-temporary.test.ts`, `test/auth-abuse.test.ts` — hecho cuando: pasan, y fallan al romper cada protección — cubre: CA2, CA12, CA13
  - nota: comprobado rompiendo la contraseña común, la dependencia de la auditoría en el alta y el escape del nombre: falla siempre
  - nota: añadida por /review: R11
- [x] T071 Probar que una contraseña larga con acentos separados sirve para entrar — `test/auth-password.test.ts` — hecho cuando: falla hoy — cubre: CA2, CA3
  - nota: añadida por /review: R8
- [x] T072 Normalizar la contraseña escrita antes de contar — `src/shared/schemas/auth.ts` — hecho cuando: pasa T071 — cubre: CA2, CA3 — depende: T071
  - nota: añadida por /review: R8
- [x] T073 Probar que los scripts abren la base sin conexiones remotas — `test-node/local-db.test.ts` — hecho cuando: falla hoy — cubre: CA15
  - nota: añadida por /review: R15
- [x] T074 Abrir siempre la base con `remoteBindings: false` — `scripts/local-db.ts` — hecho cuando: pasa T073 — cubre: CA15 — depende: T073
  - nota: añadida por /review: R15
- [x] T075 Probar a 320 px con el ancho fijo y un nombre largo, dos cambios de contraseña a la vez, el registro al reemplazar la temporal y las condiciones de la contraseña — `test-node/account-pages.test.ts`, `test/auth-revoked.test.ts`, `test/auth-unavailable.test.ts` — hecho cuando: fallan por lo que describen R22 a R24, y R21 y R25 al romper lo que protegen — cubre: CA5, CA6, CA7
  - nota: añadida por /review (ronda 2): R21, R22, R23, R24, R25. Comprobado rompiendo el vencimiento, el estado de la temporal y la cuenta activa: falla siempre. La de 320 px lleva su propio control: un bloque de 340 px
- [x] T076 Dejar que nombre y rol bajen de renglón, avisar si la contraseña cambió mientras tanto y registrar el cambio antes de abrir la sesión nueva — `public/styles/acceso.css`, `src/server/routes/account.tsx`, `src/server/routes/staff.tsx` — hecho cuando: pasa T075 · accesibilidad: WCAG 1.4.10 — cubre: CA5, CA7 — depende: T075
  - nota: añadida por /review (ronda 2): R22, R23, R24

## Integración y documentación
- [x] T060 [P] Actualizar seguridad: RS2.a → implementada en las páginas del servidor (004) y pendiente en la API y la SPA hasta la primera spec que las use; RS2.b y RS4.a → implementadas (004); RS4.b → implementada al entrar y pendiente en la recuperación (005); RS2.c y RS4.c siguen pendientes; superficie de ataque y scrypt elegido — `docs/security.md` — hecho cuando: cada corrección tiene su estado y ningún riesgo figura completo — depende: T051
- [x] T061 [P] Actualizar SEO: renderizado de cuenta y paneles (ADR 0008) e inventario de rutas con sus pruebas — `docs/seo.md` — hecho cuando: cada ruta de "Descubribilidad" del plan tiene su fila — depende: T051
- [x] T062 [P] Registrar la entrega en `[Unreleased]` y los pendientes nuevos (segundo admin, RD2.c, bloqueo de la entrada de otra persona) — `CHANGELOG.md`, `docs/roadmap.md` — hecho cuando: los dos lo recogen — depende: T054
- [x] T090 Actualizar la arquitectura con lo que lista "Impacto en arquitectura" del plan — `docs/architecture.md` — hecho cuando: módulos, datos, migraciones y autenticación describen el código — depende: T054
- [x] T091 Actualizar despliegue (migración `0004`, rollback de la 004 en su sección "Rollback", primer admin y segundo recomendado, RD2.c como pendiente nueva con procesador y memoria, retirar `SESSION_SECRET`, y en "Antes de publicar": spec 005, aviso de privacidad, RD2.c, `admin:crear` para producción y límite de visitas) y observabilidad (OB1.a y OB1.b implementadas, eventos y logs nuevos) — `docs/deployment.md`, `docs/observability.md`, `.ai/project.yaml` — hecho cuando: los tres recogen los cambios, "Rollback" nombra la 004 y `aidd.py validate` pasa · verificación manual: seguir el procedimiento del primer admin tal como quedó escrito, en una D1 local vacía — depende: T054
  - nota: procedimiento del primer admin seguido tal como quedó escrito, en una D1 local vacía (agente, 2026-12-23)
- [x] T092 Marcar la spec como `implemented` — `docs/specs/004-acceso-roles/spec.md`, `docs/specs/README.md` — hecho cuando: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y `pnpm security` (o su job de CI) pasan, y los criterios están marcados — depende: T060, T061, T062, T090, T091
  - nota: tras la revisión: suites, lint, tipos y build en verde en local, y CI en verde (33e30c9)
  - nota: lint, tipos, pruebas y `pnpm security` en verde en el CI (c2172b2); build en local

## Despliegue (lo ejecuta `/release`)
Sin despliegue configurado (`deploy.strategy: none`): `/release` marca T095–T097 como no aplicables. Al
configurarlo, T095 incluye medir el procesador del hash en Cloudflare.
- [x] T095 Desplegar a staging y verificar criterios de aceptación
  - No aplica: sin entorno de staging; los criterios se verificaron en local y en CI.
  - Pendiente para cuando se configure el despliegue: migración 0004, primer admin, RD2.c (medir el hash en Cloudflare) y la lista "Antes de publicar" de `docs/deployment.md`.
- [x] T096 Aprobación humana para producción
  - No aplica: `deploy.strategy: none`; v0.4.0 no se despliega.
- [x] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
  - No aplica: `deploy.strategy: none`; v0.4.0 queda como tag sin despliegue.
- [x] T098 Marcar spec como `released`
  - nota: released v0.4.0 (2026-12-24).

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T015, T019, T027 | T040, T042, T043 |
| CA2 | T005, T010, T015, T028, T057, T070, T071 | T006, T030, T031, T041, T047, T058, T072 |
| CA3 | T014, T019, T027, T066, T071 | T037, T040, T042, T044, T046, T068, T072 |
| CA4 | T012, T028 | T032, T042, T046, T047 |
| CA5 | T014, T019, T023, T028, T057, T063, T075 | T031, T041, T056, T048, T049, T050, T051, T059, T064, T065, T076 |
| CA6 | T019, T023, T063, T075 | T032, T043, T045, T048, T049, T051, T064, T065 |
| CA7 | T010, T012, T066, T075 | T032, T043, T046, T064, T068, T069, T076 |
| CA8 | T018, T021, T022, T055, T066 | T030, T037, T041, T051, T067 |
| CA9 | T020 | T039, T040 |
| CA10 | T013 | T033, T042 |
| CA11 | T013, T014 | T031, T042 |
| CA12 | T012, T016, T055, T070 | T030, T032, T037, T042, T046 |
| CA13 | T003, T024, T063, T070 | T004, T034, T048, T051, T065 |
| CA14 | T017 | T035, T037, T042 |
| CA15 | T025, T026, T073 | T052, T053, T074 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T006, T033, T042 | T013 |
| TM2 | T031, T033, T042 | T013, T014 |
| TM3 | T030, T043 | T016 |
| TM4 | T030, T037 | T021, T022, T055 |
| TM5 | T046, T048, T051 | T016, T023 |
| TM6 | T032, T037 | T016, T022, T055 |
| TM7 | T032, T042, T064, T065 | T012, T063 |
| TM8 | T042 | T014, T016 |
| TM9 | T031, T032 | T010, T012 |
| TM10 | T004, T034, T048 | T003, T024 |
| TM11 | T035, T037 | T017, T020 |
| TM12 | T031, T033, T037, T042, T064 | T013, T016, T027, T063 |
| TM13 | T040, T049 | T016, T070 |
| TM14 | T052, T053, T074 | T025, T026, T073 |
| TM15 | T052, T053 | T025 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `docs/design/system.md`, `docs/design/system.html`, `public/styles/tokens.css` | T001, T002 |
| `migrations/0004_cuentas.sql` | T004 |
| `src/shared/schemas/auth.ts`, `src/shared/auth/permissions.ts` | T030 |
| `src/server/auth/password.ts`, `password-policy.ts`, `common-passwords.ts` | T006, T031 |
| `src/shared/config/negocio.ts` | T056 |
| `src/server/auth/session.ts` | T032 |
| `src/server/auth/throttle.ts` | T033 |
| `src/server/auth/users.ts` | T043, T048 |
| `src/server/audit/events.ts` | T034 |
| `src/server/middleware/access.ts`, `src/server/routes/private-routes.ts` | T037 |
| `src/server/routes/auth.tsx`, `account.tsx`, `staff.tsx` | T042, T046, T051 |
| `src/server/routes/public-routes.ts` | T042 |
| `src/server/pages/acceso/`, `pages/panel/`, `pages/panel-layout.tsx` | T040, T041, T044, T045, T049, T050, T056 |
| `src/server/pages/layout.tsx`, `public/styles/catalogo.css` | T039 |
| `src/server/app.ts`, `src/server/env.ts`, `middleware/request-log.ts` | T035, T042, T046, T051 |
| `src/server/errors.ts`, `src/shared/schemas/error.ts` | T036 |
| `public/styles/acceso.css`, `public/js/acceso.js` | T038, T047, T054 |
| `scripts/create-admin.ts`, `scripts/seed-accounts.ts`, `package.json` | T052, T053 |
| `test/`, `test-node/` | T003, T005, T010–T029, T036, T055 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| WCAG 2.2 AA con teclado | T019, T028 · verificación manual en T054 |
| Gestores de contraseñas | T019 · verificación manual en T047 |
| Entrar y registrarse en menos de 2 s (p95) | T027 |
| Ninguna página nueva indexable; las públicas conservan sus metadatos | T020, `test/home-seo.test.ts`, `test/catalog-seo.test.ts` |
| Usable sin JavaScript | T019, T028 |
| Costo cero | T091 · al configurar staging, RD2.c en T095 |
