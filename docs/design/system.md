---
status: approved         # 1.0.0 aprobada el 2026-12-04; 2.0.0, spec 006, el 2026-12-24; 2.1.0, spec 005, el 2026-12-29; 2.2.0, spec 007, el 2026-12-30
source: chosen
version: 2.2.0
html: docs/design/system.html
canvas: null
widths: [390, 1440]
created: 2026-12-03
updated: 2026-12-29
---

# Sistema de diseño de Refaccionaria

Fuente de verdad visual de la web. Toda pantalla nueva o modificada usa estos tokens y componentes; un
valor que no esté aquí se añade primero aquí (sección "Cambios a incorporar" del plan que lo necesite).
Vista: [system.html](system.html). El mostrador de escritorio (`refaccionaria-escritorio`) conserva la versión
1.0.0 en su propia copia (ADR 0003): desde la 2.0.0 los dos aspectos son distintos.

## Dirección

**Atardecer.** Una tienda clara, con barra negra y las cuatro franjas del logo como firma (candidato 3 de la
[spec 006](../specs/006-rediseno-visual/design.md), aprobado el 2026-12-24; ADR 0010). Quien llega encuentra
arriba el buscador, elige su moto y ve en cada tarjeta si la pieza le queda, su nº de parte y su precio.
Dirección creativa: [creative-direction.md](creative-direction.md).

## Color

| Token | Valor | Uso | Contraste |
|---|---|---|---|
| `--color-bg` | `#FFFFFF` | Fondo | — |
| `--color-surface-2` | `#F5F3F1` | Fondo de dibujos, secciones alternas y panel | — |
| `--color-text` | `#141211` | Texto; borde y fondo del botón normal al señalarlo | 18.7:1 con --color-bg · 16.9:1 con --color-surface-2 · 13.6:1 con --sol-1 · 9.9:1 con --sol-2 · 5.9:1 con --sol-3 |
| `--color-text-muted` | `#5A5450` | Texto secundario | 7.5:1 con --color-bg · 6.7:1 con --color-surface-2 |
| `--color-bar` | `#141211` | Barra, "Elige tu moto", "Tu moto" y pie; color de tema | — |
| `--color-on-bar` | `#FFFFFF` | Texto sobre la barra | 18.7:1 con --color-bar |
| `--color-on-bar-muted` | `#C9C4BE` | Texto secundario sobre la barra | 10.8:1 con --color-bar |
| `--color-bar-rule` | `#3A3633` | Separador sobre la barra (decorativo) | — |
| `--color-primary` | `#C9302C` | Acción principal, página actual, íconos de servicios | 5.3:1 con --color-bg |
| `--color-primary-strong` | `#A82420` | Acción principal al señalarla | 7.1:1 con --color-bg |
| `--color-on-primary` | `#FFFFFF` | Texto sobre rojo | 5.3:1 con --color-primary · 7.1:1 con --color-primary-strong · 8.2:1 con --color-danger |
| `--color-border` | `#8A837D` | Borde de campos y opciones | 3.7:1 con --color-bg |
| `--color-rule` | `#E2DEDA` | Bordes de tarjeta y separadores (decorativo) | — |
| `--color-danger` | `#9B1C1C` | Errores y acciones que quitan algo | 8.2:1 con --color-bg · 7.0:1 con --color-danger-bg |
| `--color-danger-bg` | `#FBE9E7` | Fondo de error | 7.0:1 con --color-danger |
| `--color-success` | `#1F6B3A` | Disponible, activa | 5.7:1 con --color-success-bg |
| `--color-success-bg` | `#E6F2EA` | Fondo de confirmación | 5.7:1 con --color-success |
| `--color-warning` | `#7A4B00` | Pendiente | 6.6:1 con --color-warning-bg |
| `--color-warning-bg` | `#FDF1CF` | Fondo de aviso | 6.6:1 con --color-warning · 16.6:1 con --color-text |
| `--color-pieza-metal` | `#8F8983` | Dibujos de pieza: metal | — |
| `--color-pieza-brillo` | `#EFECE8` | Dibujos de pieza: brillo | — |
| `--color-pieza-fibra` | `#5B4A41` | Dibujos de pieza: fibra y balata | — |
| `--sol-1` | `#F5DA83` | Franja 1: amarillo. Etiqueta "Le queda a", promesas y contraseña temporal | texto negro encima, 13.6:1 |
| `--sol-2` | `#F6AE4D` | Franja 2: naranja. Foco sobre negro, sombra de tarjeta y filete de aviso | texto negro encima, 9.9:1 |
| `--sol-3` | `#E96A47` | Franja 3: coral | texto negro encima, 5.9:1 |
| `--google-borde` | `#747775` | Borde del botón de Google, y nada más | 4.5:1 con --color-bg |
| `--google-texto` | `#1F1F1F` | Texto del botón de Google, y nada más | 16.5:1 con --color-bg |
| `--sol-4` | `#D43F3B` | Franja 4: el rojo del logo | sin texto; solo la "R" grande del ícono, 4.1:1 |

Todo color de texto declara su contraste calculado (WCAG: ≥ 4.5:1 texto normal, ≥ 3:1 texto grande y bordes de
control). Sobre las franjas solo va texto negro, y ninguno sobre la roja. El rojo del logo es `--sol-4`; el de los botones,
`--color-primary`, es el mismo tono un paso más oscuro. Modo oscuro: no aplica (usuario, 2026-12-03).

**Únicos lugares con colores ajenos al sistema:** los logotipos de "Marcas de moto" y el de Google en su botón. Los archivos
de `public/img/marcas/` y `public/img/google-g.png` conservan los de cada marca.

## Tipografía

| Token | Familia | Pesos | Uso |
|---|---|---|---|
| `--font-display` | 'Saira', system-ui, sans-serif | 800 | Títulos, precios y nombre de marca; nunca párrafos |
| `--font-sans` | 'Atkinson Hyperlegible Next', system-ui, sans-serif | 400, 700 | Todo el texto |
| `--font-mono` | 'Atkinson Hyperlegible Mono', ui-monospace, monospace | 400, 600 | Solo datos: nº de parte, medidas y contraseña temporal |
| `--font-google` | 'Google Sans', system-ui, sans-serif | 500 | Solo el botón de Google: es la única que sus reglas de marca permiten |

Las cuatro familias se sirven desde el sitio (`public/fonts/`, OFL-1.1, subconjunto latino); nunca desde un servicio
externo (P17). Saira 800 es de `@fontsource/saira` (ADR 0010) y Google Sans 500, de `@fontsource/google-sans` (ADR 0013). Cifras siempre tabulares
(`font-variant-numeric: tabular-nums`). En el ticket térmico se usa la letra de la impresora.

### Tamaños

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--text-hero` | `clamp(34px, 4.6vw, 66px)` | — | fluido | Título de la portada |
| `--text-h1` | `clamp(30px, 2vw + 20px, 44px)` | — | fluido | Título de página |
| `--text-h2` | `clamp(24px, 1vw + 20px, 32px)` | — | fluido | Título de sección |
| `--text-h2-caja` | 24px | — | fijo | `h2` dentro de una caja: panel, "Tu moto" y columnas de la ficha |
| `--text-h3` | 20px | — | fijo | `h3`, títulos del pie y de la lista de tipos, frase de la portada desde 900 px y mensaje sin resultados |
| `--text-body` | 17px | — | fijo | Texto |
| `--text-boton-grande` | 18px | — | fijo | Botón grande |
| `--text-small` | 15px | — | fijo | Ayudas, avisos, etiquetas de campo, migas |
| `--text-mini` | 14px | — | fijo | Nº de parte en la tarjeta y lema de la marca |
| `--text-pieza` | 17px | 18px (≥ 900 px) | corte 900 px | Nombre de la pieza en la tarjeta |
| `--text-queda` | 14px | 15px (≥ 900 px) | corte 900 px | Etiqueta "Le queda a" en la tarjeta |
| `--text-precio-tarjeta` | 24px | 26px (≥ 900 px) | corte 900 px | Precio en la tarjeta |
| `--text-precio-ficha` | 40px | 52px (≥ 900 px) | corte 900 px | Precio en la ficha |
| `--text-marca` | 18px | 24px (≥ 900 px) | corte 380 y 900 px | Nombre en la barra; 16 px por debajo de 380 px |
| `--text-marca-letra` | 22px | 30px (≥ 900 px) | corte 900 px | Letra del cuadro de la marca |
| `--text-accion` | 13px | 15px (≥ 900 px) | corte 900 px | "Menú", "WhatsApp" y "Mi cuenta" en la barra |
| `--text-clave` | `clamp(24px, 7vw, 36px)` | — | fluido | Contraseña temporal, en Mono |

### Interlineados y espaciado de letras

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--leading-none` | 1 | — | fijo | Precio de la ficha y letra de la marca |
| `--leading-hero` | 1.02 | — | fijo | Título de la portada |
| `--leading-marca` | 1.05 | — | fijo | Nombre en la barra |
| `--leading-h1` | 1.1 | — | fijo | Título de página y precio de la tarjeta |
| `--leading-h2` | 1.1 | — | fijo | `h2` y `h3` |
| `--leading-control` | 1.2 | — | fijo | Botones, acciones de la barra, nombre del tipo y contraseña temporal |
| `--leading-pieza` | 1.25 | — | fijo | Nombre de la pieza |
| `--leading-linea` | 1.3 | — | fijo | Campos, promesas, etiquetas de estado y lema |
| `--leading-queda` | 1.35 | — | fijo | Etiqueta "Le queda a" |
| `--leading-small` | 1.4 | — | fijo | `--text-small` |
| `--leading-body` | 1.5 | — | fijo | Texto |
| `--clave-espacio` | 0.02em | — | fijo | Espaciado de letras de la contraseña temporal |

## Modo de los tokens

`fijo`: un solo valor. `fluido`: crece con la ventana entre sus dos límites. `corte N px`: cambia al llegar a ese
ancho; la columna "Desde el corte" dice a cuánto. `reducido`: con `prefers-reduced-motion: reduce`.

Cortes de la composición: 340 px (dos tarjetas por fila), 380 px (cuadro de la marca), 900 px (escritorio) y 1200 px
(barra de datos y tarjeta acostada de la portada). El filtro del catálogo queda fijo al desplazar solo si la ventana
mide al menos 900 × 800 px.

## Espaciado, radios, bordes y sombras

- Escala de espaciado: `--space-1` … `--space-8` = 4, 8, 12, 16, 24, 32, 48, 64 px. Es la que se usa entre bloques.
- Pasos intermedios (`--hueco-*`): solo dentro de un componente, donde la escala queda corta o larga.

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--hueco-1` | 1px | — | fijo | Ícono y texto en las acciones de la barra |
| `--hueco-2` | 2px | — | fijo | Margen de la etiqueta "Le queda a" |
| `--hueco-3` | 3px | — | fijo | Etiqueta de estado, arriba y abajo |
| `--hueco-5` | 5px | — | fijo | Etiqueta "Le queda a" en celular |
| `--hueco-6` | 6px | — | fijo | Entre renglones de la tarjeta; ícono y texto en etiquetas y errores |
| `--hueco-10` | 10px | — | fijo | Relleno de botones, renglones de datos y etiquetas |
| `--hueco-14` | 14px | — | fijo | Barra desde 900 px, promesas y renglones de personal |
| `--hueco-18` | 18px | — | fijo | Botones, a los lados; promesas desde 900 px |
| `--hueco-20` | 20px | — | fijo | Entre tarjetas desde 900 px; relleno de "Tu moto" y del panel en celular |
| `--seccion` | 48px | 56px (≥ 900 px) | corte 900 px | Arriba y abajo de cada sección |
| `--space-gutter` | 16px | 32px (≥ 900 px) | corte 900 px | Margen lateral de pantalla |

### Radios, bordes, franjas y sombras

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--radius` | 6px | — | fijo | Tarjetas, cajas, botones y campos |
| `--radius-md` | 4px | — | fijo | Etiqueta "Le queda a" |
| `--radius-sm` | 2px | — | fijo | Anillo de foco |
| `--radius-full` | 99px | — | fijo | Etiqueta de estado |
| `--border-width` | 1px | — | fijo | Bordes de tarjeta, caja y campo; separadores |
| `--line-strong` | 2px | — | fijo | Borde de botones, del campo con error y de la pregunta; separación del foco |
| `--focus-width` | 3px | — | fijo | Anillo de foco |
| `--nav-tipos` | 3px | — | fijo | Filete del tipo actual o señalado en la barra de tipos |
| `--nav-activa` | 4px | — | fijo | Filete de la página actual en el panel |
| `--aviso-filete` | 6px | — | fijo | Filete de los avisos |
| `--subrayado` | 3px | — | fijo | Separación del subrayado de los enlaces |
| `--franja-alto` | 8px | — | fijo | Alto de las franjas |
| `--franjas` | `linear-gradient(var(--sol-1) 0 25%, var(--sol-2) 25% 50%, var(--sol-3) 50% 75%, var(--sol-4) 75%)` | — | fijo | Las cuatro franjas, a partes iguales |
| `--cielo` | `linear-gradient(var(--sol-1) 0 38%, var(--sol-2) 38% 66%, var(--sol-3) 66% 86%, var(--sol-4) 86%)` | — | fijo | El cielo de la portada y del acceso |
| `--sombra-tarjeta` | `0 4px 0 var(--sol-2)` | — | fijo | Tarjeta señalada o enfocada |
| `--sombra-opcion` | `inset 0 0 0 1px var(--color-text)` | — | fijo | Opción de rol elegida |
| `--opacity-agotado` | 0.45 | — | fijo | Dibujo de una pieza agotada |

### Controles y anchos

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--touch-min` | 44px | — | fijo | Objetivo de toque mínimo |
| `--control` | 48px | — | fijo | Alto de campos, buscador, barra de tipos y menú del panel |
| `--boton-grande` | 52px | — | fijo | Alto del botón grande |
| `--icono` | 24px | — | fijo | Ícono de interfaz |
| `--icono-chico` | 20px | — | fijo | Ícono junto a un error |
| `--icono-etiqueta` | 18px | — | fijo | Ícono de una etiqueta de estado |
| `--icono-grande` | 32px | — | fijo | Ícono de una promesa |
| `--opcion-marca` | 11px | — | fijo | Radio del círculo de la opción de rol; su área de toque es `--touch-min` |
| `--page-max` | 1280px | — | fijo | Ancho máximo del contenido, sin márgenes |
| `--simple-medida` | 46rem | — | fijo | Ancho de las páginas de un solo mensaje |
| `--vacio-medida` | 34em | — | fijo | Ancho del mensaje sin resultados |
| `--datos-dt` | 5.5em | — | fijo | Etiqueta de los renglones de datos |

### Medidas del encabezado

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--marca-cuadro` | 32px | 44px (≥ 900 px) | corte 900 px | Cuadro de franjas con la "R"; no aparece por debajo de 380 px en la tienda |
| `--marca-cuadro-pie` | 36px | — | fijo | El mismo cuadro en el pie; su letra, a `--text-h2-caja` |
| `--accion-ancho` | 56px | 80px (≥ 900 px) | corte 900 px | Ancho mínimo de cada acción de la barra |
| `--busca-boton` | 56px | — | fijo | Ancho del botón de buscar |

### Medidas de la portada

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--hero-medida` | 11em | — | fijo | Ancho máximo del título |
| `--hero-texto` | 27em | — | fijo | Ancho máximo de la frase |
| `--cielo-alto` | 372px | — | fijo | Alto mínimo del cielo desde 900 px |
| `--moto-ancho` | 148px | 284px (≥ 900 px) | corte 900 px | Silueta de la moto |
| `--moto-sube` | -30px | — | fijo | Desde 900 px: cuánto sube la moto |
| `--moto-derecha` | 10% | — | fijo | Desde 900 px: distancia de la moto a la derecha |
| `--moto-suelo` | 96px | — | fijo | Desde 900 px: distancia de la moto al suelo |
| `--cerro-alto` | 70px | 112px (≥ 900 px) | corte 900 px | Silueta del cerro |
| `--elige-boton` | 200px | — | fijo | Columna de "Ver piezas" desde 900 px |
| `--dibujo-portada` | 42% | — | fijo | Desde 1200 px: parte de la tarjeta acostada que ocupa el dibujo |
| `--dibujo-portada-max` | 150px | — | fijo | Desde 1200 px: ancho máximo de ese dibujo |
| `--marca-caja` | 104px | — | fijo | Alto mínimo de la caja de cada marca de moto |
| `--marca-logo-ancho` | 152px | — | fijo | Logotipo: ancho máximo |
| `--marca-logo-alto` | 64px | — | fijo | Logotipo: alto |

### Medidas del catálogo y la ficha

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--dibujo-tarjeta` | 190px | — | fijo | Dibujo de la tarjeta: alto máximo |
| `--filtro-ancho` | 260px | 300px (≥ 1200 px) | corte 1200 px | Columna "Tu moto" y tipos, desde 900 px |
| `--ficha-foto` | 216px | 380px (≥ 900 px) | corte 900 px | Recuadro del dibujo en la ficha; alto mínimo desde 900 px |
| `--ficha-dibujo` | 88% | 330px (≥ 900 px) | corte 900 px | Alto del dibujo en la ficha |

### Medidas del acceso y del panel

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--acceso-form` | 440px | — | fijo | Columna del formulario desde 900 px |
| `--acceso-cielo` | 150px | 270px (≥ 900 px) | corte 900 px | Cielo junto al formulario |
| `--acceso-moto` | 102px | 196px (≥ 900 px) | corte 900 px | Moto en ese cielo |
| `--acceso-cerro` | 44px | 80px (≥ 900 px) | corte 900 px | Cerro en ese cielo |
| `--acceso-cielo-bajo` | 150px | — | fijo | Cielo de recuperar y unir: domina la tarea |
| `--acceso-moto-baja` | 102px | — | fijo | Moto en ese cielo |
| `--acceso-cerro-bajo` | 44px | — | fijo | Cerro en ese cielo |
| `--paso-numero` | 32px | — | fijo | Cuadro del número de cada paso |
| `--panel-cabeza` | 118px | 68px (≥ 900 px) | corte 900 px | Alto que ocupan la barra y el menú sobre el contenido |
| `--panel-nav` | 232px | — | fijo | Menú lateral desde 900 px |
| `--panel-lateral` | 360px | — | fijo | Columna de la cuenta propia en el inicio, desde 1200 px |
| `--formulario-panel` | 560px | — | fijo | Ancho máximo de un formulario del panel |
| `--accion-texto` | 260px | — | fijo | Texto de una acción antes de pasar el botón al renglón siguiente |
| `--col-estado` | 232px | 340px (≥ 1200 px) | corte 1200 px | Columna del rol y el estado, desde 900 px |
| `--col-accion` | 96px | 120px (≥ 1200 px) | corte 1200 px | Columna de la acción, desde 900 px |
| `--pieza-dibujo` | 48px | — | fijo | Dibujo en la libreta de precios |
| `--pieza-dibujo-grande` | 96px | 120px (≥ 900 px) | corte 900 px | Dibujo en la pieza del panel |
| `--pieza-filtro` | 176px | — | fijo | Filtro por tipo junto al buscador, desde 900 px |
| `--pieza-col` | 152px | — | fijo | Columnas de existencia y de precio, desde 1200 px |
| `--pieza-accion` | 112px | — | fijo | Lugar de "Cambiar precio" |
| `--formulario-precio` | 280px | — | fijo | Campo del precio nuevo, desde 1200 px |

### Medidas sin token

Las que quedan escritas en las hojas de estilo, y por qué:

- **Proporciones:** reparto de las rejillas (`1.25fr 1fr`, `1.1fr 1fr`, `1.2fr 1.4fr 1fr`), 5:4 del recuadro del
  dibujo, 4:3 de la foto de tipo y 1:1 del dibujo. No son tamaños.
- **Trazos y coordenadas de los SVG**, incluido el grosor de los íconos (2, y 1.75 en las promesas).
- **Ajustes ópticos:** los 2 px que alinean la marca con el margen en celular, el de la opción de rol, que compensa
  su área de toque, la posición del enlace "Ir al contenido" mientras está oculto,
  la moto de "Entrar" al 12 % del borde (`.otra .salto`) y el cerro 1 px más abajo, para que no se vea la unión.
- **Anillos de la opción de rol:** se calculan desde `--opcion-marca`; su 50 % es un círculo, no un radio.
- **Columna de la moto en el cielo** en celular: es `--moto-ancho`.

## Componentes

### Encabezado de la tienda
Barra negra con "Menú" (por debajo de 900 px), marca, buscador, "WhatsApp" y "Mi cuenta". Desde 1200 px, encima,
horario, dirección y teléfono. Desde 900 px, debajo, los 8 tipos de pieza y "Todo el catálogo". En celular el buscador
ocupa el segundo renglón. "Menú" se abre sin JavaScript y empuja la página: nunca tapa el buscador.

### Franjas y cielo
**Franjas:** `--franjas` a `--franja-alto`, bajo la barra, sobre el pie y al pie de cada foto de tipo. **Cielo:**
`--cielo` con las siluetas del cerro y de la moto; lo usan la portada y el acceso. En recuperar y unir es más bajo. Los dos
son decorativos y no se leen en voz alta.

### Botón
Principal rojo (uno por zona), normal con contorno negro y peligro con contorno `--color-danger` e ícono. Al
señalarlos se rellenan; el principal pasa a `--color-primary-strong`. Alto mínimo `--touch-min`; el grande,
`--boton-grande`. El verbo del botón dice qué pasa.

### Campo de formulario
Etiqueta visible arriba en negrita, ayuda debajo en `--text-small` y error junto al campo con ícono, borde de
`--line-strong` en `--color-danger` y un texto que dice qué hacer (`aria-invalid`, `aria-describedby`). Alto
`--control`.

**Contraseña:** el campo lleva pegado el botón "Ver" u "Ocultar", que añade el script: sin JavaScript no aparece. El
contorno de foco del campo pasa por encima del botón.

**Importe:** el signo "$" va fijo dentro del campo, en `--color-text-muted`; solo se escriben números.

**Texto largo:** `textarea` con el borde, el fondo y la letra de los demás campos; crece solo hacia abajo.

**Aviso en el campo:** filete `--sol-2` sobre `--color-warning-bg`, con ícono y texto. No es un error: dice qué revisar y deja
guardar. Se anuncia y el campo lo nombra.

### Botón de Google
Blanco, borde de `--border-width`, el logotipo a `--icono` y "Continuar con Google" en `--font-google`, a `--control` de alto.
Va debajo del formulario, tras un separador "o". No usa rojo: la acción principal sigue siendo una. Es un enlace.

### Pasos
Lista numerada bajo el cielo. El paso actual lleva su número en `--sol-1` y `aria-current="step"`; los demás, en
`--color-on-bar-muted`.

### Elige tu moto
Marca, modelo y año sobre negro. En la portada es la franja que nace del cerro; en el catálogo, un panel a un lado, que
en celular se guarda en "Filtrar por moto o tipo de pieza".

### Tarjeta de pieza
Dibujo o foto sobre `--color-surface-2`, nombre, nº de parte, etiqueta "Le queda a", precio y "Ver pieza". Toda la
tarjeta es un solo enlace con el nombre de la pieza. 3, 2 y 1 por fila (1440, 390 y 320 px); en la portada va acostada
desde 1200 px. Agotada: dibujo atenuado, precio en gris y etiqueta "Agotado".

### Le queda a
Etiqueta amarilla (`--sol-1`) con la moto y los años, en tarjetas y ficha. Gris si la pieza es universal ("Universal:
revisa la medida") o si ya elegiste tu moto. Años, modelos y horarios nunca se parten entre renglones.

### Tarjeta de tipo
Foto rotulada como muestra, franjas, nombre y cuántas piezas hay.

### Promesas
Franja amarilla corrida con filetes negros entre las tres. No son tarjetas.

### Marcas de moto
Logotipo de cada marca en caja blanca, con el nombre como texto alternativo, y el aviso "Los logotipos son de sus
dueños. Indican para qué motos hay piezas."

### Etiquetas de estado
Fondo suave, ícono y texto: Disponible, Activa, Pendiente, Agotado, Desactivada. Nunca solo el color.

### Avisos
Filete a la izquierda (`--aviso-filete`), ícono y texto; amarillo para avisar y rojo para un error (`role="alert"`,
dice qué hacer). Confirmaciones con `role="status"`.

**Recordatorio:** aviso amarillo con su acción en contorno. Es contenido, no una alerta: no interrumpe.

### Correo
Una columna de 560 px como máximo (`--formulario-panel`): barra negra con el nombre, las cuatro franjas a 3 px cada una,
título, botón rojo y datos del negocio al pie. Sin imágenes, con Verdana de reemplazo y siempre con versión de solo texto. Los
programas de correo no leen variables: los valores van en línea y una prueba exige que sean los de estos tokens.

### Migas
Ruta en catálogo, ficha y búsqueda, en `--text-small`, separadas por "›". Cada enlace mide al menos `--touch-min`. La
última es texto con `aria-current="page"`.

### Panel
Es el de admin, empleado y cliente, y no lleva nada del encabezado ni del pie de la tienda. Barra negra con quién está dentro y "Salir"; menú a la izquierda desde 900 px y arriba por debajo; cajas blancas
sobre `--color-surface-2`. En celular, quién está dentro va bajo la marca y cada sección del menú lleva su ícono arriba y el
nombre debajo, en partes iguales: así caben cuatro en 390 px.

**Datos de la cuenta:** nombre y valor en dos columnas desde 900 px; por debajo, uno bajo otro, para que un correo no se parta.

**Personal:** un renglón por persona, con el rol y el estado en columnas desde 900 px y el total al pie. Las acciones
y la pregunta de confirmación se abren dentro del renglón, no en un diálogo: dejan claro a quién afectan. El foco pasa
al título de la pregunta y vuelve a la acción al cancelar.

**Libreta de precios:** un renglón por pieza con su dibujo, nombre, nº de parte, existencia, costo y el precio en Saira a la
derecha. El nombre lleva a la pieza. Por debajo de 1200 px, existencia, costo y "Cambiar precio" van debajo. El precio nuevo se
escribe en el mismo renglón, con el actual a la vista.

**Pieza:** dibujo, nombre y estado, con sus cifras: el precio en `--text-precio-ficha`, y costo y existencia más chicos.

**Motos de la pieza:** una por renglón, con sus años debajo y "Quitar" al editar; los campos para agregar otra van después.

**Contraseña temporal:** en Mono grande sobre amarillo, seleccionable de un toque.

### Estados de pantalla
Vacío con acción, cargando (`aria-busy`) y error con salida: a la portada, al catálogo o por WhatsApp.

### Cómo se verían las fotos propias
Una foto de pieza ocupa el recuadro del dibujo. Mientras una foto sea de muestra lleva el rótulo "Foto de muestra" y
`data-origen="muestra"`, y no representa el local, al personal ni a los clientes.

## Iconografía

- **Interfaz:** línea de 2 en retícula de 24, extremos redondos; SVG en línea, sin librerías.
- **Dibujos de pieza:** rellenos planos en retícula de 200, con los tonos `--color-pieza-*`, grises del sistema y el
  negro; `data-origen="dibujada"`. Solo trazos: sin texto, estilos, scripts ni referencias a otros archivos.
- **Logotipos de terceros:** solo los de "Marcas de moto" y el de Google en su botón, con fuente y licencia en
  [LICENCIAS.md](../specs/006-rediseno-visual/design/img/LICENCIAS.md).

## Movimiento

| Token | Valor | Desde el corte | Modo | Uso |
|---|---|---|---|---|
| `--duration-fast` | 150ms | — | reducido: 0 | Borde y sombra de la tarjeta al señalarla o enfocarla |

Nada se mueve al desplazar la página ni al entrar en pantalla (spec 006, CA4). Solo responden tarjetas y botones al
puntero y al foco: cambio de borde y `--sombra-tarjeta`. Con movimiento reducido, sin transición.

## Marca en el navegador y al compartir

Vista: `system.html#compartir`.

### Íconos

| Archivo | Tamaño | Origen |
|---|---|---|
| `favicon.svg` | vectorial (retícula de 64) | "R" en trazos sobre las cuatro franjas, esquinas de 12 |
| `favicon-32.png` y `favicon.ico` | 32×32 | dibujados del SVG |
| `apple-touch-icon.png` | 180×180 | el mismo dibujo lleno hasta el borde: iOS redondea las esquinas |

- La "R" es la de Saira 800 convertida en trazos, sin `<text>`. Se lee a 16 px en pestaña clara y oscura.
- `theme-color`: `--color-bar` (`#141211`).
- No es el logo del negocio: del logo solo se toman los colores (usuario, 2026-12-24).

### Tarjeta para compartir

Imagen de 1200×630 con márgenes de 72 px, colores de este sistema y peso ≤ 300 KB. Medidas sobre 1200×630:

| Elemento | General | De una pieza |
|---|---|---|
| Fondo | el cielo en franjas, con la moto (364 px) y el cerro | blanco; a la izquierda, 460 px en `--color-surface-2` con el dibujo a 340 px |
| Título | "Refacciones para tu moto y cuatrimoto", 84 px, en 680 px de ancho | nombre de la pieza, 58 px; 46 px si pasa de 32 letras |
| Datos | — | nº de parte en Mono a 28 px, etiqueta "Le queda a" y precio a 72 px |
| Pie | 106 px en negro: ícono, "Refaccionaria" a 42 px y el lema a 28 px | lo mismo, con las franjas encima |

- **Origen de los datos:** los de la pieza. Universal: etiqueta en gris. Sin moto registrada, esa línea no aparece.
- **`og:image:alt`:** el título de la página.
- **Generación:** `scripts/og-images.ts`, al compilar. Las siluetas van en PNG (`scripts/assets/`) porque la
  herramienta no dibuja WebP.

## Pantallas principales

Las 19 pantallas del diseño aprobado están en
[design/candidatos](../specs/006-rediseno-visual/design.md) y se ven juntas en [system.html](system.html).

| Pantalla | Candidato | Componentes |
|---|---|---|
| Portada | `c3-portada.html` | Encabezado, cielo, Elige tu moto, promesas, tarjetas de tipo y de pieza, marcas |
| Catálogo y resultados | `c3-catalogo.html`, `c3-resultados.html` | Filtro, tarjetas de pieza |
| Ficha | `c3-ficha.html` | Le queda a, precio, WhatsApp |
| Acceso | `c3-entrar.html`; con Google, recuperar y unir, los `c2` de la [spec 005](../specs/005-google-recuperar-contrasena/design.md) | Campo, aviso, cielo, botón de Google, pasos |
| Correos | `c2-mail-*.html` de la spec 005 | Correo |
| Panel | `c3-personal.html` | Panel, personal, etiquetas de estado |

## Reglas de uso

- Una acción principal (roja) por zona.
- Las franjas son la firma: barra, pie, fotos de tipo, ícono. No se usan como fondo de texto largo ni como adorno suelto.
- Amarillo `--sol-1` significa "le queda a tu moto", la promesa del negocio o un dato que hay que copiar.
- Mono solo para datos: nº de parte, medidas y contraseña temporal. Precios y títulos en Saira.
- Sin mayúsculas espaciadas ni letra inclinada.
- Colores semánticos siempre con ícono y texto.
- El nombre del negocio sigue siendo "Refaccionaria"; no se usan el nombre ni el logo de referencia.
- Productos y precios de ejemplo se rotulan "Precios de ejemplo" hasta tener datos reales.
- Ningún valor literal de color, tamaño o espaciado fuera de los tokens (P21, verificado por lint).

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-03 | diseño | Tipografía de texto | Atkinson Hyperlegible Next + Mono, por la legibilidad de códigos; sigue vigente | /design-spec |
| 2026-12-03 | implícita | Contraste y toque | 4.5:1 y 44 px | docs/constitution.md (P20) |
| 2026-12-16 | corrección | Medidas declaradas fuera del sistema (P21) | Todo valor es un token de `tokens.css`; ninguna otra hoja declara propiedades personalizadas (lint) | /review 003 R2 |
| 2026-12-24 | contradicción | El sistema 1.0.0 (papel, sello azul, renglones) frente a los colores del logo y una tienda con tarjetas | Sistema 2.0.0 "Atardecer". Las decisiones de diseño de las specs 002, 003 y 004 quedan en sus actas | usuario · spec 006 · ADR 0010 |
| 2026-12-29 | diseño | Botón de Google, pasos, correo, cielo bajo, datos apilados y foco sobre "Ver" | Sistema 2.1.0, desde el candidato c2 | spec 005 · T001 |
| 2026-12-30 | diseño | Libreta de precios, pieza, importe, aviso en el campo, texto largo y menú del panel en celular | Sistema 2.2.0, desde el candidato c4 | spec 007 · T001 |
| 2026-12-28 | diseño | Las medidas de c3 no tenían nombre | Cada una es un token, sin cambiar ningún valor; las que no lo son están en "Medidas sin token" | spec 006 · T001 |
