---
id: 0002
status: accepted
date: 2026-12-03
---

# ADR 0002 · Stack de la web

## Contexto
El cliente pidió una tienda en línea con landing, catálogo, carrito, promociones, envíos, pagos,
paneles y chatbot, con infraestructura sin costo. La propuesta inicial del usuario incluía
Medusa.js y Bun.

## Decisión
(decisión del usuario, 2026-12-03)
- Cloudflare Workers (plan gratuito) + Hono + React/Vite (assets del mismo Worker) + D1.
- pnpm y Node 24 LTS para herramientas; Vitest con el pool de Workers.
- Carrito, pedidos, cupones y promociones propios en Hono + D1, en vez de Medusa.js.
- Pagos: Mercado Pago Checkout Pro; sandbox durante el desarrollo local, cobros reales solo en producción.
- Envíos: tabla de zonas por código postal administrada por el admin; centro gratis.
- Chatbot: Vercel AI SDK con function calling, Claude Haiku 5.5 (`claude-haiku-5-5`) por defecto.
- Renderizado híbrido: HTML del servidor en rutas públicas, SPA en paneles (SEO).
- Versiones exactas y verificación de dependencias: tabla en la spec `001-proyecto-base`.

## Alternativas consideradas
- Medusa.js — necesita Node, Postgres y Redis; no corre en Workers y su hosting cuesta (P17).
- Bun — no está instalado y no aporta frente a pnpm con wrangler.
- Distancia real por mapa para envíos — depende de una API externa con límites.
- SPA pura — los buscadores y las vistas previas verían la misma página vacía.

## Consecuencias
- Positivas: costo de infraestructura cero; un solo despliegue; un lenguaje.
- Negativas: el carrito propio requiere construir lo que Medusa ya trae; límites de CPU del plan gratuito.
