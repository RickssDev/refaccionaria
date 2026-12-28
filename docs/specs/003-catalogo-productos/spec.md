---
id: 003
slug: catalogo-productos
status: released
released: v0.2.0 (2026-12-21)
created: 2026-12-13
extends: [001]
---

# 003 · Catálogo de productos

## Problema
La tienda no tiene productos que mostrar: un motociclista no puede ver qué piezas hay, cuánto
cuestan ni si le quedan a su moto, y Google no tiene páginas que indexar. Sin catálogo, la portada
(spec 002) no tiene a dónde llevar el selector ni el buscador. Es el centro del objetivo 2 del
roadmap y atiende la brecha SE3 de `docs/seo.md` (`robots.txt` y `sitemap.xml`).

## Historias de usuario
- Como motociclista, quiero ver solo las piezas que le quedan a mi moto (marca, modelo y año),
  para no comprar una que no sirve.
- Como motociclista que conoce el nº de parte, quiero escribirlo como lo tenga a mano (con o sin
  guiones, en minúsculas) y encontrar la pieza.
- Como motociclista, quiero recorrer el catálogo por tipo de pieza o por marca de moto, para ver
  qué hay y a qué precio.
- Como motociclista, quiero abrir la ficha de una pieza y ver su precio, su disponibilidad, una
  imagen y todas las motos en las que entra, para decidir sin preguntar.
- Como dueño del taller, quiero que cada categoría, marca y producto aparezca en Google con su
  precio, para que lleguen clientes que ya buscan esa pieza.
- Como dueño del taller, quiero ver el catálogo funcionando con datos de prueba e imágenes antes de
  cargar los reales, para validar cómo se verá.

## Criterios de aceptación
- [x] CA1 · Dado el catálogo, cuando un visitante lo abre, entonces ve los productos activos en
  páginas de 24. Primero van los disponibles y al final los agotados, con el sello "Agotado". Cada
  renglón muestra imagen, nombre, nº de parte, compatibilidad (o "Universal") y precio, y enlaza a
  su ficha. Nunca se muestra la existencia exacta.
- [x] CA2 · Dada una moto elegida (marca, modelo y año), cuando el visitante filtra por ella,
  entonces ve solo los productos registrados como compatibles con esa moto en ese año, más los
  universales marcados como tales. Ve también un encabezado del tipo "Para tu Italika FT150 2020"
  y un enlace para quitar el filtro. Si ningún producto le queda, ve "Aún no tenemos piezas
  registradas para esta moto" y un enlace a WhatsApp. Funciona sin JavaScript, y la dirección
  resultante se puede compartir.
- [x] CA3 · Dada una búsqueda por texto, cuando el visitante escribe un nº de parte o un nombre,
  entonces encuentra los productos sin importar mayúsculas, acentos, guiones ni espacios: "bd
  ft150" encuentra BD-FT150 y "balero" encuentra "Baleró". Las coincidencias exactas de nº de parte
  van primero. Sin resultados, ve "No encontramos «<texto>»", con sugerencias para elegir su moto o
  escribir por WhatsApp. Una búsqueda vacía lleva al catálogo completo.
  → reemplazado por 002 CA3 cuando además hay una moto elegida
- [x] CA4 · Dada una categoría (p. ej. llantas) o una marca de moto (p. ej. Italika), cuando el
  visitante abre su página, entonces ve sus productos con el mismo orden y formato que CA1, y un
  título propio ("Llantas para moto", "Refacciones para Italika"). Una categoría o marca que no
  existe responde con la página 404 propia.
- [x] CA5 · Dado un producto activo, cuando el visitante abre su ficha, entonces ve el nombre, el
  nº de parte, la marca de la pieza, la categoría, el precio, la disponibilidad ("Disponible" o
  "Agotado"), la imagen, la descripción y la lista de motos compatibles con sus rangos de años (o
  "Universal"). También ve un enlace a WhatsApp con el mensaje "Hola, me interesa <nombre>
  (<nº de parte>)". Un producto inexistente o inactivo responde con la página 404 propia.
- [x] CA6 · Dado cualquier producto, cuando aparece en el listado o en su ficha, entonces muestra
  su imagen con un texto alternativo que la describe. Si el producto no tiene imagen propia,
  muestra el dibujo de su categoría. Las imágenes no mueven el contenido al cargar.
  → el texto del dibujo de categoría en las tarjetas, reemplazado por 006 CA12: es decorativo
- [x] CA7 · Dado un precio, cuando se muestra en cualquier lugar del catálogo, entonces se lee en
  pesos mexicanos con separador de miles y dos decimales, exactamente igual al registrado: $1,234.50.
- [x] CA8 · Dadas las páginas del catálogo, de categoría, de marca y de ficha en producción con la
  URL del sitio configurada, cuando las lee un buscador, entonces cada una tiene título y
  descripción únicos, canónica absoluta, un solo encabezado principal y vista previa al compartir.
  La ficha lleva datos estructurados de producto con precio en MXN, disponibilidad, marca y nº de
  parte, y su imagen al compartir repite la hoja de remisión con su sello e importe. Las
  direcciones con filtros, búsqueda o paginación no se indexan y su canónica apunta a la página
  base.
  → la forma de la imagen al compartir, reemplazada por 006 CA12
- [x] CA9 · Dado el sitio en producción con la URL configurada, cuando un buscador pide
  `robots.txt` y `sitemap.xml`, entonces `robots.txt` permite las rutas públicas, bloquea las
  privadas y la búsqueda, y enlaza el sitemap. El sitemap lista con direcciones absolutas la
  portada, el catálogo, cada categoría, cada marca y cada ficha de producto activo. Fuera de
  producción o sin URL configurada, `robots.txt` no permite indexar nada.
  → el bloqueo de las rutas privadas, reemplazado por 004 CA9: no se bloquean y llevan `noindex`
- [x] CA10 · Dado el entorno local cuando arranca con la base vacía, o el de staging cuando se
  despliega, entonces el catálogo tiene los datos de prueba marcados como tales. Son al menos 6 categorías, las 6 marcas
  del brief con modelos y rangos de años, y 30 productos, que incluyen agotados, universales,
  productos sin imagen propia y precios de cuatro cifras. Todos tienen imágenes dibujadas para el
  proyecto. En producción esos datos nunca aparecen.
- [x] CA11 · (abuso) Dada una búsqueda o un filtro con comillas, comodines, fragmentos de SQL,
  marcado HTML, más de 100 caracteres o parámetros repetidos, cuando se envía, entonces la
  respuesta es una página normal (sin resultados o con el texto recortado) o un error genérico.
  Nunca es un error interno ni ejecuta lo enviado, y el texto se muestra literal.
- [x] CA12 · (abuso) Dado un visitante que manipula las direcciones (página fuera de rango o
  negativa, ficha de un producto inactivo, moto o categoría inexistentes, parámetros ajenos),
  cuando las abre, entonces nunca ve productos inactivos, costos, existencias exactas ni datos
  internos. Las páginas fuera de rango responden con la 404 propia.
- [x] CA13 · Dado que la base de datos no responde, cuando un visitante abre cualquier página del
  catálogo, entonces ve una página "No pudimos cargar el catálogo" con el enlace a WhatsApp, sin
  detalles técnicos, con estado de servicio no disponible y sin indexar. El fallo queda en el log
  con su identificador de petición.

## Fuera de alcance
- Alta, edición y baja de productos, precios, existencias, imágenes y destacados: panel de admin.
  Esta spec solo lee, y los datos de prueba los carga el propio entorno.
- Fotos reales de productos y subida de imágenes: panel de admin.
- Carrito ("Agregar a la nota"), promociones, envíos y pagos (objetivo 3).
- Portada (spec 002), chatbot (objetivo 4) y cuenta de cliente.
- Ordenar por precio, filtros por rango de precio o por marca de pieza, autocompletado y
  tolerancia a errores de escritura ("valero" por "balero").
- Reseñas, preguntas, comparador, lista de deseos y productos relacionados.
- Inventario por movimientos (P12): aquí solo se lee la disponibilidad; los movimientos son del
  panel.

## Seguridad y privacidad
- Datos sensibles involucrados: ninguno. Catálogo y precios públicos son datos públicos
  (`docs/security.md` → Clasificación de datos). Costo y existencia exacta son internos y nunca
  salen en las respuestas públicas.
- Quién puede hacer qué: cualquier visitante, sin sesión, solo lee. Ninguna ruta del catálogo
  escribe.
- Casos de abuso:
  - Como atacante, envío fragmentos de SQL o marcado en la búsqueda o los filtros para leer datos o
    ejecutar código → página normal o error genérico, texto literal (CA11).
  - Como competidor, recorro las direcciones para ver productos inactivos, costos o existencias →
    no aparecen (CA12).
  - Como atacante, guardo marcado en el nombre de un producto para ejecutar código en el catálogo,
    la ficha o su vista previa → se muestra como texto. En esta spec los datos son solo de prueba;
    el control se prueba igual (CA11, CA12).
  - Como bot, pido páginas profundas en bucle → cada petición hace un trabajo acotado (páginas de
    24, texto recortado a 100 caracteres). El límite por volumen es de la plataforma.

## Cobertura de riesgos
| Corrección | Alcance | Criterios / motivo y destino |
|---|---|---|
| SE3.a — `robots.txt` generado por el Worker desde `SITE_URL` | dentro | CA9 |
| SE3.b — `sitemap.xml` con las rutas indexables y los productos activos | dentro | CA9 |

## Auditoría
No aplica: el catálogo solo lee. Los datos de prueba los carga el entorno, no un usuario. Los
eventos `product_write`, `price_change` y `stock_movement` de `docs/observability.md` llegan con el
panel de admin.

## Diseño
El catálogo debe sentirse como **el índice del mostrador**: renglones de remisión que se leen de un
vistazo (imagen, nº de parte en letra mono, sello de compatibilidad e importe), sin rejilla de
tarjetas con "Comprar". La ficha es la hoja de remisión completa de una pieza: precio y
compatibilidad son lo primero que se entiende. Sistema: [docs/design/system.md](../../design/system.md)
(renglón de remisión, sello, índice de catálogo, hoja de remisión).
Diseño aceptado: [design.md](design.md) (candidato c3, 80/100).

- **Pantallas:**
  - Catálogo y sus variantes por categoría, marca y moto (modo operar).
  - Resultados de búsqueda (operar).
  - Ficha de producto (persuadir).
  - Estados: sin resultados, moto sin piezas, agotado, producto sin imagen propia, 404 y catálogo
    no disponible.

  Todas a 390 y 1440 px.
- **Qué debe lograr cada una:**
  - Catálogo: en cinco segundos, el visitante sabe si hay piezas para su moto y cuánto cuestan.
  - Ficha: confirma que la pieza le queda y por cuánto, sin desplazarse en el celular.
- **Recursos de marca:** no hay logo ni fotos propias. Monograma provisional y dibujos de línea del
  sistema (`system.md` → Iconografía).
- **Qué debe diseñarse:**
  - Las pantallas anteriores.
  - El dibujo de cada categoría, que sirve también de imagen por defecto.
  - Las imágenes dibujadas de los productos de prueba.
  - La imagen al compartir de un producto (`system.md` → Tarjeta para compartir, variante
    producto).

## Criterios de diseño
Cada candidato son cuatro páginas medidas por separado con su archivo de criterios
(`design/criterios-*.json`), a 390, 900 y 1440 px. Umbral 80 · mínimo por punto 3 · presupuesto 5
candidatos. Rúbrica: pesos por defecto (aprobado por el usuario el 2026-12-13).

| ID | Página (modo) | Qué se mide | Objetivo | Sale de |
|---|---|---|---|---|
| C1 | Catálogo filtrado por moto (operar) | Filtro a la vista | "Para tu Italika FT150 2020" y "Quitar filtro" en la primera pantalla a 390 y 1440 px | CA2 |
| C2 | Catálogo | Agotados al final | "Agotado" aparece después del último disponible | CA1 |
| C3 | Catálogo | Universales y precio de cuatro cifras | "Universal" y "$1,290.00" visibles | CA1, CA7 |
| F1 | Ficha (persuadir) | Lo que decide la compra, a la vista | "$185.00", "Italika FT150 2019–2024" y "Disponible" en la primera pantalla a 390 y 1440 px | CA5 |
| F2 | Ficha | Contacto y motos compatibles | "Pregunta por WhatsApp", "Motos en las que entra" y la lista con años | CA5 |
| B1 | Resultados de búsqueda (operar) | Texto buscado a la vista | "Resultados para «bd ft150»" en la primera pantalla | CA3 |
| B2 | Resultados | Nº de parte exacto primero | BD-FT150 antes que KBDT-FT150 | CA3 |
| S1 | Sin resultados (operar) | Mensaje y salida a la vista | "No encontramos «valero»" y "Elige tu moto" en la primera pantalla | CA3 |
| S2 | Sin resultados | Contacto | "Escríbenos por WhatsApp" | CA3 |
| X1–X6 | Las cuatro | JavaScript ≤ 100 KB, peso ≤ 450 KB, CLS ≤ 0.1, titulares ≤ 2 líneas (≤ 3 en la ficha), fuentes de marca cargadas, 0 imágenes de muestra | — | P22, brief, CA6, CA10 |

Sin KPI medible en el diseño; se verifican en `/implement` con la misma plantilla:
- páginas de categoría y de marca (CA4);
- 404 y catálogo no disponible (CA13);
- renglones por pantalla (no hay un tipo de KPI que los cuente).

Puertas: las de `design-spec/references/criterios.md` §2, con contraste 4.5:1 y objetivos de toque
de 44 px (P20).

## Requisitos no funcionales
- Accesibilidad WCAG 2.2 AA (P20) en todas las pantallas, con navegación por teclado del filtro y
  la paginación.
- Contenido principal, filtro, búsqueda y paginación usables sin JavaScript (P22).
- Lighthouse SEO ≥ 90 y Accesibilidad 100 en catálogo y ficha, a 390 y 1440 px.
- Con 2,000 productos activos, el catálogo, el filtro por moto, la búsqueda y la ficha responden
  en menos de 500 ms en el 95 % de las peticiones medidas en local.
- Ningún recurso del catálogo se pide a servicios de terceros (P17): imágenes y fuentes salen del
  propio sitio.
- Descubribilidad:
  - Indexables en producción: `/catalogo`, `/catalogo/<categoría>`, `/catalogo/marca/<marca>` y
    `/producto/<slug>`.
  - No indexables: resultados de búsqueda, combinaciones de filtros y paginación más allá de la
    primera.
  - Vista previa al compartir con imagen por producto (`docs/seo.md` → Reglas del sitio).

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-13 | brecha | ¿De dónde salen los datos sin panel de admin? | Solo datos de prueba fijos, cargados por el entorno local y de staging. Los reales llegan con el panel | usuario |
| 2026-12-13 | brecha | ¿Dividir el catálogo (datos, listado, búsqueda, ficha, SEO)? | Una sola spec, aunque pase de 10 criterios | usuario |
| 2026-12-13 | brecha | ¿Los productos llevan imagen? | Sí: imágenes dibujadas para los datos de prueba, para ver cómo se verá con imagen, y el dibujo de la categoría si un producto no tiene imagen propia. Las fotos reales llegan con el panel | usuario |
| 2026-12-13 | brecha | ¿Cómo se muestran los agotados? | Visibles con el sello "Agotado", al final; nunca la existencia exacta | usuario |
| 2026-12-13 | supuesto | Tamaño de página | 24 productos | /specify |
| 2026-12-13 | supuesto | Productos universales en el filtro por moto | Aparecen, marcados "Universal" | /specify |
| 2026-12-13 | supuesto | Largo máximo de búsqueda | 100 caracteres; lo que sobra se recorta | /specify |
| 2026-12-13 | supuesto | Volumen para medir el rendimiento | 2,000 productos activos, p95 < 500 ms en local | /specify |
| 2026-12-13 | supuesto | Texto de WhatsApp en la ficha | "Hola, me interesa <nombre> (<nº de parte>)" | /specify |
| 2026-12-13 | implícita | Rutas indexables y canónica de filtros | Categoría y marca con URL propia indexables; filtros por parámetros, no, con canónica a la base; búsqueda interna no indexable | `docs/seo.md` → Reglas del sitio |
| 2026-12-13 | implícita | Datos estructurados de la ficha | `Product` + `Offer` (MXN, disponibilidad, marca, nº de parte) | `docs/seo.md` |
| 2026-12-13 | implícita | Precios | Centavos enteros; se formatean sin redondeos | `docs/constitution.md` P11 |
| 2026-12-13 | implícita | Existencia | Solo se lee como disponible o agotado; se calcula por movimientos | `docs/constitution.md` P12 |
| 2026-12-13 | implícita | Categorías y marcas de los datos de prueba | Llantas, balatas, baleros, aceites, piezas de motor y tornillería; Italika, Honda, Yamaha, Suzuki, Vento y Bajaj | `docs/design/brief.md` |
| 2026-12-13 | diseño | ¿Qué diseño siguen el catálogo, la ficha y la búsqueda? | Candidato c3, aceptado con 80/100 tras 3 candidatos | [design.md](design.md) |
| 2026-12-15 | contradicción | 001 CA12 responde toda ruta inexistente con el error común en JSON; el catálogo pide una página 404 propia | Fuera de `/api`, la 404 es la página HTML propia (con `noindex`); `/api/*` conserva el JSON común de 001 CA12. Esta spec extiende la 001 | usuario |
| 2026-12-15 | implícita | 001 CA14 solo permite indexar la raíz | Se suman las rutas del catálogo, las categorías, las marcas y las fichas, como indexables en producción | `docs/seo.md` → Reglas del sitio |
| 2026-12-15 | diseño | Filtro por moto sin JavaScript, compartido con la portada (002 CA2) | En dos pasos: se elige la marca y la página se recarga con solo sus modelos, y después sus años; con JavaScript se acota al instante | usuario (/analyze A8) |
| 2026-12-16 | implícita | 002 CA3 pide que una búsqueda vacía desde la portada vuelva a ella con un aviso; aquí la búsqueda vacía lleva al catálogo | Excepción: con `origen=portada`, `/buscar` sin texto vuelve a `/?busqueda=vacia#buscar`; cualquier otro `origen` se ignora y lleva a `/catalogo` | `docs/specs/002-portada-tienda/spec.md` CA3 (/analyze A14, A17) |
| 2026-12-16 | brecha | Imagen al compartir de las fichas de productos reales, que el build no dibuja (solo las de prueba) | La ficha usa su tarjeta solo si el producto es de prueba; los productos reales usan la del catálogo hasta que la spec del panel dibuje la suya | usuario (/review R4) |
| 2026-12-16 | brecha | Moto sin piezas específicas pero con universales (CA2) | Se muestra el aviso "Aún no tenemos piezas registradas para esta moto" con WhatsApp y, debajo, los universales; el aviso solo, sin lista, si no hay ninguno | usuario (/review R5) |

## Notas para /plan
- Primera spec con modelo de datos de negocio: productos, categorías, motos (marca, modelo y
  rangos de años), compatibilidad y existencia derivada de movimientos (P12). Las migraciones
  quedan listas para que el panel escriba sobre ellas.
- Datos de prueba solo en local y staging, nunca como migración que llegue a producción.
- Decidir aquí entre React SSR y JSX de Hono para las páginas públicas (`docs/seo.md`). La portada
  (002) usará lo mismo.
- Imagen al compartir por producto generada en el Worker (`system.md` → Tarjeta para compartir):
  herramienta y ADR en este plan.
- Imágenes servidas desde el propio sitio. El almacenamiento para las fotos reales lo decide la
  spec del panel.
- La portada (002) toma de aquí el selector de moto, la búsqueda y las fichas. "Lo que más se pide"
  (ventas y destacados) lo planea la 002.

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-13 | Creada en `draft` | /specify |
| 2026-12-13 | Aprobada | usuario |
| 2026-12-15 | `extends: [001]` con la 404 en HTML fuera de `/api`; CA10 en staging al desplegar; "Lo que más se pide" queda en la 002; filtro en dos pasos sin JavaScript. Vuelve a `draft` | /analyze A1, A8, B1, M5; decisión del usuario |
| 2026-12-15 | Aprobada de nuevo tras /analyze r1 | usuario |
| 2026-12-16 | Implementada; fila de Decisiones de `origen=portada` (A14) | /implement |
| 2026-12-16 | Vuelve a `approved`: /review r1 pide cambios (T053–T070); decisiones de R4 y R5 | /review |
| 2026-12-21 | Implementada de nuevo y /review r2 aprobada | /implement, /review |
| 2026-12-21 | Liberada en v0.2.0, sin despliegue | /release |
| 2026-12-23 | Comportamiento modificado por 002 en v0.3.0 (CA3) | /release |
| 2026-12-24 | Comportamiento modificado por 004 en v0.4.0 (CA9 y enlace "Mi cuenta" en la barra) | /release |
| 2026-12-28 | Comportamiento modificado por 006 en v0.5.0 (listados en tarjetas, CA6 y CA8) | /release |
