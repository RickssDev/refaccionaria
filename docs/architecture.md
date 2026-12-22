---
status: proposed
updated: 2026-12-03
---

# Arquitectura de Refaccionaria Web

## Resumen
Un único Cloudflare Worker (Hono) que sirve la API, las páginas públicas (landing, catálogo,
ficha de producto) como HTML del servidor y las SPA React de los paneles (admin, empleado,
cliente) y del carrito. Datos en D1. Integra Mercado Pago Checkout Pro, Google OIDC y un chatbot
con Claude. Es una de las dos propuestas para el cliente; la app offline vive en
`refaccionaria-escritorio` y no se sincroniza con esta (decisión del usuario, 2026-12-03).

## Diagrama de componentes
```mermaid
flowchart LR
  V[Visitante / cliente] --> PUB[Páginas públicas: HTML del servidor]
  V --> SPA[SPA: carrito, cuenta]
  A[Admin / empleado] --> PAN[SPA: paneles]
  PUB --> API[API Hono]
  SPA --> API
  PAN --> API
  API --> D1[(D1)]
  API --> BOT[Chatbot: AI SDK + herramientas]
  API -- Checkout Pro + webhook --> MP[Mercado Pago]
  API -- OIDC --> G[Google]
  BOT -- API --> CL[Claude: Anthropic]
  API -. recuperación de contraseña .-> MAIL[Correo con plan gratuito: TODO]
```

## Módulos
| Módulo | Ruta | Responsabilidad | Depende de | Estado |
|---|---|---|---|---|
| Entrada del Worker | `src/server/index.ts`, `src/server/app.ts` | `createApp()`: orden de middlewares, rutas, 404/`onError` y estáticos | Middlewares, rutas | en uso (001) |
| Middlewares | `src/server/middleware` | `request-id`, `request-log`, `security-headers`, `robots` (noindex y canónica) | Observabilidad | en uso (001) |
| Errores | `src/server/errors.ts` | `{ error: { code, message } }` con `request_id`, sin trazas; fuera de `/api`, la 404 es la página HTML propia (003) | Esquemas, Páginas | en uso (001, 003) |
| Estáticos | `src/server/assets.ts` | Sirve `ASSETS` tras los middlewares (`run_worker_first`); un archivo que falta responde la 404 común | Errores | en uso (001, 003) |
| Rutas | `src/server/routes` | `/api/health`, catálogo (`catalog.tsx`: `/catalogo`, categoría, marca, `/producto/:slug`, `/buscar`; 503 y log `catalog.unavailable` si D1 falla), la portada (`home.tsx`: `/`, siempre 200; si D1 falla o tarda más de 2 s sale sin productos y con el mismo log), `seo-files.ts` (`robots.txt`, `sitemap.xml`) y registro de rutas públicas | Esquemas, Catálogo, Páginas | en uso (001, 002, 003); sesión, carrito, pedidos, pagos y envíos en specs futuras |
| Catálogo | `src/server/catalog` | `repository.ts`: consultas preparadas de solo lectura (listado, filtro por moto, búsqueda normalizada por texto, por moto o ambos, ficha, más pedidos por ventas netas de 30 días y categorías de la portada, opciones del filtro, sitemap); solo activos, disponibilidad por suma de movimientos, sin costo; excluye datos de prueba en producción | D1, Esquemas, Dominio | en uso (002, 003) |
| Páginas públicas | `src/server/pages` | HTML del servidor con JSX de Hono ([ADR 0005](adr/0005-paginas-publicas-jsx-hono.md)): `layout.tsx` (metadatos, Open Graph, JSON-LD escapado), portada (`portada.tsx`), catálogo, ficha, búsqueda, 404 y 503, y piezas en `parts/` | Sistema de diseño, Configuración | en uso (001, 002, 003) |
| Observabilidad (servidor) | `src/server/observability` | Logger JSON con niveles y `request_id` | Redacción | en uso (001) |
| Observabilidad (compartida) | `src/shared/observability` | Redacción de datos personales en logs | — | en uso (001) |
| Esquemas | `src/shared/schemas` | Contrato zod entre cliente, servidor y D1 (P19) | — | en uso (001) |
| Dominio | `src/shared/domain` | Sin E/S: `money.ts` (formato de centavos enteros) y `normalize.ts` (clave de búsqueda) | — | en uso (003) |
| Configuración del negocio | `src/shared/config` | `negocio.ts`: nombre, dirección, horario, teléfono, WhatsApp, promesas, servicios, destacados y anaquel (de prueba, `datosDePrueba`) y `whatsappUrl` | — | en uso (002, 003) |
| Chatbot | `src/server/chat` | Agente con herramientas de solo lectura + solicitar asesor | AI SDK, Anthropic | futuro |
| SPA | `src/client` | Esqueleto React; carrito, cuenta y paneles después | Esquemas, sistema de diseño | esqueleto (001) |
| Estilos y recursos | `public/styles`, `public/fonts`, `public/img`, `public/js` | `tokens.css`, `catalogo.css`, `portada.css`, fuentes propias, dibujos de categorías y productos, dos fotos de muestra, íconos del sitio, y `filtro-moto.js` y `portada.js` (mejora progresiva, ~1 y ~3 KB) | — | en uso (001, 002, 003) |
| Migraciones | `migrations/` | SQL de D1 escrito a mano (`0001_app_meta.sql`, `0002_catalogo.sql`, `0003_ventas_por_fecha.sql`) | — | en uso (001, 002, 003) |
| Herramientas | `scripts/` | `check-deps.mjs` (dependencias contra los ADR 0004, 0006 y 0007), `security.mjs` (escaneos en Docker), `seed-catalog.ts` (datos de prueba en la D1 local o de staging, nunca producción) `og-images.ts` (imágenes al compartir con satori y resvg, [ADR 0006](adr/0006-dependencias-catalogo.md)) e `icons.ts` (íconos desde `favicon.svg`) | Docker, wrangler | en uso (001, 002, 003) |

Configuración: `wrangler.jsonc` (ruta protegida) con `assets.binding: ASSETS`,
`run_worker_first: true` (cabeceras y `request_id` en toda respuesta, a costa de una invocación
del Worker por archivo estático), `not_found_handling: none`, D1 `DB`, sin telemetría ni mapas de
código subidos. Los comandos (`dev`, `test`, `lint`, `typecheck`, `build`, `security`) viven en
`package.json` y se describen en `AGENTS.md`.

## Flujo principal
El visitante navega por el catálogo (HTML del servidor) → elige su moto o busca por nº de parte
→ agrega piezas a la "nota" (carrito) → inicia sesión (correo o Google) → elige envío por CP →
paga en Checkout Pro o elige "efectivo en tienda" (ticket con folio). El webhook de Mercado Pago,
verificado, marca el pedido como pagado y genera los movimientos de inventario y la auditoría.
El admin y los empleados gestionan inventario, precios, promociones, gastos, nómina semanal y
pedidos desde los paneles.

## Datos
- Motor: Cloudflare D1 (SQLite). Migraciones SQL versionadas en `migrations/` (P8).
- Acceso: SQL directo con consultas preparadas de D1 (`prepare().bind()`), validación zod de las
  filas en la frontera y sin ORM ([ADR 0004](adr/0004-stack-base.md)). Las reglas de ESLint y semgrep
  rechazan SQL armado con texto.
- Entidades: Producto (nº de parte y su marca, categoría, precio y costo en centavos, imagen,
  universal, activo, de prueba), Categoría, Marca y Modelo de moto (con rango de años),
  Compatibilidad (producto → modelo con años) — en uso desde la spec 003, sin existencia guardada:
  la disponibilidad sale de la suma de los movimientos, que no se editan ni se borran (P12); Proveedor, Movimiento de inventario,
  Pedido/Venta y líneas, Pago, Gasto, Empleado, Periodo y pago de nómina semanal,
  Promoción/Cupón, Zona de envío (CP → costo), Usuario, Sesión, Evento de auditoría.
- Identificadores: UUID v7.

## Integraciones externas
| Servicio | Uso | Costo |
|---|---|---|
| Mercado Pago Checkout Pro | Pagos con tarjeta; sandbox en local | comisión por venta |
| Google OIDC | Iniciar sesión con Google | gratis |
| Anthropic (Claude Haiku 5.5 por defecto) | Chatbot | por uso (ya pagado) |
| Correo transaccional | Recuperar contraseña, confirmaciones | TODO(init): proveedor con plan gratuito (ADR) |
| Túnel de Cloudflare (`cloudflared`) | Exponer el Worker local para webhooks | gratis, solo dev |

## Frontend
- Componentes y organización: React + TSX con Vite; componentes propios sobre tokens.
- Estado: estado del servidor con una librería de *queries* (por decidir en spec 001); estado local mínimo.
- Routing: páginas públicas resueltas por Hono en el servidor; SPA con router del cliente.
- Design tokens / sistema de diseño: [docs/design/system.md](design/system.md).
- Accesibilidad: WCAG 2.2 AA (P20).

## Backend
- Contratos de API: esquemas zod en `src/shared/schemas` (P19); rutas Hono tipadas.
- Autenticación y autorización: sesión propia en cookie (`HttpOnly`, `Secure`, `SameSite=Lax`
  para permitir el regreso de Google y Mercado Pago) + Google OIDC; roles admin/empleado/cliente
  en middleware (P9). Detalle en [security.md](security.md).
- Observabilidad: resumen; el detalle vive en [observability.md](observability.md).
- Seguridad: límites de peticiones por IP y sesión, CSP, verificación de origen en mutaciones, webhooks firmados.

## Contrato entre capas
- Fuente de verdad: `src/shared/schemas` (zod) y los tipos que infiere.
- Versionado: mismo repo y mismo despliegue; un cambio incompatible actualiza cliente y servidor en el mismo cambio.
- Cómo se regenera: no se genera; `pnpm typecheck` (`wrangler types` + `tsc -b`) detecta incompatibilidades.

## Despliegue
Hoy todo corre en local con `pnpm dev` (Vite + Worker, D1 local); los webhooks usarán un túnel. A futuro,
Cloudflare con staging y producción en el plan gratuito. Detalle en [deployment.md](deployment.md).

## Deuda técnica y riesgos observados
- Auditoría de la plantilla base (spec `001-proyecto-base`):

| Valor de la plantilla | Dónde | Regla con la que choca | Acción |
|---|---|---|---|
| Título "Vite + React" y favicon `vite.svg` | `index.html` de la plantilla | P22 (título propio por ruta) | Corregir: `src/client/index.html` propio, sin favicon de plantilla — prueba: `test-node/build-audit.test.ts` |
| `vite.svg` / `react.svg` en `public/` y `src/assets/` | plantilla de Vite | P21 (solo recursos del sistema) | Corregir: no se copian — prueba: `test-node/build-audit.test.ts` |
| Mapas de código en el build | `vite build`, `wrangler` | TM11 (divulgación del código) | Corregir: `build.sourcemap: false`, `upload_source_maps: false` — prueba: `test-node/build-audit.test.ts` |
| Telemetría de Wrangler activa | `wrangler.jsonc` | plan 001 → Decisiones (solo servicios externos aprobados: osv.dev y npm) | Corregir: `send_metrics: false` — prueba: `test-node/build-audit.test.ts` |
| `not_found_handling` y estáticos servidos antes del Worker | `wrangler.jsonc` → `assets` | P14, P22 (request id, cabeceras y noindex en toda respuesta) | Corregir: `run_worker_first: true`, `not_found_handling: "none"`; el Worker responde el 404 común — prueba: `test/security-headers.test.ts`, `test/errors.test.ts` |
| 404 de texto plano de Hono | `app.notFound` por defecto | CA12 (formato común de error) | Corregir: `notFound` y paso a estáticos con `ErrorResponse` — prueba: `test/errors.test.ts` |
| `onError` de Hono que responde el mensaje | `app.onError` por defecto | TM5 (sin detalles internos) | Corregir: 500 genérico, detalle solo al log — prueba: `test/errors.test.ts` |
| CORS | middleware `cors()` de Hono (no instalado) | TM7 (mismo origen) | Mantener sin CORS — prueba: `test/security-headers.test.ts` (preflight sin `Access-Control-Allow-Origin`) |
| `lang="en"` | `index.html` de la plantilla | P20 (WCAG 3.1.1, idioma de la página) | Corregir: `lang="es-MX"` en el SPA y en la raíz — prueba: `test-node/build-audit.test.ts`, `test/home-page.test.ts` |
| Sin `noindex` | plantilla | P22 (solo se indexa lo declarado) | Corregir: `noindex` en el SPA; `X-Robots-Tag` y meta en el Worker — prueba: `test-node/build-audit.test.ts`, `test/robots.test.ts` |

- Límites del plan gratuito (CPU por petición, operaciones de D1): medir chatbot y webhook (RD2).
- La lógica de inventario y dinero se duplica con `refaccionaria-escritorio` (ADR 0003).
