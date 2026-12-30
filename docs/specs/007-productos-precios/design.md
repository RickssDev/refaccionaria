---
spec: 007-productos-precios
status: approved
exploration: loop
threshold: 80
floor: 3
budget: 5
accepted: c4
score: 86
system_version: 2.1.0
created: 2026-12-30
updated: 2026-12-30
---

# Diseño · 007 Productos y precios en el panel

Hecho con `/design-spec 007` sobre `docs/design/system.md`. Criterios en la spec y en `design/criterios-*.json`, uno por
pantalla; candidatos en `design/candidatos/`. Para recorrerlas: `design/ver.html`. Estilos y piezas del aceptado:
`design/productos.css.txt` y `design/pantallas.tsx.txt`.

## Candidatos

| Candidato | Puertas y KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|
| `c1` | se midió un tercio de las páginas; 1 de 5 pasó | — | descartado: filas rotas por una clase que ya usa la tienda, "Precio" tapado, casilla de 24 px y "Guardar pieza" fuera de la primera pantalla | `.ai/inspect/007-c1-*/report.md` |
| `c2` | se detuvo la medición al ver el mismo fallo en las listas | — | descartado: nombre de menos de 44 px de alto y columnas encimadas a 900 px; filtros cortados a 390 px | `.ai/inspect/007-c2-*/report.md` |
| `c3` | 14 de 15 medidas | — | descartado: "Guardar de todos modos" fuera de la primera pantalla (K5) y nombres partidos en tres renglones | `.ai/inspect/007-c3-*/report.md` |
| `c4` | 17 de 17 páginas: todas las puertas y KPIs | 86 | aceptado | `.ai/inspect/007-c4-*/report.md` |

## Resultado

**c4**, aceptado con 86/100 (umbral 80, ningún punto bajo 3). Páginas: `design/candidatos/c4-*.html`.

| Puerta o KPI | Medido | |
|---|---|---|
| Las 12 puertas | sin fallos a 390, 900 y 1440 px en las 17 páginas | ✅ |
| K1 · Buscar sin desplazarse (CA1, CA2) | 3 piezas con precio a 390 px y 8 a 1440 px | ✅ |
| K2 · Lista legible (CA1, CA3) | nombre, nº de parte, precio, costo y existencia a la vista | ✅ |
| K3 · Cambiar un precio (CA6) | un toque; el anterior sigue a la vista | ✅ |
| K4 · Alta mínima (CA4) | los cuatro obligatorios juntos y primero; "Guardar pieza" a la vista a 1440 px | ✅ |
| K5 · Errores y avisos (CA6, CA7, CA11) | error rojo con ícono junto al campo; aviso amarillo que deja guardar | ✅ |
| K6 · Motos (CA8, CA9) | motos con sus años, "Quitar", "Agregar moto" y moto nueva | ✅ |
| K7 · Ocultar (CA10) | pregunta con su consecuencia; "Volver a mostrar" | ✅ |
| K8 · Vista del empleado (CA3, CA12) | mismos datos, sin acciones de cambio | ✅ |
| K9 a K13 · JavaScript, peso, estabilidad, titulares y fuentes | 3 kB de JavaScript y menos de 200 kB en la lista | ✅ |

| Rúbrica | Peso | Nota | Evidencia |
|---|---|---|---|
| Jerarquía | 25 | 4 | el precio manda en cada renglón y en la pieza; en el formulario, "Guardar" quedaba a media página (corregido después) |
| Primera pantalla | 25 | 5 | buscador, precios y "Cambiar precio" sin desplazarse, a 390 y 1440 px |
| Coherencia con el sistema y la marca | 20 | 5 | barra, franjas, cajas y letras del sistema; ninguna pieza ajena |
| Lectura y ritmo | 15 | 3 | "Agotado" pegado al nº de parte y nombres muy partidos a 390 px (corregido después) |
| Diferencia frente a una plantilla | 15 | 4 | dibujos por tipo, "¿A qué motos le queda?" y textos propios; la estructura es la habitual de un panel |

## Imágenes de muestra

Ninguna: solo los dibujos de tipos de pieza que ya usa la tienda.

## Pantallas

| Pantalla y estado | Página | Criterios |
|---|---|---|
| Lista: admin, empleado, sin resultados y sin piezas | `productos`, `productos-empleado`, `productos-sin-resultados`, `productos-vacio` | CA1, CA2, CA12 |
| Cambiar precio: abierto, bajo el costo y guardado | `productos-precio`, `productos-bajo-costo`, `productos-guardado` | CA6 |
| Pieza: admin, empleado, ocultar y oculta | `pieza`, `pieza-empleado`, `pieza-ocultar`, `pieza-oculta` | CA3, CA10, CA12 |
| Agregar y editar: vacío, errores, repetido, cambio ajeno y moto nueva | `pieza-nueva`, `pieza-errores`, `pieza-repetida`, `pieza-editar`, `pieza-cambio`, `pieza-moto-nueva` | CA4, CA5, CA7, CA8, CA9, CA11 |

Estados que usan las mismas piezas con otro texto, sin página propia:
- **Pieza guardada** (CA4): aviso verde "Pieza guardada. Ya está en la tienda como Agotado hasta que registres su existencia.",
  con "Agregar otra".
- **Ocultas** (CA2): la misma lista con "N piezas ocultas" y "Ver las de la tienda"; en la pieza, "Volver a mostrar".
- **Universal** (CA3): "Le queda a cualquier moto" en lugar de la lista de motos.
- **Sin motos** (CA8): "Todavía no dice a qué motos le queda", y el aviso al guardar.
- **Más de 50 piezas** (CA1): la paginación del sistema.

## Componentes

- **Del sistema:** panel, campos, botones, avisos, caja, datos, etiquetas de estado, opción de rol, pregunta y paginación.
- **Libreta de precios:** renglón con dibujo, nombre, nº de parte, existencia, costo y precio en Saira a la derecha. El nombre
  lleva a la pieza. A 390 px, existencia, costo y "Cambiar precio" van debajo.
- **Precio en el renglón:** se abre bajo la pieza, con el precio actual a la vista.
- **Importe:** campo con el signo "$" fijo; solo se escriben números.
- **Aviso en el campo:** amarillo, con ícono y texto; deja guardar.
- **Cifras de la pieza:** precio grande, costo y existencia.
- **Motos de la pieza:** lista con sus años y "Quitar", y los campos para agregar otra.

## Cambios a incorporar al sistema

`docs/design/system.md` pasa a la versión 2.2.0.

| Token, componente o regla | Modo | Valor (menor) | Valor (mayor) | Motivo |
|---|---|---|---|---|
| `--pieza-dibujo` | fijo | 48px | — | dibujo en la lista |
| `--pieza-dibujo-grande` | corte 900 px | 96px | 120px | dibujo en la pieza |
| `--pieza-filtro` | fijo | 176px | — | filtro por tipo |
| `--pieza-col` | fijo | 152px | — | columnas de existencia y precio |
| `--pieza-accion` | fijo | 112px | — | lugar de "Cambiar precio" |
| `--formulario-precio` | fijo | 280px | — | campo del precio nuevo |
| Menú del panel en celular | corte 900 px | ícono arriba y texto debajo, en partes iguales | lista lateral, sin cambio | con cuatro secciones ya no cabían en 390 px; afecta a todos los paneles |
| Libreta de precios, Importe, Aviso en el campo, Cifras y Motos | — | — | — | componentes nuevos |
| Texto largo (`textarea`) | — | — | — | primer campo de varias líneas |

## Movimiento

Ninguno.

## Accesibilidad

- **Contraste, toque y foco:** medidos por `evaluate.mjs`.
- **Encabezados y estructura:** un `h1` por página; la lista es una lista, y cada caja lleva su `h2`.
- **Teclado:** buscar, tipo, "Buscar", y en cada renglón la pieza y "Cambiar precio"; este dice de qué pieza es.
- **Decorativos ocultos:** los dibujos, con texto alternativo vacío: el nombre ya lo dice.
- **Avisos:** los errores interrumpen; lo guardado, no. Al abrir el precio, el foco va al campo; al guardar, al aviso.

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-30 | supuesto | ¿Tabla o renglones? | Renglones: se leen igual a 390 y a 1440 px, sin desplazamiento horizontal | /design-spec |
| 2026-12-30 | supuesto | ¿Cómo se ven las ocultas? | Con un enlace junto a la cuenta, no con otro filtro: es algo de vez en cuando | /design-spec |
| 2026-12-30 | refinado | Observaciones del evaluador después de la nota | "Agotado" y costo en un renglón, nombre más ancho en celular y "Guardar pieza" al final de las dos columnas. Se midió otra vez todo; no se volvió a puntuar | /design-spec |
| 2026-12-30 | diseño | ¿Se aprueba el diseño, con el cambio del menú del panel en celular? | Aprobado ("se ve bien, dale") | usuario |

## Notas para /plan

- `.piezas` y `.motos` ya son clases de la tienda: usar nombres propios (`libreta`, `a-motos`).
- Un nombre corto con cifra y unidad ("500 ml", "GN 125") todavía se puede partir a 390 px.
