---
id: 007
slug: productos-precios
status: approved
created: 2026-12-30
extends: [003, 004]
---

# 007 · Productos y precios en el panel

## Problema
La tienda muestra piezas de prueba y nadie puede cambiarlas desde el panel: ni agregar una pieza, ni corregir un precio, ni
quitar algo que ya no se vende. Sin esto el dueño no puede cargar su catálogo real, y el empleado no puede consultar el costo
o la existencia de una pieza al atender. Es la primera de dos partes: las entradas y los ajustes de existencia van en la
spec 008. Atiende RS2 parcialmente: extiende los permisos por rol a esta sección.

## Historias de usuario
- Como admin, quiero agregar y editar piezas para que la tienda muestre lo que de verdad vendo.
- Como admin, quiero cambiar un precio en segundos para que la tienda no venda con el precio viejo.
- Como admin, quiero decir a qué motos le queda cada pieza para que el cliente encuentre la correcta.
- Como admin, quiero ocultar una pieza sin perder sus datos para dejar de ofrecerla y retomarla después.
- Como empleado, quiero buscar una pieza y ver su precio, costo y existencia para atender sin preguntar.

## Criterios de aceptación
- [ ] CA1 · Dado un admin o un empleado con sesión, cuando abre "Productos" desde el menú de su panel, entonces ve las piezas
  activas por nombre, en páginas de 50, con nombre, nº de parte, precio, costo (o "Sin costo") y existencia ("12 piezas" o
  "Agotado"). Si no hay piezas, lo dice y, al admin, le ofrece agregar la primera.
- [ ] CA2 · Dada esa lista, cuando se busca por nombre o nº de parte, entonces encuentra igual que la tienda: sin importar
  mayúsculas, acentos, guiones ni espacios. Se combina con el tipo de pieza y, para el admin, con "Ocultas". Sin resultados, lo
  dice y ofrece quitar la búsqueda.
- [ ] CA3 · Dada una pieza de la lista, cuando un admin o un empleado la abre, entonces ve todos sus datos: los de la lista,
  marca de la pieza, tipo, descripción, motos con sus años (o "Universal"), si está activa u oculta y un enlace a su página en
  la tienda si está activa. El empleado no ve ninguna acción para cambiarla.
- [ ] CA4 · Dado un admin, cuando agrega una pieza con nombre, nº de parte, tipo y precio, y si quiere marca, costo, descripción
  y motos, entonces queda guardada y aparece de inmediato en el panel y en la tienda, como "Agotado" hasta que se registre su
  existencia. El panel se lo dice y le ofrece agregar otra.
- [ ] CA5 · Dado un admin, cuando edita una pieza y guarda, entonces el cambio se ve de inmediato en la tienda y la dirección de
  su página no cambia aunque cambie el nombre, para no romper los enlaces ya compartidos.
- [ ] CA6 · Dado un admin, cuando cambia el precio desde la lista o desde la pieza, entonces ve el precio anterior y el nuevo
  antes de salir de la pantalla. Si el precio queda por debajo del costo, se le avisa y puede guardar de todos modos.
- [ ] CA7 · Dado un dato inválido (un campo obligatorio vacío, un precio de cero o menos, un costo negativo, un importe con más de
  dos decimales o mayor a $999,999.99, o un texto más largo que su límite), cuando el admin guarda, entonces no se guarda nada,
  cada error se indica junto a su campo y lo escrito se conserva. Si otra pieza tiene el mismo nº de parte, se avisa cuál es y se
  puede guardar de todos modos.
- [ ] CA8 · Dado un admin que edita una pieza, cuando la marca "Universal" o elige una o más motos con todos sus años o un rango,
  entonces la tienda la muestra al filtrar por esas motos y años. Un rango invertido o fuera de los años del modelo se rechaza.
  Una pieza sin motos y sin marcar "Universal" se puede guardar, con el aviso de que no saldrá al buscar por moto.
- [ ] CA9 · Dado un admin, cuando no encuentra una moto, entonces puede agregar la marca, el modelo y sus años sin perder lo
  escrito en la pieza, y queda disponible para otras piezas y para el buscador de la tienda. Un modelo repetido en la misma
  marca se rechaza, sin importar mayúsculas ni acentos.
- [ ] CA10 · Dado un admin, cuando oculta una pieza y lo confirma, entonces deja de verse en la tienda, la búsqueda, la portada y
  el mapa del sitio, y su página responde como inexistente. Conserva sus datos y su existencia, y la puede volver a mostrar.
  Ninguna pieza se borra.
- [ ] CA11 · Dadas dos personas que editan la misma pieza, cuando la segunda guarda con datos que ya cambiaron, entonces no pisa
  el cambio: se le avisa, ve los datos actuales y conserva lo que escribió. Confirmar dos veces seguidas un alta crea una sola
  pieza.
- [ ] CA12 · (abuso) Dado un empleado, un cliente o alguien sin sesión, cuando intenta agregar, editar, ocultar o cambiar el
  precio de una pieza, o ver las ocultas, aunque sea sin pasar por la pantalla, entonces se rechaza sin cambiar nada y queda en
  los registros técnicos. Un cliente o alguien sin sesión tampoco ve costos ni existencias exactas.
- [ ] CA13 · (abuso) Dado un texto con marcado, comillas, comodines o instrucciones para la base de datos, o campos que el
  formulario no ofrece, cuando se envía en una pieza, una moto o la búsqueda, entonces se trata como texto literal, se ignora o
  se rechaza con un mensaje claro. Nunca se ejecuta, ni en el panel ni en la tienda.
- [ ] CA14 · Dado un alta, una edición, un cambio de precio o de costo, ocultar o volver a mostrar una pieza, cuando se guarda,
  entonces queda registrado quién, qué pieza, qué cambió (antes y después), el resultado y la fecha, junto con el cambio: si uno
  de los dos falla, no se guarda ninguno.

## Fuera de alcance
- Entradas, ajustes, historial de existencia, mínimos y "Por surtir": spec 008. Aquí la existencia solo se consulta.
- Fotos de las piezas: spec aparte (decisión del usuario). Mientras tanto, cada pieza nueva usa el dibujo de su tipo.
- Agregar o cambiar tipos de pieza: cada uno lleva su foto y su dibujo en la tienda.
- Editar, unir o borrar marcas y modelos de moto ya guardados.
- Elegir las piezas destacadas de la portada, cargar piezas desde un archivo y cambiar precios de muchas piezas a la vez.
- Venta por litro o metro, descuentos y promociones, y varios precios por pieza.
- Consultar en pantalla el registro de quién cambió qué.
- Que un empleado edite piezas o precios.

## Seguridad y privacidad
- Datos sensibles involucrados: el costo de cada pieza y su existencia exacta, que solo ve el personal. Ningún dato personal
  nuevo.
- Quién puede hacer qué: el admin consulta y cambia todo; el empleado solo consulta las piezas activas, con su costo; el cliente
  y el visitante solo ven la tienda.
- Casos de abuso:
  - Como empleado, intento bajar un precio enviando la petición a mano → se rechaza y se registra (CA12).
  - Como visitante, intento ver el costo o la existencia exacta → no aparecen en ninguna página pública (CA12).
  - Como quien captura una pieza, escribo marcado para que se ejecute en la tienda → se muestra como texto (CA13).

## Cobertura de riesgos
Atiende **parcialmente** RS2 de `docs/security.md`.

| Corrección | Alcance | Criterios / motivo y destino |
|---|---|---|
| RS2.a — matriz de permisos por rol | dentro, para "Productos" | CA3, CA12 |
| RS2.b — pruebas de acceso por ruta | dentro, para "Productos" | CA12 |
| RS2.c — propiedad en recursos del cliente | fuera | el cliente aún no tiene pedidos ni direcciones → objetivo 3 |

## Auditoría
- Alta, edición, ocultar y volver a mostrar una pieza → actor, pieza, campos cambiados antes y después, resultado y fecha (CA14).
- Cambio de precio o de costo → actor, pieza, importe antes y después, resultado y fecha (CA14).

## Diseño
Debe sentirse como **una libreta de precios bien ordenada**: se busca, se encuentra y se cambia sin pensar. En cinco segundos se
entiende dónde buscar y cuánto cuesta una pieza. Sistema: [docs/design/system.md](../../design/system.md).

- **Pantallas** (390 y 1440 px): "Productos" (lista y búsqueda), la pieza, y agregar o editar una pieza con sus motos.
- **Qué debe lograr cada una:** en la lista, encontrar una pieza y cambiar su precio; en la pieza, leer todo de un vistazo; en el
  formulario, dar de alta con lo mínimo y dejar lo demás para después.
- **Estados:** sin piezas, sin resultados, errores en campos, nº de parte repetido, precio bajo el costo, alguien más la cambió,
  guardado, oculta y confirmación de ocultar.
- **Recursos de marca:** los del sistema y los dibujos de cada tipo de pieza.
- **Qué debe diseñarse:** esas pantallas, dentro de la estructura de los paneles de la spec 006.

Diseño: [design.md](design.md) (candidato c4, 86/100).

## Criterios de diseño
Modo: operar · umbral 80 · mínimo por punto 3 · presupuesto 5 candidatos.

| ID | Qué se mide | Objetivo | Sale de |
|---|---|---|---|
| K1 | Buscar sin desplazarse | buscador y al menos 3 piezas con su precio a la vista a 390 px, y 8 a 1440 px | CA1, CA2 |
| K2 | Lista legible | nombre, nº de parte, precio, costo y existencia sin desplazamiento horizontal a 390 px | CA1 |
| K3 | Cambiar un precio | a un toque desde la lista, con el precio anterior a la vista | CA6 |
| K4 | Alta mínima | los cuatro campos obligatorios se distinguen y van juntos, antes que los opcionales | CA4 |
| K5 | Errores y avisos | mensaje junto al campo, anunciado, sin depender del color; un aviso que deja guardar se distingue de un error | CA6, CA7 |
| K6 | Motos | se entiende qué motos y años tiene la pieza y cómo agregar o quitar una | CA8, CA9 |
| K7 | Ocultar | pide confirmar y dice que la pieza deja de verse en la tienda y que se puede volver a mostrar | CA10 |
| K8 | Vista del empleado | los mismos datos, sin ninguna acción de cambio | CA3, CA12 |

Puertas: las de `design-spec/references/criterios.md` §2, con contraste 4.5:1 y objetivos de toque de 44 px (P20). Rúbrica:
pesos por defecto del modo.

## Requisitos no funcionales
- Accesibilidad WCAG 2.2 AA (P20): todo con teclado, foco visible, etiquetas en los campos y errores anunciados.
- La lista y la búsqueda responden en menos de 500 ms en el 95 % de los casos con 2,000 piezas.
- Buscar, agregar, editar, cambiar un precio y ocultar funcionan sin JavaScript.
- Descubribilidad: ninguna página del panel es indexable. Una pieza nueva entra al mapa del sitio y una oculta sale de él.
- Costo cero (P17): sin servicios de pago.

## Preguntas abiertas
Ninguna.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-30 | brecha | ¿Inventario y precios en una spec o en dos? | Dos: 007 productos y precios, 008 existencias | usuario |
| 2026-12-30 | brecha | ¿Qué puede hacer el empleado? | Solo consulta, con costo y existencia, igual que en la app de escritorio | usuario |
| 2026-12-30 | brecha | ¿Se suben fotos desde el panel? | Después, en una spec aparte | usuario |
| 2026-12-30 | supuesto | La spec queda con 14 criterios | Se mantiene junta: comparten lista y formulario, y las existencias ya se separaron | /specify |
| 2026-12-30 | implícita | ¿Se puede escribir la existencia al dar de alta? | No: solo cambia con movimientos, que llegan en la 008 | `docs/constitution.md` P12 |
| 2026-12-30 | implícita | ¿Qué pasa con una pieza oculta en la tienda? | Su página responde como inexistente | `docs/specs/003-catalogo-productos/spec.md` CA5 |
| 2026-12-30 | implícita | ¿Qué cambios se auditan? | Alta, edición, baja, precio y costo; los intentos rechazados por permiso van a los registros técnicos | `docs/constitution.md` P13, `docs/observability.md` |
| 2026-12-30 | implícita | ¿Quién agrega motos? | El admin, desde la captura de la pieza, como en la app de escritorio | `docs/specs/003-catalogo-compatibilidades/spec.md` de `refaccionaria-escritorio` |
| 2026-12-30 | supuesto | ¿El nº de parte es obligatorio y puede repetirse? | Obligatorio, porque la tienda lo muestra y busca por él; se puede repetir, con aviso | /specify |
| 2026-12-30 | supuesto | ¿El costo es obligatorio? | No; sin él se muestra "Sin costo" | /specify |
| 2026-12-30 | supuesto | ¿El precio incluye IVA? | Sí, es el precio final al cliente | /specify |
| 2026-12-30 | supuesto | ¿Se pueden editar las piezas de prueba? | Sí, para mostrar el panel; siguen marcadas como de prueba y nunca salen en producción | /specify (003 CA10) |
| 2026-12-30 | supuesto | Límites | Nombre 120 caracteres, nº de parte y marca 60, descripción 1,000; importes hasta $999,999.99 | /specify |
| 2026-12-30 | diseño | Pantallas de la 007 | Candidato c4 (86/100), tras 4 candidatos | /design-spec 007 · [design.md](design.md) |

## Notas para /plan
- La arquitectura prevé una SPA para los paneles, pero los de las specs 004 a 006 se sirven desde el servidor y funcionan sin
  JavaScript; decidir en el plan si se sigue así.
- La imagen al compartir de una pieza real usa la del catálogo hasta que se dibuje la suya (003, decisión del 2026-12-16).
- La existencia sale de la suma de `inventory_movements`; la tienda nunca recibe el número.
- La rama parte de la 005, que sigue en el PR #19; se integra después de ella.

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
