---
spec: 006-rediseno-visual
status: approved         # aprobado por el usuario el 2026-12-24
exploration: loop
threshold: 80
floor: 3
budget: 5
accepted: c3
score: 85
system_version: 1.0.0
created: 2026-12-24
updated: 2026-12-24
---

# Diseño · 006 Rediseño visual

Hecho con `/design-spec 006` sobre `docs/design/system.md`, al que reemplaza en color, letra y componentes
(rediseño pedido por el usuario). Los criterios están en la spec ("Criterios de diseño") y en
`design/criterios-*.json`, uno por página. Los candidatos están en `design/candidatos/`; los descartados se
conservan. Medición con `evaluate.mjs` y Playwright a 390, 900 y 1440 px; las columnas del listado, los 320 px y
los textos extremos (CA13) se midieron aparte.

**Idea:** la tienda conocida de refacciones (buscador arriba, tu moto primero, tarjetas con foto y precio), contada
con el atardecer del logo: cuatro franjas planas (amarillo, naranja, coral y rojo) y una moto en el aire. Las
franjas son la firma: cielo de la portada, filete bajo la barra, pie de cada foto y fondo de la "R".

## Candidatos

| Candidato | Puertas | KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|---|
| `c1` | 205/228 en 19 páginas | 133/136 | — | descartado: `G-toque` (enlaces de tarjeta y migas), `G-solapamiento` (títulos pegados, enlace encima de la tarjeta) y "Cancelar" fuera de la primera pantalla a 390 px | `.ai/inspect/006-c1-<página>/report.md` |
| `c2` | 228/228 en 19 páginas | 136/136 | 85, corregida a 81 | descartado al revisar las capturas: a 900 px los nombres y correos de "Personal" se parten en una columna de 60 px; también años partidos y huecos | `.ai/inspect/006-c2-<página>/report.md` |
| `c3` | 228/228 en 19 páginas | 136/136 | 85 | aceptado | `.ai/inspect/006-c3-<página>/report.md` |

## Resultado

**c3**, aceptado con 85/100 (umbral 80, ningún punto bajo 4). Páginas: `design/candidatos/c3-*.html`; para
recorrerlas todas, a ancho de computadora o de celular, [ver.html](design/ver.html).

| Puerta o KPI | Objetivo | Medido | |
|---|---|---|---|
| Puertas `G-*` | contraste 4.5:1, toque 44 px, foco, tokens, un `h1`, sin desborde ni solapamiento, sin JS, reducido, sin red | 228/228 en 19 páginas a 390, 900 y 1440 px | ✅ |
| K1 · Portada, primera pantalla (CA1, CA3) | "Refaccionaria", "Elige tu moto", "Marca"; "Ver piezas" a 1440 px | a la vista; a 390 px caben también los tres campos y el botón | ✅ |
| K2 · Portada, orden (CA4) | el de la spec | en orden | ✅ |
| K3 · Portada, largo (CA4) | ≤ 5 pantallas a 1440 px | 3.8 | ✅ |
| K4 · Tarjetas por fila (CA5) | 3, 2 y 1 a 1440, 390 y 320 px | 3, 2 y 1 (medido aparte) | ✅ |
| K5 · Listado (CA5) | primera fila completa con precio a 1440 px | a la vista | ✅ |
| K6 · Ficha (CA6) | nombre, precio, disponibilidad y WhatsApp | a la vista a 390 y 1440 px, disponible y agotada | ✅ |
| K7 · Panel (CA8) | "Administrar personal", "Dar de alta" | a la vista a 390 y 1440 px | ✅ |
| K8 · Acceso (CA7) | "Entrar", "Crear cuenta" | a la vista a 390 y 1440 px, también con error | ✅ |
| K9 · JavaScript | ≤ 100 KB | 0 en el candidato; el real se mide en `/implement` | ✅ |
| K10 · Peso | portada ≤ 600 KB; las demás ≤ 450 KB | 343 KB; la mayor de las demás, 142 KB | ✅ |
| K11, K12, K13 | CLS ≤ 0.1; titulares ≤ 3 líneas (≤ 2 en el panel); fuentes de marca | 0.003; cumple; cargadas | ✅ |
| K14 · Fotos de muestra (CA10) | ≤ 10 en la portada, 0 en el panel | 10 (8 fotos y 2 siluetas); 0 | ✅ |
| K15, K16 (CA4, CA9) | sin escenas; ningún color anterior | ninguna; ninguno (puerta de tokens) | ✅ |
| Textos extremos (CA13) | nombres, motos y títulos de 250 letras y con marcado, sin romper la página | 0 fallos en 19 páginas a 320, 390 y 1440 px | ✅ |

| Rúbrica | Peso | Nota | Evidencia |
|---|---|---|---|
| Jerarquía | 25 | 4 | `006-c3-ficha/film-1440-00.png`: nombre, precio y un solo botón rojo. Resta: tres títulos iguales en la última fila de la portada |
| Primera pantalla | 25 | 5 | `006-c3-portada/film-390-00.png` y `film-1440-00.png`: buscador, título, los tres campos y "Ver piezas" a la vista en ambos anchos |
| Coherencia con el sistema y la marca | 20 | 4 | `006-c3-personal/film-1440-00.png` frente a `006-c3-catalogo/film-1440-00.png`: panel y tienda son el mismo producto. Resta: fotos y dibujos conviven en la portada |
| Lectura y ritmo | 20 | 4 | `006-c3-personal/900-claro.png`: cada nombre y correo en su renglón. Resta: huecos a 1440 px en pantallas de una sola tarea |
| Diferencia frente a una plantilla | 10 | 4 | `006-c3-portada/film-1440-00.png`: franjas, silueta y cerro que se vuelve el fondo de "Elige tu moto". Resta: marcas y servicios siguen siendo comunes |

Puntuó un evaluador independiente (perfil `critical`) que solo vio capturas: `c2` y después `c3` comparado con `c2`
(mejor en primera pantalla, sistema y lectura; igual en lo demás). Al ver `c3` corrigió a 3 su nota de lectura de
`c2`, con lo que `c2` queda en 81. Después de esa nota, `c3` recibió ajustes finos que él mismo señaló y se volvió a
medir completo; la nota no se repitió (ver Decisiones).

## Imágenes de muestra

| Imagen | Dónde | Fuente y licencia | Qué la sustituye |
|---|---|---|---|
| `salto.webp`, `cerro.webp` | cielo de la portada y del acceso | Pexels, Erik Mclean, Pexels License | silueta de una moto del taller |
| `tipo-*.webp` (8) | "Tipos de pieza" en la portada, rotuladas "Fotos de muestra" | Pexels y Unsplash; autor y enlace de cada una en [LICENCIAS.md](design/img/LICENCIAS.md) | foto propia de cada tipo de pieza |

En el panel no hay ninguna. Los 12 dibujos de pieza (`design/dibujos/`) son propios.

## Pantallas

Cada una es `design/candidatos/c3-<página>.html`, a 390, 900 y 1440 px.

| Pantalla y estado | Página | Criterios |
|---|---|---|
| Portada | `portada` | CA1, CA3, CA4, CA10 |
| Catálogo, con una pieza agotada | `catalogo` | CA1, CA5 |
| Resultados con tu moto elegida | `resultados` | CA2, CA5 |
| Sin resultados | `sin-resultados` | CA2, CA7 |
| Ficha · disponible y agotada | `ficha`, `ficha-agotada` | CA6 |
| Entrar · reposo y con error | `entrar`, `entrar-error` | CA7 |
| Crear cuenta con errores | `registro-error` | CA7 |
| Poner contraseña propia · Mi cuenta | `contrasena`, `cuenta` | CA7 |
| Página no encontrada | `no-encontrada` | CA7 |
| Inicio de admin y de empleado | `admin`, `empleado` | CA8 |
| Personal · con acciones abiertas y con pregunta | `personal`, `personal-confirmar` | CA8 |
| Alta con error · contraseña temporal | `personal-alta`, `personal-temporal` | CA8 |
| Sin permiso | `sin-permiso` | CA8 |

Los estados que no tienen página propia usan las mismas piezas: "Catálogo no disponible" y los errores de acceso,
la de `no-encontrada`; el bloqueo por intentos y la sesión terminada, el aviso de `entrar-error`; "Personal" sin
gente y el cambio de rol, `personal` y `personal-confirmar`.

## Componentes

- **Encabezado de la tienda:** barra negra con "Menú" (por debajo de 900 px), marca, buscador, "WhatsApp" y "Mi
  cuenta". Desde 1200 px, encima, horario, dirección y teléfono. Desde 900 px, debajo, los 8 tipos de pieza y "Todo
  el catálogo". "Menú" se abre sin JavaScript.
- **Franjas:** filete de 8 px con los cuatro colores del cielo, bajo la barra, sobre el pie y al pie de cada foto.
- **Cielo:** las cuatro franjas a gran tamaño con el cerro y la moto; lo usan la portada y el acceso.
- **Elige tu moto:** franja negra que nace del cerro en la portada; panel negro a un lado en el catálogo. En celular,
  el catálogo lo guarda en "Filtrar por moto o tipo de pieza".
- **Le queda a:** etiqueta amarilla con la moto y los años, en tarjetas y ficha; gris si la pieza es universal o si ya
  elegiste tu moto. Años, modelos y horarios nunca se parten entre renglones.
- **Tarjeta de pieza:** dibujo o foto sobre gris, nombre, nº de parte, etiqueta de moto, precio y "Ver pieza". Toda
  la tarjeta es un solo enlace. 3, 2 y 1 por fila (1440, 390 y 320 px); en la portada, acostada desde 1200 px.
- **Tarjeta de tipo:** foto, franjas, nombre y cuántas piezas hay.
- **Promesas:** franja amarilla corrida con filetes negros; no son tres tarjetas.
- **Botones:** principal rojo (uno por zona), normal con contorno negro, peligro con contorno rojo oscuro e ícono.
- **Etiquetas de estado:** fondo suave, ícono y texto (Disponible, Agotado, Activa, Pendiente, Desactivada).
- **Avisos:** filete a la izquierda, ícono y texto; amarillo para avisar y rojo para un error.
- **Panel:** barra negra con quién está dentro y "Salir", menú a la izquierda desde 900 px y arriba por debajo, y
  cajas blancas sobre gris. En celular, quién está dentro va bajo la marca.
- **Marcas de moto:** el logotipo de cada marca (`design/marcas/`, `data-origen="marca"`) en caja blanca, con el
  nombre como texto alternativo. Es el único lugar con logotipos y con colores fuera de los tokens; fuentes en
  [LICENCIAS.md](design/img/LICENCIAS.md).
- **Ícono del sitio** ([favicon.svg](design/favicon.svg)): la "R" sobre las franjas, en trazos; se lee a 16 px en
  pestaña clara y oscura.
- **Imagen al compartir** ([compartir-general.html](design/compartir-general.html)), 1200 × 630: el cielo de la
  portada, el título en una zona de 680 px con 72 px de margen, y la marca sobre el negro. La de una pieza
  ([compartir-producto.png](design/compartir-producto.png)) es la tarjeta de pieza en grande: dibujo sobre gris a la
  izquierda; nombre, nº de parte, etiqueta de moto y precio a la derecha; franjas y marca sobre negro abajo.

## Cambios a incorporar al sistema

`docs/design/system.md` pasa a la versión 2.0.0.

| Token, componente o regla | Modo | Valor (menor) | Valor (mayor) | Motivo |
|---|---|---|---|---|
| `--color-bg` | fijo | `#FFFFFF` | — | tema claro (usuario, 2026-12-24) |
| `--color-surface-2` | fijo | `#F5F3F1` | — | fondo de dibujos y secciones alternas |
| `--color-text` | fijo | `#141211` | — | negro del logo |
| `--color-text-muted` | fijo | `#5A5450` | — | texto secundario |
| `--color-bar`, `--color-on-bar`, `--color-on-bar-muted`, `--color-bar-rule` | fijo | `#141211`, `#FFFFFF`, `#C9C4BE`, `#3A3633` | — | barra, "Elige tu moto" y pie negros |
| `--color-primary`, `--color-primary-strong`, `--color-on-primary` | fijo | `#C9302C`, `#A82420`, `#FFFFFF` | — | rojo del logo (`#D43F3B`), un paso más oscuro para leerse mejor |
| `--color-border`, `--color-rule` | fijo | `#8A837D`, `#E2DEDA` | — | borde de control y línea decorativa |
| `--sol-1` a `--sol-4` | fijo | `#F5DA83`, `#F6AE4D`, `#E96A47`, `#D43F3B` | — | franjas del logo; encima solo va texto negro |
| `--color-danger`, `--color-danger-bg` | fijo | `#9B1C1C`, `#FBE9E7` | — | más oscuro que el rojo de acción, siempre con ícono y texto |
| `--color-success`, `--color-success-bg` | fijo | `#1F6B3A`, `#E6F2EA` | — | disponible, activa |
| `--color-warning`, `--color-warning-bg` | fijo | `#7A4B00`, `#FDF1CF` | — | pendiente y avisos |
| `--color-pieza-metal`, `--color-pieza-brillo`, `--color-pieza-fibra` | fijo | `#8F8983`, `#EFECE8`, `#5B4A41` | — | tonos propios de los dibujos de pieza; nunca en texto ni controles |
| Foco | fijo | 3 px `--color-text`; sobre negro, `--sol-2` | — | visible en los dos fondos |
| `--font-display` | fijo | Saira 800 (OFL, `@fontsource/saira`, 14 KB) | — | cuadrada y ancha, afín a la letra del logo; solo títulos, precios y marcas. Dependencia nueva: ADR en `/plan` |
| `--text-hero` | fluido | 34 px | 66 px | título de la portada |
| `--text-h1`, `--text-h2` | fluido | 30 px, 24 px | 44 px, 32 px | títulos |
| `--radius` | fijo | 6 px | — | un solo radio |
| `--page-max` | fijo | 1280 px | — | caben 3 tarjetas y el filtro |
| `--space-gutter` | corte 900 px | 16 px | 32 px | sin cambio |
| Medidas de componentes | según componente | las del CSS de `c3` | — | la primera tarea de `/implement` les pone nombre de token, sin cambiar ningún valor |
| Se retiran | — | papel crema, azul de sello, hoja dentada, renglón de remisión, sello girado, índice punteado y las escenas de la portada | — | spec 006 · CA4 y CA9 |

**Dirección creativa.** Cambia de "Remisión" (papel, tinta y sello) a "Atardecer": tienda clara, barra negra y las
franjas del logo como firma. Se conserva el tono de mostrador, la compatibilidad y el nº de parte como
protagonistas, la prioridad de accesibilidad y rendimiento, y el movimiento solo en los controles.

**Clichés que dejan de aplicar**, porque el usuario los pidió: "Negro con rojo/naranja" (se conserva la parte de
"cromo y estética racing"), "Rejilla de tarjetas iguales" (se conserva "sin nº de parte ni moto") y "Foto recortada
sobre blanco" (las piezas van dibujadas sobre gris). Los demás siguen.

## Movimiento

Ninguno al desplazarse (CA4, K15). Solo la respuesta de tarjetas y botones al pasar el puntero o enfocar: cambio de
borde y una sombra naranja de 4 px en 150 ms; con movimiento reducido, sin transición.

## Accesibilidad

- **Contraste, toque y foco:** medidos por `evaluate.mjs`. Blanco sobre rojo 5.3:1; negro sobre las franjas de 5.9:1
  (coral) a 13.6:1 (amarillo).
- **Encabezados y estructura:** un `h1` por página; las tarjetas son enlaces con el nombre de la pieza como nombre
  accesible; migas, menú y panel son `nav` con nombre.
- **Teclado:** saltar al contenido, menú, marca, buscador, WhatsApp, cuenta y contenido. En celular el buscador se
  ve en el segundo renglón, sin cambiar ese orden.
- **Decorativos ocultos:** cielo, franjas, siluetas y dibujos repetidos.

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-24 | contradicción | El sistema vigente prohíbe negro con rojo y las tarjetas; el usuario pide los colores del logo y una tienda como la de referencia | cambia el sistema; ver "Cambios a incorporar" | usuario |
| 2026-12-24 | diseño | Rojo del logo `#D43F3B` en botones | `#C9302C`: mismo tono, 5.3:1 con blanco en vez de 4.6:1 | medición |
| 2026-12-24 | diseño | La "R" en círculo se parecería al logo | cuadro con franjas | usuario ("solo los colores") |
| 2026-12-24 | implícita | Textos de las pantallas | se conservan; solo cambian los que nombraban el papel ("talón", "nota") | spec 006 · CA12 |
| 2026-12-24 | supuesto | El amortiguador usaba el dibujo de su categoría | dibujo propio; si el dato de la pieza no cambia, sigue el de la categoría | este documento |
| 2026-12-24 | diseño | El dibujo se repite entre piezas parecidas (4 balatas seguidas) | la etiqueta amarilla de la moto las distingue | evaluador |
| 2026-12-24 | supuesto | Bajo el botón de una pieza agotada decía "Te confirmamos que le queda antes de que pagues" | "Pregúntanos cuándo vuelve a llegar."; el botón y el mensaje de WhatsApp no cambian | evaluador · este documento |
| 2026-12-24 | refinado | Ajustes a `c3` después de puntuarlo: etiqueta igual en la ficha, gris en resultados con moto elegida, modelos y horarios sin partir, y fondo del panel hasta abajo | medido completo otra vez: 228/228 y 136/136; no se pidió otra nota porque solo corrigen lo que señaló el evaluador | este documento |
| 2026-12-24 | refinado | "Marcas de moto" con el nombre escrito | logotipos reales en cajas blancas iguales, a 152 × 64 px como máximo, con el aviso "Los logotipos son de sus dueños. Indican para qué motos hay piezas."; medido otra vez, sin fallos | usuario |
| 2026-12-24 | diseño | Vento solo publica su logotipo en blanco | el mismo trazo en `#141211`, para que se lea en caja blanca | este documento |
| 2026-12-28 | refinado | "Mi cuenta" con el encabezado de la tienda no se siente como un panel | el cliente usa la estructura del panel ya aprobada: barra con su nombre y rol, menú "Mi cuenta" y "Ver la tienda", y sus dos cajas; sin valores nuevos. Sustituye a `c3-cuenta` en la estructura | usuario, en el recorrido de T073 |
| 2026-12-28 | refinado | El menú abierto tapaba el buscador con el foco dentro | empuja la página, con el buscador en su lugar; en modelo y año, "Primero la marca" y "Primero el modelo" en vez de "—", con un campo por renglón en el filtro del catálogo y por debajo de 380 px para que quepan; "Hacer empleado" con el estilo de peligro; aviso gris si falta elegir la moto | `/review` R1, R14, R17, R21 |
| 2026-12-24 | refinado | Al planear: la tarjeta para compartir una pieza y tres tonos de los dibujos no estaban escritos | se anotan; ninguna pantalla cambia. La tarjeta usa las piezas y colores ya aprobados | `/plan` |
