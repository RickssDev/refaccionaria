---
status: proposed
updated: 2026-12-30
---

# SEO técnico de Refaccionaria Web

Fuente de verdad de lo que un buscador puede rastrear, indexar e interpretar del sitio público y de
cómo se ve al compartirlo (`shared/contract.md` → "SEO técnico"). Los temas que se comprueban están
en `shared/seo-checklist.md`; aquí van las reglas del sitio, el estado de cada ruta y las brechas.
No incluye palabras clave, estrategia de contenido ni enlaces externos.

## Reglas del sitio
- URL canónica: TODO(init): aún no hay dominio · variante única: sin `www`, sin barra final
  (las demás redirigen con `301`/`308`). Se fija en `.ai/project.yaml → seo.site_url`.
- Idiomas: solo `es-MX` (`<html lang="es-MX">`), sin `hreflang` (decisión del usuario, 2026-12-03).
- Renderizado: hybrid — landing, catálogo, páginas de categoría/marca y fichas de producto con HTML
  generado por el Worker en cada petición (React SSR o JSX de Hono, se decide en la spec del
  catálogo); acceso, cuenta e inicios de los paneles también con HTML del servidor (spec 004,
  [ADR 0008](adr/0008-paginas-de-cuenta-en-el-servidor.md)); carrito y checkout como SPA React (decisión
  del usuario, 2026-12-03).
- No se indexa: carrito, checkout, cuenta del cliente, paneles admin y empleado, login y
  recuperación, resultados del buscador interno con texto libre, 404, staging y vistas previas
  (decisión del usuario, 2026-12-03) — mecanismo: `<meta name="robots" content="noindex">` en las
  páginas y `X-Robots-Tag: noindex` en staging, vistas previas y la API.
- Páginas de categoría y marca (filtros con URL propia, p. ej. `/catalogo/llantas`,
  `/catalogo/marca/italika`) sí se indexan; combinaciones de filtros por parámetros, no
  (canónica a la página base).
- Páginas de error: 404 propia del Worker con estado `404`; rutas privadas sin sesión → redirección
  a `/login`; ambas con `noindex` y fuera del sitemap.
- Archivos generados: `robots.txt` y `sitemap.xml` por el servidor (Worker), construidos desde la
  URL canónica y los productos activos en D1.
- Compartir: Open Graph sí; tarjetas `twitter:*` no; imagen general 1200×630 para landing y
  catálogo; imagen por ficha de producto generada desde la tarjeta del sistema de diseño (foto,
  nombre, precio) (decisión del usuario, 2026-12-03).
- Íconos: la "R" sobre las cuatro franjas (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`);
  `theme-color` `#141211`, el negro de la barra (spec 006). No se usan el nombre ni el logo de referencia
  (decisión del usuario, 2026-12-24).
- Datos estructurados: `AutoRepair` (negocio local: nombre, dirección, horario, teléfono) en la
  landing; `Product` + `Offer` (precio en MXN, disponibilidad, marca, SKU/nº de parte) en cada
  ficha (decisión del usuario, 2026-12-03).
- Presupuesto: rutas indexables usables sin JavaScript; JS por ruta pública ≤ 100 KB gzip
  (confirmado por la spec 003: el catálogo carga solo `/js/filtro-moto.js`, ~1 KB, y funciona sin
  él) · Lighthouse SEO ≥ 90 (`test-node/lighthouse.test.ts`).

## Inventario de rutas
| Ruta | Indexable | Título | Descripción | Canónica | `h1` | Open Graph | Datos estructurados | Evidencia |
|---|---|---|---|---|---|---|---|---|
| `/` | sí, solo en producción con `SITE_URL` y sin parámetros; si no, `noindex` | ✅ "Refaccionaria · Refacciones para tu moto" | ✅ propia | ✅ absoluta solo con `SITE_URL` | ✅ uno: "Refacciones para tu moto y cuatrimoto" | ✅ `/og/portada.png`, con el mismo texto que el `h1` y su texto alterno | ✅ `AutoRepair` (datos de prueba hasta tener los del negocio) | `test/home-seo.test.ts`, `test/home-abuse.test.ts`, `test-node/og-images.test.ts`, `test-node/lighthouse.test.ts` |
| `/catalogo` | sí, en producción y sin parámetros | ✅ "Catálogo de refacciones para moto · Refaccionaria" | ✅ propia | ✅ `SITE_URL/catalogo` | ✅ uno | ✅ imagen general | ➖ | `test/catalog-seo.test.ts`, `test-node/lighthouse.test.ts` (SEO ≥ 90) |
| `/catalogo?marca=…&modelo=…&anio=…`, `?pagina=N` | no (`noindex`) | ✅ propio | ✅ propia | ✅ a la base (`/catalogo`, o su categoría o marca) | ✅ uno | ✅ imagen general | ➖ | `test/catalog-seo.test.ts` |
| `/catalogo/[categoria]` | sí | ✅ "<Título> · Refaccionaria" | ✅ propia | ✅ absoluta | ✅ uno | ✅ imagen general | ➖ | `test/catalog-seo.test.ts` |
| `/catalogo/marca/[marca]` | sí | ✅ "Refacciones para <Marca> · Refaccionaria" | ✅ propia | ✅ absoluta | ✅ uno | ✅ imagen general | ➖ | `test/catalog-seo.test.ts` |
| `/producto/[slug]` | sí | ✅ "<Nombre> <nº de parte> · Refaccionaria" | ✅ propia con precio | ✅ absoluta | ✅ uno | ✅ imagen por producto | ✅ `Product` + `Offer` | `test/catalog-seo.test.ts`, `test/catalog-abuse.test.ts`, `test-node/lighthouse.test.ts` |
| `/aviso-de-privacidad` | sí | no determinado | no determinado | no determinado | no determinado | no determinado | ➖ | sin build |
| `/buscar?q=` | no (búsqueda interna, `noindex`; `Disallow` en `robots.txt`) | ✅ "Resultados para «…» · Refaccionaria" | ✅ propia | ✅ `SITE_URL/catalogo` | ✅ uno | ✅ imagen general | ➖ | `test/catalog-seo.test.ts`, `test/catalog-search.test.ts` |
| `/robots.txt` | archivo | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | `test/seo-files.test.ts`: en producción con `SITE_URL` permite lo público, bloquea `/api/` y `/buscar` y enlaza el sitemap; si no, `Disallow: /` |
| `/sitemap.xml` | archivo | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | `test/seo-files.test.ts`: portada, catálogo, categorías, marcas y fichas activas; 503 en texto plano si D1 falla (`test/catalog-unavailable.test.ts`) |
| 404 propia (fuera de `/api`) | no (`noindex`) | ✅ | ✅ | ➖ | ✅ uno | ✅ imagen general | ➖ | `test/errors.test.ts`, `test/catalog-abuse.test.ts` |
| `/carrito`, `/checkout` | no (privada) | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | sin build |
| `/login` | no (acceso, `noindex`; sin `Disallow`) | ✅ "Entra a tu cuenta · Refaccionaria" | ✅ propia | ➖ | ✅ uno | ✅ imagen general | ➖ | `test/account-seo.test.ts` |
| `/registro` | no (acceso, `noindex`; sin `Disallow`) | ✅ "Crea tu cuenta · Refaccionaria" | ✅ propia | ➖ | ✅ uno | ✅ imagen general | ➖ | `test/account-seo.test.ts` |
| `/cuenta`, `/contrasena`, `/empleado`, `/admin`, `/admin/personal`, `/admin/personal/alta` | no (privadas, `noindex` y `no-store`) | ✅ el de cada pantalla | ✅ propia | ➖ | ✅ uno | ✅ imagen general | ➖ | `test/account-seo.test.ts`, `test/account-pages.test.ts` |
| `/recuperar`, `/recuperar/nueva`, `/login/google/unir` | no (acceso, `noindex` y `no-store`) | ✅ el de cada pantalla | ✅ propia | ➖ | ✅ uno | ✅ imagen general | ➖ | `test/account-seo.test.ts`, `test/google-link.test.ts` |
| `/productos`, `/productos/nueva`, `/productos/:slug`, `/productos/:slug/editar` | no (privadas, `noindex` y `no-store`; fuera del mapa del sitio) | ✅ el de cada pantalla | ✅ propia | ➖ | ✅ uno | ✅ imagen general | ➖ | `test/products-store.test.ts` |
| `/confirmar-correo` | no (privada, `noindex` y `no-store`) | ✅ "Confirma tu correo · Refaccionaria" | ✅ propia | ➖ | ✅ uno | ✅ imagen general | ➖ | `test/confirm-email.test.ts` |
| `/recuperar/enlace`, `/confirmar`, `/login/google`, `/login/google/regreso` | no (solo redirigen, `noindex` y `no-store`) | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | `test/account-seo.test.ts`, `test/google-login.test.ts` |

## Brechas
Verificadas sobre la respuesta de `pnpm dev` y las pruebas de la spec 001 (review 001/R25, 2026-12-09).

### SE1 · baja — Sin íconos del sitio ni `theme-color`
Evidencia original (2026-12-09): el HTML de `/` no tenía `<link rel="icon">`, `apple-touch-icon` ni
`theme-color`, y `GET /favicon.ico` respondía 404. Hoy: `test/home-seo.test.ts` y
`test-node/icons.test.ts`.
Correcciones:
- SE1.a Monograma provisional (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`, `favicon.ico`) → objetivo 2 (portada) — estado: implementada (v0.3.0), pendiente de `/seo verify` en producción
- SE1.b `theme-color` del sistema de diseño → objetivo 2 (portada) — estado: implementada (v0.3.0), pendiente de `/seo verify` en producción

### SE2 · media — La raíz no tiene Open Graph
Evidencia original (2026-12-09): el HTML de `/` no tenía `og:*`; era la página "en construcción".
Hoy: `test/home-seo.test.ts`.
Correcciones:
- SE2.a `og:title`, `og:description`, `og:url` e imagen 1200×630 en la landing → objetivo 2 (portada) — estado: implementada (v0.3.0), pendiente de `/seo verify` en producción

### SE3 · media — `robots.txt` y `sitemap.xml` no existen
Evidencia: `GET /robots.txt` y `GET /sitemap.xml` responden 404 (con `noindex`). La spec 001 los
deja fuera de alcance; dependen del dominio.
Correcciones:
- SE3.a `robots.txt` generado por el Worker desde `SITE_URL` → objetivo 2 (catálogo) — estado: implementada (v0.2.0), pendiente de `/seo verify` en producción
- SE3.b `sitemap.xml` con las rutas indexables y los productos activos → objetivo 2 (catálogo) — estado: implementada (v0.2.0), pendiente de `/seo verify` en producción

## Brechas por confirmar
- URL canónica, `robots.txt` y `sitemap.xml` absolutos — depende de: dominio del cliente — cómo confirmarla: fijar `seo.site_url` y ejecutar `/seo audit` sobre la build.
- Staging con `noindex` — depende de: crear el entorno de staging (RD1.a) — cómo confirmarla: `/seo verify` tras el primer despliegue a staging.

## Verificación en producción
| Fecha | Comprobación | Resultado | Evidencia |
|---|---|---|---|

## Exclusiones deliberadas
- Sin etiquetas `twitter:*`: Open Graph basta para WhatsApp y Facebook — decisión del usuario, 2026-12-03.
- Un solo idioma (es-MX), sin `hreflang` — decisión del usuario, 2026-12-03.
- Sin `BreadcrumbList` — decisión del usuario, 2026-12-03.
- Sin analítica por ahora (costo cero y privacidad) — supuesto de /init, confirmar.

## Pendientes operativos
- Dominio propio y URL canónica.
- Alta en Google Search Console y envío del sitemap al salir a producción.
- Perfil de Google Business del taller (coherente con los datos de `AutoRepair`).
- Logo definitivo para íconos e imagen al compartir.
- Imagen al compartir de los productos reales: hoy solo se dibujan las de los datos de prueba
  (`scripts/og-images.ts`) y las fichas reales usan la general del catálogo. El panel de admin podrá
  generar la propia al dar de alta un producto (spec 003).

## Historial
| Fecha | Cambio | Origen |
|---|---|---|
| 2026-12-30 | Rutas de "Productos" en el inventario; ninguna se indexa. Las piezas ocultas salen del mapa y su página da 404 | spec 007, T082 |
| 2026-12-29 | Rutas de recuperar, confirmar y Google en el inventario; ninguna se indexa | spec 005, T073 |
| 2026-12-28 | `h1` de la portada, íconos, color de tema e imagen al compartir del diseño nuevo; las rutas y lo que se indexa no cambian | spec 006, T072 |
| 2026-12-23 | Rutas de acceso, cuenta y paneles en el inventario; `robots.txt` no las bloquea para que se lea su `noindex` | spec 004, T061 |
| 2026-12-22 | Inventario de `/` con la portada; SE1.a, SE1.b y SE2.a implementadas | spec 002, T050 |
| 2026-12-16 | Inventario del catálogo, la ficha, `/buscar`, `robots.txt` y `sitemap.xml`; SE3.a y SE3.b implementadas; presupuesto de JS confirmado | spec 003, T050 |
| 2026-12-09 | Inventario de `/` y brechas SE1–SE3 | review 001 (R25), T074 |
| 2026-12-03 | Documento creado | /init |
