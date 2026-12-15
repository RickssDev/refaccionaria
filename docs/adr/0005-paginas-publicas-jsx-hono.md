---
id: 0005
status: accepted
date: 2026-12-15
---

# ADR 0005 · Páginas públicas con JSX de Hono

## Contexto
`docs/seo.md` y la arquitectura dejaban a la spec del catálogo (003) elegir entre React en el
servidor y JSX de Hono para el HTML de las rutas públicas (catálogo, ficha, búsqueda y después la
portada). Hoy la única página ("en construcción") es una plantilla de texto con escape a mano. Las
páginas del catálogo muestran texto que en el futuro escribirá el panel (nombres, descripciones), así
que el escape no puede depender de acordarse en cada lugar.

## Decisión
(decisión del usuario, 2026-12-15)
Las páginas públicas se escriben con el JSX de Hono (`hono/jsx`), que ya viene en `hono` 4.13.23: sin
dependencias nuevas. `tsconfig.worker.json` usa `jsxImportSource: "hono/jsx"` para `src/server`; la
SPA (`src/client`) sigue con React. El HTML se genera en cada petición, sin JavaScript necesario
(P22). La página "en construcción" puede migrar cuando la portada la sustituya (spec 002).

Comprobado con una prueba de concepto desechable el 2026-12-15: el nombre
`<script>alert(1)</script> Balatas` sale como `&lt;script&gt;…`.

## Alternativas consideradas
- **React en el servidor** (`react-dom/server`): mismos componentes que los paneles, pero más CPU por
  petición en el plan gratuito y más código en el Worker.
- **Plantillas de texto:** sin dependencias, pero cada valor se escapa a mano; un olvido es un XSS.

## Consecuencias
- Positivas: escape automático, sin dependencias nuevas, Worker ligero.
- Negativas: dos sabores de JSX en el repo (Hono en el servidor, React en el cliente); los
  componentes no se comparten entre páginas públicas y paneles.
- Seguimiento: el JSON-LD y los atributos de Open Graph se serializan con una función propia que
  escapa `<` (`TM2` del plan 003).
