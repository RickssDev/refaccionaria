---
id: 0007
status: accepted
date: 2026-12-22
---

# ADR 0007 · axe-core para las pruebas de accesibilidad

## Contexto
P20 pide axe sin violaciones serias o críticas. La spec 001 lo dejó como excepción "hasta la primera
spec con pantallas" (001/R8) y la 003 se cubrió con Lighthouse en 100, que corre solo una parte de las
reglas de axe y no mira todos los estados. La portada añade una pantalla con formulario, error y
movimiento. El usuario decidió cerrarlo en la spec 002 (2026-12-22).

## Decisión
(decisión del usuario, 2026-12-22)

### Dependencias de desarrollo (verificadas el 2026-12-22)
| Paquete | Versión | Fecha de la versión | Licencia | Repositorio | Scripts de instalación |
|---|---|---|---|---|---|
| axe-core | 4.14.1 | 2026-11-16 | MPL-2.0 | github.com/dequelabs/axe-core | ninguno |

Es la misma versión que ya instala `lighthouse` 13.7.0 (ADR 0006): se declara como dependencia
directa y no entra código nuevo al árbol. Solo desarrollo: nunca llega al Worker ni al navegador.

`test-node/browser.ts` abre pestañas en el Chrome que ya lanza `lighthouse.test.ts`, por el protocolo de
depuración y con el `WebSocket` de Node 24, sin Playwright ni Puppeteer. Inyecta axe y falla con
cualquier violación `serious` o `critical` de las reglas WCAG 2.0 a 2.2 A y AA. Lo que axe deja como
"incompleto" (contraste) lo cubren `contrast.test.ts` y `evaluate.mjs`.

Comprobado con una prueba de concepto desechable el 2026-12-22: 8 páginas del catálogo a 390 y
1440 px sin violaciones, en unos 13 segundos; en el candidato c7 de la portada detectó 6 enlaces cuyo
nombre accesible no contiene su texto visible.

## Alternativas consideradas
- **Seguir solo con Lighthouse:** mantiene abierta la excepción a P20.
- **Playwright con `@axe-core/playwright`:** dos dependencias más y su propio navegador.
- **axe sobre jsdom:** sin estilos ni tamaños reales; no mide lo que se ve.

## Consecuencias
- Positivas: P20 se verifica como está escrito; cierra 001/R8; el mismo ayudante permite probar en un
  navegador real el selector, el foco y la primera pantalla.
- Negativas: unos segundos más en la prueba de Lighthouse; la versión se sube junto con `lighthouse`
  para no duplicarla.
