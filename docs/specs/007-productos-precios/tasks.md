---
spec: 007-productos-precios
plan: plan.md
status: approved
impl_base: 780f863
---

# Tareas · 007 Productos y precios en el panel

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- `[P]` = paralelizable con las demás `[P]` de su grupo una vez cumplidas sus dependencias (no
  comparte archivos con otra tarea abierta).
- `[-]` = obsoleta (`— obsoleta: <motivo> (AAAA-MM-DD)`): no cuenta como abierta ni como hecha.
- Bajo una tarea: `  - nota: …`, `  - bloqueo: AAAA-MM-DD — <qué falta> — <skill a ejecutar>`.
- Las rutas, códigos, reglas y eventos de cada tarea son los de [plan.md](plan.md); los textos y piezas, los de
  [design.md](design.md) y sus maquetas `design/candidatos/c4-<página>.html`.
- `evaluate.mjs` es `design-spec/scripts/evaluate.mjs` del plugin AI-DD, con `design/criterios-<página>.json` sobre el HTML
  que sirve la app.
- Cada prueba va en el mismo commit que su código: ningún commit lleva pruebas en rojo.
- Una prueba que pasa desde el principio se comprueba rompiendo lo que protege, y se anota.

## Constitution Check
Revisión del desglose contra cada principio (el análisis completo está en [plan.md](plan.md)).

| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec, diseño y plan aprobados | manual: `aidd.py status` |
| P2 Test primero | ✅ | Toda tarea que añade comportamiento `depende:` de su test | manual: dependencias de esta lista |
| P3 Dependencias | ✅ | Ninguna tarea instala paquetes | lint: `check-deps.mjs` |
| P4 Secretos | ✅ | Ninguno nuevo | lint: `pnpm security` |
| P5 Arquitectura con ADR | ✅ | Sigue el ADR 0008; T090 la actualiza | manual: `/review` |
| P6 Producción con aprobación | ✅ | T095–T098 son de `/release` | manual: `/release` |
| P7 Rollback | ✅ | T091 lo añade a `docs/deployment.md` | manual: T091 |
| P8 Migraciones | ✅ | T004 depende de T003 | test: T003 |
| P9 Autorización | ✅ | Cada ruta se declara junto con su manejador: T036, T053 y T075 | test: T020, T040, T064 |
| P10 Entrada validada | ✅ | T010 define los esquemas antes que las rutas | test: T009, T023, T064; lint: regla de SQL |
| P11 Centavos | ✅ | T006 es el único lugar que lee importes | test: T005; lint: regla de dinero |
| P12 Existencias | ✅ | Ninguna tarea escribe movimientos | test: T064 |
| P13 Auditoría | ✅ | Va en la misma tarea que cada escritura | test: T043, T063 |
| P14 Logs | ✅ | Solo la ruta y el motivo | test: T023, T064 |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Sin servicios | manual: `/review` |
| P18 Amenazas | ✅ | TM1–TM14 con test y control (Cobertura) | test: ver Cobertura |
| P19 Contrato | ✅ | T010 define esquemas y permisos una sola vez | lint: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | axe y teclado en T079 | test: T079 |
| P21 Sistema de diseño | ✅ | T001 y T002 van antes que cualquier estilo | lint: Stylelint; test: `test-node/tokens.test.ts` |
| P22 SEO técnico | ✅ | Panel sin indexar; tienda y mapa del sitio al día | test: T024, T044, T063 |

## Preparación
- [x] T001 Incorporar al sistema los cambios del acta 007 y pasarlo a la versión 2.2.0: tokens, menú del panel en celular, libreta de precios, importe, aviso en el campo, cifras, motos y texto largo — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: cada fila de "Cambios a incorporar al sistema" está en los dos, y `test-node/tokens.test.ts` falla solo por los tokens que faltan en `tokens.css`
- [x] T002 Añadir los tokens nuevos — `public/styles/tokens.css` — hecho cuando: `test-node/tokens.test.ts` pasa — depende: T001
- [x] T003 [P] Escribir el test de la migración 0006: es la última; las piezas que ya existen quedan con `version` 1 y sin perder datos; existe el índice; la carga de prueba y las consultas anteriores siguen sirviendo — `test/migrations.test.ts` — hecho cuando: falla porque la última es `0005` — cubre: CA1, CA11
- [x] T004 Crear la migración — `migrations/0006_productos_panel.sql` — hecho cuando: T003 pasa — cubre: CA1, CA11 — depende: T003
- [x] T005 [P] Escribir el test de `parseMxn`: `185`, `185.5`, `1,234.50` y `$185` valen; `185,50`, `1,23.00`, tres decimales, signo negativo, letras, vacío y más de $999,999.99 se rechazan con su motivo; siempre devuelve centavos enteros, y lo que escribe `priceValue` se lee igual — `test/money.test.ts` — hecho cuando: falla porque `parseMxn` no existe — cubre: CA7
- [x] T006 Implementar `parseMxn` con aritmética entera — `src/shared/domain/money.ts` — hecho cuando: T005 pasa — cubre: CA7 — depende: T005
- [x] T007 [P] Escribir el test de la dirección de una pieza: sin acentos ni signos, hasta 80 caracteres sin cortar a media palabra si se puede, `nueva` reservada, siguiente libre con `-2`, `-3`, y nombre sin letras latinas — `test/slug.test.ts` — hecho cuando: falla porque el módulo no existe — cubre: CA4
- [x] T008 Implementar la dirección — `src/shared/domain/slug.ts` — hecho cuando: T007 pasa — cubre: CA4 — depende: T007
- [x] T009 Escribir el test de los esquemas: obligatorios, límites de cada campo, texto con solo signos, tipo, universal, motos (formato, 60 como máximo), moto nueva (largo, años de 1950 al próximo, en orden y de cuatro cifras, sin letras latinas), los campos de precio y de estado, saltos de línea que cuentan una vez, acción, aviso guardado, y filtros de la lista que se ignoran si no valen — `test/products-form.test.ts` — hecho cuando: falla porque los esquemas no existen — cubre: CA2, CA7, CA13 — depende: T006
- [x] T010 Definir los esquemas y los permisos `productos:ver` (empleado y admin) y `productos:administrar` (admin) — `src/shared/schemas/products.ts`, `src/shared/auth/permissions.ts` — hecho cuando: T009 pasa — cubre: CA2, CA7, CA12, CA13 — depende: T009
- [x] T011 Crear las ayudas de prueba: sesión por rol, pieza con costo, existencia, motos u oculta, formulario lleno y lectura de una pieza y de su auditoría — `test/helpers/products.ts` — hecho cuando: `pnpm typecheck` pasa y T021 la usa — depende: T004, T010
  - nota: también `test/helpers/medir.ts`, con lo que ya usaba `test/catalog-performance.test.ts` para medir y leer planes de consulta.

## Bloque 1: consultar

### Tests (antes de implementar)
- [x] T020 Añadir a la matriz `GET /productos` y `GET /productos/:slug`; sin sesión, una página con parámetro vuelve a la que la contiene — `test/access-matrix.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA12 — depende: T011
  - nota: las pruebas del bloque 1 se corrieron por primera vez con el código ya escrito; por eso los controles se comprobaron rompiéndolos (T023 y T024).
- [x] T021 [P] Escribir el test de la lista y la pieza: 50 por página y en orden, "Sin costo", "Agotado", "1 pieza", página de más; búsqueda igual que la tienda y combinada con tipo y ocultas; sin piezas y sin resultados con su salida, sin hablar de ocultas al empleado; todos los datos de la pieza, "Universal", sin motos, oculta sin enlace a la tienda; el empleado sin acciones; "Productos" en el menú de los dos y en el inicio del empleado; sin piezas de prueba en producción; el menú exacto de cada rol, donde el cliente no ve "Productos" — `test/products-list.test.ts`, `test/account-pages.test.ts` — hecho cuando: falla con 404 — cubre: CA1, CA2, CA3 — depende: T011
  - nota: "Agregar pieza", "Cambiar precio", "Editar" y "Ocultar" se añaden en los bloques 2 y 3, con su ruta: antes llevarían a un 404.
- [x] T022 [P] Escribir el test de rendimiento con 2,000 piezas: lista, última página, búsqueda y pieza en menos de 500 ms en el 95 % de 40 peticiones, y ningún recorrido completo de tabla en el plan de consulta — `test/products-performance.test.ts` — hecho cuando: falla porque las consultas no existen — cubre: CA1, CA2 — depende: T011
- [x] T023 [P] Escribir el test de abuso de la consulta: ocultas por filtro o por dirección y abrir un precio como empleado → 403 y `access.denied` con `role`; comillas, comodines, marcado y órdenes SQL en la búsqueda se tratan como texto; ningún registro lleva lo buscado, nombres ni costos — `test/products-abuse.test.ts` — hecho cuando: falla con 404 — cubre: CA12, CA13 — depende: T011
  - nota: comprobado rompiendo `requirePermission` (4 fallan) y el escape de comodines (4 fallan).
- [x] T024 [P] Escribir el test de la tienda: ni el costo ni la existencia exacta aparecen en portada, catálogo, búsqueda, ficha o mapa del sitio; las páginas de "Productos" llevan `noindex` y no están en el mapa — `test/products-store.test.ts` — hecho cuando: falla lo del panel, y lo de la tienda se comprueba rompiendo la consulta — cubre: CA12 — depende: T011
  - nota: comprobado poniendo el costo en la consulta de la tienda (6 fallan).

### Implementación
- [x] T031 Consultas de la lista y de la pieza, con la búsqueda y la existencia compartidas con la tienda — `src/server/catalog/products.ts`, `src/server/catalog/repository.ts` — hecho cuando: T022 pasa en sus consultas y las pruebas del catálogo siguen pasando — cubre: CA1, CA2, CA3 — depende: T010, T021, T022, T023, T024
- [x] T032 Añadir "Productos" al menú, el ícono de caja, hojas de estilos por página y el menú de celular con el ícono arriba — `src/server/pages/panel-layout.tsx`, `src/server/pages/parts/iconos.tsx`, `public/styles/acceso.css` — hecho cuando: pasa lo del menú de T021, también en `test/account-pages.test.ts`, y las demás pruebas de paneles — cubre: CA1 — depende: T002, T021
- [x] T033 Escribir los estilos de la lista y de la pieza — `public/styles/productos.css` — hecho cuando: `pnpm lint` pasa sin valores literales y ninguna clase choca con `.piezas` o `.motos` de la tienda — depende: T002
  - nota: lleva ya los estilos del precio abierto (T052); los del formulario van en T074.
- [x] T034 Hacer las páginas de la lista y de la pieza; "500 ml" o "GN 125" no se parten — `src/server/pages/panel/productos/campos.tsx`, `src/server/pages/panel/productos/lista.tsx`, `src/server/pages/panel/productos/pieza.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA1, CA2, CA3 — depende: T031, T032, T033
- [x] T035 Permitir que un manejador rechace por rol con su registro — `src/server/middleware/access.ts` — hecho cuando: `pnpm typecheck` y `test/access-guard.test.ts` pasan — cubre: CA12 — depende: T023
- [x] T036 Registrar las dos rutas de consulta — `src/server/routes/products.tsx`, `src/server/routes/private-routes.ts`, `src/server/app.ts` — hecho cuando: T020 a T024 pasan, salvo el enlace del inicio, que cierra T037 · verificación manual: lista y pieza de admin y empleado contra `c4` a 390 y 1440 px — cubre: CA1, CA2, CA3, CA12, CA13 — depende: T020, T034, T035
  - nota: verificación manual OK 2026-12-30 (usuario)
- [x] T037 Enlazar "Productos" desde el inicio del empleado — `src/server/pages/panel/inicio-empleado.tsx` — hecho cuando: T021 pasa completo — cubre: CA1 — depende: T036

## Bloque 2: precio, ocultar y mostrar

### Tests (antes de implementar)
- [x] T040 Añadir a la matriz y al abuso `POST …/precio` y `POST …/estado`: sin rol, sin sesión o desde otro sitio no cambia nada y queda registrado; quien perdió el permiso o la sesión a medio camino tampoco — `test/access-matrix.test.ts`, `test/products-abuse.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA12 — depende: T036
  - nota: comprobado sin la condición de quien actúa (3 fallan).
- [x] T041 [P] Escribir el test del precio desde la lista: se abre con el actual a la vista, guarda, vuelve con sus filtros y dice antes y ahora una sola vez; bajo el costo avisa y guarda a la segunda, y vuelve a avisar si el importe cambió; importes inválidos conservan lo escrito; el aviso no se puede fabricar con un enlace, y una cookie alterada (importe negativo, texto, marcado) se ignora sin error — `test/products-price.test.ts` — hecho cuando: falla con 404 — cubre: CA6, CA7 — depende: T036
  - nota: comprobado quitando el esquema del aviso (1 falla).
- [x] T042 Escribir el test de ocultar y mostrar: pregunta antes, conserva datos y existencia, vuelve a mostrar; con una versión vieja, 409 con lo actual y sin cambiar nada, también al cambiar un precio; dos envíos a la vez hacen un solo cambio — `test/products-write.test.ts` — hecho cuando: falla con 404 — cubre: CA10, CA11 — depende: T036
  - nota: comprobado sin la condición de versión (4 fallan). Añadido: un importe inválido no esconde el cambio de otra persona.
- [x] T043 Escribir el test de auditoría del precio y del estado: quién, pieza, antes y después, fecha y petición; sin cambio no hay evento; si la auditoría falla, no cambia nada — `test/products-audit.test.ts` — hecho cuando: falla con 404 — cubre: CA14 — depende: T036
  - nota: comprobado sin depender del evento de auditoría (5 fallan).
- [x] T044 Ampliar el test de la tienda: el precio nuevo se ve en la siguiente visita; una pieza oculta sale de portada, catálogo, búsqueda y mapa del sitio, su página da 404, y al mostrarla vuelve — `test/products-store.test.ts` — hecho cuando: falla con 404 — cubre: CA5, CA10 — depende: T036

### Implementación
- [x] T050 Sentencia de auditoría de piezas, y cambio de precio y de estado en una transacción — `src/server/audit/events.ts`, `src/server/catalog/products.ts` — hecho cuando: `pnpm typecheck` pasa y los controles se comprueban rompiéndolos en T053 — cubre: CA6, CA10, CA11, CA14 — depende: T040, T041, T042, T043, T044
  - nota: `actorOf` pasó de `routes/staff.tsx` a `routes/account.tsx`, para compartirla.
- [x] T051 Aviso de un solo uso con los datos de la pieza, y sus textos — `src/server/auth/notice.ts`, `src/server/pages/panel/productos/avisos.tsx` — hecho cuando: `pnpm typecheck` y las pruebas de avisos de la 005 pasan — cubre: CA6, CA10 — depende: T041
- [x] T052 Precio abierto en el renglón, pregunta de ocultar y pieza oculta — `src/server/pages/panel/productos/lista.tsx`, `src/server/pages/panel/productos/pieza.tsx`, `src/server/pages/panel/productos/campos.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA6, CA7, CA10 — depende: T051
- [x] T053 Registrar las rutas de precio y estado — `src/server/routes/products.tsx`, `src/server/routes/private-routes.ts` — hecho cuando: T040 a T044 pasan · verificación manual: cambiar un precio y ocultar contra `c4` a 390 y 1440 px — cubre: CA6, CA7, CA10, CA11, CA12, CA14 — depende: T050, T052
  - nota: pruebas en verde y recorrido en Chrome a 320, 390 y 1440 px; verificación manual OK 2026-12-30 (usuario).

## Bloque 3: agregar y editar, con sus motos

### Tests (antes de implementar)
- [x] T060 Ampliar el test del formulario en la página: errores junto a cada campo con lo escrito, nº repetido con el nombre de la otra pieza (también si está oculta) y precio bajo el costo avisan una vez por dato, y los dos a la vez; el aviso se anuncia y su campo lo nombra; un texto de más vuelve con su error — `test/products-form.test.ts` — hecho cuando: falla con 404 — cubre: CA6, CA7 — depende: T053
- [x] T061 [P] Escribir el test de las motos: agregar y quitar sin guardar la pieza ni perder lo escrito; años vacíos, rango, invertido, fuera del modelo y encimado; universal y sin motos; guardar con una moto elegida sin agregar; la respuesta vuelve a la sección de motos y dice qué cambió; moto nueva con marca nueva o existente, repetida con otras mayúsculas, acentos, signos, espacios o guiones, a medio escribir; `FT150` y `FT 150` a la vez dejan una sola, sin 503, también con marca nueva; `YBR125` se rechaza con la `ybr-125` de la carga de prueba ya guardada; años de 5 cifras, invertidos o fuera de rango no crean nada; la tienda la ofrece y filtra por ella — `test/products-motos.test.ts` — hecho cuando: falla con 404 — cubre: CA8, CA9 — depende: T053
  - nota: comprobado comparando la dirección con guiones (1 falla) y sin validar los años del modelo (1 falla). Añadido: con un año mal escrito ya no sale también "el último año no puede ser antes del primero" (`src/shared/schemas/products.ts`).
- [x] T062 Ampliar el test de escritura: alta mínima y completa, "Agregar otra", dirección ocupada, y dos piezas distintas con el mismo nombre a la vez quedan las dos; guardar y editar con 60 motos usa menos de 50 consultas y de 100 valores en cada una; editar el precio desde la pieza muestra el anterior y el nuevo; editar sin cambiar la dirección ni la existencia; guardar igual no escribe, tampoco con una descripción de varios renglones; alta repetida crea una sola pieza, y con otros datos lo dice; edición con versión vieja muestra lo actual y conserva lo escrito — `test/products-write.test.ts` — hecho cuando: falla con 404 — cubre: CA4, CA5, CA11 — depende: T053
  - nota: al quitar la comprobación de `clave` ninguna prueba fallaba; se añadió la del segundo envío con otro nombre, y ahora falla.
- [x] T063 Ampliar auditoría y tienda: alta, edición con precio (dos eventos), costo y moto nueva, y ninguno si algo falla; la pieza nueva sale en catálogo, búsqueda, ficha "Agotado" y mapa del sitio, y la editada conserva su página — `test/products-audit.test.ts`, `test/products-store.test.ts` — hecho cuando: falla con 404 — cubre: CA4, CA5, CA14 — depende: T053
- [x] T064 Añadir a la matriz y al abuso las cuatro rutas del formulario: marcado y comillas en cada campo no se ejecutan en el panel, la tienda ni sus datos estructurados; existencia, dirección, estado, "de prueba" y otros campos de más se ignoran; más de 32 KB (413) o de 60 motos se rechaza; motos y tipos que no existen; los demás formularios siguen en 16 KB — `test/access-matrix.test.ts`, `test/products-abuse.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA12, CA13 — depende: T053
  - nota: comprobado sin la condición de quien actúa (fallan pieza, edición y moto) y con un límite mayor (1 falla).

### Implementación
- [x] T070 Admitir otro tamaño de formulario por ruta — `src/server/middleware/access.ts` — hecho cuando: `pnpm typecheck` y las pruebas de la 004 pasan — cubre: CA13 — depende: T064
- [x] T071 Marcas y modelos para el formulario, y agregar una moto con su auditoría — `src/server/catalog/motos.ts`, `src/server/audit/events.ts` — hecho cuando: `pnpm typecheck` pasa — cubre: CA8, CA9, CA14 — depende: T061, T063
- [x] T072 Alta y edición de una pieza con sus motos en una transacción — `src/server/catalog/products.ts` — hecho cuando: `pnpm typecheck` pasa y los controles se comprueban rompiéndolos en T075 — cubre: CA4, CA5, CA6, CA8, CA11, CA14 — depende: T060, T062, T071
- [x] T073 Hacer el formulario, con un botón de guardar oculto al principio para que Enter guarde — `src/server/pages/panel/productos/formulario.tsx`, `src/server/pages/panel/productos/motos.tsx`, `src/server/pages/panel/productos/campos.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA4, CA7, CA8, CA9 — depende: T060, T061
  - nota: el aviso de nº repetido o precio bajo no se repite al editar otra cosa de una pieza que ya estaba así.
- [x] T074 Escribir los estilos del formulario — `public/styles/productos.css` — hecho cuando: `pnpm lint` pasa sin valores literales — depende: T073
- [ ] T075 Registrar las rutas del formulario — `src/server/routes/product-form.tsx`, `src/server/routes/private-routes.ts`, `src/server/app.ts` — hecho cuando: T060 a T064 pasan · verificación manual: agregar y editar contra `c4` a 390 y 1440 px — cubre: CA4, CA5, CA7, CA8, CA9, CA11, CA12, CA13, CA14 — depende: T070, T072, T074
  - nota: pruebas en verde y pantallas medidas; falta la verificación manual del usuario.

## Integración y documentación
- [x] T079 Escribir la prueba en el navegador: axe en las páginas nuevas a 390 y 1440 px; agregar, cambiar un precio y ocultar con JavaScript apagado; Enter guarda y no quita una moto; el foco va al error, al campo con aviso, al precio al abrirlo o al aviso de guardado; agregar o quitar una moto a 390 px deja a la vista la sección de motos y el foco en lo que cambió; el botón que se usó dice que está enviando; toque de 44 px y sin desborde, también en los otros paneles con el menú nuevo — `test-node/product-pages.test.ts`, `vitest.node.config.ts` — hecho cuando: falla solo por el botón que se usó y por el foco al abrir el precio y al cambiar las motos, y lo demás se comprueba rompiéndolo — cubre: CA1, CA4, CA6, CA10 — depende: T037, T075
  - nota: antes de T080 falló por lo previsto: botón usado, precio y motos. Usa piezas propias en la base local y las borra.
- [x] T080 Marcar como "enviando" el botón que se usó y llevar el foco al campo que lo pide o a lo que cambió en las motos — `public/js/acceso.js` — hecho cuando: T079 pasa dos veces seguidas — cubre: CA4, CA6 — depende: T079
  - nota: `test-node/account-pages.test.ts` espera ahora "Productos" en el menú (diseño aprobado). `node-cuentas` y `node-dev` corridas el 2026-12-30; `node-lighthouse`, pendiente: el sistema la detuvo por falta de memoria. Correrla antes de T092.
  - nota: pasó dos veces seguidas. Con JavaScript se quitan las anclas `#motos` y la del precio: el navegador movía el foco después.
- [ ] T081 Medir las 17 pantallas y los paneles de la 004 y la 006 con `evaluate.mjs` sobre la app, y corregir lo que falle — `public/styles/productos.css`, `public/styles/acceso.css` — hecho cuando: todas las puertas y KPIs pasan · verificación manual: el usuario recorre "Productos" en la app a 390 y 1440 px, y con teclado — cubre: CA1, CA3, CA4, CA6, CA7, CA8, CA10 — depende: T080
  - nota: las 17 pantallas y los paneles de admin, empleado, "Personal", "Dar de alta" y "Mi cuenta" pasan todas las puertas y KPIs; no hubo nada que corregir. La de contraseña temporal pendiente no se midió: no lleva el menú. Falta el recorrido del usuario.
- [x] T082 Actualizar la clasificación de costo y existencia, la matriz de permisos, la superficie de ataque (rutas y 32 KB) y RS2 por corrección (RS2.a y RS2.b, para "Productos"; RS2.c sigue pendiente), y el objetivo 2 del roadmap con la página de una marca sin piezas y la imagen de una pieza de prueba editada; las rutas sin indexar — `docs/security.md`, `docs/roadmap.md`, `docs/seo.md` — hecho cuando: los tres describen el código — depende: T081
- [x] T090 Actualizar la arquitectura con lo que lista "Impacto en arquitectura" del plan — `docs/architecture.md` — hecho cuando: módulos, diagrama y migraciones describen el código — depende: T081
- [x] T091 Actualizar la migración y el "Rollback", los eventos de auditoría de productos y el changelog — `docs/deployment.md`, `docs/observability.md`, `CHANGELOG.md` — hecho cuando: describen el código — depende: T081
- [ ] T092 Marcar la spec como `implemented` — `docs/specs/007-productos-precios/spec.md`, `docs/specs/README.md` — hecho cuando: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y `pnpm security` (o su job de CI) pasan sin salvedad (la actualización de `minimatch`, con `/chore`, va antes: se puede desde el 2027-01-01) y los criterios están marcados — depende: T082, T090, T091

## Despliegue (lo ejecuta `/release`)
Sin despliegue configurado (`deploy.strategy: none`): `/release` marca T095–T097 como no aplicables.
- [ ] T095 Desplegar a staging y verificar criterios de aceptación
  - Cambiar un precio y ver su evento de auditoría con el mismo `request_id` que la petición.
- [ ] T096 Aprobación humana para producción
- [ ] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
- [ ] T098 Marcar spec como `released`

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T003, T021, T022, T079 | T004, T031, T032, T034, T036, T037 |
| CA2 | T009, T021, T022 | T010, T031, T034, T036 |
| CA3 | T021 | T031, T034, T036 |
| CA4 | T007, T062, T063, T079 | T008, T072, T073, T075, T080 |
| CA5 | T044, T062, T063 | T072, T075 |
| CA6 | T041, T060, T062, T079 | T050, T051, T052, T053, T072, T075, T080 |
| CA7 | T005, T009, T041, T060 | T006, T010, T052, T053, T073, T075 |
| CA8 | T061 | T071, T072, T073, T075 |
| CA9 | T061 | T071, T073, T075 |
| CA10 | T042, T044, T079 | T050, T051, T052, T053 |
| CA11 | T003, T042, T062 | T004, T050, T053, T072, T075 |
| CA12 | T020, T023, T024, T040, T064 | T010, T035, T036, T053, T075 |
| CA13 | T009, T023, T064 | T010, T036, T070, T075 |
| CA14 | T043, T063 | T050, T053, T071, T072, T075 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T010, T036, T050, T053, T072, T075 | T020, T040, T064 |
| TM2 | T035, T036 | T023 |
| TM3 | T031 | T024 |
| TM4 | T034, T073 | T023, T064 |
| TM5 | T010, T031 | T023, T064 |
| TM6 | T010, T072 | T064 |
| TM7 | T036, T053, T075 | T040, T064 |
| TM8 | T004, T050, T072 | T042, T061, T062 |
| TM9 | T050, T071, T072 | T043, T063 |
| TM10 | T006 | T005 |
| TM11 | T010, T070 | T009, T064 |
| TM12 | T035, T036 | T023, T064 |
| TM13 | T010, T071 | T009, T061 |
| TM14 | T010, T051 | T041 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `migrations/0006_productos_panel.sql` | T004 |
| `src/shared/schemas/products.ts`, `src/shared/auth/permissions.ts` | T010 |
| `src/shared/domain/money.ts` | T006 |
| `src/shared/domain/slug.ts` | T008 |
| `src/server/routes/private-routes.ts` | T036, T053, T075 |
| `src/server/middleware/access.ts` | T035, T070 |
| `src/server/audit/events.ts` | T050, T071 |
| `src/server/auth/notice.ts` | T051 |
| `src/server/catalog/repository.ts` | T031 |
| `src/server/catalog/products.ts` | T031, T050, T072 |
| `src/server/catalog/motos.ts` | T071 |
| `src/server/routes/products.tsx` | T036, T053 |
| `src/server/routes/product-form.tsx` | T075 |
| `src/server/app.ts` | T036, T075 |
| `src/server/pages/panel/productos/` | T034, T051, T052, T073 |
| `src/server/pages/panel-layout.tsx`, `parts/iconos.tsx` | T032 |
| `src/server/pages/panel/inicio-empleado.tsx` | T037 |
| `public/styles/` | T002, T032, T033, T074, T081 |
| `public/js/acceso.js` | T080 |
| `vitest.node.config.ts` | T079 |
| `docs/` | T001, T082, T090, T091 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| Accesibilidad WCAG 2.2 AA | T079; verificación manual en T081 |
| Menos de 500 ms con 2,000 piezas | T022 |
| Sin JavaScript | T079 |
| Panel sin indexar y mapa del sitio al día | T024, T044, T063 |
| Costo cero | verificación manual en `/review` |
| Diseño: K1 a K8 y puertas | T081 |
