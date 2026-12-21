---
spec: 003-catalogo-productos
status: approved         # aprobado por el usuario el 2026-12-13
exploration: loop
threshold: 80
floor: 3
budget: 5
accepted: c3
score: 80
system_version: 1.0.0
created: 2026-12-13
updated: 2026-12-13
---

# Diseño · 003 Catálogo de productos

Hecho con `/design-spec 003` sobre `docs/design/system.md`. Los criterios están en la spec ("Criterios
de diseño") y en `design/criterios-*.json`, uno por página. Los candidatos están en
`design/candidatos/`, cada uno con cuatro páginas: catálogo, ficha, resultados y sin resultados. Los
descartados se conservan. Medición con `evaluate.mjs` y Playwright 1.65.1, a 390, 900 y 1440 px. La
rúbrica la puntuó un evaluador independiente (perfil `critical`) que solo vio las capturas.

## Candidatos

| Candidato | Puertas | KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|---|
| `c1` | 11/12 en las 4 páginas | 33/33 | — | descartado: `G-toque`, el enlace "Inicio" de las migas mide 37 px de ancho a 390 y 900 px | `.ai/inspect/003-c1-<página>/report.md` |
| `c2` | 12/12 en las 4 páginas | 33/33 | 77 | descartado: lectura 3. A 390 px, sin resultados deja el WhatsApp dos pantallas abajo y compiten dos botones primarios; a 900 px los sellos se parten; el ritmo entre secciones y el pie es irregular | `.ai/inspect/003-c2-<página>/report.md` |
| `c3` | 12/12 en las 4 páginas | 33/33 | 80 | aceptado | `.ai/inspect/003-c3-<página>/report.md` |

## Resultado

**c3**, aceptado con 80/100 (umbral 80, ningún punto bajo 3). Páginas:
`design/candidatos/c3-catalogo.html`, `c3-ficha.html`, `c3-resultados.html` y
`c3-sin-resultados.html`.

| Puerta o KPI | Objetivo | Medido | |
|---|---|---|---|
| Puertas `G-*` (13) | contraste 4.5:1, toque 44 px, foco, tokens, un `h1`, sin desborde, sin solapamiento, sin JS, reducido, imágenes con origen, sin red, sin errores | 12/12 aplicables en cada página, a 390, 900 y 1440 px | ✅ |
| C1 · Filtro por moto a la vista (CA2) | "Para tu Italika FT150 2020" y "Quitar filtro" en la primera pantalla | a la vista a 390 y 1440 px | ✅ |
| C2 · Agotados al final (CA1) | "Agotado" después del último disponible | en orden | ✅ |
| C3 · Universal y precio de cuatro cifras (CA1, CA7) | "Universal" y "$1,290.00" | presentes | ✅ |
| F1 · Lo que decide la compra (CA5) | "$185.00", "Italika FT150 2019–2024" y "Disponible" en la primera pantalla | a la vista a 390 y 1440 px | ✅ |
| F2 · Contacto y motos (CA5) | "Pregunta por WhatsApp", "Motos en las que entra" y "Vento Workman 150 2020–2024" | presentes | ✅ |
| B1 · Texto buscado (CA3) | "Resultados para «bd ft150»" en la primera pantalla | a la vista | ✅ |
| B2 · Nº de parte exacto primero (CA3) | BD-FT150 antes que KBDT-FT150 | en orden | ✅ |
| S1 · Mensaje y salida (CA3) | "No encontramos «valero»" y "Elige tu moto" en la primera pantalla | a la vista | ✅ |
| S2 · Contacto (CA3) | "Escríbenos por WhatsApp" | presente | ✅ |
| X1 · JavaScript | ≤ 100 KB | 0 en las 4 páginas | ✅ |
| X2 · Peso | ≤ 450 KB | 80–88 kB con fuentes incrustadas | ✅ |
| X3 · CLS con imágenes (CA6) | ≤ 0.1 | 0 | ✅ |
| X4 · Titulares | ≤ 2 líneas (≤ 3 en la ficha) | cumple | ✅ |
| X5 · Fuentes de marca | Atkinson Hyperlegible Next y Mono | cargadas | ✅ |
| X6 · Imágenes de muestra | 0 | 0 | ✅ |

| Rúbrica | Peso | Nota | Evidencia |
|---|---|---|---|
| Jerarquía | 25 | 4 | `003-c3-catalogo/film-1440-00.png`: el `h1` de la moto manda y le siguen los renglones con su importe. En sin resultados queda un solo botón primario. Resta: el botón sólido "Ver piezas" del lateral pesa más que la lista |
| Primera pantalla | 25 | 4 | `003-c3-catalogo/film-390-00.png`: `h1`, "9 piezas le quedan · Quitar filtro" y tres renglones con nº de parte, sello y precio. `003-c3-ficha/film-390-00.png`: precio, "Disponible", sello y WhatsApp sin desplazarse. Resta: en la ficha a 390 px, la lista de motos queda bajo el pliegue |
| Coherencia con el sistema y la marca | 20 | 4 | `003-c3-catalogo/900-claro.png`: papel crema, nº de parte en mono, sellos de compatibilidad, "Universal" discontinuo, "Agotado" en rojo, hoja "Tu moto" con borde dentado, índice con guías de puntos y dibujos de línea propios |
| Lectura y ritmo | 15 | 4 | `003-c3-resultados/film-1440-00.png`: pie compacto y regular; la descripción de la ficha tiene unos 45 caracteres por línea. Resta: "Cambiar moto" sola en su línea a 390 px y un hueco de unos 90 px entre la hoja de la ficha y "Motos en las que entra" |
| Diferencia frente a una plantilla | 15 | 4 | `003-c3-catalogo/film-1440-00.png`: la lista es una nota de remisión ("Pieza y compatibilidad / Importe" con doble filete) y la ficha es un talón con borde dentado. Resta: resultados y sin resultados son más genéricas |

Comparado con c2: mejor en jerarquía, primera pantalla y lectura; igual en sistema y plantilla.

**Observaciones del evaluador para `/implement`** (no bloquean la aceptación; se corrigen al construir
cada pantalla, con `evaluate.mjs` en verde):
1. "Ver piezas" del filtro con la variante de contorno (`btn-secondary`): el azul sólido queda solo
   para la acción principal de cada página.
2. A 390 px, "Quitar filtro" y "Cambiar moto" en una sola línea bajo "9 piezas le quedan". Desde
   900 px, el encabezado "Pieza y compatibilidad / Importe" visible.
3. Ficha a 390 px: recuadro de imagen más bajo y sin el hueco tras el borde dentado, para acercar
   "Motos en las que entra".

## Imágenes de muestra
Ninguna. Todas las imágenes son dibujos de línea hechos para el proyecto (`data-origen="dibujada"`):
balatas de disco y de tambor, kit de arrastre, llanta, filtro de aire, bujía, balero, botella de
aceite, cable de clutch y juego de balatas. Son la base de las imágenes de los datos de prueba
(CA10) y de los dibujos por categoría.

## Pantallas

| Pantalla y estado | Ancho menor | Intermedio | Ancho mayor | Criterios |
|---|---|---|---|---|
| Catálogo filtrado por moto, con agotado y universales | `candidatos/c3-catalogo.html` a 390 | a 900 (filtro debajo de la lista) | a 1440 (filtro a la derecha, desde 1200) | CA1, CA2, CA6, CA7 |
| Ficha de producto, disponible | `candidatos/c3-ficha.html` a 390 | a 900 | a 1440 | CA5, CA6, CA7 |
| Resultados de búsqueda, con nº de parte exacto | `candidatos/c3-resultados.html` a 390 | a 900 | a 1440 | CA3 |
| Búsqueda sin resultados | `candidatos/c3-sin-resultados.html` a 390 | a 900 | a 1440 | CA3 |
| Categoría y marca (CA4), 404 y catálogo no disponible (CA13), moto sin piezas (CA2) | misma composición que el catálogo y que "sin resultados", con su texto; se verifican en `/implement` | | | CA2, CA4, CA13 |

## Componentes

- **Del sistema:**
  - Barra, con "Catálogo" marcado como página actual.
  - Hoja de remisión: el filtro "Tu moto", la ficha y la hoja de búsqueda.
  - Renglón de remisión.
  - Sello.
  - Índice de catálogo, con el conteo por tipo en letra mono.
  - Campo de formulario.
  - Botones primario y secundario.
  - Pie.
- **Nuevos, que se usarán en más de una pantalla** (van al sistema):
  - Migas.
  - Lámina de producto (`.foto`).
  - Variantes del sello: universal, agotado y disponible.
  - Encabezado de la lista.
  - Búsqueda en una línea.
- **Exclusivos de la ficha:**
  - Bloque de precio: importe en mono de 34 px con el sello de disponibilidad.
  - Lista "Motos en las que entra": modelo y años en mono, un renglón por moto.

## Cambios a incorporar al sistema

Los valores salen de los tokens de `system.md`; las medidas propias de estos componentes se registraron el
2026-12-16 en "Medidas de los componentes del catálogo" (/review R2).

| Token, componente o regla | Modo | Valor (menor) | Valor (mayor) | Motivo |
|---|---|---|---|---|
| Migas | fijo | `--text-small`, `--color-text-muted`; enlaces de al menos `--touch-min` de alto y ancho, separados por "/" en `--color-border` | — | Ruta en catálogo, ficha y búsqueda. `G-toque` descartó c1 por el ancho |
| Lámina de producto | fijo | cuadrado sobre `--color-surface` con borde `--color-rule` y `--radius-sm`; dibujo de línea en `--color-text` con relleno `--color-rule` y acento `--color-primary`; 80 px en renglón, 88 px desde 900 px, grande en la ficha | — | Imagen de producto sin fotos propias; el mismo marco servirá para las fotos reales del panel |
| Sello · universal | fijo | borde discontinuo de 2 px en `--color-primary` | — | Distinguir "Universal" de una compatibilidad registrada sin usar solo el color |
| Sello · agotado | fijo | `--color-danger`, girado −2° | — | CA1: agotados visibles y reconocibles |
| Sello · disponible | fijo | `--color-success` | — | CA5: disponibilidad en la ficha (`--color-success` ya está en el sistema) |
| Encabezado de lista | corte 1200 px | oculto | "Pieza y compatibilidad / Importe" sobre doble filete | Observación 3 del acta del sistema. En `/implement`, visible desde 900 px (observación 2 del evaluador) |
| Retícula del catálogo | corte 1200 px | filtro debajo de la lista, con el enlace "Cambiar moto" | filtro a la derecha, de 320 px, fijo al desplazar | A 900 px el lateral partía los sellos (c2) |

## Movimiento
Ninguno nuevo: solo el del sistema en controles (botón al presionar, foco).

## Accesibilidad

- **Contraste, toque y foco:** medidos por `evaluate.mjs` (puertas `G-contraste`, `G-toque` y
  `G-foco`), en verde a 390, 900 y 1440 px.
- **Encabezados y estructura:**
  - Un `h1` por página; cada producto de la lista es un `h2` con enlace a su ficha.
  - Las migas usan `nav` con su etiqueta y `aria-current`.
  - El filtro es un `form` con `role="search"` y `fieldset` + `legend` para la moto.
- **Teclado:** el orden sigue al visual. Primero va la barra, después las migas, el título y las
  acciones del filtro, luego la lista y al final el filtro y el índice.
- **Imágenes:** cada dibujo lleva `role="img"` y un nombre que lo describe ("Dibujo de balatas de
  disco"). En la implementación serán `<img>` con `alt`, ancho y alto (CA6).
- **Enlaces repetidos:** "Ver pieza →" lleva `aria-label="Ver pieza: <nombre del producto>"`: el nombre accesible empieza con el texto visible (WCAG 2.5.3), y la flecha va con `aria-hidden` (/review R1).

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-13 | diseño | Criterios por página | Cuatro páginas medidas por separado, umbral 80, mínimo 3, presupuesto 5 y pesos por defecto | usuario |
| 2026-12-13 | diseño | Imágenes de producto sin fotos propias | Dibujos de línea propios en una lámina con marco de remisión; el mismo marco recibirá las fotos reales | usuario (spec 003, Decisiones) |
| 2026-12-13 | diseño | Ciclo | `c3` aceptado con 80/100 al tercer candidato; `c1` y `c2` descartados y conservados | /design-spec |
| 2026-12-13 | diseño | Aprobación | Aprobado. La composición de las refacciones queda; la paleta de colores es provisional hasta que el negocio entregue la suya, y al llegar se cambia en los tokens del sistema (`/design-spec system --redo-options --only color`) y se vuelve a medir este diseño | usuario |
