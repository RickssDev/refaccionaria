---
id: 006
slug: rediseno-visual
status: released
released: v0.5.0 (2026-12-28)
created: 2026-12-24
extends: [002, 003, 004]
---

# 006 · Rediseño visual de la tienda y el panel

## Problema
La tienda funciona, pero se ve vacía y no parece una refaccionaria en línea. La portada tarda en
enseñar piezas, el catálogo es una lista con dibujos chicos y los colores (crema y azul) no son los
del negocio. Quien llega desde el celular no reconoce el tipo de tienda ni encuentra rápido dónde
buscar. El usuario pidió una tienda parecida a
[masrefacciones.mx](https://www.masrefacciones.mx/), con los colores del logo del negocio, y mejorar
también las pantallas de admin que ya existen.

## Historias de usuario
- Como motociclista con prisa, quiero buscar mi pieza o elegir mi moto en cuanto abro la tienda para
  no tener que recorrer la página.
- Como visitante que no sabe el nombre de la pieza, quiero ver los tipos de pieza y las marcas de moto
  con imagen para llegar a lo que necesito.
- Como cliente, quiero comparar piezas con foto, compatibilidad y precio a la vista para elegir sin
  abrir cada una.
- Como dueño del negocio, quiero que la tienda use los colores de mi marca para que mis clientes la
  reconozcan.
- Como admin o empleado, quiero que el panel sea claro y se vea parte del mismo sitio para trabajar sin
  confundirme.

## Criterios de aceptación
- [x] CA1 · Dada cualquier página pública, cuando un visitante la abre, entonces arriba ve el nombre
  "Refaccionaria", el buscador, "Mi cuenta" y WhatsApp; a 1440 px ve además el horario, la dirección y
  un menú con los tipos de pieza. A 390 px ese menú se abre con un botón "Menú" y contiene todo lo que
  no cabe en la barra. Todo funciona también con JavaScript desactivado.
- [x] CA2 · Dado el buscador de la barra, cuando el visitante escribe un nº de parte o el nombre de una
  pieza y busca, entonces llega a los resultados de 003 CA3. Si la página ya tiene una moto elegida, la
  búsqueda la conserva y ofrece ver las piezas de todas las motos. Si busca vacío, llega al catálogo
  completo desde cualquier página, incluida la portada (reemplaza el mensaje de búsqueda vacía de 002 CA3).
- [x] CA3 · Dada la portada a 390 × 844 px y a 1440 × 900 px, cuando carga, entonces sin desplazarse se
  ve qué es el negocio, el buscador y "Elige tu moto" con su primer campo; a 1440 px se ven los tres
  campos y el botón "Ver piezas" (reemplaza la primera pantalla de 002 CA1).
- [x] CA4 · Dada la portada, cuando el visitante la recorre, entonces encuentra en este orden: banner con
  "Elige tu moto", las tres promesas del negocio, los tipos de pieza con imagen, "Lo que más se pide",
  las marcas de moto, "Servicios del taller" y los datos del local. Ya no hay fotos a pantalla completa
  ni escenas que se mueven al bajar. Las secciones que 002 CA4, CA10 y CA11 ocultan se siguen ocultando
  sin dejar huecos.
- [x] CA5 · Dado un listado de piezas (catálogo, tipo de pieza, marca o búsqueda), cuando se muestra,
  entonces cada pieza es una tarjeta con imagen, nombre, nº de parte, a qué moto le queda, precio y
  "Ver pieza", y dice "Agotado" si no hay existencia. Hay 3 tarjetas por fila a 1440 px, 2 a 390 px y 1 a
  320 px. "Tu moto" y los tipos de pieza quedan a un lado a 1440 px y al alcance de un botón a 390 px. El
  orden, la paginación y los avisos sin resultados de la spec 003 no cambian.
- [x] CA6 · Dada la ficha de una pieza a 390 × 844 px y a 1440 × 900 px, cuando carga, entonces sin
  desplazarse se ven el nombre, la imagen, el precio, la disponibilidad y "Pregunta por WhatsApp". Debajo
  están las motos en las que entra, los datos de la pieza en una tabla y la descripción.
- [x] CA7 · Dadas las pantallas de entrar, crear cuenta, cambiar contraseña, sin permiso (sin haber entrado),
  página no encontrada y servicio no disponible, cuando se abren, entonces usan el mismo encabezado,
  colores y componentes que la tienda, y cada mensaje de error sigue junto a su campo.
- [x] CA8 · Dado el panel de admin, de empleado o de cliente, cuando se abre, entonces es independiente de la tienda
  (barra y menú propios, sin buscador, tipos de pieza ni pie, y "Ver la tienda" para volver), usa los mismos colores y
  componentes, muestra en qué sección está la persona y deja a la vista la acción principal de cada
  pantalla ("Administrar personal", "Dar de alta"). Las acciones que quitan acceso se distinguen de las
  demás por color y por texto. A 390 px el menú y la relación de personal se usan sin desplazamiento
  horizontal.
- [x] CA9 · Dada cualquier página del sitio, su ícono y su imagen al compartir, cuando se muestran,
  entonces usan la paleta nueva: fondo blanco, barra negra, rojo para la acción principal, y naranja y
  amarillo para detalles. No queda crema ni azul de la paleta anterior. El nombre y el logo del negocio
  no aparecen.
- [x] CA10 · Dada una foto de muestra, cuando se ve en la tienda, entonces lleva el rótulo "Foto de
  muestra" ("Fotos de muestra" si la sección agrupa varias) y su autor, origen y licencia quedan registrados en
  el proyecto. Las dos siluetas del banner, sacadas de una foto y sin nadie reconocible, se registran igual pero
  no llevan rótulo. Ninguna foto representa el
  local, el personal, los clientes ni una pieza concreta a la venta. Una pieza sin foto muestra el dibujo
  de su tipo. No se usan imágenes ni textos de la tienda de referencia. Los logotipos de las marcas de moto
  aparecen solo en "Marcas de moto" de la portada, sin deformar, con su nombre para lectores de pantalla y
  con el aviso de que son de sus dueños; su origen queda registrado.
- [x] CA11 · Dada cualquier página, cuando se muestra, entonces no anuncia nada que la tienda aún no
  tenga: sin carrito, descuentos, opiniones, meses sin intereses, devoluciones ni cifras inventadas. La única
  excepción son las tres promesas del negocio (002 CA5), que hablan de envío y pago en línea: se quedan como
  están y el sitio no se publica hasta que esas funciones existan.
- [x] CA12 · Dado lo que ya hacían las specs 002, 003 y 004, cuando se usa el diseño nuevo, entonces sigue
  igual salvo lo que esta spec reemplaza de forma explícita: filtros sin JavaScript, base de datos caída,
  permisos, límites de intentos, auditoría, títulos, descripciones y direcciones para buscadores. Además de lo
  dicho en CA2 a CA5, reemplaza:
  - "Catálogo" a la vista en el menú a 390 px (002 CA1): pasa al botón "Menú".
  - El formulario de la portada que juntaba moto y texto, con el botón "Buscar refacción" (002 CA2 y CA3): "Elige
    tu moto" lleva con "Ver piezas" al catálogo de esa moto, y ahí el buscador de la barra la conserva.
  - El dibujo del tipo en las tarjetas de piezas sin imagen propia (003 CA6): se repite, así que no se lee en voz
    alta; en la ficha sí se describe.
  - "Mi cuenta" dentro del menú (004 CA9): pasa a la barra, siempre a la vista.
  - "Mi cuenta" del cliente con el encabezado de la tienda (004): pasa a su propio panel.
  - La imagen al compartir una pieza en forma de remisión con sello (003 CA8): pasa a tarjeta con dibujo, nombre,
    nº de parte, moto y precio.
- [x] CA13 · (abuso) Dado un texto muy largo, sin espacios o con marcado en el buscador de la barra, en el
  nombre de una pieza o en el de una persona, cuando se muestra, entonces se lee como texto literal, no se
  ejecuta nada y no tapa ni saca de la pantalla ningún control, a 320, 390 y 1440 px.

## Fuera de alcance
- Carrito, pago, cupones, banners de ofertas y cálculo de envío (objetivo 3 del roadmap). El encabezado
  deja lugar para el carrito, pero no lo muestra.
- Inventario, precios, gastos, nómina y subir fotos desde el panel: siguen en el objetivo 2, en otra spec.
- Entrar con Google y recuperar la contraseña (spec 005), que usará este diseño.
- Nombre, logotipo y datos reales del negocio.
- Fotos reales de cada pieza, varias fotos por pieza y acercamiento de la imagen.
- Piezas relacionadas, opiniones, boletín, chat y aplicación móvil.
- Modo oscuro.
- Cambiar los datos de prueba o el orden de los productos.

## Seguridad y privacidad
- Datos sensibles involucrados: ninguno nuevo. "Mi cuenta" y "Personal" siguen mostrando nombre y correo
  solo a quien ya podía verlos (spec 004).
- Quién puede hacer qué: sin cambios respecto a las specs 003 y 004.
- Casos de abuso:
  - Como visitante malintencionado, escribo código o un texto enorme en el buscador que ahora está en
    todas las páginas → se muestra como texto y la página sigue usable (CA13).
  - Como empleado o cliente, busco en el diseño nuevo una entrada al panel de admin → no aparece y, si
    escribo la dirección, se me niega igual que hoy (CA12).

## Auditoría
No aplica: no añade ni cambia operaciones. Los eventos de la spec 004 se conservan (CA12).

## Diseño
Rediseño de todas las pantallas públicas y del panel. Acta: [design.md](design.md) (candidato `c3`, 85/100); para
verlas todas, [design/ver.html](design/ver.html).
Sistema actual: [docs/design/system.md](../../design/system.md).

**Qué debe sentir quien llega:** que está en una refaccionaria surtida y seria, donde encuentra su pieza en
segundos. En el panel, orden y control.

**Referencia:** masrefacciones.mx, por su estructura: buscador siempre arriba, selector de vehículo sobre el
banner, promesas en una franja, tipos de pieza con imagen, tarjetas en el listado y precio con botón a la
derecha en la ficha. No se copian sus textos, imágenes ni marca. Lo que no se toma: su franja animada, el
carrusel, los avisos encimados y los huecos en blanco.

**Colores medidos en el logo del negocio** (los tonos finales los ajusta el diseño para que el texto se lea):

| Color | Valor en la foto | Uso previsto |
|---|---|---|
| Negro | `#010102` | barra, títulos y texto |
| Rojo | `#D43F3B` | acción principal; con texto blanco da 4.6:1 |
| Coral | `#E96A47` | detalle; no lleva texto blanco (3.2:1) |
| Naranja | `#F6AE4D` | detalles y promesas, con texto negro (10:1) |
| Amarillo | `#F5DA83` | detalles y promesas, con texto negro (13.7:1) |

El rojo de la acción principal y el de los errores no deben confundirse: un error lleva siempre ícono y texto.

**Pantallas:** portada; catálogo, tipo de pieza, marca y resultados, con y sin piezas; ficha disponible y
agotada; entrar, crear cuenta, contraseña y sus errores; "Mi cuenta"; sin permiso, no encontrada y no
disponible; inicio de admin, inicio de empleado y "Personal" con sus estados.

**Piezas a diseñar:** encabezado, menú, tarjeta de pieza, selector de moto, dibujos de los tipos de pieza,
ícono del sitio e imagen al compartir.

**Documentos que cambian con aprobación del usuario:** la dirección "Remisión" y la lista de clichés descartaban
el negro con rojo, las tarjetas con foto y el fondo blanco. El usuario eligió lo contrario el 2026-12-24. El brief
decía lo mismo, pero guarda la entrevista original y no se edita: la decisión nueva queda en la dirección creativa.

## Criterios de diseño
Modo: persuadir (portada y ficha) y operar (listado, acceso y panel) · umbral 80 · mínimo por punto 3 ·
presupuesto 5 candidatos.

| ID | Qué se mide | Objetivo | Sale de |
|---|---|---|---|
| K1 | Portada: primera pantalla | "Refaccionaria", el buscador, "Elige tu moto" y su primer campo a 390 y 1440 px; "Ver piezas" a 1440 px | CA1, CA3 |
| K2 | Portada: orden | "Elige tu moto" → "Envío gratis en zona centro" → "Tipos de pieza" → "Lo que más se pide" → "Marcas de moto" → "Servicios del taller" | CA4 |
| K3 | Portada: largo | ≤ 5 pantallas a 1440 px | CA4 |
| K4 | Listado: tarjetas por fila | 3 a 1440 px, 2 a 390 px y 1 a 320 px (medido aparte) | CA5 |
| K5 | Listado: piezas a la vista | la primera fila completa, con precio, a 1440 × 900 px | CA5 |
| K6 | Ficha: primera pantalla | nombre, precio, disponibilidad y "Pregunta por WhatsApp" a 390 y 1440 px | CA6 |
| K7 | Panel: acción principal | "Administrar personal" y "Dar de alta" sin desplazarse a 390 y 1440 px | CA8 |
| K8 | Acceso: acción principal | "Entrar" y "Crear cuenta" sin desplazarse a 390 y 1440 px | CA7 |
| K9 | JavaScript de cada ruta pública | ≤ 100 KB | P22 · `docs/seo.md` |
| K10 | Peso de la primera visita | portada ≤ 600 KB; las demás ≤ 450 KB, con fuentes | brief: datos móviles |
| K11 | Estabilidad visual | CLS ≤ 0.1 | criterios §4 |
| K12 | Titulares | ≤ 3 líneas en la tienda y ≤ 2 en el panel | criterios §4 |
| K13 | Fuentes de marca cargadas | las del sistema nuevo | sistema → Tipografía |
| K14 | Fotos de muestra | ≤ 10 en la portada, contando las 2 siluetas, y 0 en el panel; las fotos, rotuladas | CA10 |
| K15 | Escenas de desplazamiento | ninguna | CA4 |
| K16 | Colores anteriores | 0 apariciones de `#F5EFE3`, `#FFFDF7` y `#1F45A0` | CA9 |

Puertas: las de `design-spec/references/criterios.md` §2, con contraste 4.5:1 y objetivos de toque de 44 px
(P20). Rúbrica: jerarquía 25, primera pantalla 25, sistema 20, lectura 20 y plantilla 10. `plantilla` baja de
15 a 10 porque el usuario pide la estructura conocida de una tienda; sigue exigiendo un recurso propio.

## Requisitos no funcionales
- Accesibilidad WCAG 2.2 AA: teclado, foco visible también sobre la barra negra, contraste de 4.5:1, toque de
  44 px y uso a 320 px sin desplazamiento horizontal.
- Ningún estado se comunica solo con color.
- Con movimiento reducido no se mueve nada; sin él, solo responden tarjetas, botones y menús.
- Rendimiento: K9, K10 y K11. Lighthouse SEO ≥ 90 en las páginas indexables.
- Descubribilidad: no cambia qué páginas se indexan ni sus títulos, descripciones, canónicas o datos
  estructurados. Cada página conserva un solo encabezado principal. Cambian los colores de las imágenes al
  compartir, el ícono y el color de tema.
- Costo cero: imágenes y fuentes se sirven desde el propio sitio.

## Preguntas abiertas
Ninguna.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-24 | brecha | ¿Se usa el nombre y el logo del negocio? | No: solo sus colores; sigue "Refaccionaria" | usuario |
| 2026-12-24 | contradicción | El sistema usa crema y azul, y el brief evitaba el negro con rojo o naranja; el usuario pide los colores del logo | Tema claro: fondo blanco, barra negra, botones rojos, naranja y amarillo en detalles | usuario |
| 2026-12-24 | contradicción | 003 usa solo dibujos y el brief descartaba fotos; la referencia usa fotos | Fotos libres de muestra en tipos de pieza y banner; dibujo mejorado en las piezas sin foto. Se cambian por las reales antes de publicar | usuario |
| 2026-12-24 | contradicción | 002 CA1 dejaba el buscador fuera de la primera pantalla | Buscador en la barra y "Elige tu moto" junto al banner | usuario |
| 2026-12-24 | contradicción | 002 K14 a K16 pedían movimiento y escenas al bajar | Se quitan; quedan respuestas en tarjetas, botones y menús | usuario |
| 2026-12-24 | contradicción | El concepto "renglón de remisión" descartaba las tarjetas | Tarjetas con imagen en los listados | usuario |
| 2026-12-24 | brecha | ¿Rediseño o spec 005 primero? | Primero el rediseño | usuario |
| 2026-12-24 | implícita | Número de la spec | 006: `security.md`, el roadmap y la spec 004 ya llaman 005 a Google y la recuperación | `docs/roadmap.md` |
| 2026-12-24 | implícita | ¿Dividir tienda y panel, si pasa de 10 criterios? | Una sola spec: el usuario pidió todas las vistas y comparten colores y componentes; separarlas dejaría dos diseños conviviendo | usuario · `docs/constitution.md` P21 |
| 2026-12-24 | contradicción | La búsqueda vacía muestra un mensaje en la portada (002 CA3) y lleva al catálogo en 003 CA3; ahora hay un solo buscador | Lleva al catálogo completo en todas las páginas | usuario |
| 2026-12-24 | supuesto | Marcas de moto en la portada | Con su nombre escrito, sin logotipos: no hay permiso para usarlos → reemplazado por la decisión siguiente | /specify |
| 2026-12-24 | diseño | Marcas de moto en la portada, al ver las pantallas | Con sus logotipos reales, solo en esa sección. Son marcas registradas de terceros: se usan para decir a qué motos les quedan las piezas, con un aviso | usuario |
| 2026-12-24 | supuesto | Peso de la portada con fotos | Sube de 450 a 600 KB; las demás páginas no cambian | /specify |
| 2026-12-24 | supuesto | Tipografía | La define el ciclo de diseño; debe distinguir 0/O y 1/l/I en los números de parte | `docs/design/brief.md` |
| 2026-12-24 | contradicción | CA11 prohíbe anunciar lo que no existe y CA4 pide las tres promesas, que hablan de envío y pago en línea | Se quedan como están; `docs/deployment.md` impide publicar sin esas funciones | usuario |
| 2026-12-24 | implícita | El diseño aprobado cambia cuatro detalles de 002, 003 y 004 que esta spec no nombraba | Se escriben en CA12 | /analyze A8 · [design.md](design.md) |
| 2026-12-24 | diseño | ¿Qué aspecto tienen las pantallas? | Las del candidato `c3`: franjas del atardecer del logo como firma, Saira en títulos y precios, Atkinson en texto y datos | [design.md](design.md) |

## Notas para /plan
- Todas las pantallas leen los mismos tokens: cambiar los colores afecta a todo el sitio a la vez. Migrar por
  grupos de pantallas dentro de la misma rama y no liberar a medias.
- El menú del celular puede abrirse sin JavaScript con elementos nativos.
- Las pruebas que fijan el diseño anterior (orden de la portada, renglones, escenas, íconos e imágenes al
  compartir) cambian con esta spec; las de comportamiento, no.
- Aprovechar para resolver la deuda que toca lo mismo: 003/R18 y 003/T057, 004/R19 y 002/R14 y R16.

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-24 | Creada en `draft` | /specify, petición del usuario |
| 2026-12-24 | Aprobada; la búsqueda vacía lleva al catálogo | usuario |
| 2026-12-24 | CA10: logotipos reales en "Marcas de moto" | usuario |
| 2026-12-24 | CA10, CA11, CA12 y K14 aclarados, sin cambiar ninguna pantalla | /analyze A7, A8, A14 y A16 |
| 2026-12-28 | CA12: el dibujo del tipo en la tarjeta es decorativo | /review R12, aprobado por el usuario |
| 2026-12-28 | CA7, CA8 y CA12: el cliente tiene su propio panel, como admin y empleado | usuario, en el recorrido de T073 |
| 2026-12-28 | /review r2 aprobada y liberada en v0.5.0, sin despliegue | /review, /release |
