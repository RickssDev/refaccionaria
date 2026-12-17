---
spec: 003-catalogo-productos
verdict: changes_requested
round: 1
date: 2026-12-16
base: d0bd5b8
head: caf2f2e
human_signoff: pending
---

# Review · 003 Catálogo de productos

## Resumen
Se piden cambios. Hay tres bloqueantes:
- **R1:** el enlace "Ver pieza →" tiene un nombre accesible que no contiene su texto visible, lo que incumple WCAG 2.5.3.
- **R2:** `catalogo.css` declara medidas y tamaños que no están en el sistema de diseño (P21).
- **R3:** una página fuera de rango con una moto sin piezas responde 200 en lugar de la 404 propia (CA12).

Además hay once importantes y el usuario decidió corregirlos todos. Los menores se aceptan al roadmap.

Rango: `d0bd5b8..caf2f2e` (`impl_base`). El `code.diff` ocupa 243 KB, unos 62k tokens. Revisaron cinco subagentes de contexto limpio: spec, constitución con calidad, seguridad, accesibilidad y SEO. Cada uno empezó por los archivos de su encargo. El plugin `design` de Anthropic no está habilitado, así que la revisión de accesibilidad aplicó la lista de la skill.

Conteo: bloqueante 3 · importante 11 · menor 17

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` (Worker) | ✅ 21 archivos, 333/333 |
| `pnpm test` (Node) | ⚠ 123 ✅, 1 ❌ (`dev-server`) y Lighthouse omitido por un fallo en su `beforeAll`. Causa: el `pnpm dev` del usuario seguía abierto en el puerto 5173 y Vite 8 no arranca un segundo servidor del mismo proyecto ("Found another Vite dev process… Pass --bypass-lock"). En `/implement`, sin otro servidor, pasaron 142 y Lighthouse 18/18. No es un fallo del código; se registra en R31. |
| Segunda corrida de los asíncronos nuevos | ✅ `catalog-performance` 6/6 · Lighthouse: misma causa |
| `pnpm lint` | ✅ |
| `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ (`dist/client/og` solo con `catalogo.png`) |
| `aidd.py validate` | ✅ 0 errores |

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `test/catalog-pages.test.ts`, `test/catalog-repository.test.ts` | ⚠ | R1 (nombre accesible del enlace) y R8 (la aserción de costo no prueba nada) |
| CA2 | `test/catalog-pages.test.ts` | ⚠ | R5 (universales ocultos si no hay piezas específicas) y R6 (sin JavaScript, cambiar de marca deja una moto que no existe) |
| CA3 | `test/catalog-search.test.ts` | ⚠ | R7 (el orden "exacta primero" no se distingue del alfabético) |
| CA4 | `test/catalog-pages.test.ts` | ✅ | |
| CA5 | `test/catalog-pages.test.ts` | ⚠ | R9 (las motos y la categoría se comprueban sobre toda la página) |
| CA6 | `test/catalog-pages.test.ts`, `test-node/design-assets.test.ts` | ✅ | |
| CA7 | `test/money.test.ts`, `test/catalog-pages.test.ts` | ✅ | |
| CA8 | `test/catalog-seo.test.ts`, `test-node/og-images.test.ts` | ⚠ | R4 (en producción la ficha anuncia una tarjeta que no existe) y R12 (`twitter:card`) |
| CA9 | `test/seo-files.test.ts` | ✅ | |
| CA10 | `test-node/seed-catalog.test.ts`, `test/catalog-repository.test.ts` | ⚠ | R10 (sin prueba HTTP en producción; la variable de entorno se abre por defecto) |
| CA11 | `test/catalog-abuse.test.ts`, `test/catalog-query.test.ts` | ✅ | |
| CA12 | `test/catalog-abuse.test.ts` | ❌ | R3 (página fuera de rango con una moto sin piezas → 200) y R8 |
| CA13 | `test/catalog-unavailable.test.ts` | ✅ | |

## Conformidad con el plan
- Cambios fuera del plan: `src/server/pages/parts/indice.tsx`, `src/server/routes/catalog.tsx` (el plan decía `catalog.ts`; lleva JSX), `test/health.test.ts`, `tsconfig.node.json` y `vitest.node.config.ts`. Todos tienen su nota justificada en `tasks.md`.
- Partes del plan sin implementar:
  - El título "· Página N" de la Descubribilidad (R17).
  - T001 y T050 no aparecen en el `code.diff` porque solo cambian documentación (`system.md`, `seo.md`); están hechas.

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P2 Pruebas primero | ✅ | Pruebas de las fases T010–T025 antes de la implementación; los controles se comprobaron rompiéndolos (notas de `tasks.md`) |
| P9 Autorización | ✅ | Las rutas nuevas están en `public-routes.ts`; `routes-registry` en verde |
| P10 Consultas preparadas | ✅ | Todo `prepare().bind()`; semgrep 0 hallazgos. El SQL de los datos de prueba se arma con literales escapados porque `wrangler d1 execute --file` no enlaza parámetros, y no está registrado como excepción (R27) |
| P11 Dinero en centavos | ✅ | `formatMxn` exige un entero seguro ≥ 0 (`test/money.test.ts`) |
| P12 Existencias por movimientos | ✅ | La disponibilidad es `SUM(quantity) > 0`; los datos de prueba se cargan como movimientos |
| P14 Logs | ✅ | `catalog.unavailable` con `route` y `error_name`, sin SQL ni texto buscado (`test/catalog-unavailable.test.ts`) |
| P17 Costo cero | ✅ | Sin servicios nuevos; satori y resvg solo en el build |
| P19 Contrato único | ❌ | `Category`, `CategoryCount`, `Brand` y `Model` se definen en `repository.ts` y cruzan a las páginas; `Model` repite la forma de `MotoOption` (R13) |
| P20 Accesibilidad | ❌ | WCAG 2.5.3 en "Ver pieza →" (R1); Lighthouse no ejecuta la regla `label-content-name-mismatch` |
| P21 Solo tokens | ❌ | Unas 20 propiedades propias en `catalogo.css:6-29` con valores que no están en `system.md`, y literales sueltos (R2). El lint no lo detecta. |
| P22 SEO | ✅ con observaciones | R4, R12 y los menores R14–R17 |
| Dependencias nuevas con ADR | ✅ | ADR 0006: satori, @resvg/resvg-wasm, lighthouse y chrome-launcher, solo de desarrollo, versiones exactas y ≥ 7 días. Las transitivas no están registradas (R28) |

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks (`pnpm security`) | ✅ sin hallazgos |
| semgrep (`.semgrep/`, 5 reglas, 61 archivos) | ✅ 0 hallazgos |
| `pnpm audit --audit-level=high` | ✅ No known vulnerabilities found |
| osv-scanner (540 paquetes) | ✅ No issues found |
| Contenedores | ➖ no aplica (Workers) |

| Tema OWASP (2025) | Resultado | Evidencia |
|---|---|---|
| A05 Inyección SQL y comodines de LIKE | ✅ | `prepare().bind()` y `likeEscaped` con `ESCAPE '\'`, con el patrón recortado a 50 bytes. `catalog-abuse.test.ts:15-21` falla si se quita el escape |
| A05 XSS en HTML, JSON-LD y Open Graph | ✅ | Hono JSX escapa la salida y los dos `raw()` son literales. `jsonLdText` escapa `< > &`, probado en `catalog-abuse.test.ts:59-71` |
| A01 Redirección abierta | ✅ | `/buscar` solo redirige a dos destinos fijos y `origen` es un literal; probado con `//evil.com` |
| A10 Errores y logs | ✅ | 503 genérico y log saneado; la 404 de `/api` sigue en JSON |
| A01 Costos y existencias | ⚠ | El repositorio no selecciona `cost_cents` y está probado; la prueba sobre el HTML no prueba nada (R8) |
| A02 Datos de prueba en producción | ⚠ | El script de carga se niega a producción y está probado, pero `showsDemo` se abre por defecto y no hay prueba HTTP (R10) |
| A06 DoS por parámetros | ✅ | Límites en `pagina`, `q`, palabras y patrón; fuera de rango da 404; prueba de rendimiento con 2,000 productos |
| A02 CSP, cabeceras, robots y sitemap | ✅ | `script-src 'self'` sin cambios y el único script es propio. Solo se indexa en producción con `SITE_URL` |
| A08 Scripts del build y base remota | ✅ | `seed-catalog` solo admite local o `--remote --env staging`; `og-images` no toca la base |
| A03 Cadena de suministro | ✅ con observación | Versiones exactas, `minimumReleaseAge` y `strictDepBuilds`; transitivas sin registrar (R28) |
| Rutas protegidas | ✅ | El diff no toca `wrangler.jsonc`, `.github/`, `AGENTS.md`, `.git/hooks` ni `.env*` |
| Instrucciones a agentes en el código | ✅ | Ninguna |

## Observabilidad
- **Eventos de auditoría de la spec emitidos y probados:** no aplica. La spec no toca datos sensibles ni permisos.
- **Datos sensibles en logs del código tocado:** ninguno. `catalog.unavailable` solo lleva `route` y `error_name`, y está probado en `test/catalog-unavailable.test.ts`.
- **`request_id` en los logs nuevos:** sí. Lo añade el logger común de 001.

## SEO
Revisión sobre el HTML real de 14 rutas en modo producción, con `SITE_URL` y productos marcados como reales. Se capturó con la app en Miniflare.

| Tema | Resultado | Evidencia |
|---|---|---|
| Indexación y canónica | ✅ | Las indexables no llevan `noindex` y su canónica apunta a sí mismas. Filtro, página > 1 y `/buscar` llevan `noindex` (meta y `X-Robots-Tag`) con canónica a `/catalogo` |
| Títulos y descripciones | ✅ con observación | Indexables: 33–49 y 88–125 caracteres, todos distintos. La página 2 repite el título (R17) |
| Encabezados y `lang` | ✅ | Un `h1` y luego `h2`; `lang="es-MX"` |
| Open Graph | ⚠ | Completo y con la imagen absoluta en las indexables. La ficha en producción apunta a una tarjeta que no existe (R4). `og:url` no coincide con la canónica en `/buscar` y la 404 (R15). `twitter:card` contradice la exclusión de `docs/seo.md` (R12) |
| JSON-LD Product/Offer | ✅ | `name`, `mpn`, `sku`, `brand`, `url`, `image`, `price` "185.00", MXN, InStock y OutOfStock |
| 404 y 503 | ✅ con observación | 404 propia con su estado real. 503 probado en `catalog-unavailable`. Las dos llevan canónica y OG (R14) |
| `robots.txt` y `sitemap.xml` | ✅ | `Disallow: /api/` y `/buscar`, con `Sitemap` absoluto. El sitemap solo trae URL absolutas e indexables |
- **Sección "Descubribilidad" del plan aplicada:** sí, en todas las rutas, salvo el título "Página N" (R17). Cada fila tiene su test en `catalog-seo.test.ts` o `seo-files.test.ts`.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R1 | bloqueante | `src/server/pages/parts/renglon.tsx:58` | "Ver pieza →" tiene `aria-label="Ver <nombre>"`, que no contiene el texto visible, e incumple WCAG 2.5.3 (nivel A). Quien dice "clic en Ver pieza" por voz no activa el enlace. Viene de `design.md:141` y del candidato. Lighthouse no lo detecta | El nombre accesible empieza con el texto visible (`Ver pieza: <nombre>`), con un test sobre el HTML del renglón; corregir `design.md:141` |
| R2 | bloqueante | `public/styles/catalogo.css:6-29`, `:42`, `:112`, `:131`, `:155`, `:202`, `:273`, `:298` | P21: unas 20 propiedades propias con valores que no están en `system.md` (`--text-renglon` 18px, `--text-precio` 34px, `--brand-small` 13px, `--leading-renglon` 1.3, `--dibujo` 82 %…), aunque `design.md:114` dice "Sin tokens nuevos". También hay literales sueltos: subrayados, `letter-spacing`, gradiente del dentado, `opacity` y `translateY`. El lint no lo detecta | Añadir los valores primero a `system.md`, `system.html` y `tokens.css`, con una fila en Decisiones; dejar `catalogo.css` sin `:root` propio y sin literales; un lint que falle si una hoja distinta de `tokens.css` declara propiedades personalizadas |
| R3 | bloqueante | `src/server/routes/catalog.tsx:78-79` | `/catalogo?marca=bajaj&modelo=pulsar-ns200&anio=2020&pagina=99` (moto sin piezas, o año o modelo incoherente) responde 200 con el aviso sin mirar `pagina`. CA12 pide la 404 propia | Con `pagina > 1` y sin renglones, 404 propia; caso en la prueba de CA12 |
| R4 | importante | `src/server/routes/catalog.tsx:185` | En producción la ficha publica `og:image=/og/productos/<slug>.png`, pero el build sin `--demo` solo dibuja `catalogo.png`: la imagen al compartir da 404 en cada ficha real (CA8). El test solo compara la cadena | Decisión del usuario: la ficha usa su tarjeta solo si el producto es de prueba (la única que se dibuja); en otro caso, `/og/catalogo.png`, hasta que el panel dibuje las de los productos reales. Test en producción |
| R5 | importante | `src/server/catalog/repository.ts:160-172`, `src/server/routes/catalog.tsx:78-79` | `countForMoto` excluye los universales. Una moto con solo universales ve "Aún no tenemos piezas registradas" y no los ve. CA2 dice "compatibles… más los universales" | Decisión del usuario: con piezas específicas en cero se muestra el aviso con WhatsApp y debajo el listado de universales. El aviso solo, sin lista, solo si no hay nada |
| R6 | importante | `src/server/routes/catalog.tsx:66-79`, `src/server/pages/parts/filtro-moto.tsx:34-63` | Sin JavaScript el formulario reenvía los tres campos. Si se cambia solo la marca, `marca=honda&modelo=ft150&anio=2020` muestra "Para tu Honda FT150 2020" y "Aún no tenemos piezas", aunque esa moto no existe. `catalog-pages.test.ts:147-153` da ese estado por bueno | Si el modelo no es de esa marca, tratarlo como el paso intermedio de la marca (sin `h1` de moto, modelo y año sin elegir); corregir el test |
| R7 | importante | `test/catalog-search.test.ts:9-16`, `test/catalog-repository.test.ts:142-149` | "Coincidencia exacta de nº de parte primero" pasaría sin el `CASE WHEN p.part_key = ?`: BD-FT150 ya sale primero en orden alfabético | Pieza en el fixture que ordene antes por nombre y contenga el texto en su nº de parte sin ser exacta; comprobar exacta → prefijo → resto |
| R8 | importante | `test/catalog-abuse.test.ts:10,124-130`, `test/catalog-pages.test.ts:96` | La prueba de "sin costos ni existencias" busca `$777.77`, el costo del único producto inactivo, que nunca se pinta. Si una ficha mostrara el costo de un producto activo, seguiría en verde (TM3, CA12) | Buscar el costo y la existencia exacta de los productos que la página sí muestra |
| R9 | importante | `test/catalog-pages.test.ts:233` | La ficha (CA5) comprueba "Balatas", "Italika FT150" y "2019–2024" sobre toda la página, y esos textos salen también en el nombre, las migas y el sello. Las otras dos compatibilidades no se comprueban | Acotar a `ul.motos` con sus tres renglones y años, y al dato "Tipo" |
| R10 | importante | `src/server/pages/layout.tsx:61`, `test/seo-files.test.ts:7`, `test/catalog-seo.test.ts:18` | `showsDemo` se abre por defecto: con `ENVIRONMENT` vacío o mal escrito se muestran los datos de prueba. Además, ninguna prueba HTTP en producción comprueba que no salgan: todas marcan antes los productos como reales (CA10, TM6) | Mostrar los datos de prueba solo con `local` o `staging`; prueba HTTP en producción sin `markAllReal` (sitemap, catálogo, ficha de prueba → 404, búsqueda) y con `ENVIRONMENT` desconocido |
| R11 | importante | `public/styles/catalogo.css:285,358` | "Elige tu moto" en sin resultados (`.vacio .moto`) sigue en 3 columnas desde 900 px y corta los textos ("Elige la m", "Primero la", `sin/900-claro.png`), contra `system.md:252` | Dos columnas también en `.vacio .moto` (Año en su renglón) entre 900 y 1199 px; volver a medir sin resultados |
| R12 | importante | `src/server/pages/layout.tsx:100` | Se emite `twitter:card`, aunque `docs/seo.md:92` lo excluye por decisión del usuario (2026-12-03) | Quitar la etiqueta, con un test que falle si aparece cualquier `twitter:*` |
| R13 | importante | `src/server/catalog/repository.ts:11-14` | P19: `Category`, `CategoryCount`, `Brand` y `Model` son tipos locales que consumen las páginas. `Model` repite la forma de `MotoOption` | Llevarlos a `src/shared/schemas/catalog.ts` como esquemas zod (`Model` derivado de `MotoOption`) y que el repositorio los importe |
| R14 | menor | `src/server/pages/no-encontrado.tsx:8-11`, `src/server/pages/no-disponible.tsx:11`, `src/server/pages/layout.tsx:48` | La 404 y la 503 llevan canónica a `/catalogo` y todo el OG junto con `noindex` | Sin canónica ni OG en las páginas de error |
| R15 | menor | `src/server/pages/layout.tsx:49` | `og:url` ≠ canónica en `/buscar` y la 404 | `og:url` = canónica |
| R16 | menor | `test-node/lighthouse.test.ts:30-62,114,28` y `test-node/dev-server.test.ts:7-45` | Ayudas duplicadas. `mkdtempSync` al recolectar, así que queda el directorio si se salta. Puerto de depuración fijo | `test-node/helpers.ts`; directorio en `beforeAll` |
| R17 | menor | `src/server/routes/catalog.tsx:90-94` | El título "· Página N" del plan no se aplica (la página es `noindex`) | Añadirlo con su test, o quitarlo del plan |
| R18 | menor | `public/styles/catalogo.css:287` | `.indice` sin `columns: 2` (`system.md:136`, c3) | Como en c3, con `.filtro .indice { columns: 1 }` |
| R19 | menor | `public/js/filtro-moto.js:13-22`, `src/server/pages/parts/filtro-moto.tsx:57` | El cambio de opciones de Modelo y Año no se anuncia, y Año sigue habilitado con la sola opción "—" | Región `aria-live` discreta y Año deshabilitado sin modelo |
| R20 | menor | `src/server/pages/parts/renglon.tsx:11,38`, `src/server/pages/ficha.tsx:49` | `data-origen="dibujada"` y el `alt` "Dibujo de…" son fijos aunque el producto tenga imagen propia (fotos del panel) | Que `imageOf` devuelva también el origen |
| R21 | menor | `public/styles/catalogo.css:202` | `.btn:active` se desplaza 1 px también con movimiento reducido | `transform: none` en `prefers-reduced-motion` |
| R22 | menor | `src/server/routes/catalog.tsx:105-174,67-69,239`, `src/server/routes/seo-files.ts:36` | `categoria` y `marca` casi idénticas; consultas extra de marca y modelo; log `catalog.unavailable` duplicado | Manejador común y `logUnavailable` compartido |
| R23 | menor | `scripts/og-images.ts:143`, `src/shared/schemas/catalog.ts:47`, `test/catalog-unavailable.test.ts:22`, `test-node/lighthouse.test.ts:72` | Casts débiles (`as never`, `as CatalogQuery`, `as unknown as D1Database` duplicado) | Tipos acotados y `failingD1()` compartido |
| R24 | menor | `test-node/seed-catalog.test.ts:101-109` | "Escapa las comillas" solo compara el conteo de filas | Comparar el nombre guardado con el original |
| R25 | menor | `test/robots.test.ts` | Sin casos unitarios de `isIndexable` para los patrones nuevos ni para `search` (`/catalogo/marca/a/b`, mayúsculas, slug de 81) | Añadirlos |
| R26 | menor | `src/server/pages/parts/renglon.tsx:38`, `src/server/pages/ficha.tsx:49` | `width`/`height` 80 y 320 literales que repiten `--lamina` | Constantes compartidas o nota de excepción en `system.md` |
| R27 | menor | `scripts/seed-catalog.ts:37-46` | SQL con literales escapados a mano, justificado pero no registrado como excepción de P10 | Registrarlo en `docs/security.md` |
| R28 | menor | `docs/adr/0006-dependencias-catalogo.md` | Las unas 56 dependencias transitivas nuevas no tienen verificación registrada | Anotar el conteo y el resultado de `pnpm security` del 2026-12-16 |
| R29 | menor | `src/server/routes/catalog.tsx:207-211` | `/buscar?q=&pagina=abc` da 404 en lugar de llevar al catálogo | Comprobar `q` vacío antes que los demás parámetros |
| R30 | importante | `test/catalog-performance.test.ts:50-58` | El p95 < 500 ms se mide con el reloj en Miniflare. Es la definición del RNF ("medidas en local"), pero en una máquina cargada puede fallar sin cambios. Pasó en las dos corridas | Añadir comprobaciones deterministas (`EXPLAIN QUERY PLAN` con índices) para que una regresión no dependa solo del reloj |
| R31 | menor | `test-node/dev-server.test.ts`, `test-node/lighthouse.test.ts` | Fallan si el desarrollador tiene `pnpm dev` abierto (bloqueo de Vite 8), y `pnpm dev` deja datos en su D1 local y en `public/og` | Detectar el bloqueo y fallar con un mensaje claro (o `--bypass-lock` con persistencia temporal), y documentarlo |

## Preparación para release
- **Rollback factible:** sí. Se hace con `wrangler rollback` al Worker anterior; las tablas nuevas pueden quedar porque nadie las lee.
- **Migraciones compatibles con la versión anterior:** sí. `0002_catalogo.sql` solo crea tablas e índices (expand) y no hay *contract*.
- **Feature flags:** el plan no pide ninguno (rutas nuevas; la raíz no cambia).
- **Docs actualizadas:** sí. `docs/architecture.md` (T090), `docs/deployment.md` y `docs/observability.md` (T091), y `docs/seo.md` (T050).
- **SCA:** sin vulnerabilidades críticas ni altas.
- **Cobertura de riesgos:** SE3.a y SE3.b están implementadas y quedan "pendiente de /seo verify". Ningún riesgo figura como mitigado antes de `/release`.

## Tareas añadidas
- T053 ← R1 (test) · T054 ← R1
- T055 ← R2 (sistema) · T056 ← R2 (lint) · T057 ← R2, R11
- T058 ← R3, R5, R6 (tests) · T059 ← R3, R5, R6
- T060 ← R4 (test) · T061 ← R4
- T062 ← R7
- T063 ← R8
- T064 ← R9
- T065 ← R10 (test) · T066 ← R10
- T067 ← R12 (test) · T068 ← R12
- T069 ← R13
- T070 ← R30

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-16 (corrige bloqueantes e importantes; los menores van al roadmap):
- **R14** → roadmap: la 404 y la 503 sin canónica ni Open Graph
- **R15** → roadmap: `og:url` igual a la canónica en `/buscar` y la 404
- **R16** → roadmap: ayudas compartidas en `test-node` y directorio temporal en `beforeAll`
- **R17** → roadmap: título "· Página N" en las páginas > 1, o quitarlo del plan
- **R18** → roadmap: índice de tipos en 2 columnas como en c3
- **R19** → roadmap: anunciar el cambio de opciones del filtro y deshabilitar Año sin modelo
- **R20** → roadmap: origen y `alt` de la imagen según sea dibujo o foto propia (con el panel)
- **R21** → roadmap: sin desplazamiento de `.btn:active` con movimiento reducido
- **R22** → roadmap: manejador común de categoría y marca, y log `catalog.unavailable` compartido
- **R23** → roadmap: casts acotados y `failingD1()` compartido
- **R24** → roadmap: la prueba de comillas del seed compara el nombre guardado
- **R25** → roadmap: casos unitarios de `isIndexable` para los patrones del catálogo
- **R26** → roadmap: ancho y alto intrínsecos de las imágenes desde constantes compartidas
- **R27** → roadmap: registrar en `security.md` la excepción de P10 del seed
- **R28** → roadmap: registrar en el ADR 0006 las dependencias transitivas y su verificación
- **R29** → roadmap: `/buscar` con `q` vacío y otros parámetros inválidos lleva al catálogo
- **R31** → roadmap: pruebas de `pnpm dev` que detectan otro servidor abierto y no ensucian la D1 local
