---
spec: 003-catalogo-productos
plan: plan.md
impl_base: d0bd5b8
status: approved   # aprobado por el usuario el 2026-12-15 (tras /analyze r1)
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
| P2 Test primero | ✅ | Toda tarea de implementación que añade comportamiento `depende:` de su tarea de test (corregido por /analyze M7) | manual: dependencias de esta lista |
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
| P20 Accesibilidad | ✅ | T023 (Lighthouse en todas las pantallas de la spec) y `evaluate.mjs` en cada pantalla | test: T023 |
| P21 Sistema de diseño | ✅ | T001 incorpora los cambios al sistema antes de cualquier tarea de UI; dibujos y tarjeta con colores de los tokens (T025) | lint: stylelint; test: T025 |
| P22 SEO técnico | ✅ | T036, T037 y T046 dependen de T017 y T018 | test: T017, T018, T023 |

## Preparación
- [x] T001 Incorporar al sistema los cambios del acta 003 (migas, lámina de producto, sellos universal, agotado y disponible, encabezado de lista desde 900 px, retícula del catálogo) — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: las 7 filas de "Cambios a incorporar al sistema" de `design.md` están en `system.md` con su valor y `system.html` muestra cada componente; `pnpm lint` pasa
- [x] T002 Escribir el test de las dependencias del ADR 0006 (satori 0.64.3, @resvg/resvg-wasm 2.6.2, lighthouse 13.7.0, chrome-launcher 1.2.3 en `devDependencies`, versión exacta) — `test-node/deps.test.ts` — hecho cuando: falla porque no están instaladas — cubre: TM9
  - nota: A16 — `check-deps` lee también el ADR 0006; T002 prueba que una versión distinta o una fila incompleta en su tabla hacen fallar `checkDeps`
- [x] T003 Instalar las dependencias de desarrollo del ADR 0006 y añadirlas a la lista permitida — `package.json`, `pnpm-lock.yaml`, `scripts/check-deps.mjs` (lee también la tabla del ADR 0006) — hecho cuando: T002 pasa, `pnpm install` pasa con `strictDepBuilds` y `pnpm lint` (check-deps) pasa — cubre: TM9 — depende: T002
  - nota: A16 — `adrRows` toma las secciones "Dependencias directas" (0004) y "Dependencias de desarrollo" (0006); `pnpm install` pasó con `strictDepBuilds` sin nuevos `allowBuilds`
- [x] T004 Copiar las fuentes latinas de `@fontsource` 5.3.0 (Next 400/700 y Mono 400/600, woff2 y woff) con `OFL.txt` y declarar sus `@font-face` — `public/fonts/`, `public/styles/tokens.css` — hecho cuando: `GET /fonts/<archivo>.woff2` responde 200 con `pnpm dev` y stylelint pasa
  - nota: fuentes copiadas del paquete de la prueba de concepto (@fontsource 5.3.0); `GET /fonts/*.woff2` → 200 `font/woff2` con `vite dev` (2026-12-15)
- [x] T005 Configurar JSX de Hono en el Worker — `tsconfig.worker.json`, `eslint.config.js` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan con un `.tsx` de prueba en `src/server` (que se borra al terminar)
  - nota: comprobado con un `.tsx` temporal: `pnpm typecheck`, ESLint y `pnpm build` pasan sin pragma; el build usa `jsxDEV` de `hono/jsx` (runtime de desarrollo de Hono, mismo escape). Archivo borrado
- [x] T006 Escribir los tests del esquema del catálogo: 0001+0002 sobre base vacía y sobre la base con 0001; ninguna columna de existencia en `products`; `UPDATE`/`DELETE` en `inventory_movements` fallan; una venta con cantidad positiva, una entrada negativa y un ajuste en 0 se rechazan; `price_cents` y `cost_cents` rechazan negativos y 12.5 — `test/migrations.test.ts`, `test/catalog-schema.test.ts` — hecho cuando: fallan porque no existe la migración 0002
- [x] T007 Escribir la migración `0002_catalogo.sql` (tablas, índices y disparadores del plan → Contratos y datos) — `migrations/0002_catalogo.sql` — hecho cuando: T006 pasa — depende: T006
  - nota: comprobado rompiendo el disparador de solo anexar y el `typeof` de `price_cents`: los casos de T006 fallan
  - nota: archivo extra justificado: `test/health.test.ts` reaplicaba todas las migraciones tras cada caso y chocaba con las tablas de la 0002; ahora solo reaplica la 0001. Sin cambios en sus aserciones
- [x] T008 Ignorar las imágenes al compartir generadas — `.gitignore` — hecho cuando: `git check-ignore public/og/catalogo.png public/og/productos/x.png` lo confirma

## Tests (antes de implementar)
- [x] T010 [P] Escribir los tests del formato de precio: 123450 → "$1,234.50", 18500 → "$185.00", 0, 1 centavo, 1,000,000.00; rechaza no enteros — `test/money.test.ts` — hecho cuando: falla porque no existe `money.ts` — cubre: CA7
- [x] T011 [P] Escribir los tests de la clave de búsqueda: "BD-FT150", "bd ft150" y "bdft150" dan la misma clave; "Baleró" y "balero" también; espacios y guiones fuera — `test/normalize.test.ts` — hecho cuando: falla porque no existe `normalize.ts` — cubre: CA3
- [x] T012 [P] Escribir los tests de `CatalogQuery`: texto recortado a 100, primer valor de un parámetro repetido, `pagina` por defecto 1, `pagina` 0, negativa o no numérica inválida, `anio` fuera de 1950–2100 inválido, parámetros ajenos ignorados; `CatalogSlug` acepta `italika`, `ft150` y `balatas-delanteras-ft150` y rechaza `'`, `%`, `_`, `<`, `..`, mayúsculas y más de 80 caracteres — `test/catalog-query.test.ts` — hecho cuando: falla porque no existe el esquema — cubre: CA11, CA12 — TM1, TM7
  - nota: A17 — `origen` solo acepta `portada`; `//evil.com`, `https://evil.com` y otros valores se ignoran (casos en este test)
- [x] T013 [P] Escribir los tests del script de datos de prueba: ≥ 6 categorías, las 6 marcas del brief con modelos y años, ≥ 30 productos con agotados, universales, sin imagen propia y precios de cuatro cifras, todos `is_demo = 1`; se niega con `--env production` y con `--remote` sin `--env staging`; con la base llena no duplica — `test-node/seed-catalog.test.ts` — hecho cuando: falla porque no existe el script — cubre: CA10 — TM6
  - nota: el script se prueba con `node:sqlite` en memoria (migraciones 0001 y 0002 + SQL de carga dos veces) y con `checkTarget`; además, cada imagen propia y cada dibujo de categoría existen
- [x] T014 [P] Escribir los tests del repositorio sobre D1 con los datos de prueba: orden disponibles → agotados, páginas de 24, filtro por moto con universales y años, búsqueda normalizada con nº de parte exacto primero, solo activos, ninguna fila con costo ni cantidad, `ENVIRONMENT=production` excluye `is_demo` — `test/catalog-repository.test.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: falla porque no existe el repositorio — cubre: CA1, CA2, CA3, CA10 — TM3, TM6
  - nota: el fixture añade un producto inactivo, uno con marcado en el nombre y uno real (`is_demo = 0`), y los ayudantes de HTML que usan las pruebas de páginas
- [x] T015 [P] Escribir los tests de las páginas: catálogo (renglón completo, agotados al final con "Agotado", "Universal", 24 por página), filtro por moto ("Para tu Italika FT150 2020", "Quitar filtro", "Aún no tenemos piezas registradas para esta moto" con WhatsApp), categoría y marca con su título, marca o modelo inexistentes → 404 y combinación incoherente → "Aún no tenemos piezas…", filtro en dos pasos sin JavaScript (solo marca → solo sus modelos; marca y modelo → solo sus años), ficha completa, enlaces de WhatsApp con `href` exacto `https://wa.me/<número de negocio.ts>?text=<mensaje codificado>`, rótulo "Datos de prueba" con `is_demo` fuera de producción, imágenes con `alt`, `width` y `height` y dibujo de categoría por defecto, precios exactos, sin `<script>` necesario y ningún recurso cargado (`img`, `script`, hojas, íconos, fuentes) de otro origen — `test/catalog-pages.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA1, CA2, CA4, CA5, CA6, CA7
  - nota: A13 — pasos intermedios (`?marca=x` y `?marca=x&modelo=y`) con el listado completo; la hoja muestra solo los modelos de la marca o los años del modelo. Número de WhatsApp de prueba fijado en las pruebas: 525500000000
- [x] T016 [P] Escribir los tests de búsqueda: "bd ft150" encuentra BD-FT150 antes que KBDT-FT150, "balero" encuentra "Baleró", "Resultados para «bd ft150»", sin resultados "No encontramos «valero»" con "Elige tu moto" y WhatsApp (`href` exacto), `q` vacío o solo con espacios → 302 a `/catalogo`, y a `/?busqueda=vacia#buscar` con `origen=portada` — `test/catalog-search.test.ts` — hecho cuando: falla porque `/buscar` no existe — cubre: CA3
  - nota: A17 — `origen` ajeno (`https://evil.com`, `//evil.com`, `/\evil.com`, `javascript:`) siempre lleva a `/catalogo`
- [x] T017 [P] Escribir los tests de SEO de las páginas con `ENVIRONMENT=production` y `SITE_URL`: título y descripción únicos, canónica absoluta, un `h1`, `og:*` con imagen, JSON-LD `Product` + `Offer` (MXN, disponibilidad, marca, nº de parte), catálogo, categorías, marcas y búsqueda con `og:image` absoluto a `/og/catalogo.png`; filtros, página > 1 y `/buscar` con `noindex` y canónica a la base (`/buscar` → `/catalogo`); fuera de producción `noindex` — `test/catalog-seo.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA8 — TM7
  - nota: A13 — `?marca=x` y `?marca=x&modelo=y` con `noindex` y canónica a `/catalogo`; los productos se marcan reales para probar producción
- [x] T018 [P] Escribir los tests de `robots.txt` y `sitemap.xml`: en producción con `SITE_URL` permite lo público, bloquea privadas y `/buscar`, enlaza el sitemap; el sitemap lista con URL absoluta portada, catálogo, categorías, marcas y fichas activas (no inactivas); fuera de producción o sin `SITE_URL`, `Disallow: /` — `test/seo-files.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA9 — TM8
- [x] T019 [P] Escribir los tests de abuso: `q` y filtros con `' OR 1=1 --`, `%`, `_`, `\`, `<img onerror>`, más de 100 caracteres y parámetros repetidos → página normal con el texto literal; producto con `</script><script>` en el nombre aparece literal en HTML, JSON-LD y Open Graph; ficha de inactivo, `pagina` fuera de rango o negativa, moto, categoría o marca inexistentes y `:categoria`, `:marca` o `:slug` con `'`, `%`, `_`, `<`, `..` o más de 80 caracteres → 404 propia, nunca 500; ningún HTML contiene costo ni cantidad — `test/catalog-abuse.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA11, CA12 — TM1, TM2, TM3, TM4, TM7
- [x] T020 [P] Escribir los tests de catálogo no disponible: con D1 que falla, catálogo, categoría, marca, ficha y búsqueda → 503 "No pudimos cargar el catálogo" con WhatsApp, `noindex`, sin detalles; una línea `catalog.unavailable` de nivel error con `request_id` y sin el texto buscado; `/sitemap.xml` responde 503 en texto plano — `test/catalog-unavailable.test.ts` — hecho cuando: falla porque las rutas no existen — cubre: CA13 — TM5
- [x] T021 [P] Cambiar el test de 404: fuera de `/api` responde la página HTML propia (404, `noindex`, enlace al catálogo) en `/no-existe` y en `/img/no-existe.svg`; `/api/no-existe` sigue con el JSON común — `test/errors.test.ts` — hecho cuando: falla porque `notFound` responde JSON — cubre: CA4, CA5, CA12
- [x] T022 [P] Escribir el test de rendimiento: 2,000 productos activos; 40 peticiones a catálogo, filtro por moto, búsqueda y ficha; p95 < 500 ms por ruta — `test/catalog-performance.test.ts` — hecho cuando: falla porque las rutas no existen — TM4
- [x] T023 [P] Escribir el test de Lighthouse: levanta `pnpm dev` en un puerto libre con los datos de prueba, abre el Chrome del sistema con puerto de depuración fijo y mide a 390 y 1440 px: SEO ≥ 90 en `/catalogo` y una ficha (omitiendo `is-crawlable`); Accesibilidad 100 en catálogo, filtro por moto, moto sin piezas, una categoría, una ficha, resultados, sin resultados, la 404 y la 503 (D1 detenida); sin Chrome se salta con aviso, salvo en GitHub Actions, donde falla — `test-node/lighthouse.test.ts` — hecho cuando: falla porque las rutas no existen
  - nota: la 404 y la 503 se miden desde una copia de su HTML servida con estado 200 (Lighthouse no mide documentos con estado de error); la 503 se arma con la app y una base que falla. Falla hoy porque `/catalogo` no existe

- [x] T024 [P] Escribir el test de las imágenes al compartir: el script dibuja `public/og/catalogo.png` y un PNG por producto activo de los datos de prueba, 1200×630 y ≤ 300 kB cada uno — `test-node/og-images.test.ts` — hecho cuando: falla porque no existe el script — cubre: CA8
  - nota: A11 — el script recibe `withDemo` y lee `scripts/seed/catalogo-demo.ts`, sin D1. A12 — sin datos de prueba solo deja `catalogo.png` y borra `productos/`
- [x] T025 [P] Escribir el test de colores de los recursos dibujados: todo color de `public/img/**/*.svg` y de la tarjeta al compartir es un valor de `public/styles/tokens.css` — `test-node/design-assets.test.ts` — hecho cuando: falla porque no existen los dibujos ni la tarjeta — cubre: CA6, CA8
## Implementación
- [x] T030 Crear el formato de precio en centavos con enteros — `src/shared/domain/money.ts` — hecho cuando: T010 pasa — cubre: CA7 — depende: T010
  - nota: añade `priceValue(cents)` (`"185.00"`) para el `price` de schema.org, con la misma aritmética entera
- [x] T031 Crear la clave de búsqueda normalizada — `src/shared/domain/normalize.ts` — hecho cuando: T011 pasa — cubre: CA3 — depende: T011
- [x] T032 Crear los esquemas compartidos `CatalogQuery`, `CatalogSlug`, `ProductListItem`, `ProductDetail` y `MotoOption` — `src/shared/schemas/catalog.ts` — hecho cuando: T012 pasa — cubre: CA11, CA12 — TM1, TM7 — depende: T012
  - nota: A17 — `origen` es el literal `portada`; cualquier otro valor queda sin definir. Comprobado rompiendo el patrón de `CatalogSlug` y el literal de `origen`: fallan 16 casos de T012. Corregido en T041: los campos vacíos del filtro (`modelo=`, `anio=`) cuentan como no elegidos (caso añadido a T012). Añade `Compat` (compatibilidad con años), usado por `ProductListItem`
- [x] T033 Extraer los dibujos de categorías y productos del candidato c3 como SVG (`role`, sin texto) — `public/img/categorias/`, `public/img/productos/` — hecho cuando: hay un dibujo por categoría de los datos de prueba y uno por cada imagen de producto, y cada uno se abre igual que en `design/candidatos/c3-catalogo.html`, y la parte de SVG de T025 pasa — cubre: CA6, CA10 — depende: T001, T025
  - nota: 10 dibujos de producto y 8 de categoría extraídos del HTML de c3; `currentColor` y las clases `relleno`/`acento` se sustituyen por los colores literales de `tokens.css` (texto, regla y primario), porque un SVG cargado con `<img>` no hereda CSS
- [x] T034 Escribir los datos de prueba fijos (categorías con título, 6 marcas con modelos y años, ≥ 30 productos con nº de parte, precio en centavos, compatibilidades, universales, sin imagen propia y movimientos que dejan agotados) — `scripts/seed/catalogo-demo.ts` — hecho cuando: el archivo cumple los conteos de T013 (comprobado por T035) — cubre: CA10 — depende: T013, T033
  - nota: 34 productos inventados, 8 categorías y 6 marcas; identificadores UUID v7 fijos para que la carga sea repetible
- [x] T035 Crear el script de carga: inserta en orden con claves normalizadas solo si la base está vacía y se niega con `--env production` o `--remote` sin `--env staging`; `predev` lo llama tras las migraciones — `scripts/seed-catalog.ts`, `package.json` — hecho cuando: T013 pasa y `pnpm dev` arranca con el catálogo cargado — cubre: CA10 — TM6 — depende: T007, T013, T031, T034
  - nota: comprobado rompiendo la negativa a producción: falla el caso de T013. Extra justificado: `tsconfig.node.json` (`allowImportingTsExtensions`, para que Node ejecute el script con imports `.ts`); `wrangler/bin` no está en los `exports` del paquete y se resuelve desde su `package.json`. `pnpm run predev` carga 34 productos y una segunda corrida no duplica
- [x] T036 Ampliar `robots`: patrones indexables del catálogo y la ficha; no indexable con parámetros de consulta; canónica a la ruta base — `src/server/middleware/robots.ts` — hecho cuando: los casos de canónica y `noindex` de T017 pasan y `test/robots.test.ts` sigue en verde — cubre: CA8 — TM7 — depende: T017
  - nota: añade `canonicalFor(env, ruta base)` para las páginas; con query string la respuesta es `noindex`
- [x] T037 Crear el repositorio del catálogo: consultas preparadas con columnas explícitas, `active = 1`, disponibilidad por `SUM(quantity)`, `LIKE … ESCAPE` sobre claves normalizadas, orden del plan, páginas de 24 con total, opciones de moto, lista para el sitemap y exclusión de `is_demo` en producción — `src/server/catalog/repository.ts` — hecho cuando: T014 pasa — cubre: CA1, CA2, CA3, CA10 — TM1, TM3, TM6 — depende: T007, T014, T031, T032, T034
  - nota: comprobado rompiendo el escape de `LIKE` (falla 1 caso) y el filtro `active`/`is_demo` (fallan 5). Además: `countForMoto`, `listCategories`, `motoOptions` y `sitemapEntries`
- [x] T038 Crear el layout de las páginas públicas (cabecera con título, descripción, canónica o `noindex`, Open Graph con imagen absoluta, JSON-LD serializado escapando `<`, fuentes y estilos) y las piezas `migas` y `sello` — `src/server/pages/layout.tsx`, `src/server/pages/parts/migas.tsx`, `src/server/pages/parts/sello.tsx` — hecho cuando: `pnpm typecheck` y `pnpm build` pasan con estos archivos (si la build no toma `jsxImportSource`, pragma por archivo, anotado) — cubre: CA8 — TM2 — depende: T001, T005, T017, T036
- [x] T039 Crear la hoja de estilos del catálogo desde `c3` con las observaciones 1–3 del acta (botón secundario en "Ver piezas", "Quitar filtro" y "Cambiar moto" en una línea a 390 px, encabezado visible desde 900 px, lámina más baja en la ficha a 390 px) — `public/styles/catalogo.css` — hecho cuando: stylelint pasa sin valores literales — cubre: CA1, CA5 — depende: T001
  - nota: las medidas propias de los componentes (lámina 80/88 px, hoja de 320 px, tamaños del renglón y del precio) se nombran una vez como propiedades al inicio de la hoja, con su origen en `system.md`. Observaciones 1–3 aplicadas: "Ver piezas" con `btn-secondary`; "Quitar filtro" y "Cambiar moto" en una línea a 390 px; encabezado de lista desde 900 px; lámina de 160 px en la ficha a 390 px y sin hueco tras el dentado. Las láminas usan `<img>` (no SVG en línea). En la revisión visual: la hoja "Tu moto" lateral queda en 2 columnas (Marca y Modelo, Año debajo), y el enlace "Ir al contenido" alcanza `--touch-min`
- [x] T040 Crear la página 404 propia y responderla fuera de `/api`, también cuando los estáticos no encuentran el archivo — `src/server/pages/no-encontrado.tsx`, `src/server/errors.ts`, `src/server/assets.ts` — hecho cuando: T021 pasa — cubre: CA4, CA5, CA12 — depende: T021, T038, T039
  - nota: `notFound` decide por ruta: JSON bajo `/api`, la página HTML fuera; `assets.ts` usa el mismo manejador. La meta `noindex` se escribe como texto fijo (el JSX de Hono cerraría la etiqueta con `/>`, como en la portada)
- [x] T041 Crear las piezas de lista: `renglon` (lámina con `<img>` de `alt`, `width` y `height`, dibujo de categoría si falta, nº de parte, sello, precio con `formatMxn`, enlace con `aria-label`), `paginacion` y `filtro-moto` (`form` `GET` con `role="search"`, `fieldset`, Marca, Modelo y Año en dos pasos sin JavaScript: con solo la marca muestra sus modelos; con marca y modelo, sus años) — `src/server/pages/parts/renglon.tsx`, `src/server/pages/parts/paginacion.tsx`, `src/server/pages/parts/filtro-moto.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA1, CA2, CA6, CA7 — depende: T015, T030, T032, T038
  - nota: A13 — con solo la marca, el formulario ofrece sus modelos; con marca y modelo, sus años; el listado es el completo, con `noindex` y canónica a `/catalogo`. Extra: `parts/indice.tsx` (índice "Por tipo de pieza", usado por catálogo y sin resultados). Las imágenes llevan `data-origen="dibujada"` (puerta G-imagenes)
- [x] T042 Crear la página de catálogo (listado, filtro por moto con su encabezado y "Quitar filtro", moto sin piezas, categoría y marca con su título) — `src/server/pages/catalogo.tsx` — hecho cuando: `pnpm typecheck` pasa — cubre: CA1, CA2, CA4 — depende: T015, T039, T041, T052
  - nota: una página para catálogo, filtro, categoría y marca; "Aún no tenemos piezas…" cuando la moto no tiene piezas registradas o la combinación es incoherente (modelo de otra marca, año fuera de rango)
- [x] T043 Crear el módulo de rutas del catálogo con `/catalogo`, `/catalogo/:categoria` y `/catalogo/marca/:marca` (parámetros validados con `CatalogQuery` y `CatalogSlug`), montarlo en la app y declararlas públicas — `src/server/routes/catalog.ts`, `src/server/app.ts`, `src/server/routes/public-routes.ts` — hecho cuando: los casos de catálogo, filtro, categoría y marca de T015, T017 y T019 pasan y `test/routes-registry.test.ts` sigue en verde · verificación manual: `evaluate.mjs` con `design/criterios-catalogo.json` pasa sobre `/catalogo?marca=italika&modelo=ft150&anio=2020` y la pantalla se compara con `design/candidatos/c3-catalogo.html` a 390 y 1440 px — cubre: CA1, CA2, CA4, CA6, CA7, CA12 — TM1, TM3, TM4, TM7 — depende: T015, T037, T040, T042
  - nota: implementada y con T015, T017, T019 y `routes-registry` en verde; la ruta va en `catalog.tsx` (lleva JSX). `evaluate.mjs` con `criterios-catalogo.json` sobre `/catalogo?marca=italika&modelo=ft150&anio=2020`: PASA (puertas 11/11, KPIs 9/9). Para que los textos de los criterios coincidan, los datos de prueba usan "Aceite 4T 20W-50, 1 L" y el kit de arrastre a $1,290.00, como el candidato. Falta la confirmación del usuario de la comparación con c3 a 390 y 1440 px
  - nota: verificación manual OK 2026-12-16 (usuario)
- [x] T044 Crear la ficha de producto y su ruta, declarada pública (precio y disponibilidad, motos en las que entra con años o "Universal", descripción, WhatsApp con el mensaje de CA5, JSON-LD) — `src/server/pages/ficha.tsx`, `src/server/routes/catalog.ts`, `src/server/routes/public-routes.ts` — hecho cuando: los casos de ficha de T015, T017 y T019 pasan · verificación manual: `evaluate.mjs` con `design/criterios-ficha.json` pasa sobre una ficha y se compara con `design/candidatos/c3-ficha.html` a 390 y 1440 px — cubre: CA5, CA6, CA7, CA8, CA12 — TM2, TM3 — depende: T043
  - nota: implementada con T015, T017 y T019 en verde; `evaluate.mjs` con `criterios-ficha.json`: PASA (11/11, 8/8). La imagen al compartir de una ficha apunta a `/og/productos/<slug>.png`, que hoy solo existe para los datos de prueba (anotado en `docs/seo.md` → Pendientes operativos, para el panel). Falta la confirmación del usuario de la comparación con c3
  - nota: verificación manual OK 2026-12-16 (usuario)
- [x] T045 Crear la búsqueda y su ruta, declarada pública (resultados, sin resultados, `q` vacío o solo con espacios → 302 a `/catalogo` o, con `origen=portada`, a `/?busqueda=vacia#buscar`) — `src/server/pages/buscar.tsx`, `src/server/routes/catalog.ts`, `src/server/routes/public-routes.ts` — hecho cuando: T016 pasa y los casos de búsqueda de T019 pasan · verificación manual: `evaluate.mjs` con `design/criterios-resultados.json` y `design/criterios-sin-resultados.json` pasa sobre `/buscar?q=bd+ft150` y `/buscar?q=valero`, comparadas con `design/candidatos/c3-resultados.html` y `c3-sin-resultados.html` a 390 y 1440 px — cubre: CA3, CA11 — TM1, TM2 — depende: T016, T044
  - nota: implementada con T016 y T019 en verde. D1 limita un patrón de `LIKE` a 50 bytes ("pattern too complex"): el repositorio recorta el texto escapado antes de armar el patrón (comprobado de nuevo rompiendo el escape: fallan 4 casos). `evaluate.mjs` con `criterios-resultados.json` y `criterios-sin-resultados.json`: PASAN (11/11, 8/8). Falta la confirmación del usuario de la comparación con c3
  - nota: verificación manual OK 2026-12-16 (usuario)
- [x] T046 Crear la página de catálogo no disponible y responderla con 503 y el log `catalog.unavailable` cuando D1 falla (`/sitemap.xml`: 503 en texto plano, al crearse en T047) — `src/server/pages/no-disponible.tsx`, `src/server/routes/catalog.ts` — hecho cuando: T020 pasa — cubre: CA13 — TM5 — depende: T020, T045
  - nota: A15 — el 503 en texto plano de `/sitemap.xml` está en T047. Las rutas del catálogo pasan por un envoltorio que registra `catalog.unavailable` con la ruta registrada y `error_name`; comprobado quitándolo: fallan los casos de T020
- [x] T047 Crear `robots.txt` y `sitemap.xml`, registrarlos y declararlos — `src/server/routes/seo-files.ts`, `src/server/app.ts`, `src/server/routes/public-routes.ts` — hecho cuando: T018 pasa — cubre: CA9 — TM8 — depende: T018, T037, T043
  - nota: A15 — `/sitemap.xml` responde 503 en texto plano y registra `catalog.unavailable` si D1 falla (T020 pasa). Comprobado rompiendo la condición de producción de `robots.txt`: fallan 2 casos de T018
- [x] T048 Crear la mejora progresiva del filtro (acota modelos y años al instante, sin recargar; sin ella el formulario funciona en dos pasos) — `public/js/filtro-moto.js`, `src/server/pages/parts/filtro-moto.tsx` — hecho cuando: el script pesa < 2 KB, `test/catalog-pages.test.ts` sigue en verde y el filtro se usa con teclado con y sin JavaScript a 390 y 1440 px — cubre: CA2 — depende: T043
  - nota: implementada: `filtro-moto.js` pesa 1.1 KB, lee las motos de `data-motos` del formulario (sin scripts en línea, CSP `script-src 'self'`) y `test/catalog-pages.test.ts` sigue en verde. Falta la comprobación del usuario: usar el filtro con teclado, con y sin JavaScript, a 390 y 1440 px
  - nota: verificación manual OK 2026-12-16 (usuario)
- [x] T049 Pasar las pruebas de rendimiento y de Lighthouse, ajustando índices o estilos si hace falta — `migrations/0003_catalogo_indices.sql` (solo si hace falta), `public/styles/catalogo.css` — hecho cuando: T022 y T023 pasan — depende: T022, T023, T046, T047, T048
  - nota: sin migración nueva: T022 pasa con los índices de 0002. T023 pasa (18/18: Accesibilidad 100 en las 9 pantallas a 390 y 1440 px, SEO ≥ 90). Extra justificado: `vitest.node.config.ts` corre en grupos propios, uno tras otro, las dos pruebas que levantan `pnpm dev` (`dev-server` y `lighthouse`): en paralelo se pisaban la D1 local y `public/og` y `dev-server` vencía su plazo

- [x] T051 Crear el script de imágenes al compartir: dibuja con satori y resvg la general del catálogo y la de cada producto de los datos de prueba según `system.md` → Tarjeta para compartir (variante producto), con colores leídos de `tokens.css` y las fuentes de `public/fonts`; `predev` y `prebuild` lo llaman — `scripts/og-images.ts`, `package.json` — hecho cuando: T024 y T025 pasan y `pnpm build` deja los PNG en `dist` · verificación manual: abrir `catalogo.png` y un PNG de producto contra `system.md` → Tarjeta para compartir — cubre: CA8 — depende: T003, T004, T008, T024, T025, T034
  - nota: A11 — lee `scripts/seed/catalogo-demo.ts`, sin D1. A12 — `prebuild` sin `--demo` (y sin `CLOUDFLARE_ENV=staging`) solo deja `catalogo.png`: `pnpm build` lo confirma en `dist/client/og`. satori dibuja bordes con máscaras en blanco y negro que no son colores de la imagen: T025 ya no cuenta el contenido de `<mask>`; comprobado con un color ajeno, que falla. La tarjeta no lleva sombra (satori la dibuja con un rectángulo blanco). Falta la confirmación del usuario de `public/og/catalogo.png` y un PNG de producto contra `system.md`
  - nota: verificación manual OK 2026-12-16 (usuario)
- [x] T052 Crear el módulo de datos del negocio con el número de WhatsApp de prueba (rotulado) y `whatsappUrl(mensaje)` — `src/shared/config/negocio.ts` — hecho cuando: `pnpm typecheck` pasa y `whatsappUrl('Hola, me interesa Balatas delanteras (BD-FT150)')` devuelve el `href` que esperan T015, T016 y T020 — cubre: CA2, CA3, CA5, CA13 — depende: T015
  - nota: A18 — el `href` coincide con el de T015, T016 y T020 (`https://wa.me/525500000000?text=…`), comprobado con `node`; el número se rotula DE PRUEBA en el módulo
## Correcciones de /review r1
Tests primero (P2): cada corrección de comportamiento depende de su tarea de test, que falla hoy.

- [x] T053 Añadir a la prueba de páginas que el nombre accesible del enlace "Ver pieza →" de cada renglón contiene su texto visible ("Ver pieza") y el nombre del producto — `test/catalog-pages.test.ts` — hecho cuando: el caso falla hoy (el `aria-label` es "Ver <nombre>") por esa aserción — cubre: CA1
  - nota: añadida por /review: R1
  - nota: fallaba por `aria-label="Ver <nombre>"`; pasa con T054
- [x] T054 Corregir el enlace "Ver pieza →" para que su nombre accesible empiece con el texto visible (`aria-label="Ver pieza: <nombre>"`, flecha con `aria-hidden`) y corregir la misma indicación del acta — `src/server/pages/parts/renglon.tsx`, `docs/specs/003-catalogo-productos/design.md` — hecho cuando: T053 pasa y Lighthouse (T023) sigue en Accesibilidad 100 · verificación manual: con lector de pantalla, el enlace se anuncia "Ver pieza: <nombre>" — cubre: CA1 — depende: T053
  - nota: añadida por /review: R1
  - nota: implementada: T053 y Lighthouse (Accesibilidad 100) en verde. Verificación manual OK 2026-12-21 (usuario)
- [x] T055 Registrar en el sistema de diseño las medidas propias del catálogo que hoy declara `catalogo.css` (barra y lema, renglón, importe, precio, botón grande, interlineados, lámina, filtro, dibujo, filetes, foco, dentado y los literales de subrayado, `letter-spacing`, gradiente del dentado, `opacity` y desplazamiento), cada una como token con su uso y una fila en Decisiones (fuente `/review R2`) — `docs/design/system.md`, `docs/design/system.html`, `public/styles/tokens.css` — hecho cuando: cada propiedad personalizada del `:root` de `catalogo.css` y cada literal de R2 tiene su token en `tokens.css` y su fila en `system.md`, y `test-node/tokens.test.ts` y `test-node/contrast.test.ts` pasan — cubre: CA1, CA5, CA6
  - nota: añadida por /review: R2
  - nota: 31 tokens en `tokens.css`, `system.md` ("Medidas de los componentes del catálogo") y `system.html`; los interlineados existentes también quedan nombrados en `system.md`. Extra justificado: `test-node/tokens.test.ts` comprueba además que todo token de `tokens.css` está en `system.md`; comprobado añadiendo un token ajeno, que falla. `--pulsar` es 0px con movimiento reducido (cubre R21)
- [x] T056 Añadir al lint de estilos una regla que falle si una hoja distinta de `tokens.css` declara propiedades personalizadas, con su fixture y su caso en la prueba de reglas — `.stylelintrc.json`, `test-node/fixtures/lint/custom-property.css`, `test-node/lint-rules.test.ts` — hecho cuando: el caso nuevo de `lint-rules.test.ts` pasa (el fixture falla con la regla) y `pnpm lint` falla hoy sobre `public/styles/catalogo.css` por esa regla — cubre: CA1, CA5, CA6 — depende: T055
  - nota: añadida por /review: R2
  - nota: regla `property-disallowed-list` para `--*`, salvo en `tokens.css`; el caso nuevo falla sin la regla, y `pnpm lint` marcaba 22 errores en `catalogo.css` antes de T057
- [x] T057 Dejar `catalogo.css` sin bloque `:root` propio ni literales, usando los tokens de T055, y poner "Elige tu moto" de sin resultados (`.vacio .moto`) en dos columnas entre 900 y 1199 px, con Año en su renglón — `public/styles/catalogo.css` — hecho cuando: `pnpm lint` pasa con la regla de T056, `evaluate.mjs` pasa con los cuatro `design/criterios-*.json` sobre la build servida en local y la captura de sin resultados a 900 px muestra completos los textos de Marca y Modelo · verificación manual: catálogo, ficha, resultados y sin resultados a 390, 900 y 1440 px contra `design/candidatos/c3-*.html` — cubre: CA1, CA2, CA3, CA5, CA6 — depende: T055, T056
  - nota: añadida por /review: R2, R11
  - nota: implementada: lint en verde y `evaluate.mjs` PASA en catálogo (11/11, 9/9), ficha, resultados y sin resultados (11/11, 8/8). El texto de ayuda de Modelo se cortaba a 390 y 900 px: ahora es "—" sin marca y "Elige" con marca, como Año (extra justificado: `src/server/pages/parts/filtro-moto.tsx` y `public/js/filtro-moto.js`). Deuda: en la hoja lateral a 1440 px se corta un modelo largo ya elegido ("Pulsar NS200"). Verificación manual OK 2026-12-21 (usuario)
- [x] T058 Añadir a las pruebas del filtro por moto: (a) `?marca=bajaj&modelo=pulsar-ns200&anio=2020&pagina=99`, y una moto de modelo o año incoherente con `pagina=2`, responden la 404 propia; (b) una moto sin piezas específicas muestra "Aún no tenemos piezas registradas para esta moto", WhatsApp y debajo los universales visibles (renglones con "Universal"); (c) `?marca=honda&modelo=ft150&anio=2020` (modelo de otra marca) se muestra como el paso de la marca: sin `h1` "Para tu Honda FT150", con los modelos de Honda y modelo y año sin elegir; corregir el caso de `catalog-pages.test.ts` que daba por bueno el estado incoherente — `test/catalog-pages.test.ts`, `test/catalog-abuse.test.ts` — hecho cuando: los tres casos fallan hoy por sus aserciones — cubre: CA2, CA12 — TM7
  - nota: añadida por /review: R3, R5, R6
  - nota: los cinco casos nuevos fallaban por sus aserciones; `catalog-abuse.test.ts` suma las tres direcciones fuera de rango
- [x] T059 Corregir el filtro por moto: con `pagina > 1` y sin renglones, 404 propia; con piezas específicas en cero, el aviso con WhatsApp y el listado paginado de universales; modelo que no es de la marca → paso intermedio de la marca — `src/server/routes/catalog.tsx`, `src/server/pages/catalogo.tsx`, `src/server/catalog/repository.ts` — hecho cuando: T058 pasa y las pruebas de `test/catalog-*.test.ts` siguen en verde — cubre: CA2, CA12 — TM7 — depende: T058
  - nota: añadida por /review: R3, R5, R6
  - nota: T058 en verde. El listado de universales lleva el título "Piezas universales: revisa la medida" (extra justificado: `public/styles/catalogo.css`, `.lista-titulo`)
- [x] T060 Añadir a la prueba de SEO que, en producción, la ficha de un producto real lleva `og:image` absoluta a `/og/catalogo.png` y la de un producto de prueba en local, a `/og/productos/<slug>.png` — `test/catalog-seo.test.ts` — hecho cuando: el caso de producción falla hoy (apunta a la tarjeta del producto) — cubre: CA8
  - nota: añadida por /review: R4
  - nota: el caso de producción fallaba. Extra justificado: el caso del producto de prueba está en `test/catalog-pages.test.ts`, porque `catalog-seo.test.ts` marca todos los productos como reales
- [x] T061 Usar la tarjeta del producto como imagen al compartir solo si el producto es de prueba (el build solo dibuja esas); en otro caso, `/og/catalogo.png` — `src/server/routes/catalog.tsx`, `src/server/catalog/repository.ts`, `src/shared/schemas/catalog.ts` — hecho cuando: T060 pasa y `test/catalog-seo.test.ts` sigue en verde — cubre: CA8 — depende: T060
  - nota: añadida por /review: R4
  - nota: `ProductDetail.demo` decide la imagen; con la del catálogo, el texto alternativo es el del catálogo
- [x] T062 Endurecer la prueba del orden de búsqueda con una pieza del fixture cuyo nombre ordene antes y cuyo nº de parte contenga el texto sin ser exacto, y comprobar exacta → prefijo → resto — `test/helpers/catalog-fixture.ts`, `test/catalog-search.test.ts`, `test/catalog-repository.test.ts` — hecho cuando: las pruebas pasan y fallan si se quita del repositorio el orden por coincidencia exacta (comprobado rompiéndolo, con nota) — cubre: CA3
  - nota: añadida por /review: R7
  - nota: comprobado rompiendo el orden exacto y el de prefijo, por separado: fallan las dos pruebas en ambos casos. Las piezas van en un `describe` final para no cambiar los conteos
- [x] T063 Endurecer la prueba de "sin costos ni existencias": buscar en el HTML del listado y de la ficha el costo (`formatMxn(costCents)`) y la existencia exacta de los productos que la página muestra — `test/catalog-abuse.test.ts`, `test/catalog-pages.test.ts` — hecho cuando: las pruebas pasan y fallan si la ficha pinta el costo o la existencia (comprobado rompiéndolo, con nota) — cubre: CA1, CA12 — TM3 — depende: T058
  - nota: añadida por /review: R8
  - nota: comprobado pintando el costo en la ficha y en el renglón, y "Quedan 12 piezas" en la ficha: fallan. No hizo falta cambiar `test/catalog-pages.test.ts`: la comprobación por renglón está en `catalog-abuse.test.ts`
- [x] T064 Acotar la prueba de la ficha a la lista "Motos en las que entra" (sus tres compatibilidades con años) y al dato "Tipo" — `test/catalog-pages.test.ts` — hecho cuando: la prueba pasa y falla si se quita la lista o el dato "Tipo" de la ficha (comprobado rompiéndolo, con nota) — cubre: CA5 — depende: T063
  - nota: añadida por /review: R9
  - nota: comprobado cambiando el dato "Tipo" y recortando la lista a una moto: falla en ambos casos
- [x] T065 Crear la prueba HTTP de visibilidad de los datos de prueba: en producción, sin marcar productos como reales, el sitemap, `/catalogo` y `/buscar` solo traen productos reales y la ficha de uno de prueba da la 404 propia; con `ENVIRONMENT` vacío o desconocido tampoco aparecen — `test/catalog-demo.test.ts` — hecho cuando: los casos de `ENVIRONMENT` vacío o desconocido fallan hoy por sus aserciones — cubre: CA10 — TM6
  - nota: añadida por /review: R10
  - nota: los seis casos con `ENVIRONMENT` vacío o desconocido fallaban; producción, local y staging pasaban
- [x] T066 Mostrar los datos de prueba solo con `ENVIRONMENT` `local` o `staging` — `src/server/pages/layout.tsx` — hecho cuando: T065 pasa y `test/catalog-*.test.ts` sigue en verde — cubre: CA10 — TM6 — depende: T065
  - nota: añadida por /review: R10
  - nota: lista cerrada `local` y `staging`, los valores de `docs/deployment.md`
- [x] T067 Añadir a la prueba de SEO que ninguna página lleva etiquetas `twitter:*` (exclusión de `docs/seo.md`) — `test/catalog-seo.test.ts` — hecho cuando: el caso falla hoy por `twitter:card` — cubre: CA8 — depende: T060
  - nota: añadida por /review: R12
  - nota: fallaba por `twitter:card`; cubre también `/buscar` y la 404
- [x] T068 Quitar `twitter:card` del layout — `src/server/pages/layout.tsx` — hecho cuando: T067 pasa — cubre: CA8 — depende: T066, T067
  - nota: añadida por /review: R12
  - nota: etiqueta quitada; T067 en verde
- [x] T069 Llevar `Category`, `CategoryCount`, `Brand` y `Model` a esquemas zod de `src/shared/schemas/catalog.ts` (`Model` derivado de `MotoOption`) e importarlos desde el repositorio, que los reexporta para las páginas — `src/shared/schemas/catalog.ts`, `src/server/catalog/repository.ts`, `test/catalog-schema.test.ts` — hecho cuando: `repository.ts` no declara esos tipos, `pnpm typecheck` pasa y `catalog-schema.test.ts` valida una categoría con conteo y un modelo con años — cubre: CA2, CA4 — depende: T061
  - nota: añadida por /review: R13
  - nota: `Model` se deriva del esquema del modelo del filtro (`MotoModelOption`); el repositorio solo reexporta los tipos
- [x] T070 Añadir a la prueba de rendimiento comprobaciones deterministas: el plan de consulta (`EXPLAIN QUERY PLAN`) del listado, el filtro por moto y la búsqueda usa índices y no recorre `products` entera; el p95 se conserva como medida del RNF e informa el valor en el mensaje — `test/catalog-performance.test.ts` — hecho cuando: la prueba pasa dos veces y falla si se quita un índice usado por el listado (comprobado rompiéndolo, con nota) — cubre: CA1, CA2, CA3 — TM4
  - nota: añadida por /review: R30
  - nota: captura el SQL real del repositorio y pide su plan: ningún `SCAN`. Comprobado quitando `inventory_movements_product` y `products_active_category`, por separado: falla. El p95 se conserva y su valor va en el mensaje
## Integración y documentación
- [x] T050 Actualizar el inventario de rutas del catálogo, la ficha, `/buscar`, `robots.txt` y `sitemap.xml`; dejar SE3.a y SE3.b como implementadas, pendientes de `/seo verify` en producción; y cerrar el TODO de JS por ruta (≤ 100 KB, confirmado por X1) — `docs/seo.md` — hecho cuando: cada ruta del plan → Descubribilidad tiene su fila con la prueba que la cubre — cubre: CA8, CA9 — depende: T049
- [x] T090 Actualizar `docs/architecture.md` si cambió la estructura: módulo Catálogo, páginas con JSX de Hono (ADR 0005), Dominio y configuración del negocio en uso, entidades del catálogo en uso (Producto sin "código" ni "medidas", como el esquema), herramientas `seed-catalog` y `og-images`
- [x] T091 Actualizar `docs/deployment.md` y `docs/observability.md` si cambiaron variables, entornos, pasos de deploy, logs, eventos de auditoría o métricas: carga de datos de prueba solo en staging, rollback del plan, log `catalog.unavailable`
- [x] T092 Marcar spec como `implemented`
  - nota: A14 — fila de Decisiones de la excepción `origen=portada` (002 CA3) añadida a la spec

## Despliegue (lo ejecuta `/release`)
- [x] T095 Desplegar a staging y verificar criterios de aceptación
  - No aplica: sin entorno de staging; los criterios se verificaron en local y en CI.
  - Pendiente para cuando se configure el despliegue: migración 0002, `seed-catalog --env staging`, `pnpm build` y Worker; `GET /sitemap.xml` con URL absolutas y `GET` del `og:image` de una ficha → 200.
- [x] T096 Aprobación humana para producción
  - No aplica: `deploy.strategy: none`; v0.2.0 no se despliega.
- [x] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
  - No aplica: `deploy.strategy: none`; v0.2.0 queda como tag sin despliegue.
- [x] T098 Marcar spec como `released`
  - nota: released v0.2.0 (2026-12-21).

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T014, T015, T053, T063 | T037, T039, T041, T042, T043, T054, T057 |
| CA2 | T014, T015, T058 | T037, T041, T042, T043, T048, T052, T057, T059, T069 |
| CA3 | T011, T014, T016, T062 | T031, T037, T045, T052, T057, T070 |
| CA4 | T015, T021 | T040, T042, T043, T069 |
| CA5 | T015, T021, T064 | T039, T040, T044, T052, T054, T057 |
| CA6 | T015, T025 | T033, T041, T043, T044, T057 |
| CA7 | T010, T015 | T030, T041, T043, T044 |
| CA8 | T017, T024, T025, T060, T067 | T036, T038, T044, T050, T051, T061, T068 |
| CA9 | T018 | T047, T050 |
| CA10 | T013, T014, T065 | T033, T034, T035, T037, T066 |
| CA11 | T012, T019 | T032, T045 |
| CA12 | T012, T019, T021, T058, T063 | T032, T040, T043, T044, T059 |
| CA13 | T020 | T046, T052 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T032, T037, T043, T045 | T012, T019 |
| TM2 | T038, T044, T045 | T019 |
| TM3 | T037, T043, T044 | T014, T019, T063 |
| TM4 | T043 | T019, T022, T070 |
| TM5 | T046 | T020 |
| TM6 | T035, T037, T066 | T013, T014, T065 |
| TM7 | T032, T036, T043, T059 | T012, T017, T019, T058 |
| TM8 | T047 | T018 |
| TM9 | T003 | T002 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `docs/design/system.md`, `system.html` | T001, T055 |
| `migrations/0002_catalogo.sql` | T006, T007 |
| `src/shared/schemas/catalog.ts` | T032, T061, T069 |
| `src/shared/config/negocio.ts` | T052 |
| `src/shared/domain/normalize.ts` | T031 |
| `src/shared/domain/money.ts` | T030 |
| `src/server/catalog/repository.ts` | T037, T059, T061, T069 |
| `src/server/pages/` | T038, T040, T041, T042, T044, T045, T046, T048, T054, T059, T066, T068 |
| `src/server/routes/catalog.ts` | T043, T044, T045, T046, T059, T061 |
| `src/server/routes/seo-files.ts` | T047 |
| `src/server/routes/public-routes.ts` | T043, T044, T045, T047 |
| `src/server/middleware/robots.ts` | T036 |
| `src/server/errors.ts`, `src/server/assets.ts` | T040 |
| `src/server/app.ts` | T043, T047 |
| `tsconfig.worker.json`, `eslint.config.js` | T005 |
| `public/styles/catalogo.css` | T039, T049, T057 |
| `public/fonts/`, `public/styles/tokens.css` | T004, T055 |
| `public/img/categorias/`, `public/img/productos/` | T033 |
| `public/js/filtro-moto.js` | T048 |
| `scripts/seed-catalog.ts`, `scripts/seed/catalogo-demo.ts` | T034, T035 |
| `scripts/og-images.ts` | T051 |
| `package.json` | T003, T035, T051 |
| `.gitignore` | T008 |
| `.stylelintrc.json` | T056 |
| `scripts/check-deps.mjs`, `test-node/deps.test.ts` | T002, T003 |
| `test/`, `test-node/` | T006, T010–T025, T053, T056, T058, T060, T062–T065, T067, T069, T070 |
| `docs/seo.md` | T050 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| WCAG 2.2 AA con teclado en filtro y paginación | T023 (Accesibilidad 100 en todas las pantallas) · verificación manual en T048 |
| Usable sin JavaScript | T015 |
| Lighthouse SEO ≥ 90 y Accesibilidad 100 | T023, T049 |
| p95 < 500 ms con 2,000 productos | T022, T049, T070 |
| Sin recursos de terceros (P17) | T015 |
| Descubribilidad | T017, T018 |
