---
spec: 003-catalogo-productos
plan: plan.md
status: approved   # aprobado por el usuario el 2026-12-15
---

# Tareas · 003 Catálogo de productos

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- `[P]` = paralelizable con las demás `[P]` de su grupo una vez cumplidas sus dependencias (no
  comparte archivos con otra tarea abierta).
- Lo generado por un comando cuenta como un archivo: `android/ (generado por npx cap add android)`.
- `[-]` = obsoleta (`— obsoleta: <motivo> (AAAA-MM-DD)`): no cuenta como abierta ni como hecha.
- Bajo una tarea: `  - nota: …`, `  - bloqueo: AAAA-MM-DD — <qué falta> — <skill a ejecutar>`.
- La comprobación a mano va en la tarea que construye la pieza:
  `hecho cuando: T010 pasa · verificación manual: <qué, dónde, contra qué>`.
- `evaluate.mjs` es `design-spec/scripts/evaluate.mjs` del plugin AI-DD, con los
  `design/criterios-*.json` de esta spec sobre la app servida con `pnpm dev`.

## Constitution Check
Revisión del desglose contra cada principio (el análisis completo está en [plan.md](plan.md)).

| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec, diseño y plan aprobados | manual: `aidd.py status` |
| P2 Test primero | ✅ | Toda tarea de implementación `depende:` de su tarea de test; las de test van en su fase, antes | manual: dependencias de esta lista |
| P3 Dependencias verificadas | ✅ | T003 instala solo lo del ADR 0006 y depende de su test (T002) | test: T002 |
| P4 Secretos | ✅ | Ninguna tarea maneja secretos | test: `pnpm security` en CI |
| P5 Arquitectura con ADR | ✅ | ADR 0005 y 0006 aceptados antes de T003 y T005 | manual: `/review` |
| P6 Producción con aprobación | ✅ | T095–T098 son de `/release` | manual: `/release` |
| P7 Rollback | ✅ | T091 documenta el rollback del plan en `docs/deployment.md` | manual: T091 |
| P8 Migraciones | ✅ | T007 (expand) depende de su test T006 | test: T006 |
| P9 Autorización | ✅ | Cada tarea que registra rutas las declara en `public-routes.ts` (T043, T044, T045, T047) | test: `test/routes-registry.test.ts` |
| P10 Entrada validada | ✅ | T032 (esquema) y T035 (SQL preparado) dependen de T012 y T019 | test: T012, T019; lint: reglas existentes |
| P11 Dinero | ✅ | T030 crea el único módulo de formato | test: T010 |
| P12 Existencias | ✅ | T007 sin columna de existencia y con disparadores | test: T006 |
| P13 Auditoría | ➖ | Solo lectura | — |
| P14 Logs | ✅ | T045 registra `catalog.unavailable` con `request_id` | test: T020 |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Fuentes e imágenes del propio sitio (T004, T033) | test: T015 |
| P18 Amenazas | ✅ | TM1–TM9 con tarea de test y de control (tabla de Cobertura) | test: ver Cobertura |
| P19 Contrato | ✅ | T032 crea `catalog.ts`; páginas y repositorio lo importan | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | T023 (Lighthouse) y `evaluate.mjs` en cada pantalla | test: T023 |
| P21 Sistema de diseño | ✅ | T001 incorpora los cambios al sistema antes de cualquier tarea de UI | lint: stylelint |
| P22 SEO técnico | ✅ | T036, T037 y T046 dependen de T017 y T018 | test: T017, T018, T023 |

## Preparación
- [ ] T001 Incorporar al sistema los cambios del acta 003 (migas, lámina de producto, sellos universal, agotado y disponible, encabezado de lista desde 900 px, retícula del catálogo) — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: las 7 filas de "Cambios a incorporar al sistema" de `design.md` están en `system.md` con su valor y `system.html` muestra cada componente; `pnpm lint` pasa
- [ ] T002 Escribir el test de las dependencias del ADR 0006 (satori 0.64.3, @resvg/resvg-wasm 2.6.2, lighthouse 13.7.0, chrome-launcher 1.2.3 en `devDependencies`, versión exacta) — `test-node/deps.test.ts` — hecho cuando: falla porque no están instaladas — cubre: TM9
- [ ] T003 Instalar las dependencias de desarrollo del ADR 0006 y añadirlas a la lista permitida — `package.json`, `pnpm-lock.yaml`, `scripts/check-deps.mjs` — hecho cuando: T002 pasa, `pnpm install` pasa con `strictDepBuilds` y `pnpm lint` (check-deps) pasa — cubre: TM9 — depende: T002
- [ ] T004 Copiar las fuentes latinas de `@fontsource` 5.3.0 (Next 400/700 y Mono 400/600, woff2 y woff) con `OFL.txt` y declarar sus `@font-face` — `public/fonts/`, `public/styles/tokens.css` — hecho cuando: `GET /fonts/<archivo>.woff2` responde 200 con `pnpm dev` y stylelint pasa
- [ ] T005 Configurar JSX de Hono en el Worker — `tsconfig.worker.json`, `eslint.config.js` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan con un `.tsx` de prueba en `src/server` (que se borra al terminar)
- [ ] T006 Escribir los tests del esquema del catálogo: 0001+0002 sobre base vacía y sobre la base con 0001; ninguna columna de existencia en `products`; `UPDATE`/`DELETE` en `inventory_movements` fallan; `price_cents` rechaza negativos — `test/migrations.test.ts`, `test/catalog-schema.test.ts` — hecho cuando: fallan porque no existe la migración 0002
- [ ] T007 Escribir la migración `0002_catalogo.sql` (tablas, índices y disparadores del plan → Contratos y datos) — `migrations/0002_catalogo.sql` — hecho cuando: T006 pasa — depende: T006
- [ ] T008 Ignorar las imágenes al compartir generadas — `.gitignore` — hecho cuando: `git check-ignore public/og/productos/x.png` lo confirma

## Tests (antes de implementar)
- [ ] T010 [P] Escribir los tests del formato de precio: 123450 → "$1,234.50", 18500 → "$185.00", 0, 1 centavo, 1,000,000.00; rechaza no enteros — `test/money.test.ts` — hecho cuando: falla porque no existe `money.ts` — cubre: CA7
- [ ] T011 [P] Escribir los tests de la clave de búsqueda: "BD-FT150", "bd ft150" y "bdft150" dan la misma clave; "Baleró" y "balero" también; espacios y guiones fuera — `test/normalize.test.ts` — hecho cuando: falla porque no existe `normalize.ts` — cubre: CA3
- [ ] T012 [P] Escribir los tests de `CatalogQuery`: texto recortado a 100, primer valor de un parámetro repetido, `pagina` por defecto 1, `pagina` 0, negativa o no numérica inválida, `anio` fuera de 1950–2100 inválido, parámetros ajenos ignorados — `test/catalog-query.test.ts` — hecho cuando: falla porque no existe el esquema — cubre: CA11, CA12 — TM7
- [ ] T013 [P] Escribir los tests del script de datos de prueba: ≥ 6 categorías, las 6 marcas del brief con modelos y años, ≥ 30 productos con agotados, universales, sin imagen propia y precios de cuatro cifras, todos `is_demo = 1`; se niega con `--env production` y con `--remote` sin `--env staging`; con la base llena no duplica; genera un PNG de 1200×630 por producto — `test-node/seed-catalog.test.ts` — hecho cuando: falla porque no existe el script — cubre: CA8, CA10 — TM6
- [ ] T014 [P] Escribir los tests del repositorio sobre D1 con los datos de prueba: orden disponibles → agotados, páginas de 24, filtro por moto con universales y años, búsqueda normalizada con nº de parte exacto primero, solo activos, ninguna fila con costo ni cantidad, `ENVIRONMENT=production` excluye `is_demo` — `test/catalog-repository.test.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: falla porque no existe el repositorio — cubre: CA1, CA2, CA3, CA10 — TM3, TM6
- [ ] T015 [P] Escribir los tests de las páginas: catálogo (renglón completo, agotados al final con "Agotado", "Universal", 24 por página), filtro por moto ("Para tu Italika FT150 2020", "Quitar filtro", "Aún no tenemos piezas registradas para esta moto" con WhatsApp), categoría y marca con su título, ficha completa con el texto de WhatsApp, imágenes con `alt`, `width` y `height` y dibujo de categoría por defecto, precios exactos, sin `<script>` necesario y ningún recurso de otro origen — `test/catalog-pages.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA1, CA2, CA4, CA5, CA6, CA7
- [ ] T016 [P] Escribir los tests de búsqueda: "bd ft150" encuentra BD-FT150 antes que KBDT-FT150, "balero" encuentra "Baleró", "Resultados para «bd ft150»", sin resultados "No encontramos «valero»" con "Elige tu moto" y WhatsApp, `q` vacío → 302 a `/catalogo` — `test/catalog-search.test.ts` — hecho cuando: falla porque `/buscar` no existe — cubre: CA3
- [ ] T017 [P] Escribir los tests de SEO de las páginas con `ENVIRONMENT=production` y `SITE_URL`: título y descripción únicos, canónica absoluta, un `h1`, `og:*` con imagen, JSON-LD `Product` + `Offer` (MXN, disponibilidad, marca, nº de parte), filtros, búsqueda y página > 1 con `noindex` y canónica a la base; fuera de producción `noindex` — `test/catalog-seo.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA8 — TM7
- [ ] T018 [P] Escribir los tests de `robots.txt` y `sitemap.xml`: en producción con `SITE_URL` permite lo público, bloquea privadas y `/buscar`, enlaza el sitemap; el sitemap lista con URL absoluta portada, catálogo, categorías, marcas y fichas activas (no inactivas); fuera de producción o sin `SITE_URL`, `Disallow: /` — `test/seo-files.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA9 — TM8
- [ ] T019 [P] Escribir los tests de abuso: `q` y filtros con `' OR 1=1 --`, `%`, `_`, `\`, `<img onerror>`, más de 100 caracteres y parámetros repetidos → página normal con el texto literal; producto con `</script><script>` en el nombre aparece literal en HTML, JSON-LD y Open Graph; ficha de inactivo, `pagina` fuera de rango o negativa, moto, categoría o marca inexistentes → 404 propia; ningún HTML contiene costo ni cantidad — `test/catalog-abuse.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA11, CA12 — TM1, TM2, TM3, TM4, TM7
- [ ] T020 [P] Escribir los tests de catálogo no disponible: con D1 que falla, catálogo, categoría, marca, ficha y búsqueda → 503 "No pudimos cargar el catálogo" con WhatsApp, `noindex`, sin detalles; una línea `catalog.unavailable` de nivel error con `request_id` y sin el texto buscado — `test/catalog-unavailable.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA13 — TM5
- [ ] T021 [P] Cambiar el test de 404: fuera de `/api` responde la página HTML propia (404, `noindex`, enlace al catálogo); `/api/no-existe` sigue con el JSON común — `test/errors.test.ts` — hecho cuando: falla porque `notFound` responde JSON — cubre: CA4, CA5, CA12
- [ ] T022 [P] Escribir el test de rendimiento: 2,000 productos activos; 40 peticiones a catálogo, filtro por moto, búsqueda y ficha; p95 < 500 ms por ruta — `test/catalog-performance.test.ts` — hecho cuando: falla porque las rutas no existen — TM4
- [ ] T023 [P] Escribir el test de Lighthouse: levanta `pnpm dev` en un puerto libre con los datos de prueba, abre el Chrome del sistema con puerto de depuración fijo y mide `/catalogo` y una ficha a 390 y 1440 px: SEO ≥ 90 y Accesibilidad 100, omitiendo `is-crawlable`; sin Chrome se salta con aviso, salvo en GitHub Actions, donde falla — `test-node/lighthouse.test.ts` — hecho cuando: falla porque las rutas no existen

## Implementación
- [ ] T030 Crear el formato de precio en centavos con enteros — `src/shared/domain/money.ts` — hecho cuando: T010 pasa — cubre: CA7 — depende: T010
- [ ] T031 Crear la clave de búsqueda normalizada — `src/shared/domain/normalize.ts` — hecho cuando: T011 pasa — cubre: CA3 — depende: T011
- [ ] T032 Crear los esquemas compartidos `CatalogQuery`, `ProductListItem`, `ProductDetail` y `MotoOption` — `src/shared/schemas/catalog.ts` — hecho cuando: T012 pasa — cubre: CA11, CA12 — TM7 — depende: T012
- [ ] T033 Extraer los dibujos de categorías y productos del candidato c3 como SVG (`role`, sin texto) — `public/img/categorias/`, `public/img/productos/` — hecho cuando: hay un dibujo por categoría de los datos de prueba y uno por cada imagen de producto, y cada uno se abre igual que en `design/candidatos/c3-catalogo.html` — cubre: CA6, CA10 — depende: T001
- [ ] T034 Escribir los datos de prueba fijos (categorías con título, 6 marcas con modelos y años, ≥ 30 productos con nº de parte, precio en centavos, compatibilidades, universales, sin imagen propia y movimientos que dejan agotados) — `scripts/seed/catalogo-demo.ts` — hecho cuando: el archivo cumple los conteos de T013 (comprobado por T035) — cubre: CA10 — depende: T033
- [ ] T035 Crear el script de carga: inserta en orden con claves normalizadas solo si la base está vacía, se niega con `--env production` o `--remote` sin `--env staging`, y dibuja el PNG al compartir de cada producto con satori y resvg según `system.md` → Tarjeta para compartir; `predev` lo llama tras las migraciones — `scripts/seed-catalog.ts`, `package.json` — hecho cuando: T013 pasa y `pnpm dev` arranca con el catálogo cargado · verificación manual: abrir un PNG generado contra `system.md` → Tarjeta para compartir (variante producto) — cubre: CA8, CA10 — TM6 — depende: T003, T004, T007, T008, T013, T031, T034
- [ ] T036 Ampliar `robots`: patrones indexables del catálogo y la ficha; no indexable con parámetros de consulta; canónica a la ruta base — `src/server/middleware/robots.ts` — hecho cuando: los casos de canónica y `noindex` de T017 pasan y `test/robots.test.ts` sigue en verde — cubre: CA8 — TM7 — depende: T017
- [ ] T037 Crear el repositorio del catálogo: consultas preparadas con columnas explícitas, `active = 1`, disponibilidad por `SUM(quantity)`, `LIKE … ESCAPE` sobre claves normalizadas, orden del plan, páginas de 24 con total, opciones de moto, lista para el sitemap y exclusión de `is_demo` en producción — `src/server/catalog/repository.ts` — hecho cuando: T014 pasa — cubre: CA1, CA2, CA3, CA10 — TM1, TM3, TM6 — depende: T007, T014, T031, T032, T034
- [ ] T038 Crear el layout de las páginas públicas (cabecera con título, descripción, canónica o `noindex`, Open Graph con imagen absoluta, JSON-LD serializado escapando `<`, fuentes y estilos) y las piezas `migas` y `sello` — `src/server/pages/layout.tsx`, `src/server/pages/parts/migas.tsx`, `src/server/pages/parts/sello.tsx` — hecho cuando: `pnpm typecheck` y `pnpm build` pasan con estos archivos (si la build no toma `jsxImportSource`, pragma por archivo, anotado) — cubre: CA8 — TM2 — depende: T001, T005, T036
- [ ] T039 Crear la hoja de estilos del catálogo desde `c3` con las observaciones 1–3 del acta (botón secundario en "Ver piezas", "Quitar filtro" y "Cambiar moto" en una línea a 390 px, encabezado visible desde 900 px, lámina más baja en la ficha a 390 px) — `public/styles/catalogo.css` — hecho cuando: stylelint pasa sin valores literales — cubre: CA1, CA5 — depende: T001
- [ ] T040 Crear la página 404 propia y responderla fuera de `/api` — `src/server/pages/no-encontrado.tsx`, `src/server/errors.ts` — hecho cuando: T021 pasa — cubre: CA4, CA5, CA12 — depende: T021, T038, T039
- [ ] T041 Crear las piezas de lista: `renglon` (lámina con `<img>` de `alt`, `width` y `height`, dibujo de categoría si falta, nº de parte, sello, precio con `formatMxn`, enlace con `aria-label`), `paginacion` y `filtro-moto` (`form` `GET` con `role="search"`, `fieldset`, Marca, Modelo agrupado por marca y Año) — `src/server/pages/parts/renglon.tsx`, `src/server/pages/parts/paginacion.tsx`, `src/server/pages/parts/filtro-moto.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA1, CA2, CA6, CA7 — depende: T030, T032, T038
- [ ] T042 Crear la página de catálogo (listado, filtro por moto con su encabezado y "Quitar filtro", moto sin piezas, categoría y marca con su título) — `src/server/pages/catalogo.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA1, CA2, CA4 — depende: T039, T041
- [ ] T043 Crear el módulo de rutas del catálogo con `/catalogo`, `/catalogo/:categoria` y `/catalogo/marca/:marca`, montarlo en la app y declararlas públicas — `src/server/routes/catalog.ts`, `src/server/app.ts`, `src/server/routes/public-routes.ts` — hecho cuando: los casos de catálogo, filtro, categoría y marca de T015, T017 y T019 pasan y `test/routes-registry.test.ts` sigue en verde · verificación manual: `evaluate.mjs` con `design/criterios-catalogo.json` pasa sobre `/catalogo?marca=italika&modelo=ft150&anio=2020` y la pantalla se compara con `design/candidatos/c3-catalogo.html` a 390 y 1440 px — cubre: CA1, CA2, CA4, CA6, CA7, CA12 — TM1, TM3, TM4, TM7 — depende: T015, T037, T040, T042
- [ ] T044 Crear la ficha de producto y su ruta, declarada pública (precio y disponibilidad, motos en las que entra con años o "Universal", descripción, WhatsApp con el mensaje de CA5, JSON-LD) — `src/server/pages/ficha.tsx`, `src/server/routes/catalog.ts`, `src/server/routes/public-routes.ts` — hecho cuando: los casos de ficha de T015, T017 y T019 pasan · verificación manual: `evaluate.mjs` con `design/criterios-ficha.json` pasa sobre una ficha y se compara con `design/candidatos/c3-ficha.html` a 390 y 1440 px — cubre: CA5, CA6, CA7, CA8, CA12 — TM2, TM3 — depende: T043
- [ ] T045 Crear la búsqueda y su ruta, declarada pública (resultados, sin resultados, `q` vacío → 302) — `src/server/pages/buscar.tsx`, `src/server/routes/catalog.ts`, `src/server/routes/public-routes.ts` — hecho cuando: T016 pasa y los casos de búsqueda de T019 pasan · verificación manual: `evaluate.mjs` con `design/criterios-resultados.json` y `design/criterios-sin-resultados.json` pasa sobre `/buscar?q=bd+ft150` y `/buscar?q=valero`, comparadas con `design/candidatos/c3-resultados.html` y `c3-sin-resultados.html` a 390 y 1440 px — cubre: CA3, CA11 — TM1, TM2 — depende: T016, T044
- [ ] T046 Crear la página de catálogo no disponible y responderla con 503 y el log `catalog.unavailable` cuando D1 falla — `src/server/pages/no-disponible.tsx`, `src/server/routes/catalog.ts` — hecho cuando: T020 pasa — cubre: CA13 — TM5 — depende: T020, T045
- [ ] T047 Crear `robots.txt` y `sitemap.xml`, registrarlos y declararlos — `src/server/routes/seo-files.ts`, `src/server/app.ts`, `src/server/routes/public-routes.ts` — hecho cuando: T018 pasa — cubre: CA9 — TM8 — depende: T018, T037, T043
- [ ] T048 Crear la mejora progresiva del filtro (acota modelos por marca y años por modelo; sin ella el formulario funciona igual) — `public/js/filtro-moto.js`, `src/server/pages/parts/filtro-moto.tsx` — hecho cuando: el script pesa < 2 KB, `test/catalog-pages.test.ts` sigue en verde y el filtro se usa con teclado con y sin JavaScript a 390 y 1440 px — cubre: CA2 — depende: T043
- [ ] T049 Pasar las pruebas de rendimiento y de Lighthouse, ajustando índices o estilos si hace falta — `migrations/0003_catalogo_indices.sql` (solo si hace falta), `public/styles/catalogo.css` — hecho cuando: T022 y T023 pasan — depende: T022, T023, T046, T047, T048

## Integración y documentación
- [ ] T050 Actualizar el inventario de rutas del catálogo, la ficha, `/buscar`, `robots.txt` y `sitemap.xml`, y marcar SE3.a y SE3.b como implementadas (pendientes de liberar) — `docs/seo.md` — hecho cuando: cada ruta del plan → Descubribilidad tiene su fila con la prueba que la cubre — cubre: CA8, CA9 — depende: T049
- [ ] T090 Actualizar `docs/architecture.md` si cambió la estructura: módulo Catálogo, páginas con JSX de Hono (ADR 0005), Dominio en uso, entidades del catálogo en uso, herramienta `seed-catalog`
- [ ] T091 Actualizar `docs/deployment.md` y `docs/observability.md` si cambiaron variables, entornos, pasos de deploy, logs, eventos de auditoría o métricas: carga de datos de prueba solo en staging, rollback del plan, log `catalog.unavailable`
- [ ] T092 Marcar spec como `implemented`

## Despliegue (lo ejecuta `/release`)
- [ ] T095 Desplegar a staging y verificar criterios de aceptación
  - Sin despliegue configurado (`deploy.strategy: none`); al configurarlo: migración 0002, Worker y `seed-catalog --env staging`; `GET /sitemap.xml` con URL absolutas.
- [ ] T096 Aprobación humana para producción
- [ ] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
- [ ] T098 Marcar spec como `released`

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T014, T015 | T037, T039, T041, T042, T043 |
| CA2 | T014, T015 | T037, T041, T042, T043, T048 |
| CA3 | T011, T014, T016 | T031, T037, T045 |
| CA4 | T015, T021 | T040, T042, T043 |
| CA5 | T015, T021 | T039, T040, T044 |
| CA6 | T015 | T033, T041, T043, T044 |
| CA7 | T010, T015 | T030, T041, T043, T044 |
| CA8 | T013, T017 | T035, T036, T038, T044, T050 |
| CA9 | T018 | T047, T050 |
| CA10 | T013, T014 | T033, T034, T035, T037 |
| CA11 | T012, T019 | T032, T045 |
| CA12 | T012, T019, T021 | T032, T040, T043, T044 |
| CA13 | T020 | T046 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T037, T043, T045 | T019 |
| TM2 | T038, T044, T045 | T019 |
| TM3 | T037, T043, T044 | T014, T019 |
| TM4 | T043 | T019, T022 |
| TM5 | T046 | T020 |
| TM6 | T035, T037 | T013, T014 |
| TM7 | T032, T036, T043 | T012, T017, T019 |
| TM8 | T047 | T018 |
| TM9 | T003 | T002 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `docs/design/system.md`, `system.html` | T001 |
| `migrations/0002_catalogo.sql` | T006, T007 |
| `src/shared/schemas/catalog.ts` | T032 |
| `src/shared/domain/normalize.ts` | T031 |
| `src/shared/domain/money.ts` | T030 |
| `src/server/catalog/repository.ts` | T037 |
| `src/server/pages/` | T038, T040, T041, T042, T044, T045, T046, T048 |
| `src/server/routes/catalog.ts` | T043, T044, T045, T046 |
| `src/server/routes/seo-files.ts` | T047 |
| `src/server/routes/public-routes.ts` | T043, T044, T045, T047 |
| `src/server/middleware/robots.ts` | T036 |
| `src/server/errors.ts` | T040 |
| `src/server/app.ts` | T043, T047 |
| `tsconfig.worker.json` | T005 |
| `public/styles/catalogo.css` | T039, T049 |
| `public/fonts/`, `public/styles/tokens.css` | T004 |
| `public/img/categorias/`, `public/img/productos/` | T033 |
| `public/js/filtro-moto.js` | T048 |
| `scripts/seed-catalog.ts`, `scripts/seed/catalogo-demo.ts` | T034, T035 |
| `package.json` | T003, T035 |
| `.gitignore` | T008 |
| `scripts/check-deps.mjs`, `test-node/deps.test.ts` | T002, T003 |
| `test/`, `test-node/` | T006, T010–T023 |
| `docs/seo.md` | T050 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| WCAG 2.2 AA con teclado en filtro y paginación | T023 (Accesibilidad 100) · verificación manual en T048 |
| Usable sin JavaScript | T015 |
| Lighthouse SEO ≥ 90 y Accesibilidad 100 | T023, T049 |
| p95 < 500 ms con 2,000 productos | T022, T049 |
| Sin recursos de terceros (P17) | T015 |
| Descubribilidad | T017, T018 |
