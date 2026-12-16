---
id: 0006
status: accepted
date: 2026-12-15
---

# ADR 0006 · Dependencias del catálogo: imagen al compartir, Lighthouse y fuentes

## Contexto
La spec 003 pide una imagen al compartir por producto (CA8), Lighthouse SEO ≥ 90 y Accesibilidad 100
en catálogo y ficha, y las fuentes de marca autoalojadas (`system.md`). Dibujar un PNG de 1200×630
tarda unos 300 ms de CPU, y el plan gratuito de Workers da unos 10 ms por petición, así que la
imagen no puede generarse en el Worker. El usuario eligió (2026-12-15) generarla al cargar los datos y
correr Lighthouse de forma automática en las pruebas.

## Decisión
(decisión del usuario, 2026-12-15)

### Dependencias de desarrollo (verificadas el 2026-12-15)
Versión exacta, la más alta con ≥ 7 días publicada. Ninguna con scripts de instalación (comprobado:
la instalación pasa con `strictDepBuilds: true`).

| Paquete | Versión | Fecha de la versión | Licencia | Repositorio | Scripts de instalación |
|---|---|---|---|---|---|
| satori | 0.64.3 | 2026-12-01 | MPL-2.0 | github.com/vercel/satori | ninguno |
| @resvg/resvg-wasm | 2.6.2 | 2024-03-26 | MPL-2.0 | github.com/yisibl/resvg-js | ninguno |
| lighthouse | 13.7.0 | 2026-12-02 | Apache-2.0 | github.com/GoogleChrome/lighthouse | ninguno |
| chrome-launcher | 1.2.3 | 2026-11-05 | Apache-2.0 | github.com/GoogleChrome/chrome-launcher | ninguno |

Uso:
- **satori:** dibuja la tarjeta al compartir como SVG desde un árbol de elementos.
- **@resvg/resvg-wasm:** convierte ese SVG en PNG (WebAssembly, sin binarios nativos).
- **lighthouse:** SEO y accesibilidad en `test-node/lighthouse.test.ts`.
- **chrome-launcher:** abre el Chrome del sistema para Lighthouse, con puerto de depuración fijo
  (en Windows la detección automática falla).

Las cuatro son solo de desarrollo: ninguna llega al código del Worker. `scripts/og-images.ts` dibuja
`public/og/catalogo.png` y `public/og/productos/<slug>.png` (ignorados por git) en cada `pnpm dev` y
`pnpm build`, así que viajan con los estáticos de cada despliegue; el panel regenerará la de cada
producto al guardarlo (spec futura). Enmendado el 2026-12-15 por /analyze 003 (A4, M6): la imagen se
dibuja en el build y no al cargar los datos, y la tabla lleva fecha exacta y scripts.

### Fuentes
Archivos latinos de `@fontsource/atkinson-hyperlegible-next` y `@fontsource/atkinson-hyperlegible-mono`
5.3.0 (2026-07-19, OFL-1.1): woff2 para el sitio y woff para satori, copiados en `public/fonts/` con
`OFL.txt`. No se instala el paquete.

Comprobado con una prueba de concepto desechable el 2026-12-15: PNG de 1200×630 con las fuentes de
marca (14.6 KB, unos 300 ms); Lighthouse 92 en SEO y 100 en Accesibilidad sobre una página de
ejemplo, a celular y escritorio, con Chrome 158.

## Alternativas consideradas
- **Imagen generada en el Worker** al pedirla: excede la CPU del plan gratuito.
- **Imagen general para todas las fichas:** obligaba a cambiar CA8.
- **Lighthouse a mano en Chrome:** sin dependencias, pero no corre en CI.
- **`@resvg/resvg-js`** (binario nativo): exige scripts de instalación; la versión wasm no.

## Consecuencias
- Positivas: tarjeta por producto sin costo; SEO y accesibilidad comprobados en cada CI.
- Negativas: `lighthouse` arrastra muchas dependencias transitivas (solo desarrollo); la prueba
  necesita Chrome instalado.
- Seguimiento: `scripts/check-deps.mjs` y `test-node/deps.test.ts` incluyen esta tabla.
