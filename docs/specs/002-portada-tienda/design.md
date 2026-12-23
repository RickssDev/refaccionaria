---
spec: 002-portada-tienda
status: approved         # draft | approved (solo el usuario aprueba)
exploration: loop
threshold: 80
floor: 3
budget: 7                # 5 del proyecto + 2 que autorizó el usuario el 2026-12-14
accepted: c7
score: 80
system_version: 1.0.0
created: 2026-12-13
updated: 2026-12-14
---

# Diseño · 002 Portada de la tienda

Hecho con `/design-spec 002` sobre `docs/design/system.md` y las piezas del catálogo
([003 → design.md](../003-catalogo-productos/design.md)). Criterios en la spec ("Criterios de
diseño") y en `design/criterios.json`; los dos estados tienen el suyo (`criterios-busqueda-vacia.json`
y `criterios-sin-base.json`). Medición con `evaluate.mjs` a 390, 900, 1024 y 1440 px. La rúbrica la
puntuó un evaluador independiente que solo vio las capturas.

**Cambios de criterios, los dos pedidos por el usuario:**
1. c1 cumplía los criterios originales, pero el usuario lo rechazó porque la portada era "full una
   búsqueda de piezas". Se cambiaron CA1, K1, K2 y K4 (primero el negocio, después el buscador) y se
   añadieron CA11, K12, K13 y E1. c2 y c3 se midieron con ellos.
2. Sobre c3, el usuario pidió "jala imágenes relacionadas… que se vea llamativo, quizá con
   animaciones". Se añadieron K14 (movimiento), K15 (fondos propios) y K16 (escenas de scroll), K10
   pasó a admitir fotos de muestra y la rúbrica ganó el punto "riqueza" (pesos 20/20/20/10/15/15).
   c4 a c7 se midieron con ellos.

## Candidatos

| Candidato | Puertas | KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|---|
| `c1` | 12/12 | todos, con los criterios originales | 85 | descartado por el usuario: la portada se siente dedicada solo a buscar piezas | `.ai/inspect/002-c1-<página>/report.md` |
| `c2` | 11/12 | todos los medidos por `evaluate.mjs`; K13 no | — | descartado: `G-solapamiento` a 900 px (nombre sobre nº de parte) y el buscador asomaba en la primera pantalla desde 900 px (K13) | `.ai/inspect/002-c2-<página>/report.md` |
| `c3` | 12/12 | todos | 85 (rúbrica anterior) | superado: el usuario pidió fotos y movimiento | `.ai/inspect/002-c3-<página>/report.md` |
| `c4` | 12/12 | todos | 72 | descartado: fotos a color "pegadas", huecos junto a ellas y una sola escena aislada | `.ai/inspect/002-c4-<página>/report.md` |
| `c5` | 12/12 | todos | 78 | descartado: el movimiento seguía aislado y la foto del disco se mostraba en móvil | `.ai/inspect/002-c5-<página>/report.md` |
| `c6` | 12/12 | todos | 78 | descartado: la escena de "Cuenta clara" dejaba la hoja vacía y un hueco al soltarse | `.ai/inspect/002-c6-<página>/report.md` |
| `c7` | 12/12 en las 3 páginas | todos (16, 17 y 16) | 80 | aceptado | `.ai/inspect/002-c7-<página>/report.md` |

c4 era el cuarto candidato y c5 el quinto (presupuesto del proyecto). Con c5 en 78/100, el usuario
autorizó dos más (c6 y c7).

## Resultado

**c7**, aceptado con 80/100 (umbral 80, ningún punto bajo 3). Páginas:
`design/candidatos/c7-portada.html`, `c7-busqueda-vacia.html` y `c7-sin-base.html`.

Orden de la portada: presentación del negocio (con el local dibujado) → anaquel de lo que vende →
franja de la calle ("Para la moto que te lleva todos los días") → "Cuenta clara" → "Busca tu
refacción" → "Lo que más se pide" → "Servicios del taller" y "Dónde estamos".

| Puerta o KPI | Objetivo | Medido | |
|---|---|---|---|
| Puertas `G-*` | las de `criterios.md` §2, contraste 4.5:1 y toque 44 px | 12/12 aplicables en cada página | ✅ |
| K1 · Contacto (CA1) | "Escríbenos por WhatsApp" en la primera pantalla | a la vista a 390 y 1440 px | ✅ |
| K2 · El negocio (CA1) | qué es, horario y dirección en la primera pantalla | 3/3 a la vista a 390 y 1440 px | ✅ |
| K3 · Promesas (CA5) | las tres presentes | presentes | ✅ |
| K4 · Orden (CA1) | negocio → promesas → buscador → productos → servicios | en orden (sin productos en el estado sin base) | ✅ |
| K5 · JavaScript | ≤ 100 KB | 1,991 bytes (script común de movimiento); el del selector se mide en `/implement` | ✅ |
| K6 · Peso | ≤ 450 KB | 202 KB, con fuentes incrustadas y las 2 fotos | ✅ |
| K7 · CLS | ≤ 0.1 | 0 | ✅ |
| K8 · Titulares | ≤ 3 líneas | pasa | ✅ |
| K9 · Fuentes de marca | Atkinson Hyperlegible Next y Mono | cargadas | ✅ |
| K10 · Imágenes de muestra | como máximo 2, rotuladas, también en producción hasta tener las propias | 2 | ✅ |
| K11 · "Año" sin cortar | entero a 900 y 1024 px | 328, 390 y 428 px de ancho a 900, 1024 y 1100 px, dentro de la hoja (medido aparte) | ✅ |
| K12 · Servicios sin citas (CA11) | la sección y su aviso | presentes | ✅ |
| K13 · Buscador fuera de la primera pantalla (CA1) | empieza bajo el pliegue | y = 3981 a 390×844 · 3643, 3650, 3653 y 3688 a 900, 1024, 1100 y 1440 px (medido aparte) | ✅ |
| K14 · Movimiento | ≥ 8 elementos que se mueven | 41 | ✅ |
| K15 · Fondos propios | ≥ 2 regiones | 2 (local dibujado y franja de la calle) | ✅ |
| K16 · Escenas de scroll | ≥ 2 que de verdad se mueven | 2/2 a 390, 900, 1024 y 1440 px | ✅ |
| E1 · Búsqueda vacía (CA3) | mensaje junto al campo | presente | ✅ |

| Rúbrica | Peso | Nota | Evidencia |
|---|---|---|---|
| Jerarquía | 20 | 4 | `002-c7-portada/1440-reducido.png`: cada sección tiene una pieza dominante (nombre y local, nota sobre la foto, hoja "Cuenta clara", formulario, tabla). Resta: "Busca tu refacción" reparte el peso entre texto, foto y formulario; "Servicios" y "Dónde estamos" pesan igual |
| Primera pantalla | 20 | 4 | `film-390-00.png` y `film-1440-00.png`: nombre, qué es, horario, dirección y WhatsApp a los dos anchos. Resta: no hay una frase de por qué venir antes del pliegue |
| Coherencia con el sistema y la marca | 20 | 4 | `1440-reducido.png`: papel, tinta, azul de sello, borde dentado, mono y sellos encajan. Resta: las fotos de banco, aun en dos tonos, son la pieza más ajena |
| Lectura y ritmo | 10 | 4 | `1440-reducido.png` / `390-claro.png`: medida e interlineado correctos en todos los anchos. Resta: el recorrido de las escenas deja tramos de papel vacío en las capturas completas |
| Diferencia frente a una plantilla | 15 | 4 | `1440-reducido.png`: "Nota 0001", promesas selladas "Así es" y productos como renglones de remisión. Resta: la fila de categorías y el bloque final de dos columnas |
| Riqueza visual y movimiento | 15 | 4 | `film-1440-01→06.png`: la foto se fija y se ensancha; las promesas pasan de renglón preimpreso a tinta y reciben su sello; los sellos de la tabla se estampan. Resta: la parte alta y la final son estáticas |

Comparado con c6: mejor en riqueza; igual en el resto.

**Observaciones del evaluador para `/implement`** (no bloquean la aceptación; se corrigen al construir
la portada, con `evaluate.mjs` en verde):
1. El rótulo "Foto de muestra" debía leerse completo durante la escena de la calle: corregido en c7
   (el rótulo queda dentro del recorte en todo momento) y vuelto a medir.
2. Primera pantalla: una frase de valor junto al nombre (sin buscador). Se decide con el usuario cuando
   entregue sus textos y fotos.
3. Categorías del anaquel con recursos de la nota en lugar de una fila de íconos, si el usuario lo pide
   al revisar la implementación (`/design-spec 002 --fix`).

## Imágenes de muestra

Fotos de banco con licencia libre, en dos tonos (tinta sobre papel), rotuladas "Foto de muestra" y
con `data-origen="muestra"`. **No representan al negocio**. Por decisión del usuario
(2026-12-22) salen también en producción, rotuladas, hasta tener fotos propias: `/review` y
`/release` las admiten en esta spec, solo estas dos. Detalle y licencias en
[`design/img/LICENCIAS.md`](design/img/LICENCIAS.md).

| Archivo | Dónde | Fuente | Licencia | La sustituye |
|---|---|---|---|---|
| `design/img/tinta-calle-motos.webp` | franja de la calle | Pexels 15836900, Hugo Martínez | Pexels License | foto propia de motos frente al taller o de la calle del local |
| `design/img/tinta-rueda-freno.webp` | junto al buscador, desde 900 px | Pexels 16439608, Ardit Mbrati | Pexels License | foto propia de una pieza instalada |

El dibujo del local es propio y genérico (`data-origen="dibujada"`), no un retrato del negocio real;
ocupa un espacio 10:7 que después recibe la foto de la fachada o del mostrador.

## Íconos e imagen para compartir

| Pieza | Archivo | Comprobado |
|---|---|---|
| Ícono vectorial | `design/favicon.svg`, dibujo de `system.md` → Íconos, sin `<text>` | se lee a 16 y 32 px sobre pestaña clara y oscura |
| Imagen general | `design/compartir-general.html`, se captura a 1200×630 | 31 kB en PNG (límite 300 kB), título en 2 líneas, marca y título dentro del cuadrado central (x de 293 a 907) |

`/implement` saca de ahí `favicon-32.png`, `apple-touch-icon.png` (180 px, con margen interior) y la
imagen para compartir.

## Pantallas

| Pantalla y estado | Ancho menor | Intermedio | Ancho mayor | Criterios |
|---|---|---|---|---|
| Portada · reposo | `candidatos/c7-portada.html` a 390 | 900 y 1024 | a 1440 | CA1, CA2, CA4, CA5, CA11 |
| Portada · búsqueda vacía | `candidatos/c7-busqueda-vacia.html` a 390 | 900 y 1024 | a 1440 | CA3 |
| Portada · base sin responder | `candidatos/c7-sin-base.html` a 390 | 900 y 1024 | a 1440 | CA10 |
| Portada · sin ventas ni destacados | como la de base sin responder, con el selector lleno | | | CA4 |

El filtrado de modelos y años (CA2) es comportamiento: lo verifica su tarea, no el candidato.

## Componentes

- **Del sistema:** barra, hoja de remisión ("Elige tu moto", "Lo que más se pide" y ahora "Cuenta
  clara" y la nota de la franja), campo de formulario con error, botón primario, renglón de remisión
  y pie.
- **De la spec 003:** lámina de producto, sello de compatibilidad, sello universal y encabezado de
  lista.
- **Exclusivos de esta pantalla:**
  - Presentación del negocio: nombre en `--text-display`, frase, dibujo del local (toldo, anaquel y
    moto) y datos (horario y dirección) en renglones bajo una regla de 2 px.
  - Anaquel: seis tipos de pieza dibujados sobre una repisa de 4 px `--color-text`, con su nombre
    debajo; cada uno enlaza a su categoría. 3 columnas en móvil, 6 desde 900 px.
  - Franja de la calle: foto de muestra a todo el ancho, con filetes de tinta arriba y abajo, y una
    hoja dentada encima con "Nota 0001" en mono.
  - "Cuenta clara": hoja de remisión con folio "Condiciones"; cada promesa lleva el sello "Así es"
    (borde `--color-primary`, girado −4°), a la derecha del título en móvil. Cierra con doble filete.
  - Foto junto al buscador: desde 900 px, toma la altura de la hoja "Elige tu moto", con borde del
    sistema y pie rotulado; oculta en móvil.
  - "Servicios del taller": lista de texto, sin precios ni botones, con el aviso de que no se agenda.
- **Búsqueda vacía:** al volver del servidor, la página abre en la sección del buscador (`#buscar`) con
  el foco en el campo, porque el buscador ya no está arriba.

## Movimiento

Todo se anima solo con `transform`, `opacity` y `clip-path`. Con `prefers-reduced-motion: reduce` o
sin JavaScript, la página es la composición final completa (`*-reducido.png` y `*-sin-js.png`): el
texto se ve desde el primer fotograma y nada depende del movimiento. JavaScript: el script común de
la plantilla (1,991 bytes; un observador para las entradas y un bucle `requestAnimationFrame` para
las escenas, que se pausa fuera de pantalla).

| Ficha | Qué pasa | Cuándo | Reducido / sin JS | Táctil |
|---|---|---|---|---|
| M-1 · El local abre | El toldo se despliega (`scaleY`, 700 ms), las piezas del anaquel dibujado aparecen escalonadas (500 ms, retrasos 250–450 ms) y la moto llega desde la derecha (`translateX(160px)` → 0, 1400 ms, `--ease-expo`, retraso 500 ms) | al cargar, una vez; termina antes de 2 s | dibujo completo y quieto | igual |
| M-2 · Las hojas se imprimen | La hoja del buscador y la de "Lo que más se pide" se descubren de arriba abajo (`clip-path`, 900 ms, `--ease-expo`) | al entrar en pantalla, una vez | hojas completas | igual |
| M-3 · Sellos de compatibilidad | Cada sello de la tabla se estampa (`scale(1.3) rotate(-6deg)` → reposo, 360 ms), escalonado `--stagger` (80 ms) por renglón (máximo 4 pasos) tras 500 ms | al imprimirse su hoja | sellos puestos | igual |
| M-4 · Anaquel al apuntar | El dibujo sube 6 px y gira −3° (`--duration-fast`) | `hover` con puntero fino | sin efecto | sin efecto (solo puntero fino) |
| M-5 · Escena de la calle | La foto queda fija y pasa de recuadro a sangrado completo (`clip-path` y escala ligados a `--p`) mientras la nota sube | al recorrer, ~1 pantalla de recorrido | foto completa y estática | igual (sin capturar el gesto) |
| M-6 · Escena "Cuenta clara" | La hoja se fija; cada promesa pasa de renglón preimpreso (opacidad 0.65, contraste 5.3:1) a tinta y, ya en tinta, recibe su sello "Así es", que se estampa entero (360 ms) y nunca queda a medias; el primer renglón ya está escrito al llegar | al recorrer, 0.8 pantallas de recorrido | hoja completa con sus sellos | igual |

## Cambios a incorporar al sistema

| Token, componente o regla | Modo | Valor (menor) | Valor (mayor) | Motivo |
|---|---|---|---|---|
| `--text-display` | fluido (`clamp(44px, 4.6vw, 68px)`) | 44 px | 66 px a 1440 (tope 68 px) | Nombre del negocio, solo en la portada, interlineado 1.05 |
| Momento protagonista de la portada | regla | — | — | Pasa de la hoja de búsqueda a la presentación del negocio (petición del usuario) |
| Acción principal por pantalla | regla | — | — | En la portada, una por pantalla visible: WhatsApp en la presentación y "Buscar refacción" en el buscador; nunca juntas en la primera pantalla |
| Dibujo del local | fijo | 600×420, línea de 2.5, `--color-text`, rellenos `--color-surface`, `--color-rule` y `--color-primary` | — | Imagen del negocio mientras no haya fotos |
| Fotos en dos tonos | regla | tinta `#1D1B17` sobre papel `#F5EFE3`, esquina recta, rótulo "Foto de muestra" mientras lo sean | — | Las fotos a color se veían ajenas al sistema (evaluación de c4) |
| Sello "Así es" | componente | como el sello de compatibilidad, girado −4° | — | Marca cada promesa de "Cuenta clara" |
| Movimiento de la portada | regla (sustituye "solo en controles") | M-1 a M-6 | — | Petición del usuario; solo en la portada, siempre con versión reducida y sin JavaScript |
| `--duration-reveal` y `--stagger` | uso | ahora se usan (entradas e impresión de hojas; escalonado de sellos) | — | Antes "No se usa" |
| `--ease-expo` | uso | llegada de la moto e impresión de hojas | — | Antes "Reservado" |
| Duraciones de la firma de carga | fijo | 700 ms (toldo), 1400 ms (moto), 360 ms (sello) | — | M-1 y M-3 |
| Escena con escenario a la medida | regla del script común | el avance `--p` usa la altura real del escenario y su tope fijo | — | Con un escenario de una pantalla, una hoja corta dejaba pantallas vacías antes y después (evaluación de c6) |
| Tarjeta para compartir · relleno lateral de la hoja | fijo | 72 px (antes 48 px) | — | Con 48 px, la marca y el título empezaban en x = 269, fuera del cuadrado central (285–915) que pide el propio sistema |
| Encabezado de lista en la portada | corte 900 px | oculto | "Pieza · Compatibilidad · Importe" | Acta del sistema, observación 3 |
| Campos de la hoja "Elige tu moto" | corte 1200 px | Marca y Modelo en una fila, Año en la siguiente | los tres en una fila | Acta del sistema, observación 2 |

## Accesibilidad

- **Contraste, toque y foco:** medidos por `evaluate.mjs`, en verde en los cuatro anchos.
- **Encabezados:** un `h1` (el nombre del negocio), secciones en `h2` (la del anaquel, solo para
  lectores de pantalla) y productos en `h3` con enlace a su ficha.
- **Imágenes:** el dibujo del local y la foto de la calle son decorativos (`aria-hidden`, `alt=""`):
  el texto de al lado dice lo mismo. La foto del disco tiene texto alternativo. Los dibujos del
  anaquel van ocultos porque su nombre está escrito debajo.
- **Movimiento:** respeta `prefers-reduced-motion`; ninguna escena captura la rueda ni el gesto, y
  ningún texto depende de que la escena avance (los renglones preimpresos cumplen 4.5:1, y
  quedan completos al bajar).
- **Error de búsqueda:** junto al campo, con `role="alert"`, `aria-invalid` y `aria-describedby`; el
  texto dice qué hacer y no depende del color.
- **Teclado:** barra, WhatsApp, anaquel, ayuda por foto, selector, campo de búsqueda, botón,
  productos y teléfono.
- **Encabezado de columnas:** `aria-hidden`, porque cada renglón ya dice sus datos en texto.

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-13 | diseño | c1 pasaba los criterios, pero era "full una búsqueda de piezas" | Descartado. Primero la refaccionaria, sin búsqueda en la primera pantalla | usuario |
| 2026-12-13 | diseño | Imagen del negocio | Dibujo del local ahora, fotos después | usuario |
| 2026-12-13 | diseño | Servicios | Solo informativos, sin citas. La lista es de ejemplo hasta tener la real | usuario |
| 2026-12-14 | contradicción | El brief descarta fotos y entradas animadas; el usuario pide "imágenes relacionadas… llamativo, quizá con animaciones" | Fotos de muestra (máximo 2, en dos tonos, rotuladas, sin representar al negocio) y movimiento M-1 a M-6, solo en la portada | usuario |
| 2026-12-14 | diseño | Presupuesto agotado con c5 en 78/100 | Dos candidatos más (c6 y c7) | usuario |
| 2026-12-14 | diseño | Ciclo | `c7` aceptado con 80/100 | /design-spec |
| 2026-12-13 | implícita | Elementos de la portada del sistema que no entran | Sin "Nota", "Agregar a la nota", "Mi cuenta", asistente ni aviso de privacidad: esta spec los deja fuera o aún no existen | spec 002 → Fuera de alcance |
| 2026-12-13 | supuesto | Datos del taller | Horario, dirección y teléfono inventados para ver la composición, rotulados "Datos de prueba" | spec 002 → Decisiones |
| 2026-12-13 | implícita | Colores | Paleta provisional: al llegar la del negocio cambian los tokens y se vuelve a medir | spec 003 → design.md |
| 2026-12-22 | contradicción | El acta pedía 0 fotos de muestra al publicar y aún no hay fotos del negocio | Las 2 fotos salen también en producción, rotuladas, hasta tener las propias | usuario |
| 2026-12-22 | implícita | "Piezas de motor" y "Tornillería" del anaquel de c7 no existen en el catálogo | Se muestran Filtros y Bujías, con sus dibujos del catálogo | plan 002, aprobado por el usuario |
| 2026-12-22 | contradicción | En M-6 las promesas sin recorrer quedaban a 1.59:1 y P20 pide 4.5:1 (/analyze A1) | Tenues pero legibles: opacidad 0.65 (5.3:1); el resto de la escena no cambia | usuario |
| 2026-12-22 | implícita | El escalonado de M-3 era de 90 ms y `--stagger` mide 80 ms (/analyze A10) | Se usa el token, 80 ms | `docs/design/system.md` → Movimiento |
