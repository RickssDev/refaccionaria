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
| Módulo | Ruta | Responsabilidad | Depende de |
|---|---|---|---|
| Dominio | `src/shared/domain` | Productos, movimientos, ventas, gastos, nómina, promociones, envíos; cálculos en centavos (sin E/S) | — |
| Esquemas | `src/shared/schemas` | Contrato zod entre cliente, servidor y D1 | Dominio |
| API | `src/server/api` | Rutas Hono, sesión, roles, carrito, pedidos, pagos, envíos, auditoría | Dominio, D1 |
| Páginas públicas | `src/server/pages` | Landing, catálogo, ficha, aviso de privacidad, robots y sitemap | API interna |
| Chatbot | `src/server/chat` | Agente con herramientas de solo lectura + solicitar asesor | AI SDK, Anthropic |
| SPA | `src/client` | Carrito, cuenta del cliente, paneles admin y empleado | Esquemas, sistema de diseño |
| Migraciones | `migrations/` | SQL de D1 | — |

Las rutas definitivas las fija la spec `001-proyecto-base`.

## Flujo principal
El visitante navega por el catálogo (HTML del servidor) → elige su moto o busca por nº de parte
→ agrega piezas a la "nota" (carrito) → inicia sesión (correo o Google) → elige envío por CP →
paga en Checkout Pro o elige "efectivo en tienda" (ticket con folio). El webhook de Mercado Pago,
verificado, marca el pedido como pagado y genera los movimientos de inventario y la auditoría.
El admin y los empleados gestionan inventario, precios, promociones, gastos, nómina semanal y
pedidos desde los paneles.

## Datos
- Motor: Cloudflare D1 (SQLite). Migraciones SQL versionadas en `migrations/` (P8).
- Acceso: SQL parametrizado; ORM o *query builder* (p. ej. Drizzle) se decide en la spec 001 con ADR.
- Entidades: Producto (código, nº de parte, marca, categoría, medidas, precio y costo en
  centavos), Compatibilidad (marca/modelo/año), Proveedor, Movimiento de inventario,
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
- Cómo se regenera: no se genera; `pnpm typecheck` detecta incompatibilidades (comando real: spec 001).

## Despliegue
Hoy todo corre en local con `wrangler dev` (D1 local) y un túnel para los webhooks. A futuro,
Cloudflare con staging y producción en el plan gratuito. Detalle en [deployment.md](deployment.md).

## Deuda técnica y riesgos observados
- Auditoría de la plantilla base: se hace en la spec `001-proyecto-base` con esta tabla:

| Valor de la plantilla | Dónde | Regla con la que choca | Acción |
|---|---|---|---|
| TODO(init): se llena en la spec 001 | | | |

- Límites del plan gratuito (CPU por petición, operaciones de D1): medir chatbot y webhook (RD2).
- La lógica de inventario y dinero se duplica con `refaccionaria-escritorio` (ADR 0003).
