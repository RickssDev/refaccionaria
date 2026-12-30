---
status: proposed
updated: 2026-12-30
---

# Arquitectura de Refaccionaria Web

## Resumen
Un único Cloudflare Worker (Hono) que sirve la API, las páginas públicas (landing, catálogo,
ficha de producto) y las de acceso, cuenta y paneles (inicio, "Personal" y "Productos") como HTML del servidor, y las SPA
React del carrito y de los paneles que lo necesiten. Datos en D1. Integra Mercado Pago Checkout Pro, Google OIDC y un chatbot
con Claude. Es una de las dos propuestas para el cliente; la app offline vive en
`refaccionaria-escritorio` y no se sincroniza con esta (decisión del usuario, 2026-12-03).

## Diagrama de componentes
```mermaid
flowchart LR
  V[Visitante / cliente] --> PUB[Páginas públicas: HTML del servidor]
  V --> SPA[SPA: carrito]
  V --> CTA[Acceso y cuenta: HTML del servidor]
  A[Admin / empleado] --> CTA
  A --> PNL[Paneles: Personal y Productos, HTML del servidor]
  PNL --> D1
  A --> PAN[SPA: paneles futuros]
  CTA --> D1
  PUB --> API[API Hono]
  SPA --> API
  PAN --> API
  API --> D1[(D1)]
  API --> BOT[Chatbot: AI SDK + herramientas]
  API -- Checkout Pro + webhook --> MP[Mercado Pago]
  CTA -- OIDC --> G[Google]
  BOT -- API --> CL[Claude: Anthropic]
  CTA -- enlaces y avisos --> MAIL[Correo: Resend; bandeja simulada en local]
```

## Módulos
| Módulo | Ruta | Responsabilidad | Depende de | Estado |
|---|---|---|---|---|
| Entrada del Worker | `src/server/index.ts`, `src/server/app.ts` | `createApp()`: orden de middlewares, rutas, 404/`onError` y estáticos | Middlewares, rutas | en uso (001) |
| Middlewares | `src/server/middleware` | `request-id`, `request-log`, `security-headers`, `robots` (noindex y canónica) y `access` (sesión, rol, origen y contraseña pendiente; toda ruta es privada salvo las declaradas públicas) | Observabilidad, Autenticación | en uso (001, 004) |
| Autenticación | `src/server/auth` | `password.ts` (scrypt y contraseña temporal), `session.ts` (sesiones y cookie), `throttle.ts` (límites y bloqueos), `users.ts` (cuentas y operaciones de personal) ([ADR 0009](adr/0009-autenticacion-propia.md)); `links.ts` (enlaces de los correos y uniones pendientes), `recovery.ts` (contraseña nueva en una transacción), `google.ts` (código con PKCE y comprobación del `id_token`), `google-accounts.ts` (entrar, crear, unir o rechazar) y `notice.ts` (avisos de un solo uso) ([ADR 0011](adr/0011-google-oidc-sin-libreria.md)) | D1, Auditoría, Correo, Esquemas | en uso (004, 005) |
| Correo | `src/server/mail` | `mailer.ts` elige la salida (bandeja en local, Resend con sus variables, ninguna sin ellas), `send.ts` envía y registra sin fallar la operación, `templates.tsx` (recuperar, confirmar y avisos), `site-url.ts` (origen de los enlaces) ([ADR 0012](adr/0012-correo-transaccional.md)) | Observabilidad, Configuración | en uso (005) |
| Servicios externos | `src/server/ports.ts` | Interfaces `Mailer` y `GoogleClient`, que las pruebas sustituyen | Esquemas | en uso (005) |
| Auditoría | `src/server/audit` | `events.ts`: sentencias que anotan el evento dentro de la misma transacción que el cambio | D1 | en uso (004) |
| Permisos | `src/shared/auth` | Matriz de permisos por rol e inicio de cada rol | — | en uso (004) |
| Errores | `src/server/errors.ts` | `{ error: { code, message } }` con `request_id`, sin trazas; fuera de `/api`, la 404 es la página HTML propia (003) | Esquemas, Páginas | en uso (001, 003) |
| Estáticos | `src/server/assets.ts` | Sirve `ASSETS` tras los middlewares (`run_worker_first`); un archivo que falta responde la 404 común | Errores | en uso (001, 003) |
| Rutas | `src/server/routes` | `/api/health`, catálogo (`catalog.tsx`: `/catalogo`, categoría, marca, `/producto/:slug`, `/buscar`, que vacía lleva a `/catalogo`; 503 y log `catalog.unavailable` si D1 falla), la portada (`home.tsx`: `/`, siempre 200; si D1 falla o tarda más de 2 s sale sin productos y con el mismo log), `auth.tsx` (`/login`, `/registro`, `/salir`), `account.tsx` (cuenta, contraseña, confirmar el correo e inicios), `recover.tsx` (`/recuperar`), `google.tsx` (`/login/google`), `staff.tsx` (`/admin/personal`), `products.tsx` (`/productos`: lista, pieza, precio y estado) y `product-form.tsx` (agregar y editar), `local-mail.tsx` (correos simulados, solo en desarrollo), `seo-files.ts` (`robots.txt`, `sitemap.xml`) y registro de rutas públicas | Esquemas, Catálogo, Páginas | en uso (001 a 005); carrito, pedidos, pagos y envíos en specs futuras |
| Catálogo | `src/server/catalog` | `repository.ts`: consultas preparadas de solo lectura (listado, filtro por moto, búsqueda normalizada por texto, por moto o ambos, ficha, más pedidos por ventas netas de 30 días, piezas por categoría para la portada y el catálogo, opciones del filtro, sitemap); solo activos, disponibilidad por suma de movimientos, sin costo; excluye datos de prueba en producción. Para el panel, aparte: `products.ts` (lista y pieza con costo y existencia; alta, edición, precio y estado en una transacción con su auditoría y con `version` contra cambios encimados) y `motos.ts` (marcas y modelos, y agregar uno) | D1, Esquemas, Dominio | en uso (002, 003, 006) |
| Páginas públicas | `src/server/pages` | HTML del servidor con JSX de Hono ([ADR 0005](adr/0005-paginas-publicas-jsx-hono.md)): `layout.tsx` (metadatos, Open Graph, JSON-LD escapado), portada (`portada.tsx`), catálogo, ficha, búsqueda, 404 y 503, y piezas en `parts/`: encabezado con buscador y tipos, pie, tarjeta de pieza, "Tu moto", etiquetas, íconos, tipos, marcas y cielo | Sistema de diseño, Configuración | en uso (001, 002, 003, 006) |
| Páginas de acceso y paneles | `src/server/pages/acceso`, `src/server/pages/panel`, `panel-layout.tsx` | HTML del servidor para entrar, registro, contraseña, recuperar, confirmar, unir con Google, cuenta, inicios, "Personal" y "Productos" (`panel/productos/`) ([ADR 0008](adr/0008-paginas-de-cuenta-en-el-servidor.md)); el menú del panel sale del rol en el servidor; funcionan sin JavaScript | Sistema de diseño, Autenticación | en uso (004, 005, 006) |
| Observabilidad (servidor) | `src/server/observability` | Logger JSON con niveles y `request_id` | Redacción | en uso (001) |
| Observabilidad (compartida) | `src/shared/observability` | Redacción de datos personales en logs | — | en uso (001) |
| Esquemas | `src/shared/schemas` | Contrato zod entre cliente, servidor y D1 (P19) | — | en uso (001) |
| Dominio | `src/shared/domain` | Sin E/S: `money.ts` (centavos enteros: formato y lectura de un importe escrito), `slug.ts` (direcciones a partir de un nombre), `normalize.ts` (clave de búsqueda) e `id.ts` (UUID v7) | — | en uso (003) |
| Configuración del negocio | `src/shared/config` | `negocio.ts`: nombre, dirección, horario, teléfono, WhatsApp, promesas, servicios, destacados y los tipos de pieza del encabezado, que así salen aunque D1 falle (de prueba, `datosDePrueba`), y `whatsappUrl` | — | en uso (002, 003, 006) |
| Chatbot | `src/server/chat` | Agente con herramientas de solo lectura + solicitar asesor | AI SDK, Anthropic | futuro |
| SPA | `src/client` | Esqueleto React; carrito y paneles que lo necesiten, después | Esquemas, sistema de diseño | esqueleto (001) |
| Estilos y recursos | `public/styles`, `public/fonts`, `public/img`, `public/js` | `tokens.css` y `base.css` en todas las páginas, y `catalogo.css`, `portada.css` o `acceso.css` (acceso, cuenta y paneles), más `productos.css` en "Productos", según la página; fuentes propias (Saira y Atkinson Hyperlegible, [ADR 0010](adr/0010-direccion-atardecer-y-saira.md)), dibujos de categorías y productos, 8 fotos de tipos y 2 siluetas de muestra, logotipos de marcas de moto, íconos del sitio, y `filtro-moto.js` y `acceso.js` (mejora progresiva, ~1 y ~3 KB) | — | en uso (001 a 006) |
| Migraciones | `migrations/` | SQL de D1 escrito a mano (`0001_app_meta.sql`, `0002_catalogo.sql`, `0003_ventas_por_fecha.sql`, `0004_cuentas.sql`, `0005_google_y_enlaces.sql`, `0006_productos_panel.sql`) | — | en uso (001 a 007) |
| Herramientas | `scripts/` | `check-deps.mjs` (dependencias contra los ADR 0004, 0006 y 0007), `security.mjs` (escaneos en Docker), `seed-catalog.ts` (datos de prueba en la D1 local o de staging, nunca producción), `og-images.ts` (imágenes al compartir con satori y resvg, [ADR 0006](adr/0006-dependencias-catalogo.md); siluetas en `scripts/assets/`), `icons.ts` (íconos desde `favicon.svg`), y `create-admin.ts` y `seed-accounts.ts` (primer admin y cuentas de prueba, solo en la D1 local) | Docker, wrangler | en uso (001 a 006) |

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
- Cuentas (spec 004): `users`, `sessions` (solo el SHA-256 del token), `auth_attempts` y `auth_blocks`
  (con claves cifradas en un solo sentido, sin correo ni IP) y `audit_events`, que solo se anexa.
- Google y enlaces (spec 005): `users.google_sub` y `account_links` (recuperar, confirmar y unir; solo el SHA-256 del token, uno
  por cuenta y tipo).
- Productos en el panel (spec 007): `products.version` sube con cada cambio; quien guarda con una versión vieja no pisa el de otra persona.
- Identificadores: UUID v7.

## Integraciones externas
| Servicio | Uso | Costo |
|---|---|---|
| Mercado Pago Checkout Pro | Pagos con tarjeta; sandbox en local | comisión por venta |
| Google OIDC | Entrar con Google, solo clientes (en uso, 005; opcional) | gratis |
| Anthropic (Claude Haiku 5.5 por defecto) | Chatbot | por uso (ya pagado) |
| Resend | Recuperar contraseña, confirmar el correo y avisos (005); en local no se usa | gratis hasta 100 correos al día |
| Túnel de Cloudflare (`cloudflared`) | Exponer el Worker local para webhooks | gratis, solo dev |

## Frontend
- Componentes y organización: React + TSX con Vite; componentes propios sobre tokens.
- Estado: estado del servidor con una librería de *queries* (por decidir en spec 001); estado local mínimo.
- Routing: páginas públicas resueltas por Hono en el servidor; SPA con router del cliente.
- Design tokens / sistema de diseño: [docs/design/system.md](design/system.md).
- Accesibilidad: WCAG 2.2 AA (P20).

## Backend
- Contratos de API: esquemas zod en `src/shared/schemas` (P19); rutas Hono tipadas.
- Autenticación y autorización (en uso: correo y contraseña desde la 004; Google y recuperación desde la 005): sesión propia en cookie (`HttpOnly`, `Secure`, `SameSite=Lax`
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
