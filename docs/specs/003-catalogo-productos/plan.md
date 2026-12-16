---
spec: 003-catalogo-productos
status: approved   # draft | approved | blocked — aprobado por el usuario el 2026-12-15 (tras /analyze r1)
constitution_version: 1.0.0
created: 2026-12-15
---

# Plan · 003 Catálogo de productos

## Enfoque técnico
El catálogo es HTML generado por el Worker en cada petición con **JSX de Hono** (viene en `hono`, ya
instalado; escapa todo el texto por defecto), sin JavaScript necesario: el filtro por moto, la
búsqueda y la paginación son formularios `GET` y enlaces, de modo que cada dirección se puede
compartir ([ADR 0005](../../adr/0005-paginas-publicas-jsx-hono.md)). Los datos viven en tablas
nuevas de D1 (categorías, motos, productos, compatibilidad y movimientos de inventario); la
disponibilidad se calcula sumando movimientos (P12) y el precio está en centavos (P11). La búsqueda
compara claves normalizadas (minúsculas, sin acentos, guiones ni espacios) que se guardan junto a
cada producto. Los datos de prueba no son una migración: los carga un script de desarrollo solo en
local y staging. Las imágenes al compartir (la general del catálogo y una por producto) se dibujan
con satori y resvg en cada `pnpm dev` y `pnpm build`, de modo que viajan con los estáticos de cada
despliegue; dibujar un PNG tarda unos 300 ms y no cabe en el Worker del plan gratuito
([ADR 0006](../../adr/0006-dependencias-catalogo.md)). El número de WhatsApp y los demás datos del
negocio salen de un solo módulo de configuración que la portada (002) también usa. Lighthouse corre en las pruebas de Node
contra el servidor de desarrollo.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec 003 `approved`, diseño `approved` (c3) | manual: `python .ai/bin/aidd.py status`; commits `feat(003): T0xx` |
| P2 Test primero | ✅ | Cada tarea de implementación depende de su tarea de test (Estrategia de pruebas) | manual: orden de `tasks.md` en `/analyze` y `/review` |
| P3 Dependencias verificadas | ✅ | 4 dependencias de desarrollo nuevas, verificadas el 2026-12-15 y probadas en una prueba de concepto; fuentes copiadas de `@fontsource` 5.3.0 (OFL-1.1) sin instalar el paquete | test: `test-node/deps.test.ts` (las versiones del ADR 0006 coinciden con `package.json`); lint: `scripts/check-deps.mjs` ampliado con el ADR 0006 |
| P4 Secretos fuera del repo | ✅ | El catálogo no usa secretos; `SITE_URL` es una variable pública | test: `pnpm security` (gitleaks) en CI |
| P5 Arquitectura con ADR | ✅ | ADR 0005 (renderizado de páginas públicas) y ADR 0006 (dependencias e imagen al compartir) | manual: `/analyze` |
| P6 Producción con aprobación | ✅ | Sin despliegue en esta spec (`deploy.strategy: none`) | manual: `/release` |
| P7 Rollback documentado | ✅ | Ver Rollout: revertir el Worker; la migración solo añade tablas | manual: sección Rollout |
| P8 Migraciones compatibles | ✅ | `0002_catalogo.sql` solo crea tablas e índices (expand); el código anterior no las lee | test: `test/migrations.test.ts` aplica 0001+0002 sobre base vacía y sobre la base con 0001 |
| P9 Autorización por rol | ✅ | Rutas públicas de solo lectura, declaradas en `PUBLIC_ROUTES`; ninguna escribe | test: `test/routes-registry.test.ts` (toda ruta registrada está declarada) |
| P10 Entrada validada, SQL parametrizado | ✅ | Parámetros de consulta con `CatalogQuery` y de ruta con `CatalogSlug` (zod), texto recortado a 100, patrones `LIKE` con `ESCAPE` | lint: regla de ESLint/semgrep existente contra SQL armado; test: `test/catalog-abuse.test.ts` (CA11) |
| P11 Dinero en centavos | ✅ | `price_cents INTEGER` con `CHECK(typeof(price_cents) = 'integer')`; formato en `src/shared/domain/money.ts` (único módulo) | test: `test/money.test.ts`, `test/catalog-schema.test.ts` (12.5 se rechaza); lint: reglas existentes contra `toFixed`/`parseFloat` en importes |
| P12 Existencias por movimientos | ✅ | Sin columna de existencia; disponibilidad = `SUM(quantity) > 0` de `inventory_movements`; signo forzado por tipo (entrada, devolución y cancelación > 0; venta < 0; ajuste ≠ 0); disparadores que rechazan `UPDATE`/`DELETE` de movimientos | test: `test/catalog-schema.test.ts` (no hay columna de existencia; `UPDATE`/`DELETE` y signos incorrectos fallan) |
| P13 Auditoría | ➖ | Las rutas solo leen. El script de datos de prueba inserta productos y movimientos ficticios solo en local y staging, nunca en producción (TM6): no son operaciones del negocio. Las escrituras reales llegan con el panel, con su auditoría | — |
| P14 Logs sin datos y con correlación | ✅ | El fallo de D1 se registra con `request_id`, sin el texto buscado (solo su largo) | test: `test/catalog-unavailable.test.ts` |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Sin servicios nuevos; imágenes y fuentes servidas desde el sitio | test: `test/catalog-pages.test.ts` (ningún recurso cargado —`img`, `script`, hojas de estilo, íconos, fuentes— apunta a otro origen; los enlaces de navegación como WhatsApp no cuentan) |
| P18 Vulnerabilidades y amenazas | ✅ | Modelo de amenazas abajo; línea base `pnpm audit` limpia (2026-12-15) | test: TM1–TM9 en Trazabilidad; SCA en CI |
| P19 Contrato | ✅ | `src/shared/schemas/catalog.ts` define consulta y filas; nadie las redefine | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | Diseño c3 (puertas de contraste, toque y foco) y Lighthouse Accesibilidad 100 en todas las pantallas de la spec | test: `test-node/lighthouse.test.ts` (catálogo, filtro, moto sin piezas, categoría, ficha, resultados, sin resultados, 404 y 503); manual: `evaluate.mjs` con `design/criterios-*.json` sobre la build |
| P21 Solo el sistema de diseño | ✅ | Los cambios del diseño entran primero en `system.md`; hojas en `public/styles`; los dibujos SVG y la tarjeta al compartir solo usan colores de `tokens.css` (la tarjeta los lee de ahí al dibujarse) | lint: stylelint con valores estrictos (existente); test: `test-node/design-assets.test.ts` (colores de `public/img/**/*.svg` y de la tarjeta ⊂ tokens) |
| P22 SEO técnico | ✅ | HTML sin JS, título y descripción únicos, canónica absoluta, `noindex` fuera de producción y en filtros | test: `test/catalog-seo.test.ts`, `test/robots.test.ts`, `test-node/lighthouse.test.ts` (SEO ≥ 90) |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `docs/design/system.md`, `system.html` | Componentes del acta 003: migas, lámina de producto, variantes del sello, encabezado de lista, retícula del catálogo | bajo |
| `migrations/0002_catalogo.sql` (nuevo) | Tablas `categories`, `moto_brands`, `moto_models`, `products`, `product_compat`, `inventory_movements`; índices; disparadores de solo anexar en movimientos | medio: primer modelo de negocio |
| `src/shared/schemas/catalog.ts` (nuevo) | `CatalogQuery`, `CatalogSlug`, `ProductListItem`, `ProductDetail`, `MotoOption` | bajo |
| `src/shared/config/negocio.ts` (nuevo) | Datos del negocio (número de WhatsApp de prueba, rotulado) y `whatsappUrl(mensaje)` → `https://wa.me/<número>?text=<mensaje codificado>`; la 002 le añade horario, dirección y teléfono | bajo |
| `src/shared/domain/normalize.ts` (nuevo) | `searchKey()`: minúsculas, sin acentos, guiones ni espacios | bajo |
| `src/shared/domain/money.ts` (nuevo) | `formatMxn(cents)` → `$1,234.50` con enteros | bajo |
| `src/server/catalog/repository.ts` (nuevo) | Consultas preparadas: listado, filtro por moto, búsqueda, categoría, marca, ficha, opciones de moto, sitemap; columnas explícitas, solo activos; en producción excluye `is_demo` | medio: rendimiento con 2,000 productos |
| `src/server/pages/` (nuevos `.tsx`) | `layout` (cabecera SEO y Open Graph), `catalogo`, `ficha`, `buscar`, `no-encontrado`, `no-disponible` y piezas (`renglon`, `sello`, `filtro-moto`, `migas`, `paginacion`) | medio |
| `src/server/routes/catalog.ts` (nuevo) | `GET /catalogo`, `/catalogo/:categoria`, `/catalogo/marca/:marca`, `/producto/:slug`, `/buscar` | medio |
| `src/server/routes/seo-files.ts` (nuevo) | `GET /robots.txt`, `/sitemap.xml` | bajo |
| `src/server/routes/public-routes.ts` | Declarar las rutas nuevas | bajo |
| `src/server/middleware/robots.ts` | Patrones indexables (`/catalogo`, `/catalogo/:x`, `/catalogo/marca/:x`, `/producto/:x`); no indexable si hay parámetros de consulta | medio: toca 001 |
| `src/server/errors.ts`, `src/server/assets.ts` | 404 HTML propia fuera de `/api`, también cuando los estáticos no encuentran el archivo; JSON en `/api/*` (decisión del usuario) | medio: cambia una respuesta de 001 |
| `src/server/app.ts` | Registrar rutas del catálogo y de SEO | bajo |
| `tsconfig.worker.json`, `eslint.config.js` | `jsxImportSource: "hono/jsx"` para `src/server`; ESLint reconoce los `.tsx` del servidor | bajo |
| `public/styles/catalogo.css` (nuevo) | Estilos del candidato c3 sobre tokens | bajo |
| `public/fonts/` (nuevo) | Atkinson Hyperlegible Next 400/700 y Mono 400/600, latino, woff2 (sitio) y woff (script), con `OFL.txt` | bajo |
| `public/styles/tokens.css` | `@font-face` de las fuentes autoalojadas | bajo |
| `public/img/categorias/`, `public/img/productos/` (nuevos) | Dibujos SVG del diseño c3 | bajo |
| `public/js/filtro-moto.js` (nuevo) | Mejora progresiva: acota modelos y años al instante, sin recargar (< 2 KB) | bajo |
| `scripts/seed-catalog.ts` (nuevo) + `scripts/seed/catalogo-demo.ts` (nuevo) | Datos de prueba (CA10); se niega a correr contra producción | medio |
| `scripts/og-images.ts` (nuevo) | Dibuja `public/og/catalogo.png` y `public/og/productos/<slug>.png` (1200×630, ≤ 300 kB) desde los datos de prueba con colores de `tokens.css`; corre en `predev` y `prebuild` | medio |
| `package.json` | `predev`: migraciones, `seed-catalog` si la base está vacía y `og-images`; `prebuild`: `og-images`; dependencias de desarrollo del ADR 0006 | bajo |
| `.gitignore` | `public/og/` (se regenera en cada `dev` y `build`) | bajo |
| `scripts/check-deps.mjs`, `test-node/deps.test.ts` | Incluir el ADR 0006 | bajo |
| `test/`, `test-node/` | Pruebas nuevas (Estrategia de pruebas, incluidas `test/catalog-query.test.ts` y `test/helpers/catalog-fixture.ts`) y ajuste de `test/errors.test.ts` | bajo |

## Contratos y datos

### Rutas (todas `GET`, públicas, HTML salvo los archivos de SEO)
| Ruta | Parámetros | Respuesta |
|---|---|---|
| `/catalogo` | `marca`, `modelo`, `anio` (filtro por moto, slugs y año), `pagina` (≥ 1) | 200 listado; 404 si `pagina` supera la última o si la marca o el modelo no existen; combinación existente pero incoherente (modelo de otra marca, año fuera de su rango) → 200 con "Aún no tenemos piezas registradas para esta moto". Filtro en dos pasos sin JavaScript: solo `marca` → la hoja "Tu moto" lista solo sus modelos; `marca` y `modelo` → solo sus años; los tres → listado filtrado |
| `/catalogo/:categoria` | `pagina` | 200; 404 si la categoría no existe |
| `/catalogo/marca/:marca` | `pagina` | 200; 404 si la marca no existe |
| `/producto/:slug` | — | 200; 404 si no existe o está inactivo |
| `/buscar` | `q` (recortado a 100), `pagina`, `origen` (`portada` o nada) | 200 resultados o "No encontramos «…»"; `q` vacío o solo con espacios → 302 a `/catalogo`, o a `/?busqueda=vacia#buscar` si `origen=portada` (estado "búsqueda vacía" del diseño 002) |
| `/robots.txt` | — | `text/plain` |
| `/sitemap.xml` | — | `application/xml`; con D1 caída, 503 en texto plano |
| Cualquier página con D1 caída | — | 503 "No pudimos cargar el catálogo", `noindex` |

Parámetros repetidos: se toma el primero. Parámetros desconocidos: se ignoran. Todo valor de consulta
pasa por `CatalogQuery` y todo parámetro de ruta (`:categoria`, `:marca`, `:slug`) por `CatalogSlug`
(`^[a-z0-9-]{1,80}$`), ambos en zod; uno inválido (página negativa o no numérica, slug con comillas,
`%`, `_`, `<`, `..` o demasiado largo) responde la 404 propia, nunca 500. Ninguna ruta inexistente fuera
de `/api` responde JSON: también la que cae en estáticos recibe la 404 propia.

### Esquema (migración `0002_catalogo.sql`)
```sql
categories(id TEXT PK, slug TEXT UNIQUE, name TEXT, title TEXT, drawing TEXT, sort INTEGER)
moto_brands(id TEXT PK, slug TEXT UNIQUE, name TEXT)
moto_models(id TEXT PK, brand_id TEXT REFERENCES moto_brands, slug TEXT, name TEXT,
            year_from INTEGER, year_to INTEGER, UNIQUE(brand_id, slug), CHECK(year_from <= year_to))
products(id TEXT PK, slug TEXT UNIQUE, name TEXT, name_key TEXT, part_number TEXT, part_key TEXT,
         part_brand TEXT, category_id TEXT REFERENCES categories,
         price_cents INTEGER CHECK(typeof(price_cents) = 'integer' AND price_cents >= 0),
         cost_cents INTEGER CHECK(cost_cents IS NULL OR (typeof(cost_cents) = 'integer' AND cost_cents >= 0)),
         description TEXT, image_path TEXT, image_alt TEXT,
         is_universal INTEGER, active INTEGER, is_demo INTEGER, created_at TEXT, updated_at TEXT)
product_compat(product_id TEXT REFERENCES products, model_id TEXT REFERENCES moto_models,
               year_from INTEGER, year_to INTEGER, PRIMARY KEY(product_id, model_id, year_from))
inventory_movements(id TEXT PK, product_id TEXT REFERENCES products,
                    kind TEXT CHECK(kind IN ('entrada','venta','cancelacion','devolucion','ajuste')),
                    quantity INTEGER CHECK(typeof(quantity) = 'integer' AND (
                      (kind IN ('entrada','devolucion','cancelacion') AND quantity > 0) OR
                      (kind = 'venta' AND quantity < 0) OR (kind = 'ajuste' AND quantity <> 0))),
                    reason TEXT, is_demo INTEGER, created_at TEXT)
-- disparadores: BEFORE UPDATE / BEFORE DELETE ON inventory_movements → RAISE(ABORT)
-- índices: products(active, category_id), products(part_key), products(name_key),
--          product_compat(model_id, year_from, year_to), inventory_movements(product_id)
```
Identificadores UUID v7 (arquitectura). `cost_cents` existe para el panel; ninguna consulta pública
lo selecciona. Las imágenes al compartir se sirven desde `/og/catalogo.png` (catálogo, categorías,
marcas y búsqueda) y `/og/productos/<slug>.png` (fichas).

### Orden y búsqueda
- Listados: disponibles primero, luego agotados; dentro de cada grupo, por nombre.
- Búsqueda: `searchKey(q)` contra `part_key` y `name_key` con `LIKE ? ESCAPE '\'`; orden: nº de parte
  exacto, nº de parte que empieza por el texto, el resto; luego disponibilidad y nombre.
- Página de 24; la última página se calcula con `COUNT(*)` de la misma consulta.

### Esquemas compartidos (`src/shared/schemas/catalog.ts`)
`CatalogQuery` (`marca?`, `modelo?`, `anio?` entero 1950–2100, `pagina` entero ≥ 1 por defecto 1,
`q?` recortado a 100, `origen?`), `CatalogSlug`, `ProductListItem` (sin costo ni existencia: solo `available: boolean`),
`ProductDetail` (más descripción, marca de la pieza y compatibilidades), `MotoOption`.

### Pantallas y estados
Siguen el candidato c3 ([design.md](design.md)) con sus observaciones 1–3 aplicadas: catálogo
(con y sin filtro, por categoría y por marca), ficha, resultados, sin resultados, moto sin piezas,
404 y catálogo no disponible. Accesibilidad según la sección "Accesibilidad" del acta. Sin
movimiento nuevo.

## Estrategia de pruebas
- **Dominio (Vitest, pool de Workers):** `test/money.test.ts`, `test/normalize.test.ts`.
- **Esquema:** `test/migrations.test.ts` (ampliado), `test/catalog-schema.test.ts` (P12).
- **Repositorio sobre D1 con datos de prueba:** `test/catalog-repository.test.ts` (orden, filtro,
  universales, búsqueda normalizada, activos, sin costo).
- **Páginas (HTML del Worker):** `test/catalog-pages.test.ts` (CA1, CA2, CA4–CA7),
  `test/catalog-search.test.ts` (CA3), `test/catalog-seo.test.ts` (CA8),
  `test/seo-files.test.ts` (CA9), `test/catalog-abuse.test.ts` (CA11, CA12),
  `test/catalog-unavailable.test.ts` (CA13), `test/errors.test.ts` (404 HTML y JSON).
- **Datos de prueba:** `test-node/seed-catalog.test.ts` (CA10: conteos, marcas, agotados,
  universales, sin imagen, precios de cuatro cifras; se niega con `--env production`).
- **Imágenes al compartir y dibujos:** `test-node/og-images.test.ts` (general y por producto,
  1200×630, ≤ 300 kB) y `test-node/design-assets.test.ts` (colores de SVG y tarjeta ⊂ tokens).
- **Rendimiento:** `test/catalog-performance.test.ts`, 2,000 productos activos; p95 < 500 ms en 40
  peticiones por ruta (catálogo, filtro, búsqueda, ficha).
- **Lighthouse (Node, servidor de desarrollo, Chrome del sistema):** `test-node/lighthouse.test.ts`,
  catálogo y ficha a 390 y 1440 px: SEO ≥ 90; Accesibilidad 100 en catálogo, filtro, moto sin piezas,
  categoría, ficha, resultados, sin resultados, 404 y 503. Omite la auditoría
  `is-crawlable`, porque fuera de producción el sitio es `noindex` a propósito (lo prueba
  `test/robots.test.ts`). Se salta con un aviso si no hay Chrome; en CI lo tiene el runner.
- **Diseño:** `evaluate.mjs` con `design/criterios-*.json` sobre cada pantalla servida en local
  (`verificación manual:`), comparada con `candidatos/c3-*.html` a 390 y 1440 px.

## Modelo de amenazas
Entradas externas nuevas (parámetros de búsqueda y filtros) y datos que en el futuro escribirá el
panel. Sin autenticación ni datos personales.

| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Tampering: inyección SQL por `q`, `marca`, `modelo`, `anio`, `pagina` o los parámetros de ruta `:categoria`, `:marca`, `:slug` | A05:2025 Injection | `repository.ts`, rutas | Consultas preparadas; `LIKE` con `ESCAPE` y comodines escapados; `CatalogQuery` y `CatalogSlug` en la frontera | `test/catalog-query.test.ts`; `test/catalog-abuse.test.ts`: `' OR 1=1 --`, `%`, `_`, `\` en consulta devuelven página normal y no todo el catálogo; en la ruta, 404 propia |
| TM2 | Tampering: XSS con `q` reflejado o con marcado guardado en el nombre de un producto (también en JSON-LD y Open Graph) | A05:2025 Injection | páginas `.tsx` | JSX de Hono escapa el texto; JSON-LD serializado escapando `<`; atributos `content` escapados | `test/catalog-abuse.test.ts`: producto con `</script><script>` y `q=<img onerror>` aparecen literales |
| TM3 | Information disclosure: productos inactivos, costo o existencia exacta | A01:2025 Broken Access Control | `repository.ts`, páginas | Columnas explícitas sin `cost_cents`; `active = 1` en toda consulta; solo `available` | `test/catalog-abuse.test.ts`: ficha de inactivo → 404; ningún HTML contiene el costo ni la cantidad |
| TM4 | DoS: páginas profundas, textos largos o búsquedas costosas | A06:2025 Insecure Design | rutas, repositorio | Página de 24, `pagina` fuera de rango → 404, texto recortado a 100 | `test/catalog-abuse.test.ts` y `test/catalog-performance.test.ts` |
| TM5 | Information disclosure: detalles internos cuando D1 falla | A10:2025 Mishandling of Exceptional Conditions | rutas | 503 genérico con `noindex`; detalle solo al log | `test/catalog-unavailable.test.ts` |
| TM6 | Datos de prueba en producción | A02:2025 Security Misconfiguration | `seed-catalog.ts`, `repository.ts` | El script se niega con `--env production` o `--remote` sin `--env staging`; en producción las consultas excluyen `is_demo = 1` | `test-node/seed-catalog.test.ts`; `test/catalog-repository.test.ts` con `ENVIRONMENT=production` |
| TM7 | Tampering: parámetros repetidos o ajenos para saltar el filtro o la canónica | A06:2025 Insecure Design | rutas, `robots.ts` | Primer valor de cada parámetro; ajenos ignorados; con parámetros, `noindex` y canónica a la base | `test/catalog-abuse.test.ts`, `test/catalog-seo.test.ts` |
| TM8 | Information disclosure: `robots.txt` o `sitemap.xml` publican rutas privadas o productos inactivos | A02:2025 Security Misconfiguration | `seo-files.ts` | Lista explícita de rutas; sitemap solo de activos | `test/seo-files.test.ts` |
| TM9 | Paquete malicioso entre las dependencias nuevas | A03:2025 Software Supply Chain Failures | `package.json` | Verificación del ADR 0006, `minimumReleaseAge`, `strictDepBuilds`, solo de desarrollo | `test-node/deps.test.ts`; `pnpm audit` y osv-scanner en CI |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: listado de 24, agotados al final, renglón completo, sin existencia | `repository.ts`, `catalogo.tsx`, `renglon.tsx` | `test/catalog-pages.test.ts`, `test/catalog-repository.test.ts` · verificación manual: `evaluate.mjs` con `criterios-catalogo.json` contra `c3-catalogo.html` a 390 y 1440 px |
| CA2: filtro por moto con universales, encabezado, quitar filtro, sin piezas, sin JS (en dos pasos), dirección compartible, WhatsApp | `repository.ts`, `catalogo.tsx`, `filtro-moto.tsx`, `filtro-moto.js`, `negocio.ts` | `test/catalog-pages.test.ts` (sin JS: HTML del Worker) · verificación manual: `evaluate.mjs` C1 |
| CA3: búsqueda normalizada, exacto primero, sin resultados, vacía → catálogo | `normalize.ts`, `repository.ts`, `buscar.tsx` | `test/normalize.test.ts`, `test/catalog-search.test.ts` · verificación manual: `evaluate.mjs` con `criterios-resultados.json` y `criterios-sin-resultados.json` |
| CA4: categoría y marca con título propio; inexistente → 404 | `catalog.ts`, `catalogo.tsx`, `errors.ts` | `test/catalog-pages.test.ts` |
| CA5: ficha completa con WhatsApp; inexistente o inactivo → 404 | `repository.ts`, `ficha.tsx` | `test/catalog-pages.test.ts` · verificación manual: `evaluate.mjs` con `criterios-ficha.json` contra `c3-ficha.html` |
| CA6: imagen con alt; dibujo de categoría si falta; sin saltos | `renglon.tsx`, `ficha.tsx`, `public/img` | `test/catalog-pages.test.ts` (alt, `width`/`height`, dibujo por defecto) · verificación manual: `evaluate.mjs` X3 (CLS) |
| CA7: precio `$1,234.50` exacto | `money.ts` | `test/money.test.ts`, `test/catalog-pages.test.ts` |
| CA8: título, descripción, canónica, un `h1`, Open Graph, JSON-LD de producto, imagen al compartir, filtros sin indexar | `layout.tsx`, `ficha.tsx`, `robots.ts`, `og-images.ts` | `test/catalog-seo.test.ts`, `test-node/og-images.test.ts` · verificación manual: abrir un PNG generado contra `system.md` → Tarjeta para compartir |
| CA9: `robots.txt` y `sitemap.xml` | `seo-files.ts` | `test/seo-files.test.ts` |
| CA10: datos de prueba en local y staging, nunca en producción | `seed-catalog.ts`, `catalogo-demo.ts`, `repository.ts` | `test-node/seed-catalog.test.ts`, `test/catalog-repository.test.ts` |
| CA11 (abuso): entradas maliciosas | `catalog.ts`, `repository.ts`, páginas | `test/catalog-abuse.test.ts` |
| CA12 (abuso): direcciones manipuladas | `catalog.ts`, `repository.ts` | `test/catalog-abuse.test.ts` |
| CA13: D1 caída → 503 con WhatsApp, `noindex`, log | `catalog.ts`, `no-disponible.tsx` | `test/catalog-unavailable.test.ts` |
| TM1 | `repository.ts`, `catalog.ts` (`CatalogSlug`) | `test/catalog-query.test.ts`, `test/catalog-abuse.test.ts` |
| TM2 | páginas `.tsx`, `layout.tsx` | `test/catalog-abuse.test.ts` |
| TM3 | `repository.ts` | `test/catalog-abuse.test.ts` |
| TM4 | `catalog.ts` | `test/catalog-abuse.test.ts`, `test/catalog-performance.test.ts` |
| TM5 | `catalog.ts` | `test/catalog-unavailable.test.ts` |
| TM6 | `seed-catalog.ts`, `repository.ts` | `test-node/seed-catalog.test.ts`, `test/catalog-repository.test.ts` |
| TM7 | `catalog.ts`, `robots.ts` | `test/catalog-abuse.test.ts`, `test/catalog-seo.test.ts` |
| TM8 | `seo-files.ts` | `test/seo-files.test.ts` |
| TM9 | `package.json`, ADR 0006 | `test-node/deps.test.ts` |
| RNF: WCAG 2.2 AA con teclado en filtro y paginación | páginas | `test-node/lighthouse.test.ts` (Accesibilidad 100 en todas las pantallas) · verificación manual: recorrido con teclado a 390 y 1440 px |
| RNF: usable sin JavaScript | páginas, formularios `GET` | `test/catalog-pages.test.ts` (todo el flujo con HTML del Worker, sin scripts) |
| RNF: Lighthouse SEO ≥ 90 y Accesibilidad 100 | páginas | `test-node/lighthouse.test.ts` |
| RNF: p95 < 500 ms con 2,000 productos | `repository.ts`, índices | `test/catalog-performance.test.ts` |
| RNF: sin recursos de terceros (P17) | páginas, `public/` | `test/catalog-pages.test.ts` |
| P21: dibujos y tarjeta con colores del sistema | `public/img`, `og-images.ts` | `test-node/design-assets.test.ts` |
| RNF: descubribilidad (indexables, no indexables, vista previa) | `robots.ts`, `layout.tsx`, `seo-files.ts` | `test/catalog-seo.test.ts`, `test/seo-files.test.ts` |

## Observabilidad
La spec no toca datos sensibles, autenticación ni permisos; solo añade un log de fallo.
- Logs nuevos: `catalog.unavailable` → `error` → `request_id`, `route`, `error_name` (sin el texto
  buscado ni parámetros).
- Eventos de auditoría: no aplica (solo lectura).
- Métricas y alertas: ninguna nueva; el 503 se ve en Workers Logs cuando exista el entorno remoto.
- Cómo se verifica tras el deploy: sin despliegue configurado; en staging, `GET /catalogo` 200 y
  `GET /sitemap.xml` con URLs absolutas.

## Descubribilidad
| Ruta | Indexable | Título | Descripción | Canónica | Sitemap | Datos estructurados | Test |
|---|---|---|---|---|---|---|---|
| `/catalogo` | sí, en producción y sin parámetros | "Catálogo de refacciones para moto · Refaccionaria" | propia | `SITE_URL/catalogo` | sí | — (`og:image` general) | `test/catalog-seo.test.ts` |
| `/catalogo?…` (filtro, página > 1) | no | "Para tu <moto> · Refaccionaria" / "Página N" | propia | `SITE_URL/catalogo` (o la base de su categoría o marca) | no | — | `test/catalog-seo.test.ts` |
| `/catalogo/:categoria` | sí | "<Título de la categoría> · Refaccionaria" ("Llantas para moto") | propia | absoluta | sí | — | `test/catalog-seo.test.ts` |
| `/catalogo/marca/:marca` | sí | "Refacciones para <Marca> · Refaccionaria" | propia | absoluta | sí | — | `test/catalog-seo.test.ts` |
| `/producto/:slug` | sí | "<Nombre> <nº de parte> · Refaccionaria" | propia con precio | absoluta | sí | `Product` + `Offer` (MXN, disponibilidad, marca, `mpn`/`sku`) | `test/catalog-seo.test.ts` |
| `/buscar` | no (búsqueda interna, `noindex`) | "Resultados para «…» · Refaccionaria" | propia | `SITE_URL/catalogo` (spec CA8) | no | — | `test/catalog-seo.test.ts` |
| `/robots.txt`, `/sitemap.xml` | archivos | — | — | — | — | — | `test/seo-files.test.ts` |

- Renderizado de las rutas nuevas: igual que `seo.rendering` (HTML del Worker), con JSX de Hono
  (ADR 0005).
- Imagen para compartir: general del catálogo (`/og/catalogo.png`, 1200×630) para listados y
  búsqueda; por producto, desde la tarjeta del sistema (variante producto). Ambas las dibuja
  `og-images.ts` con satori y resvg en cada `dev` y `build` (ADR 0006). La 003 es dueña de la
  general del catálogo; la portada (002) tiene la suya (`design/compartir-general.html`).
- Brechas `SE` que atiende: SE3.a y SE3.b dentro. Las de íconos y Open Graph de la raíz quedan
  para la portada (spec 002).

## Rollout
- Feature flag: no aplica (rutas nuevas; la raíz no cambia).
- Orden de despliegue: sin despliegue configurado (`deploy.strategy: none`). Al configurarlo:
  migración `0002` (expand) → `seed-catalog --env staging` solo en staging → `pnpm build` (dibuja
  las imágenes al compartir, que viajan con los estáticos) → Worker.
- Compatibilidad: la migración solo crea tablas; la versión anterior del Worker las ignora.
- Rollback: `wrangler rollback` a la versión anterior del Worker; las tablas nuevas pueden quedar
  (nadie las lee). No hace falta revertir la migración.
- Métricas a vigilar tras el deploy: 5xx en `/catalogo*` y `/producto/*`, latencia p95, logs
  `catalog.unavailable`.

## Decisiones (→ ADR si son arquitectónicas)
- **Renderizado con JSX de Hono** (decisión del usuario, 2026-12-15) → [ADR 0005](../../adr/0005-paginas-publicas-jsx-hono.md).
  Opciones: JSX de Hono (sin dependencias, escape automático), React en el servidor (más CPU),
  plantillas de texto (escape manual). Comprobado con una prueba de concepto el 2026-12-15: el
  texto `<script>` de un nombre sale escapado.
- **Imagen al compartir por producto, generada al cargar los datos** (decisión del usuario,
  2026-12-15) → [ADR 0006](../../adr/0006-dependencias-catalogo.md). satori 0.64.3 + resvg-wasm 2.6.2,
  solo de desarrollo. Comprobado con una prueba de concepto el 2026-12-15: PNG de 1200×630 con las
  fuentes de marca, 14.6 KB, en unos 300 ms (no cabe en los ~10 ms de CPU del plan gratuito). El
  panel la regenerará al guardar.
- **404 en HTML fuera de `/api`** (decisión del usuario, 2026-12-15). `/api/*` sigue con el JSON
  común; cambia el caso de `test/errors.test.ts` y la respuesta de `assets.ts` de la spec 001, que la
  spec declara en `extends: [001]`.
- **Lighthouse automático en las pruebas** (decisión del usuario, 2026-12-15) → ADR 0006.
  lighthouse 13.7.0 + chrome-launcher 1.2.3, solo de desarrollo, con el Chrome del sistema.
  Comprobado con una prueba de concepto el 2026-12-15: SEO 92 y Accesibilidad 100 en una página de
  ejemplo, a celular y escritorio. chrome-launcher necesita un puerto de depuración fijo en Windows.
- **Fuentes copiadas, no instaladas:** los archivos latinos de `@fontsource` 5.3.0 (OFL-1.1) se
  guardan en `public/fonts/` con su licencia; evita una dependencia de ejecución.
- **Filtro por moto en dos pasos sin JavaScript** (decisión del usuario, 2026-12-15, /analyze A8):
  tres campos como en el diseño (Marca, Modelo, Año). Sin JS, al enviar solo la marca la página se
  recarga con solo sus modelos y, con el modelo, solo sus años, como pide 002 CA2. `filtro-moto.js`
  acota las opciones al instante sin recargar. La portada reutiliza la misma pieza.
- **Datos del negocio en un módulo** (`src/shared/config/negocio.ts`): el número de WhatsApp (de
  prueba y rotulado hasta tener el real) sale de ahí, igual que los datos que añadirá la 002 (002
  CA5). Cambiarlo no requiere tocar las páginas.
- **Búsqueda vacía desde la portada:** vuelve a la portada en `#buscar` con su mensaje (estado
  "búsqueda vacía" del diseño 002, 002 CA3); desde el catálogo, al catálogo.
- **Imágenes al compartir en el build:** se dibujan en `predev` y `prebuild` desde los datos de
  prueba, para que existan en cada entorno desplegado (/analyze A4). En producción, sin datos de
  prueba visibles, solo se usa la general; las fichas reales tendrán la suya cuando el panel las
  genere.
- **Búsqueda con claves normalizadas** en columnas propias y `LIKE`; FTS5 se descarta por ahora
  (2,000 productos caben en el presupuesto; sin tolerancia a errores, fuera de alcance).
- **Disponibilidad calculada** con `SUM(quantity)` por producto en cada consulta; sin columna
  cacheada hasta que el rendimiento lo pida (P12).
- **Datos de prueba marcados** con `is_demo = 1` y el rótulo "Datos de prueba" en las páginas;
  en producción las consultas los excluyen aunque existieran.
- **Tamaño de la spec:** 13 criterios en una sola spec, como decidió el usuario el 2026-12-13
  (spec → Decisiones); el plan no la divide.
- **Línea base de dependencias:** `pnpm audit --audit-level=high` sin vulnerabilidades (2026-12-15).

## Impacto en arquitectura
- Módulos: "Páginas públicas" (catálogo, ficha, búsqueda, 404 y 503 con JSX de Hono), "API"
  (rutas del catálogo y archivos de SEO), "Dominio" pasa a en uso (`normalize`, `money`), nuevo
  módulo "Catálogo" (`src/server/catalog`), "Herramientas" (`seed-catalog`).
- Datos: entidades Categoría, Marca y Modelo de moto, Compatibilidad, Producto (sin "código" ni
  "medidas", que no tiene el esquema) y Movimiento de inventario, ya en uso.
- `docs/seo.md`: inventario de rutas del catálogo; SE3.a y SE3.b implementadas, pendientes de
  `/seo verify` en producción; presupuesto de JS por ruta confirmado (≤ 100 KB).
- `docs/deployment.md`: carga de datos de prueba en staging.

## Riesgos y mitigaciones
- **La transformación JSX del build de Vite para el Worker** podría no tomar `jsxImportSource` del
  `tsconfig`: la primera tarea de páginas comprueba `pnpm build` y, si falla, usa el pragma
  `/** @jsxImportSource hono/jsx */` en cada archivo.
- **Rendimiento de `LIKE '%…%'`** con 2,000 productos: medido por `catalog-performance.test.ts`;
  si no alcanza, FTS5 sería un `/plan --fix`.
- **Lighthouse en CI:** depende del Chrome del runner; la prueba se salta con aviso si no lo
  encuentra y CI falla si se salta en GitHub Actions.
- **Imágenes al compartir desactualizadas** cuando el panel cambie precios: el panel las regenerará;
  aquí solo hay datos de prueba fijos.
- **`pnpm build` más lento** por dibujar unos 30 PNG (~300 ms cada uno): aceptable; si crece, solo
  se redibujan los que cambian.
- **Paleta provisional:** los colores pueden cambiar; las pantallas leen solo tokens.
