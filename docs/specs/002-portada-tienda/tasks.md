---
spec: 002-portada-tienda
plan: plan.md
status: approved   # aprobado por el usuario el 2026-12-22 (tras /analyze r2)
impl_base: 628abd4
---

# Tareas · 002 Portada de la tienda

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- `[P]` = paralelizable con las demás `[P]` de su grupo una vez cumplidas sus dependencias (no
  comparte archivos con otra tarea abierta).
- Lo generado por un comando cuenta como un archivo.
- `[-]` = obsoleta (`— obsoleta: <motivo> (AAAA-MM-DD)`): no cuenta como abierta ni como hecha.
- Bajo una tarea: `  - nota: …`, `  - bloqueo: AAAA-MM-DD — <qué falta> — <skill a ejecutar>`.
- La comprobación a mano va en la tarea que construye la pieza.
- `evaluate.mjs` es `design-spec/scripts/evaluate.mjs` del plugin AI-DD, con los
  `design/criterios*.json` de esta spec sobre la app servida en local.

## Constitution Check
Revisión del desglose contra cada principio (el análisis completo está en [plan.md](plan.md)).

| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec, diseño y plan aprobados | manual: `aidd.py status` |
| P2 Test primero | ✅ | Toda tarea que añade comportamiento `depende:` de su test | manual: dependencias de esta lista |
| P3 Dependencias | ✅ | T004 instala solo lo del ADR 0007 y depende de T003 | test: T003 |
| P4 Secretos | ✅ | Ninguna tarea maneja secretos | lint: `pnpm security` |
| P5 Arquitectura con ADR | ✅ | ADR 0007 aceptado antes de T004 | manual: `/review` |
| P6 Producción con aprobación | ✅ | T095–T098 son de `/release` | manual: `/release` |
| P7 Rollback | ✅ | T091 lo documenta | manual: T091 |
| P8 Migraciones | ✅ | T006 (expand) depende de T005 | test: T005 |
| P9 Autorización | ✅ | Ninguna ruta nueva | test: `test/routes-registry.test.ts` |
| P10 Entrada validada | ✅ | T031 y T034 dependen de T016 y T017 | test: T014, T016, T017; lint: regla de SQL |
| P11 Centavos | ✅ | T039 conserva `formatMxn` | test: T012 |
| P12 Existencias | ✅ | T033 solo suma movimientos | test: T011 |
| P13 Auditoría | ➖ | Solo lectura | — |
| P14 Logs | ✅ | T043 registra el fallo con `request_id` y sin parámetros | test: T015 |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Recursos propios e índice de T006 | test: T011, T012 |
| P18 Amenazas | ✅ | TM1–TM6 con test y control (Cobertura) | test: ver Cobertura |
| P19 Contrato | ✅ | T031 amplía el esquema compartido | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | axe y Lighthouse en T022 y T023 | test: T022, T023 |
| P21 Sistema de diseño | ✅ | T001 y T002 van antes que cualquier estilo | lint: stylelint; test: T020, `test-node/tokens.test.ts` |
| P22 SEO técnico | ✅ | T038 y T043 dependen de T013 | test: T013, T023 |

## Preparación
- [x] T001 Incorporar al sistema los cambios del acta 002: `--text-display` y su interlineado, duraciones 160, 360, 500, 700, 900 y 1400 ms, opacidad 0.65 de "Cuenta clara", todas las medidas de `<style id="portada">` y `<style id="ajustes">` de c7 que stylelint no admite como literal (láminas de 48 y 72 px, columnas, alturas de foto y escena, anchos máximos), uso de `--duration-reveal`, `--stagger` y `--ease-expo`, movimiento solo en la portada, sello "Así es", fotos en dos tonos, dibujo del local, acción principal por pantalla, campos de "Elige tu moto", encabezado de lista en la portada y relleno de 72 px en la tarjeta para compartir — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: cada fila de "Cambios a incorporar al sistema" de `design.md` está en `system.md`, cada medida y duración literal de c7 tiene token o una razón anotada, y `test-node/tokens.test.ts` falla solo por los tokens que aún no tiene `tokens.css`
  - nota: A17 — las esperas de M-1, M-3 y M-6 son tokens: 80 ms (`--stagger`), 250, 350 y 450 ms (`--delay-pieza-*`), 300 ms (`--delay-sello`) y 500 ms (`--delay-llegada`).
  - nota: sin token, con razón anotada en system.md: distancias, giros y recortes de cada ficha de movimiento van junto a su animación.
  - nota: línea base antes de empezar: rendimiento 7/7, Worker 351/351, Node 236 y 1 omitida, dev 1/1, Lighthouse 18/18, lint y tipos sin errores.
- [x] T002 Añadir los tokens nuevos — `public/styles/tokens.css` — hecho cuando: `test-node/tokens.test.ts` pasa en las dos direcciones — depende: T001
- [x] T003 [P] Escribir el test de `axe-core` y del ADR 0007 en el registro de dependencias — `test-node/deps.test.ts` — hecho cuando: falla porque `check-deps` no lee el ADR 0007 y falta la dependencia
  - nota: el caso del lockfile pasa desde el principio (Lighthouse ya trae axe-core 4.14.1); comprobado añadiendo una segunda versión a mano y corriendo Vitest sin pnpm (`pnpm exec` regenera el lockfile alterado antes de la prueba y oculta la rotura).
- [x] T004 Instalar `axe-core` 4.14.1 exacta y leer el ADR 0007 en `check-deps` — `package.json`, `pnpm-lock.yaml`, `scripts/check-deps.mjs` — hecho cuando: T003 y `pnpm lint` pasan y el lockfile sigue con una sola versión de `axe-core` — depende: T003
- [x] T005 [P] Escribir el test de la migración 0003: es la última, existe el índice y N-1 → N deja el mismo esquema — `test/migrations.test.ts` — hecho cuando: falla porque la última es `0002_catalogo.sql`
- [x] T006 Crear el índice `inventory_movements_kind_date` sobre `(kind, created_at)` — `migrations/0003_ventas_por_fecha.sql` — hecho cuando: T005 pasa — depende: T005
- [x] T007 [P] Copiar las dos fotos en dos tonos del diseño como `calle-motos.webp` y `rueda-freno.webp` — `public/img/portada/` (copiado de `design/img/tinta-*.webp`) — hecho cuando: hay exactamente dos archivos, idénticos a los del diseño
- [x] T008 [P] Permitir `SIN_BASE=1` en el servidor de desarrollo: base vacía en memoria — `vite.config.ts` — hecho cuando: con la variable `/catalogo` responde 503 y sin ella todo sigue igual (`test-node/dev-server.test.ts` pasa) — cubre: CA10
  - nota: comprobado: /catalogo responde 503 con SIN_BASE=1 y 200 sin ella.

## Tests (antes de implementar)
- [x] T010 [P] Escribir el test de la configuración: horario, dirección, teléfono, promesas, servicios, destacados y anaquel completos; los tres títulos exactos de las promesas ("Envío gratis en zona centro", "Paga con tarjeta o en efectivo en tienda", "Pregunta antes de comprar"); días y teléfono visibles equivalen a su valor para buscadores; destacados y anaquel existen en los datos de prueba; mensaje y número de WhatsApp — `test/negocio.test.ts` — hecho cuando: falla por los campos que faltan — cubre: CA5, CA6, CA11
  - nota: el caso de WhatsApp pasa desde el principio (viene de la 003); se comprueba rompiéndolo al implementar T030.
- [x] T011 [P] Escribir el test de los más pedidos: orden por unidades netas de 30 días, cancelaciones y devoluciones restan, ventas viejas no cuentan, se completa con destacados sin repetir, máximo 6, lista vacía, sin inactivos, agotados ni datos de prueba en producción, sin cantidad en el resultado y `EXPLAIN QUERY PLAN` con el índice; el ayudante registra ventas con fecha relativa a hoy y un producto con marcado también en nº de parte y modelo — `test/home-top.test.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: falla porque no existe `topProducts`, y ningún caso depende de la fecha en que se ejecute — cubre: CA4 — depende: T006
  - nota: A19 — `homeCategories()` tiene su propio caso en este archivo, escrito antes que la función.
- [x] T012 [P] Escribir el test de la portada: orden de secciones (K4), "Catálogo" en el menú, promesas y datos de la configuración, enlace de WhatsApp, anaquel solo con categorías existentes, renglones con nombre, nº de parte, compatibilidad, precio y ficha, sección ausente sin productos, mensaje de búsqueda vacía con `role="alert"`, `aria-invalid` y `aria-describedby`, servicios con aviso y sin formularios ni precios, y sin sección ni enlace en el menú si la lista está vacía, rótulos de prueba en la portada y en el pie de `/` y `/catalogo` también en producción, sin contradecir 003 CA10, rótulos de prueba y de muestra, formulario `GET /buscar` usable sin JS, nada en línea y ningún recurso de otro origen — `test/home-page.test.ts` — hecho cuando: falla porque la raíz sigue "en construcción" — cubre: CA1, CA3, CA4, CA5, CA11 — depende: T011
- [x] T013 [P] Escribir el test de SEO de la portada: título, descripción, canónica, un `h1`, Open Graph con `/og/portada.png`, `AutoRepair` igual a lo visible, `noindex` con parámetros y fuera de producción, e íconos y `theme-color` también en `/catalogo`; aceptar en `robots.test.ts` la etiqueta canónica que escribe JSX — `test/home-seo.test.ts`, `test/robots.test.ts` — hecho cuando: el nuevo falla por la página provisional y `robots.test.ts` sigue pasando — cubre: CA6, CA7
  - nota: los casos fuera de producción pasan desde el principio (001 CA14); se comprueban rompiendo `noindex` en T043.
- [x] T014 [P] Escribir el test de abuso: marcado en nombre, nº de parte y compatibilidad sale literal en la página, el JSON-LD y la vista previa; `/?x=1`, `/?busqueda=<script>`, parámetros repetidos, `/index.html`, `/INICIO` y `//` no crean otra portada indexable; ningún costo, existencia, venta, inactivo ni agotado en el HTML — `test/home-abuse.test.ts` — hecho cuando: falla porque la portada no existe — cubre: CA8, CA9 — depende: T011
  - nota: las direcciones manipuladas pasan desde el principio con la página provisional; se comprueban rompiendo cada control en T043.
- [x] T015 [P] Escribir el test de base caída: con error y con una base que no contesta, 200 en menos de 3 s, selector vacío, anaquel, promesas, servicios y contacto presentes, sin productos ni mensajes técnicos, y un log `catalog.unavailable` con `request_id`, `route: '/'` y `error_name` sin parámetros; con la base bien, el número de consultas es fijo y ninguna cuenta productos por categoría — `test/home-unavailable.test.ts` — hecho cuando: falla porque la portada no existe — cubre: CA10
- [x] T016 [P] Escribir el test de `/buscar` según la tabla del plan: solo moto redirige a `/catalogo` con lo elegido, texto y moto combinados con universales, sin coincidencias, moto a medias con aviso, modelo de otra marca, moto inexistente, año sin modelo (404), año fuera de rango (aviso), paginación y "Buscar otra vez" que conservan la moto, `noindex`, y comillas o comodines en cada parámetro; en el repositorio, texto y moto con universales — `test/catalog-search.test.ts`, `test/catalog-repository.test.ts` — hecho cuando: los casos nuevos fallan y los existentes pasan — cubre: CA2, CA3
  - nota: el caso de comillas y comodines y el de campos vacíos pasan desde el principio; se comprueban rompiendo el control en T034.
- [x] T017 [P] Escribir el test de `HomeQuery`: solo acepta `busqueda=vacia`; lo demás se ignora sin error — `test/catalog-query.test.ts` — hecho cuando: falla porque no existe — cubre: CA3, CA9
- [x] T018 [P] Escribir el test de los íconos: SVG solo con colores del sistema y sin `<text>`, PNG de 32 y 180 px, `.ico` que contiene el PNG de 32, y todos idénticos a lo que dibuja el script — `test-node/icons.test.ts` — hecho cuando: falla porque no existen — cubre: CA7
- [x] T019 [P] Escribir el test de la tarjeta de la portada: `og/portada.png` de 1200×630 y ≤ 300 kB, con el nombre y la frase del negocio, relleno de 72 px en las tres variantes y solo colores del sistema — `test-node/og-images.test.ts` — hecho cuando: falla porque no existe la variante — cubre: CA6
- [x] T020 [P] Escribir el test de estilos: `portada.css` solo anima `transform`, `opacity` y `clip-path`, ningún retraso literal, ningún color literal en los SVG escritos en JSX (`src/server/pages/**/*.tsx`), toda animación queda dentro de `prefers-reduced-motion: no-preference` o depende de la marca del script, y el contraste se mide en `portada.css` en lugar de `construccion.css` — `test-node/design-assets.test.ts`, `test-node/contrast.test.ts` — hecho cuando: falla porque no existe `portada.css` — cubre: CA1
- [x] T021 Crear el ayudante de navegador: abre una pestaña en el Chrome ya lanzado, fija el ancho, navega, evalúa código e inyecta axe — `test-node/browser.ts` — hecho cuando: `pnpm typecheck` pasa y T022 lo usa — depende: T004
- [x] T022 Añadir axe a las páginas del catálogo a 390 y 1440 px: 0 violaciones serias o críticas — `test-node/lighthouse.test.ts` — hecho cuando: pasa, y falla al quitar a mano la etiqueta de un campo (anotado) — depende: T021
  - nota: "falla al quitar la etiqueta de un campo" quedó como caso fijo de la suite (control de la prueba), no como comprobación a mano.
- [x] T023 Añadir la portada a las pruebas en navegador: axe y Lighthouse (SEO ≥ 90, Accesibilidad 100) en reposo, búsqueda vacía y sin base; axe en la búsqueda combinada; negocio visible y buscador fuera de la primera pantalla a 390, 900, 1024 y 1440 px; campo "Año" entero a 900 y 1024 px; contraste ≥ 4.5:1 contando la opacidad en "Cuenta clara" al inicio y a la mitad de la escena; selector en cadena y llegada a resultados; foco en el campo con error; `/favicon.ico` 200. La navegación usa el servidor directo, porque el proxy de la prueba sigue las redirecciones — `test-node/lighthouse.test.ts` — hecho cuando: los casos nuevos fallan porque la portada no existe — cubre: CA1, CA2, CA3, CA7 — depende: T022
  - nota: A18 — el caso de "Cuenta clara" recorre la escena en 13 pasos y exige cada sello oculto (0) o entero (1), nunca a medias.
- [x] T024 [P] Añadir `/` y la búsqueda combinada a la prueba de rendimiento con 2,000 productos y ventas: p95 < 500 ms — `test/catalog-performance.test.ts` — hecho cuando: el caso combinado falla porque la moto aún se ignora — cubre: CA3, CA4 — depende: T011

## Implementación
- [x] T030 Ampliar la configuración del negocio y usar la dirección por partes en el pie, rotulada "(dato de prueba)" mientras lo sea — `src/shared/config/negocio.ts`, `src/server/pages/layout.tsx` — hecho cuando: T010 y las pruebas de la 003 pasan — cubre: CA5, CA11 — depende: T010
  - nota: el caso de WhatsApp de T010 se comprobó rompiendo el parámetro `text` del enlace.
- [x] T031 [P] Añadir `HomeQuery` — `src/shared/schemas/catalog.ts` — hecho cuando: T017 pasa — cubre: CA3, CA9 — depende: T017
- [x] T032 Compartir la condición por moto y aceptarla en `searchCatalog()` — `src/server/catalog/repository.ts` — hecho cuando: los casos del repositorio de T016 pasan — cubre: CA2, CA3 — depende: T016
- [x] T033 Añadir `topProducts()` y `homeCategories()`, que no cuenta productos — `src/server/catalog/repository.ts` — hecho cuando: T011 pasa — cubre: CA4, CA9 — depende: T011, T032
  - nota: A19 — `homeCategories()` se escribió después de su caso propio en T011, que fallaba porque no existía.
- [x] T034 Atender en `/buscar` texto, moto o ambos, con la resolución de la moto compartida con `/catalogo`, y mostrar la moto, el aviso a medias y los enlaces en la página — `src/server/routes/catalog.tsx`, `src/server/pages/buscar.tsx` — hecho cuando: T016 pasa · verificación manual: `evaluate.mjs` con `criterios-resultados.json` y `criterios-sin-resultados.json` de la 003 sobre la búsqueda combinada a 390 y 1440 px — cubre: CA2, CA3 — depende: T016, T032
  - nota: verificación manual OK 2026-12-22 (usuario); `evaluate.mjs` en verde con los criterios de la 003, cambiando solo el texto buscado en una copia temporal.
  - nota: comprobado rompiendo el escape de comodines y la vuelta a la portada con campos vacíos.
- [x] T035 [P] Dibujar los íconos desde el SVG del diseño — `scripts/icons.ts`, `public/favicon.svg`, `public/` (PNG e ICO generados por `node scripts/icons.ts`) — hecho cuando: T018 pasa · verificación manual: ícono legible en pestaña clara y oscura de Chrome — cubre: CA7 — depende: T002, T018
  - nota: verificación manual OK 2026-12-22 (usuario).
- [x] T036 [P] Añadir la tarjeta de la portada y el relleno de 72 px — `scripts/og-images.ts` — hecho cuando: T019 pasa · verificación manual: `public/og/portada.png` contra `design/compartir-general.html` — cubre: CA6 — depende: T002, T019, T030
  - nota: verificación manual OK 2026-12-22 (usuario). El sello de la tarjeta de producto baja a 20 px y el importe pasa de renglón si no cabe (`docs/design/system.md`).
- [x] T037 [P] Extraer los tres campos de moto para usarlos en los dos formularios — `src/server/pages/parts/filtro-moto.tsx` — hecho cuando: las pruebas de la 003 pasan sin cambios — cubre: CA2
- [x] T038 Añadir a `Layout` íconos, `theme-color`, hoja y script de cabecera por página, imagen de la portada y menú con "Servicios" y "Dónde estamos" — `src/server/pages/layout.tsx` — hecho cuando: los casos de T013 sobre `/catalogo` y las pruebas de la 003 pasan — cubre: CA6, CA7 — depende: T013, T030
- [x] T039 [P] Aceptar nivel de encabezado y variante de portada en el renglón — `src/server/pages/parts/renglon.tsx` — hecho cuando: las pruebas de la 003 pasan sin cambios y "Ver pieza" conserva su nombre accesible — cubre: CA4, CA8 — depende: T012
  - nota: TM1 comprobado rompiendo el escape de JSX del nombre.
- [x] T040 [P] Crear el dibujo del local como componente, sin estilos en línea — `src/server/pages/parts/local.tsx` — hecho cuando: `pnpm typecheck` pasa y el SVG es el de `c7-portada.html` con `aria-hidden` — cubre: CA1 — depende: T012
- [x] T041 Crear la hoja "Elige tu moto" con el campo de texto, `origen=portada`, el estado de error y el selector vacío — `src/server/pages/parts/busca-portada.tsx` — hecho cuando: `pnpm typecheck` pasa y reutiliza los campos de T037 — cubre: CA2, CA3 — depende: T012, T037
- [x] T042 Crear la página con sus secciones en el orden del diseño y sus estados — `src/server/pages/portada.tsx` — hecho cuando: `pnpm typecheck` pasa y contiene todas las secciones de c7 — cubre: CA1, CA4, CA5, CA8, CA11 — depende: T007, T012, T030, T038, T039, T040, T041
- [x] T043 Servir la portada en `/`: lecturas en paralelo con límite de 2 s, respuesta sin datos si falla y log — `src/server/routes/home.tsx`, `src/server/app.ts` — hecho cuando: T012, T013, T014 y T015 pasan — cubre: CA1, CA3, CA6, CA8, CA9, CA10 — depende: T013, T014, T015, T031, T033, T042
  - nota: comprobado rompiendo el escape del JSON-LD, el `noindex` por parámetros y por entorno, el filtro de disponibles y el límite de 2 s (TM1, TM3, TM4, TM6).
  - nota: se corrigieron dos pruebas de T012 y T014 sin quitarles aserciones: el texto de ataque coincidía con el de la pieza de prueba y el espía del anaquel se leía a sí mismo.
- [x] T044 Retirar la página "en construcción" — `src/server/pages/construccion.ts`, `public/styles/construccion.css`, `test/construccion-page.test.ts` — hecho cuando: no existen, nadie los importa y lo vigente de su prueba está en `test/home-page.test.ts`; se cierra en el mismo commit que T043 — depende: T020, T043
- [x] T045 Escribir los estilos de la composición quieta (la que se ve sin JS y con movimiento reducido) — `public/styles/portada.css`, `src/server/pages/portada.tsx` — hecho cuando: T020 y `pnpm lint` pasan sin excepciones · verificación manual: capturas sin JS y reducidas a 390, 900, 1024 y 1440 px contra las de c7, con las puertas de `evaluate.mjs` en verde — cubre: CA1, CA4, CA5, CA11 — depende: T002, T020, T043
  - nota: verificación manual OK 2026-12-22 (usuario).
  - nota: A20 — K3 pide los tres títulos de CA5 en los tres archivos de criterios.
  - nota: la prueba de contraste de T020 excluye la "/" de las migas del catálogo: es un adorno (WCAG 1.4.3 lo exime) y la portada no tiene migas.
- [x] T046 Añadir el movimiento M-1 a M-6 y el foco del campo con error — `public/styles/portada.css`, `public/js/portada.js` — hecho cuando: T020, `pnpm lint` y los casos de foco y contraste de T023 pasan · verificación manual: `evaluate.mjs` con `criterios.json`, `criterios-busqueda-vacia.json` y `criterios-sin-base.json` (todas las puertas y KPI, incluidos peso, JS y CLS; el tercero con `SIN_BASE=1`) contra c7 a 390, 900, 1024 y 1440 px, M-4 con puntero a 1440 px y recorrido con teclado a 390 y 1440 px — cubre: CA1, CA3, CA10 — depende: T008, T023, T045
  - nota: verificación manual OK 2026-12-22 (usuario); `evaluate.mjs` en verde en los tres estados, y teclado y puntero comprobados.
  - nota: A18 — el sello "Así es" se estampa entero al quedar su renglón en tinta; no sigue el scroll como en c7.
- [x] T047 Dejar en verde las pruebas en navegador y de rendimiento, corrigiendo lo que señalen en la portada — `src/server/pages/portada.tsx`, `public/styles/portada.css`, `src/server/catalog/repository.ts` — hecho cuando: T022, T023 y T024 pasan dos veces seguidas — cubre: CA1, CA2, CA3, CA7 — depende: T022, T024, T034, T035, T036, T046
  - nota: dos pasadas en verde: portada y axe 48/48 y 48/48; rendimiento 9/9 y 9/9. La primera segunda pasada la detuvo el sistema por falta de memoria y se repitió por tandas; Lighthouse 24/24.

## Correcciones de /review (ronda 1)
- [x] T052 Probar que el sello muestra el rango que contiene el año elegido — `test/catalog-search.test.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: una pieza con dos rangos del mismo modelo falla hoy en `/buscar` y en `/catalogo` porque muestra el otro rango — cubre: CA3
  - nota: falla hoy en /buscar y en /catalogo con la moto de 2020: muestra 2015–2017
  - nota: añadida por /review: R1
- [x] T053 Elegir la compatibilidad del sello también por año — `src/server/pages/parts/renglon.tsx` — hecho cuando: T052 pasa — cubre: CA3 — depende: T052
  - nota: T052 y las pruebas de /catalogo pasan. De paso, el enlace al candidato c7 de T060 apunta a su archivo real (c7-portada.html)
  - nota: añadida por /review: R1
- [x] T054 Probar la regla de SQL con consultas armadas por partes — `test-node/lint-rules.test.ts`, `test-node/fixtures/lint/bad-sql-parts.ts`, `test-node/fixtures/lint/good-sql.ts` — hecho cuando: cada caso malo falla hoy porque el lint no lo señala, y el bueno no da errores
  - nota: falla hoy: el lint no señala ninguno de los nueve casos; el archivo bueno ya pasaba
  - nota: añadida por /review: R4 (P10)
- [x] T055 Ampliar la regla de SQL a las consultas armadas por partes — `eslint.config.js` — hecho cuando: T054 y `pnpm lint` pasan sin excepciones — depende: T054
  - nota: T054 y pnpm lint pasan sin excepciones ni cambios en el repositorio de datos
  - nota: comprobado metiendo un valor de entrada en findProduct: el lint lo señala
  - nota: la regla nueva también señala bad-sql.ts:8, que la anterior dejaba pasar; se añade a lo esperado
  - nota: añadida por /review: R4 (P10)
- [x] T056 Reforzar las pruebas de navegador: listas exactas del selector, ancho contra el pedido, todo lo que entra con movimiento termina visible, nada a la vista queda oculto y separación de "Ver pieza →" — `test-node/lighthouse.test.ts` — hecho cuando: las dos últimas fallan hoy por R13 y R17, y las demás fallan al romper lo que protegen — cubre: CA1, CA2
  - nota: fallan hoy las de R13 (Aceites, Filtros y Bujías ocultos a 390 × 932) y R17 (/catalogo); las de R2, R5 y R6 se comprueban rompiendo el código en T057
  - nota: añadida por /review: R2, R5, R6, R13, R17
- [x] T057 Mostrar al cargar lo que ya está dentro de la ventana y separar la flecha de "Ver pieza" — `public/js/portada.js`, `public/styles/catalogo.css`, `public/styles/portada.css` — hecho cuando: T056 pasa dos veces seguidas · verificación manual: `evaluate.mjs` con `criterios.json` en verde — cubre: CA1 — depende: T056
  - nota: T056 pasa dos veces seguidas; evaluate.mjs: portada 11/11 y 16/16, /buscar con moto 11/11 y 8/8
  - nota: toca también test-node/lighthouse.test.ts: dos pruebas de T056 esperan por condición y no por tiempo
  - nota: comprobado rompiendo: entrada sin mostrar (R5), condición anterior (R13) y un año de más (R2); la de R6 fuerza un desborde y lo detecta
  - nota: añadida por /review: R13, R17
- [x] T058 Probar que la portada y sus datos para buscadores cambian con la configuración — `test/home-page.test.ts`, `test/home-seo.test.ts` — hecho cuando: con otros datos del negocio aparecen los nuevos y ninguno de los anteriores, y falla al escribir uno a mano — cubre: CA5, CA6
  - nota: comprobado escribiendo a mano el teléfono, un título de promesa y el teléfono del JSON-LD: falla en los tres
  - nota: toca también test/helpers/catalog-fixture.ts (datos del otro negocio)
  - nota: añadida por /review: R3
- [x] T059 Quitar de las pruebas los valores de prueba del negocio — `test/negocio.test.ts`, `src/shared/config/negocio.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: la suite del Worker pasa con los datos actuales y con otros válidos (`datosDePrueba: false`, sin servicios) — cubre: CA5, CA11 — depende: T058
  - nota: comprobado con otros datos válidos (sin servicios, datosDePrueba en false, dirección completa): la suite del Worker pasa entera
  - nota: toca también test/home-unavailable.test.ts, que daba por hecha la lista de servicios
  - nota: nueva comprobación: si la calle, el teléfono o el WhatsApp siguen siendo los inventados, datosDePrueba debe ser true
  - nota: añadida por /review: R7
- [x] T060 [P] Actualizar los íconos y la fila de la portada — `docs/design/system.md` — hecho cuando: los tres íconos figuran como hechos y la fila apunta al candidato c7
  - nota: añadida por /review: R18
- [x] T061 [P] Llevar al roadmap los menores aceptados — `docs/roadmap.md`, `docs/deployment.md` — hecho cuando: los 15 figuran con su clave y el límite de visitas está en "Antes de publicar"
  - nota: añadida por /review: R8–R12, R14–R16, R19–R25
- [x] T062 Probar la regla de SQL con el arreglo inicial de `where` y con constantes en mayúsculas — `test-node/lint-rules.test.ts`, `test-node/fixtures/lint/bad-sql-parts.ts` — hecho cuando: los dos casos fallan hoy porque el lint no los señala
  - nota: falla hoy en las líneas 17, 18 y 19
  - nota: añadida por /review: R4 (P10), incompleta tras T055
- [x] T063 Cerrar esos dos huecos de la regla — `eslint.config.js` — hecho cuando: T062 y `pnpm lint` pasan sin excepciones — depende: T062
  - nota: sin excepciones: el servidor no tiene ninguna constante que la regla señale
  - nota: añadida por /review: R4 (P10)

## Integración y documentación
- [x] T050 [P] Actualizar el inventario de `/`, marcar SE1.a, SE1.b y SE2.a como implementadas y corregir las líneas de 003/R33 — `docs/seo.md` — hecho cuando: el inventario coincide con T013 y el validador no da errores — cubre: CA6, CA7 — depende: T043
- [x] T051 [P] Cerrar 001/R8, 001/R16, 001/R25, 003/R33 y las observaciones del evaluador, y añadir "sustituir las 2 fotos de muestra" y "datos reales del negocio antes de publicar" — `docs/roadmap.md` — hecho cuando: cada punto está cerrado o añadido con su clave — depende: T047
- [x] T090 Actualizar `docs/architecture.md` según "Impacto en arquitectura" del plan, incluida la fila de `lang` que cita la prueba retirada
- [x] T091 Actualizar `docs/deployment.md` (migración 0003, rollback y lista "Antes de publicar") y `docs/observability.md` (`catalog.unavailable` también cubre `/`, que responde 200)
- [x] T092 Marcar spec como `implemented`
  - nota: gitleaks, semgrep y osv-scanner (`pnpm security`) no se corrieron: Docker estaba cerrado por falta de memoria. Los corre `/review`.

## Despliegue (lo ejecuta `/release`)
- [x] T095 Desplegar a staging y verificar criterios de aceptación
  - No aplica: sin entorno de staging; los criterios se verificaron en local y en CI.
  - Pendiente para cuando se configure el despliegue: migración 0003 y la lista "Antes de publicar" de `docs/deployment.md`.
- [x] T096 Aprobación humana para producción
  - No aplica: `deploy.strategy: none`; v0.3.0 no se despliega.
- [x] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
  - No aplica: `deploy.strategy: none`; v0.3.0 queda como tag sin despliegue.
- [x] T098 Marcar spec como `released`
  - nota: released v0.3.0 (2026-12-23).

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T012, T020, T023, T056 | T040, T042, T043, T045, T046, T047, T057 |
| CA2 | T016, T023, T056 | T032, T034, T037, T041, T047 |
| CA3 | T012, T016, T017, T023, T024, T052 | T031, T032, T034, T041, T043, T046, T047, T053 |
| CA4 | T011, T012, T024 | T033, T039, T042, T045 |
| CA5 | T010, T012, T058 | T030, T042, T045, T059 |
| CA6 | T010, T013, T019, T058 | T036, T038, T043, T050 |
| CA7 | T013, T018, T023 | T035, T038, T047, T050 |
| CA8 | T014 | T039, T042, T043 |
| CA9 | T014, T017 | T031, T033, T043 |
| CA10 | T015 | T008, T043, T046 |
| CA11 | T010, T012 | T030, T042, T045, T059 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T039, T042 | T014 |
| TM2 | T032, T034 | T016 |
| TM3 | T033 | T011, T014 |
| TM4 | T043 | T015 |
| TM5 | T006, T033, T043 | T011, T015 |
| TM6 | T031, T034, T043 | T014, T016 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `docs/design/system.md`, `docs/design/system.html` | T001 |
| `public/styles/tokens.css` | T002 |
| `migrations/0003_ventas_por_fecha.sql` | T006 |
| `src/shared/config/negocio.ts` | T030, T059 |
| `src/shared/schemas/catalog.ts` | T031 |
| `src/server/catalog/repository.ts` | T032, T033, T047 |
| `src/server/routes/catalog.tsx` | T034 |
| `src/server/pages/buscar.tsx` | T034 |
| `src/server/routes/home.tsx` | T043 |
| `src/server/pages/portada.tsx`, `parts/local.tsx`, `parts/busca-portada.tsx` | T040, T041, T042, T045, T047 |
| `parts/filtro-moto.tsx`, `parts/renglon.tsx` | T037, T039, T053 |
| `src/server/pages/layout.tsx` | T030, T038 |
| `src/server/app.ts` | T043 |
| `construccion.ts`, `construccion.css`, `construccion-page.test.ts` | T044 |
| `public/styles/portada.css`, `public/js/portada.js` | T045, T046, T047, T057 |
| `public/img/portada/` | T007 |
| Íconos y `scripts/icons.ts` | T035 |
| `scripts/og-images.ts` | T036 |
| `package.json`, `scripts/check-deps.mjs`, `test-node/deps.test.ts` | T003, T004 |
| `vite.config.ts` | T008 |
| `test-node/browser.ts`, `test-node/lighthouse.test.ts` | T021, T022, T023 |
| `test/`, `test-node/` | T003, T005, T010–T020, T022–T024, T052, T054, T056, T058, T059 |
| Regla de SQL (P10, /review R4) | T054, T055, T062, T063 |
| `docs/seo.md`, `docs/roadmap.md` | T050, T051, T061 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| WCAG 2.2 AA con teclado y contraste en movimiento | T022, T023 · verificación manual en T046 |
| Usable sin JavaScript | T012, T016 · verificación manual en T045 |
| Lighthouse SEO ≥ 90 y Accesibilidad 100 | T023, T047 |
| Peso ≤ 450 KB, JS ≤ 100 KB, CLS ≤ 0.1 | verificación manual en T046 (`evaluate.mjs` K5–K7) |
| Sin recursos de terceros | T012 |
| Solo `/` indexable y canónica única | T013, T014 |
| p95 < 500 ms con 2,000 productos | T024, T047 |
| Movimiento M-1 a M-6 con versión reducida y sin JS | T020 · verificación manual en T045 y T046 |
