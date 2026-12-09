---
status: proposed
updated: 2026-12-09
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
  catálogo); paneles, carrito, checkout y cuenta como SPA React (decisión del usuario, 2026-12-03).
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
- Íconos: monograma provisional hasta que haya logo (`favicon.svg`, `favicon-32.png`,
  `apple-touch-icon.png`); `theme-color` del sistema de diseño.
- Datos estructurados: `AutoRepair` (negocio local: nombre, dirección, horario, teléfono) en la
  landing; `Product` + `Offer` (precio en MXN, disponibilidad, marca, SKU/nº de parte) en cada
  ficha (decisión del usuario, 2026-12-03).
- Presupuesto: rutas indexables usables sin JavaScript; JS por ruta pública ≤ 100 KB gzip
  (TODO(init): confirmar en la spec del catálogo) · Lighthouse SEO ≥ 90.

## Inventario de rutas
| Ruta | Indexable | Título | Descripción | Canónica | `h1` | Open Graph | Datos estructurados | Evidencia |
|---|---|---|---|---|---|---|---|---|
| `/` | sí, solo en producción con `SITE_URL`; si no, `noindex` | ✅ "Refaccionaria · Sitio en construcción" | ✅ propia | ✅ absoluta solo con `SITE_URL` | ✅ uno | ❌ (SE2) | ➖ `AutoRepair` llega con la portada | `test/robots.test.ts`, `test/construccion-page.test.ts`; respuesta de `pnpm dev` (2026-12-09) |
| `/catalogo` | sí | no determinado | no determinado | no determinado | no determinado | no determinado | ➖ | sin build |
| `/catalogo/[categoria]` | sí | no determinado | no determinado | no determinado | no determinado | no determinado | ➖ | sin build |
| `/catalogo/marca/[marca]` | sí | no determinado | no determinado | no determinado | no determinado | no determinado | ➖ | sin build |
| `/producto/[slug]` | sí | no determinado | no determinado | no determinado | no determinado | no determinado | no determinado | sin build |
| `/aviso-de-privacidad` | sí | no determinado | no determinado | no determinado | no determinado | no determinado | ➖ | sin build |
| `/buscar?q=` | no (búsqueda interna) | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | sin build |
| `/carrito`, `/checkout` | no (privada) | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | sin build |
| `/cuenta/*`, `/admin/*`, `/empleado/*`, `/login` | no (tras inicio de sesión) | ➖ | ➖ | ➖ | ➖ | ➖ | ➖ | sin build |

## Brechas
Verificadas sobre la respuesta de `pnpm dev` y las pruebas de la spec 001 (review 001/R25, 2026-12-09).

### SE1 · baja — Sin íconos del sitio ni `theme-color`
Evidencia: el HTML de `/` no tiene `<link rel="icon">`, `apple-touch-icon` ni `theme-color`, y
`GET /favicon.ico` responde 404.
Correcciones:
- SE1.a Monograma provisional (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`) → objetivo 2 (portada) — estado: pendiente
- SE1.b `theme-color` del sistema de diseño → objetivo 2 (portada) — estado: pendiente

### SE2 · media — La raíz no tiene Open Graph
Evidencia: el HTML de `/` no tiene `og:*`. La página "en construcción" no está pensada para
compartirse (plan 001), pero la regla del sitio pide Open Graph en la landing.
Correcciones:
- SE2.a `og:title`, `og:description`, `og:url` e imagen 1200×630 en la landing → objetivo 2 (portada) — estado: pendiente

### SE3 · media — `robots.txt` y `sitemap.xml` no existen
Evidencia: `GET /robots.txt` y `GET /sitemap.xml` responden 404 (con `noindex`). La spec 001 los
deja fuera de alcance; dependen del dominio.
Correcciones:
- SE3.a `robots.txt` generado por el Worker desde `SITE_URL` → objetivo 2 (catálogo) — estado: pendiente
- SE3.b `sitemap.xml` con las rutas indexables y los productos activos → objetivo 2 (catálogo) — estado: pendiente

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

## Historial
| Fecha | Cambio | Origen |
|---|---|---|
| 2026-12-09 | Inventario de `/` y brechas SE1–SE3 | review 001 (R25), T074 |
| 2026-12-03 | Documento creado | /init |
