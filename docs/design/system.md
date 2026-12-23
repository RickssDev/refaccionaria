---
status: approved         # aprobado por el usuario el 2026-12-04
source: chosen
version: 1.0.0
html: docs/design/system.html
canvas: null
widths: [390, 1440]
created: 2026-12-03
updated: 2026-12-23
---

# Sistema de diseño de Refaccionaria

Fuente de verdad visual de la web. Nació como sistema común con `refaccionaria-escritorio`; cada repo mantiene su copia (ADR 0003). Toda pantalla nueva o modificada usa
estos tokens y componentes; un valor que no esté aquí se añade primero aquí (sección "Cambios a
incorporar" del plan que lo necesite). Vista: [system.html](system.html).

## Dirección

Territorio A · **Remisión — "Cuenta clara, pieza correcta"** (candidato 2 del ciclo, aceptado
por criterios). Quien llega debe sentir que está en un mostrador honesto: encuentra la pieza que
le queda a su moto, ve el precio sin letra chica y su compra se arma como una nota. El mismo
lenguaje sirve al mostrador de escritorio, donde la venta es literalmente una nota de remisión.
Dirección creativa: [creative-direction.md](creative-direction.md).

## Color

| Token | Valor | Uso | Contraste sobre su fondo |
|---|---|---|---|
| `--color-bg` | `#F5EFE3` | Fondo base (papel crema) | — |
| `--color-surface` | `#FFFDF7` | Hoja de remisión, campos, paneles | — |
| `--color-text` | `#1D1B17` | Texto principal (tinta) | 15.0:1 sobre --color-bg · 16.9:1 sobre --color-surface |
| `--color-text-muted` | `#5B554A` | Texto secundario | 6.5:1 sobre --color-bg · 7.3:1 sobre --color-surface |
| `--color-primary` | `#1F45A0` | Acción principal, sello, enlaces (azul de sello) | 7.6:1 sobre --color-bg |
| `--color-on-primary` | `#FFFFFF` | Texto sobre la acción principal | 8.7:1 sobre --color-primary |
| `--color-border` | `#8A8273` | Bordes de control | 3.7:1 sobre --color-surface · 3.3:1 sobre --color-bg |
| `--color-rule` | `#D9CFBC` | Líneas de renglón (decorativo; nunca texto ni borde de control) | — |
| `--color-focus` | `#1F45A0` | Anillo de foco (3 px) | 7.6:1 sobre --color-bg |
| `--color-danger` | `#A42A1F` | Errores | 6.3:1 sobre --color-bg |
| `--color-success` | `#1F6B3A` | Confirmaciones | 5.7:1 sobre --color-bg |
| `--color-warning` | `#8A5A00` | Avisos | 5.2:1 sobre --color-warning-bg |
| `--color-warning-bg` | `#FBEFD0` | Fondo de aviso | texto 15.0:1 |

Todo color de texto declara su contraste calculado (WCAG: ≥ 4.5:1 texto normal, ≥ 3:1 texto grande
y bordes de control). Modo oscuro: no aplica (decisión del usuario, 2026-12-03).

## Tipografía

| Token | Familia | Pesos | Uso |
|---|---|---|---|
| `--font-sans` | 'Atkinson Hyperlegible Next', system-ui, sans-serif | 400, 700 | Todo el texto |
| `--font-mono` | 'Atkinson Hyperlegible Mono', ui-monospace, monospace | 400, 600 | Solo datos: nº de parte, medidas, folios, importes, ticket |

| Nivel | Móvil | Escritorio | Interlineado | Modo |
|---|---|---|---|---|
| `--text-display` | 44px | 68px | 1.05 | fluido (`clamp(44px, 4.6vw, 68px)`); solo el nombre del negocio en la portada |
| `--text-h1` | 28px | 44px | 1.15 | fluido (`clamp(28px, 2.2vw + 20px, 44px)`) |
| `--text-h2` | 22px | — | 1.2 | fijo |
| `--text-body` | 17px | — | 1.5 | fijo |
| `--text-small` | 15px | — | 1.4 | fijo |

Interlineados: `--leading-display` 1.05 · `--leading-h1` 1.15 · `--leading-h2` 1.2 · `--leading-body` 1.5 · `--leading-small` 1.4. Espaciado de letras de la portada: `--tracking-display` -0.02em.

Fuentes: autoalojadas desde `@fontsource/atkinson-hyperlegible-next` y
`@fontsource/atkinson-hyperlegible-mono` 5.3.0 (OFL-1.1), subconjunto latino woff2; nunca desde un
servicio externo (P17). En el ticket térmico se usa la fuente de la impresora.
Cifras siempre tabulares (`font-variant-numeric: tabular-nums`) en importes y cantidades.

## Modo de los tokens

Cada token de tamaño declara su **modo**: `fijo`, `fluido` o `corte N px`. `--space-gutter` es
`corte 900 px` (16 px → 32 px); `--text-display` y `--text-h1` son fluidos; el resto, fijo.

## Espaciado, radios, bordes y sombras

- Escala de espaciado: `--space-1` … `--space-8` = 4, 8, 12, 16, 24, 32, 48, 64 px.
- Margen lateral de pantalla: `--space-gutter` = 16px móvil · 32px desde 900 px.
- Radios: `--radius-sm` 2px · `--radius-md` 4px · `--radius-lg` 6px (papel, casi recto).
- Bordes: `--border-width` 1px; regla de encabezado y total: 2 px sólida o 3 px doble de `--color-text`.
- Sombras: `--shadow-1` = `0 1px 0 --color-rule, 0 2px 6px` tinta al 8 % (solo la hoja).
- Objetivo de toque mínimo: `--touch-min` 44px (botón de búsqueda principal: 52 px).
- Medida de texto: `--measure` 34rem; ancho máximo de página `--page-max` 1200px.

### Medidas de los componentes del catálogo

Medidas propias de la barra, el renglón, la lámina, la ficha, la hoja "Tu moto" y el índice
(acta 003, candidato c3). Todas son de modo `fijo`, salvo `--lamina` (`corte 900 px` →
`--lamina-ancha`) y `--pulsar` (0px con movimiento reducido).

| Token | Valor | Uso |
|---|---|---|
| `--bar-min` | 60px | Barra: alto mínimo |
| `--brand-text` | 20px | Barra: nombre del negocio |
| `--brand-small` | 13px | Barra: lema |
| `--brand-mark` | 32px | Barra: sello "R" |
| `--brand-mark-text` | 18px | Barra: letra del sello |
| `--leading-tight` | 1.1 | Interlineado de la marca y del precio |
| `--line-strong` | 2px | Filetes, sellos y punteado del índice; grosor del subrayado de la página actual |
| `--line-double` | 3px | Doble filete de encabezados y total |
| `--focus-width` | 3px | Anillo de foco |
| `--dentado` | 10px | Remate dentado de la hoja: alto |
| `--dentado-paso` | 12px | Remate dentado: paso entre dientes |
| `--dentado-radio` | 6px | Remate dentado: radio del diente |
| `--dentado-borde` | 6.5px | Remate dentado: borde suavizado del diente |
| `--lamina` | 80px | Lámina de producto en el renglón |
| `--lamina-ancha` | 88px | Lámina del renglón desde 900 px |
| `--lamina-ficha` | 160px | Lámina de la ficha a 390 px (observación 3 del acta 003) |
| `--filtro-ancho` | 320px | Retícula del catálogo: hoja "Tu moto" |
| `--text-renglon` | 18px | Nombre de la pieza en el renglón |
| `--leading-renglon` | 1.3 | Interlineado del nombre en el renglón |
| `--text-importe` | 20px | Importe del renglón (Mono) |
| `--text-precio` | 34px | Precio de la ficha (Mono) |
| `--text-boton-grande` | 18px | Botón grande de la ficha (WhatsApp) |
| `--boton-grande` | 52px | Alto del botón grande y de la búsqueda principal |
| `--dibujo` | 82% | Dibujo dentro de la lámina del renglón |
| `--dibujo-ficha` | 92% | Dibujo dentro de la lámina de la ficha |
| `--subrayado` | 3px | Separación del subrayado de los enlaces |
| `--subrayado-nav` | 6px | Separación del subrayado de la página actual en la navegación |
| `--tracking-h1` | -0.01em | Espaciado de letras del h1 |
| `--opacity-agotado` | 0.55 | Lámina de una pieza agotada |
| `--punteado-ajuste` | -4px | Altura de la guía de puntos del índice respecto al texto |
| `--pulsar` | 1px | Desplazamiento del botón al pulsarlo (0px con movimiento reducido) |

### Medidas de la portada

Medidas propias de la portada (acta 002, candidato c7). Modo `fijo`, salvo lo que dice su uso.

| Token | Valor | Uso |
|---|---|---|
| `--text-lema` | 20px | Frase bajo el nombre del negocio y título de cada promesa |
| `--lema-medida` | 24em | Ancho máximo de la frase |
| `--datos-etiqueta` | 84px | Columna de la etiqueta en horario, dirección y teléfono |
| `--anaquel-dibujo` | 72px | Dibujo de cada pieza del anaquel |
| `--repisa` | 4px | Grosor de la repisa del anaquel |
| `--lamina-portada` | 48px | Lámina de "Lo que más se pide" en celular |
| `--lamina-portada-ancha` | 72px | La misma desde 900 px |
| `--col-sello` | 272px | Columna de compatibilidad desde 900 px |
| `--col-importe` | 100px | Columna de importe desde 900 px |
| `--col-ver` | 96px | Columna "Ver pieza" desde 900 px |
| `--col-sello-ancha` | 320px | Compatibilidad desde 1200 px |
| `--col-importe-ancha` | 140px | Importe desde 1200 px |
| `--col-ver-ancha` | 120px | "Ver pieza" desde 1200 px |
| `--calle-alto` | min(78svh, 640px) | Alto de la foto de la calle, quieta |
| `--calle-nota` | 30rem | Ancho máximo de la nota sobre la foto |
| `--escena-alto` | 100svh | Alto de la foto mientras corre la escena |
| `--escena-tope` | calc(50svh - 220px) | Tope de la hoja "Cuenta clara" mientras corre la escena |
| `--busca-foto-min` | 160px | Alto mínimo de la foto junto al buscador |
| `--opacity-preimpreso` | 0.65 | Promesa aún no escrita de "Cuenta clara": 5.3:1 sobre `--color-surface` (P20) |

### Medidas de acceso y paneles

Medidas propias de entrar, crear cuenta y los paneles (acta 004, candidato c5). Modo `fijo`, salvo
`--lema-barra` (`corte 600 px`), `--toldo-alto` (`corte 900 px`) y `--text-clave` (`fluido`).

| Token | Valor | Uso |
|---|---|---|
| `--acceso-form` | 440px | Ancho del formulario de acceso y de su aviso desde 900 px |
| `--panel-nav` | 200px | Menú lateral del panel desde 900 px |
| `--panel-lateral` | 320px | Columna de la cuenta propia en el inicio de admin, desde 1200 px |
| `--panel-min` | 70svh | Alto mínimo del panel desde 900 px |
| `--nav-activa` | 4px | Filete de la página actual en el menú del panel y filete del aviso |
| `--col-rol` | 96px | Columna del rol en la relación, desde 900 px |
| `--col-accion` | 96px | Columna de la acción en la relación, desde 900 px |
| `--datos-dt` | 6em | Etiqueta de los renglones de datos |
| `--lema-barra` | 8.5em | Lema de la barra en dos líneas; sin límite desde 600 px |
| `--toldo-alto` | 32px | Toldo sobre el formulario de acceso; oculto desde 900 px |
| `--text-clave` | 24px | Contraseña temporal, en Mono: `clamp(24px, 1.6vw + 18px, 40px)` |
| `--clave-espacio` | 0.04em | Espaciado de letras de la contraseña temporal |
| `--opcion-marca` | 11px | Radio del círculo de la opción de rol; el área de toque es `--touch-min` |

Medidas de c5 que no llevan token: los proporcionales de las rejillas (`5fr`, `6fr`), que reparten el
espacio libre; los anillos de la opción de rol, que se calculan desde `--opcion-marca` y `--line-strong`;
el radio de 50 % de esa opción, que no se usa porque el círculo lo dibuja el fondo; y las coordenadas de
los SVG.

## Componentes

### Barra pública
Marca, "Catálogo", "Escríbenos" (desde 900 px) y "Mi cuenta". Por debajo de 600 px, los enlaces llevan
`--space-2` a los lados y el lema va en dos líneas (`--lema-barra`), para que "Mi cuenta" quepa a 390 px;
desde 600 px, `--space-3` (spec 004).

### Botón
Primario (azul de sello, una acción principal por pantalla), secundario (hoja con borde de
tinta: "Agregar a la nota"), peligro (borde y texto `--color-danger`). Estados: reposo, hover
(primario → tinta), foco (anillo 3 px), activo (baja 1 px), deshabilitado (50 %), cargando
(`aria-busy`, giro que se detiene con movimiento reducido). Altura ≥ `--touch-min`. En escritorio
admite atajo visible con `<kbd>`.

### Campo de formulario
Etiqueta visible arriba en negrita pequeña, ayuda debajo en `--text-small`, error junto al campo
con borde de 2 px `--color-danger` y texto que dice qué hacer (`aria-invalid`, `aria-describedby`).
Datos (CP, nº de parte, nº de operación) en `--font-mono`. Altura ≥ `--touch-min`.

**Contraseña:** el campo lleva pegado el botón "Ver" u "Ocultar", con ese mismo verbo en su nombre accesible, que añade el script:
sin JavaScript no aparece (spec 004).

### Lista o tarjeta → Renglón de remisión (componente firma)
Dibujo de la pieza (48/64 px) · nombre (h3) · nº de parte en mono · **sello** de compatibilidad
("Le queda a Italika FT150 2019–2024", o "Universal: revisa la medida") · importe en mono ·
"Agregar a la nota". Separador: línea `--color-rule`. En ≥ 900 px, tres columnas (dibujo,
descripción, compra alineada a la derecha). No hay rejilla de tarjetas.

### Hoja de remisión y nota
Superficie `--color-surface` con borde, sombra mínima y **remate dentado** abajo. Encabezado con
título y folio en mono separados por regla de 2 px. Líneas de nota: cantidad · descripción ·
importe; **total** tras regla doble. Se usa para: búsqueda "Elige tu moto", carrito ("Nota"),
venta de mostrador, ticket impreso y tarjeta para compartir.

**Hoja lisa:** la misma superficie sin remate dentado, para formularios y datos. El remate queda solo
para lo que es una nota (spec 004).

**Talón:** hoja con remate dentado y la contraseña temporal en `--text-clave`; se entrega a la persona,
como una nota. "Pon tu propia contraseña" lo continúa (spec 004).

### Sello
Texto en `--color-primary` con borde de 2 px. Variante "pagado": girado −4°, solo para estados
confirmados. Nunca es el único indicador: siempre lleva texto.

### Migas
Ruta en catálogo, ficha y búsqueda: `--text-small` en `--color-text-muted`, separadas por "/" en
`--color-border`. Cada enlace mide al menos `--touch-min` de alto y de ancho. La última miga es
texto con `aria-current="page"` (spec 003).

### Lámina de producto
Cuadrado sobre `--color-surface` con borde `--color-rule` y `--radius-sm`. Dibujo de línea en
`--color-text`, relleno `--color-rule` y acento `--color-primary`. 80 px en el renglón, 88 px desde
900 px y grande en la ficha. Es el mismo marco para las fotos reales que suba el panel (spec 003).

### Sello · variantes del catálogo
- **Universal:** borde discontinuo de 2 px en `--color-primary` ("Universal: revisa la medida").
- **Agotado:** `--color-danger`, girado −2°.
- **Disponible:** `--color-success` (ficha).
Siempre con texto; nunca solo el color (spec 003).

### Sello · pendiente
Borde discontinuo en `--color-warning`: contraseña temporal sin usar (spec 004).

### Encabezado de lista
"Pieza y compatibilidad / Importe" sobre doble filete (`3px double --color-text`), en
`--text-small` y `--color-text-muted`. Oculto en celular; visible desde 900 px (spec 003).

### Retícula del catálogo
Por debajo de 1200 px, la hoja "Tu moto" va debajo de la lista y el resumen muestra el enlace
"Cambiar moto". Desde 1200 px, la hoja va a la derecha, de 320 px, fija al desplazar (spec 003).

### Estructura del panel
Desde 900 px: menú a la izquierda (`--panel-nav`) con filete de `--nav-activa` en la página actual, y
nombre, rol y "Salir" en la barra. Por debajo: nombre y rol bajo la marca, "Menú" desplegable y "Salir".
Base de todos los paneles (spec 004).

### Relación con total
Hoja con un renglón por persona y el conteo al pie tras doble filete, como el total de una nota. Desde
900 px, columnas con encabezado sobre doble filete; por debajo, renglón en bloque con la acción en la
línea del nombre (spec 004).

### Índice de catálogo
Enlaces con línea de puntos hasta la flecha, en 2 columnas; cada enlace ≥ `--touch-min`.

### Aviso, diálogo y mensajes
Informativo, éxito (`role="status"`), error (`role="alert"`, dice qué no se perdió y cómo
reintentar), advertencia sobre `--color-warning-bg`. Diálogo modal con foco atrapado, retorno del
foco y verbo en el botón de confirmación ("Cancelar venta").

**Aviso con filete:** filete de `--nav-activa` a la izquierda, en tinta, `--color-danger`,
`--color-warning` o `--color-success`. Sesión terminada, errores, bloqueo y confirmaciones (spec 004).

**Confirmar en el renglón:** en una relación, la pregunta y su consecuencia aparecen dentro del renglón
de la persona, no en un diálogo: no tapa la lista y deja claro a quién afecta. El foco pasa al título de
la pregunta y vuelve a la acción que la abrió al cancelar (spec 004).

### Estados de pantalla
Vacío con acción ("Tu nota está vacía" → "Elegir mi moto"), cargando (`aria-busy`), error con
"Reintentar" y la garantía de que la nota se conserva.

### Componentes exclusivos
| Componente | Pantalla o sección | Spec |
|---|---|---|
| Presentación del negocio: nombre en `--text-display`, frase, dibujo del local y datos en renglones bajo regla de 2 px | Portada | 002 |
| Dibujo del local: 600×420, línea de 2.5 en `--color-text`, rellenos `--color-surface`, `--color-rule` y `--color-primary`; ocupa el lugar de la foto del negocio mientras no la haya | Portada; entrar y crear cuenta desde 900 px (004) | 002 |
| Anaquel: tipos de pieza dibujados sobre una repisa, con su nombre debajo; 3 columnas en celular y 6 desde 900 px | Portada | 002 |
| Franja de la calle: foto a todo el ancho entre filetes de tinta, con una hoja encima | Portada | 002 |
| Sello "Así es": como el de compatibilidad, girado −4°; marca cada promesa de "Cuenta clara" | Portada | 002 |
| Toldo sobre el formulario: el del dibujo del local, de `--toldo-alto`; oculto desde 900 px, donde se ve el local completo | Entrar y crear cuenta | 004 |

### Fotos en dos tonos
Toda foto va en tinta `--color-text` sobre papel `--color-bg`, con esquina recta. Mientras sea de
muestra lleva el rótulo "Foto de muestra" y `data-origen="muestra"` (spec 002).

### Hoja "Elige tu moto" en la portada
Marca y Modelo comparten fila y Año va en la siguiente; desde 1200 px, los tres en una fila. El
encabezado de "Lo que más se pide" ("Pieza · Compatibilidad · Importe") aparece desde 900 px (spec 002).

## Iconografía

- Estilo: línea, retícula de 64, trazo 2 (dibujos de pieza) y 1.75–2 en íconos de interfaz,
  extremos rectos; SVG en línea, sin librerías de íconos salvo ADR.
- Tamaños: dibujos de pieza 48 px (móvil) y 64–72 px (escritorio); íconos de interfaz 20–22 px;
  marco táctil ≥ `--touch-min`.
- Origen y licencia: dibujados para el proyecto (`data-origen="dibujada"`).
- Logos de terceros (Mercado Pago, WhatsApp): solo donde una spec lo pida, en un solo color del
  sistema, con fuente y licencia anotadas.

## Movimiento

| Token | Valor | Uso |
|---|---|---|
| `--duration-fast` | 150ms | Pulsar, hover |
| `--duration-base` | 250ms | El renglón entra en la nota, avisos |
| `--duration-tinta` | 160ms | Portada: opacidad del sello al estamparse |
| `--duration-sello` | 360ms | Portada: el sello se asienta (M-3, M-6) |
| `--duration-pieza` | 500ms | Portada: piezas del anaquel dibujado (M-1) |
| `--duration-toldo` | 700ms | Portada: el toldo se despliega (M-1) |
| `--duration-reveal` | 800ms | Entrada de sección en la portada |
| `--duration-hoja` | 900ms | Portada: la hoja se imprime (M-2) |
| `--duration-llegada` | 1400ms | Portada: la moto llega (M-1) |
| `--delay-pieza-1` | 250ms | Portada: primer grupo de piezas (M-1) |
| `--delay-pieza-2` | 350ms | Portada: segundo grupo (M-1) |
| `--delay-pieza-3` | 450ms | Portada: tercer grupo (M-1) |
| `--delay-sello` | 300ms | Portada: el sello "Así es" espera a que su renglón se imprima |
| `--delay-llegada` | 500ms | Portada: espera de la moto (M-1) y del primer sello (M-3) |
| `--stagger` | 80ms | Portada: paso entre franjas del toldo y entre sellos (M-1, M-3) |
| `--ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Controles, toldo, piezas y sellos |
| `--ease-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Portada: llegada de la moto e impresión de hojas |
| `--ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Reservado |
| `--ease-exit` | `cubic-bezier(0.4, 0, 1, 1)` | Cierre de avisos |

Fuera de la portada, solo respuesta en controles (decisión del usuario, 2026-12-03). La portada tiene
además las fichas M-1 a M-6 de su [acta](../specs/002-portada-tienda/design.md) (decisión del usuario,
2026-12-14), siempre con versión reducida y sin JavaScript. Con `prefers-reduced-motion: reduce` las
duraciones y esperas son 0 y no hay desplazamiento. Se anima solo `transform`, `opacity` y `clip-path`;
sigue `design-spec/references/movimiento.md`. Las distancias, giros y recortes de cada ficha se anotan
en el acta y van junto a su animación: no son medidas de la composición.

Escena ligada al scroll: el avance usa la altura real del escenario y su tope, para que una hoja corta no
deje pantallas vacías. Ningún texto baja de 4.5:1 en ningún punto de la escena.

## Marca en el navegador y al compartir

Vista: `system.html#compartir`.

### Íconos

| Archivo | Tamaño | Origen | Estado |
|---|---|---|---|
| `favicon.svg` | vectorial (retícula de 64) | monograma provisional "R" en sello | hecho (spec 002) |
| `favicon-32.png` | 32×32 | rasterizado del SVG | hecho (spec 002) |
| `apple-touch-icon.png` | 180×180 | el mismo dibujo con fondo `--color-bg` y margen interior | hecho (spec 002) |

- **Dibujo:** cuadro de sello de 50/64 con trazo 6 en `--color-primary`, girado −4°, y una "R"
  construida con trazos rectos y un arco (no es texto) sobre fondo `--color-bg`.
- **Texto convertido a trazos:** la "R" ya es un trazo, sin `<text>`.
- **Legible a 16 y 32 px** en pestaña clara y oscura: el fondo crema propio lo separa de la pestaña oscura.
- `theme-color`: `--color-bg` (`#F5EFE3`).
- Monograma provisional hasta que el proyecto tenga logo (decisión del usuario pendiente).

### Tarjeta para compartir

Imagen Open Graph de 1200×630 que **repite la hoja de remisión** del sitio. Solo tokens de este
sistema; peso ≤ 300 kB.

- **Pieza firma de origen:** la hoja de remisión (superficie, borde, sombra, remate dentado) y,
  en productos, el renglón con sello e importe.
- **Composición** (medidas sobre 1200×630):

| Elemento | Posición y tamaño | Tipografía | Tokens |
|---|---|---|---|
| Lienzo | 1200×630, margen seguro 60 px | — | `--color-bg` |
| Hoja | 760 px de ancho, centrada; padding 40/72/56 (con 48 a los lados, marca y título salían del cuadrado central); dentado de 14 px | — | `--color-surface`, `--color-border`, `--shadow-1` |
| Marca | arriba a la izquierda de la hoja; monograma 48 px + nombre | Atkinson Next 700, 30 px | `--color-primary`, `--color-text` |
| Título | debajo de la marca, máx. 2 líneas | Atkinson Next 700, 50/55 px | `--color-text` |
| Contexto | debajo del título | Atkinson Next 400 26 px (Mono en nº de parte) | `--color-text-muted` |
| Sello + importe (productos) | renglón al pie de la hoja, con 16 px entre los dos; si no caben, el importe baja | Next 20 px · Mono 600 44 px | `--color-primary`, `--color-text` |

- **Datos y de dónde salen:** título ← nombre del producto o `<title>` sin el nombre del sitio;
  contexto ← nº de parte o descripción de la ruta; sello ← compatibilidad registrada del producto;
  importe ← precio vigente en D1. Sin un dato, esa línea no aparece; sin título, se usa la general.
- **Zona segura:** marca y título dentro del cuadrado central de 630×630 y a ≥ 60 px de los bordes.
- **Contraste:** título 16.9:1, contexto 7.3:1, sello 8.5:1 sobre `--color-surface`.
- **Variantes:** general (portada, catálogo y rutas sin imagen propia) · producto.
- **`og:image:alt`:** el título de la página.
- **Fuentes:** las del sitio, desde sus archivos.
- **Generación:** por ruta en el Worker (herramienta y ADR en el plan de la spec del catálogo).

## Pantallas principales

| Pantalla | Móvil | Escritorio | Componentes |
|---|---|---|---|
| Portada de la tienda (persuadir) | [candidato c7](../specs/002-portada-tienda/design/candidatos/c7-portada.html) a 390 px | el mismo, a 1440 px | Barra, dibujo del local, anaquel, foto de la calle con nota, "Cuenta clara", hoja "Elige tu moto", renglones, servicios y datos del taller |
| Carrito "Nota" (operar) | `system.html#nota-m` | — | Hoja, líneas de nota, total, botones |
| Mostrador de escritorio (operar) | — | `system.html#mostrador-d` | Campo de búsqueda, renglones con existencia, nota de venta, atajos `<kbd>` |

## Reglas de uso

- Momento protagonista: uno por página (la presentación del negocio en la portada; la nota en carrito y mostrador); escenas ligadas al scroll: solo en la portada, dos (la calle y "Cuenta clara"); lo de alta frecuencia (atajos, navegación) no se anima.
- Efecto firma (remate dentado de la hoja): solo en hojas que son "una nota"; como máximo dos visibles por pantalla.
- Azul de sello: nunca en párrafos; solo acción principal, enlaces, foco, sellos y estado "pagado".
- Mono solo para datos (nº de parte, medidas, folios, importes, cantidades); etiquetas y títulos en Atkinson Next. Sin mayúsculas espaciadas.
- Colores semánticos siempre acompañados de texto.
- Una acción principal por pantalla visible. En la portada son dos, nunca juntas en la primera pantalla: WhatsApp en la presentación y "Buscar refacción" en el buscador.
- Productos y precios de ejemplo se rotulan "Precios de ejemplo" hasta tener datos reales.
- Ningún valor literal de color, tamaño o espaciado fuera de los tokens (P21, verificado por lint).

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-03 | diseño | Ciclo del sistema | c1 descartado (solapamiento a 900 px, orden de secciones, titulares); c2 aceptado: 12/12 puertas, 10/10 KPIs, rúbrica 80/100 (todos los puntos 4) | /design-spec · acta-sistema.md |
| 2026-12-03 | diseño | Tipografía | Atkinson Hyperlegible Next + Mono frente a Overpass + Overpass Mono y Public Sans, por la legibilidad de códigos | /design-spec |
| 2026-12-03 | implícita | Contraste y toque | 4.5:1 y 44 px | docs/constitution.md (P20) |
| 2026-12-03 | supuesto | Observaciones del evaluador no bloqueantes | Año en su propio renglón entre 900 y 1100 px; mismo intervalo entre secciones; renglones de catálogo en columnas con encabezado discreto a ≥ 1200 px. Se aplican en la spec de la portada | /design-spec · acta-sistema.md |
| 2026-12-15 | diseño | Componentes del catálogo (acta 003, c3) | Migas, lámina de producto, sellos universal, agotado y disponible, encabezado de lista desde 900 px y retícula del catálogo; sin tokens nuevos | docs/specs/003-catalogo-productos/design.md |
| 2026-12-16 | corrección | Medidas del catálogo declaradas en `catalogo.css` fuera del sistema (P21) | Se registran como tokens en "Medidas de los componentes del catálogo" y en `tokens.css`; ninguna hoja distinta de `tokens.css` declara propiedades personalizadas (lint) | /review 003 R2 |
| 2026-12-22 | diseño | Portada (acta 002, c7) | Nombre en `--text-display`, medidas de la portada, fotos en dos tonos, sello "Así es", movimiento M-1 a M-6 solo en la portada, tarjeta con 72 px a los lados | docs/specs/002-portada-tienda/design.md |
| 2026-12-23 | diseño | Acceso y paneles (acta 004, c5) | Trece medidas nuevas, barra pública con "Mi cuenta", estructura del panel, relación con total, hoja lisa, talón, aviso con filete, sello pendiente y confirmación en el renglón en lugar del diálogo | docs/specs/004-acceso-roles/design.md |
