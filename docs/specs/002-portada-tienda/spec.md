---
id: 002
slug: portada-tienda
status: approved
created: 2026-12-13
extends: [001]
---

# 002 · Portada de la tienda

## Problema
Hoy la raíz del sitio solo dice "Sitio en construcción". Quien llega desde Google o desde un enlace
de WhatsApp no puede buscar la pieza de su moto, no ve qué vende el taller ni cómo contactarlo, y
el sitio se ve mal al compartirlo, porque no tiene íconos ni vista previa. La portada es la puerta
de la tienda (objetivo 2 del roadmap): sin ella, el catálogo no tiene por dónde empezar. Atiende
parcialmente las brechas de SEO de `docs/seo.md`: SE1 y SE2 completas; SE3 queda para la spec del
catálogo.

## Historias de usuario
- Como motociclista que llega desde el celular, quiero elegir mi moto o escribir el nº de parte en
  cuanto abro la página, para llegar rápido a la pieza que le queda.
- Como motociclista que no sabe qué buscar, quiero ver lo que más se pide con su precio y para qué
  moto es, para decidir sin preguntar.
- Como cliente que duda, quiero ver el horario, la dirección y escribir por WhatsApp, para
  confirmar antes de comprar o ir al taller.
- Como dueño del taller, quiero que la tienda aparezca en Google y se vea bien al compartirla, para
  que lleguen clientes nuevos.

## Criterios de aceptación
- [ ] CA1 · Dado un visitante que abre la raíz en un celular de 390 px o en una pantalla de
  1440 px, cuando carga la página, entonces, sin desplazarse, ve el nombre del negocio, "Elige tu
  moto" con marca, modelo y año, y el botón "Buscar refacción".
- [ ] CA2 · Dado el selector de moto, cuando el visitante elige una marca, entonces solo puede
  elegir modelos de esa marca y, después, solo los años registrados para ese modelo. Al pulsar
  "Buscar refacción" llega a los resultados del catálogo filtrados por esa moto. Lo mismo funciona
  con JavaScript desactivado.
- [ ] CA3 · Dado el campo de búsqueda, cuando el visitante escribe un nº de parte o el nombre de una
  pieza y busca, entonces llega a los resultados del catálogo para ese texto. Si busca con el campo
  vacío o solo con espacios, no sale de la portada y ve el mensaje "Escribe un nº de parte o el
  nombre de la pieza", anunciado a lectores de pantalla.
- [ ] CA4 · Dados productos activos con existencia, cuando se muestra "Lo que más se pide",
  entonces aparecen hasta 6 productos ordenados por unidades vendidas en los últimos 30 días. Si
  hay menos de 6 con ventas, se completa con los que el admin marcó como destacados. Si no hay ni
  ventas ni destacados, la sección no aparece. Cada producto muestra nombre, nº de parte,
  compatibilidad y precio, y enlaza a su ficha.
- [ ] CA5 · Dada la portada, cuando se carga, entonces muestra las tres promesas del negocio
  ("Envío gratis en zona centro", "Paga con tarjeta o en efectivo en tienda" y "Escríbenos por
  WhatsApp"), el horario, la dirección y el teléfono. El enlace de WhatsApp abre una conversación
  con el número del negocio y el mensaje "Hola, busco una refacción para mi moto". Esos datos salen
  de la configuración del negocio; cambiarlos no requiere tocar la página.
- [ ] CA6 · Dada la portada en producción con la URL del sitio configurada, cuando la lee un
  buscador o se comparte, entonces tiene título y descripción propios, canónica absoluta, un solo
  encabezado principal, vista previa al compartir (título, descripción, URL e imagen general de
  1200×630 con texto alternativo) y datos estructurados de negocio local. El nombre, la
  dirección, el horario y el teléfono de esos datos coinciden con los que se ven en la página.
  Sigue cumpliendo 001 CA14 fuera de producción.
- [ ] CA7 · Dado cualquier navegador, cuando abre el sitio, entonces la pestaña muestra el
  monograma provisional del sistema de diseño (vectorial y de 32 px), hay ícono para la pantalla de
  inicio de iOS y color de tema, y la petición clásica del ícono del sitio no responde 404.
- [ ] CA8 · (abuso) Dado un producto cuyo nombre, nº de parte o compatibilidad contiene marcado o
  código (p. ej. `<script>` o `<img onerror>`), cuando aparece en la portada o en su vista previa
  al compartir, entonces se muestra como texto literal y no se ejecuta nada.
- [ ] CA9 · (abuso) Dado un visitante que manipula la dirección de la portada (parámetros,
  mayúsculas, barra final), cuando la carga, entonces nunca ve productos inactivos o agotados,
  costos, existencias exactas, cantidades vendidas ni datos de clientes, y las variantes de la
  dirección no crean una portada distinta para los buscadores.
- [ ] CA10 · Dado que la base de datos no responde, cuando un visitante abre la portada, entonces
  la ve igual, con selector vacío, buscador, promesas y contacto, sin la sección de productos y sin
  mensajes técnicos. El fallo queda en el log con su identificador de petición.

## Fuera de alcance
- Catálogo, resultados de búsqueda, ficha de producto y el modelo de productos, motos y
  compatibilidad: los crea la spec del catálogo, de la que depende esta.
- `robots.txt` y `sitemap.xml` (SE3): spec del catálogo.
- Imagen al compartir por producto: spec del catálogo. Aquí solo va la general.
- "Agregar a la nota" desde la portada, carrito y promociones (objetivo 3).
- Panel para marcar destacados o editar los datos del negocio (spec de paneles). Mientras tanto se
  cambian en la configuración.
- Chatbot (objetivo 4), aviso de privacidad (requiere el texto legal del cliente), logo definitivo,
  analítica, tarjetas `twitter:*` y otros idiomas.
- Banners de ofertas, carruseles, fotos de producto y entradas animadas (descartados en el
  brief de diseño).

## Seguridad y privacidad
- Datos sensibles involucrados: ninguno se muestra. La portada lee datos públicos (catálogo y
  precios) y un ranking derivado de las ventas, que son confidenciales: de ellas solo se usa el
  orden, nunca cantidades, montos ni clientes (`docs/security.md` → Clasificación de datos).
- Quién puede hacer qué: cualquier visitante, sin sesión, solo lee. La portada no recibe datos: el
  selector y el buscador envían al catálogo, que valida la entrada.
- Casos de abuso:
  - Como atacante, guardo marcado en el nombre de un producto para ejecutar código en la portada →
    se muestra como texto (CA8).
  - Como competidor, manipulo la dirección para ver datos internos o volúmenes de venta → no
    aparecen (CA9).
  - Como bot, cargo la portada en bucle → la respuesta no hace más trabajo por petición que una
    visita normal. El límite por volumen es de la plataforma (`docs/security.md` → Superficie de
    ataque); sin criterio propio aquí.

## Cobertura de riesgos
| Corrección | Alcance | Criterios / motivo y destino |
|---|---|---|
| SE1.a — Monograma provisional (`favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`) | dentro | CA7 |
| SE1.b — `theme-color` del sistema de diseño | dentro | CA7 |
| SE2.a — Open Graph en la landing con imagen 1200×630 | dentro | CA6 |
| SE3.a — `robots.txt` generado desde `SITE_URL` | fuera | depende de las rutas del catálogo → spec del catálogo |
| SE3.b — `sitemap.xml` con rutas indexables y productos activos | fuera | lista los productos del catálogo → spec del catálogo |

## Auditoría
No aplica: la portada solo lee datos públicos y un orden derivado de las ventas. No crea, cambia
ni borra nada, no mueve dinero ni inventario y no usa sesión, así que no genera ninguno de los
eventos obligatorios de `docs/observability.md`. El fallo de lectura queda en el log normal (CA10).

## Diseño
La portada debe sentirse como un **mostrador honesto**: en cinco segundos, quien llega entiende que
es un taller de motos que vende refacciones, elige su moto o escribe el nº de parte, y confía en el
precio porque lo ve escrito como en una nota de remisión. Sistema:
[docs/design/system.md](../../design/system.md), portada aceptada en el ciclo del sistema
(`docs/design/candidatos/c2-pagina.html`, acta en `docs/design/acta-sistema.md`).

- **Pantalla:** portada de la tienda (modo persuadir), a 390 y 1440 px, y estados: sin productos
  destacados, base de datos sin responder, búsqueda vacía y sin JavaScript.
- **Recursos de marca:** no hay logo. Logotipo tipográfico "Refaccionaria" y monograma provisional
  del sistema, en `system.md` → Íconos.
- **Qué debe diseñarse:** la portada final sobre el candidato c2, corrigiendo las observaciones del
  acta:
  1. Separación distinta entre "¿No sabes cuál le queda?" y "Cuenta clara".
  2. Entre 900 y ~1100 px, "Año" en su propio renglón para que no se corte.
  3. A ≥ 1200 px, los renglones de "Lo que más se pide" en columnas con encabezado discreto o en un
     ancho más contenido.

  También los íconos y la imagen general para compartir (`system.md` → Tarjeta para compartir,
  variante general).

## Criterios de diseño
Modo: persuadir · umbral 80 · mínimo por punto 3 · presupuesto 5 candidatos.

| ID | Qué se mide | Objetivo | Sale de |
|---|---|---|---|
| K1 | Acción principal en la primera pantalla | "Buscar refacción" visible entero a 390 y 1440 px | CA1 |
| K2 | Qué es y cómo elegir la moto en la primera pantalla | "Refaccionaria" y "Elige tu moto" a la vista | CA1 |
| K3 | Promesas del negocio | las tres de CA5 presentes | CA5 |
| K4 | Orden | "Buscar refacción" → "Lo que más se pide" → "Envío gratis en zona centro" | brief |
| K5 | JavaScript de la ruta | ≤ 100 KB | P22 · `docs/seo.md` |
| K6 | Peso de la primera visita | ≤ 450 KB con fuentes | brief: datos móviles |
| K7 | Estabilidad visual | CLS ≤ 0.1 | criterios §4 |
| K8 | Titulares | ≤ 3 líneas | criterios §4 |
| K9 | Fuentes de marca cargadas | Atkinson Hyperlegible Next y Mono | sistema → Tipografía |
| K10 | Imágenes de muestra | 0 | criterios §7 |
| K11 | "Año" sin cortar entre 900 y 1100 px | campo entero a 900 y 1024 px | acta, observación 2 |

Puertas: las de `design-spec/references/criterios.md` §2, con contraste 4.5:1 y objetivos de toque
de 44 px (P20). Rúbrica: pesos por defecto.

## Requisitos no funcionales
- Accesibilidad WCAG 2.2 AA (P20): todo se usa con teclado, foco visible y contraste ≥ 4.5:1. Los
  campos del selector y el buscador tienen etiqueta, y los mensajes se anuncian.
- Contenido principal, selector y buscador usables sin JavaScript (P22).
- Lighthouse en la portada: SEO ≥ 90 y Accesibilidad 100 a 390 y 1440 px.
- Peso, JavaScript y estabilidad según K5–K7.
- Las fuentes se sirven desde el propio sitio: ningún recurso de la portada se pide a servicios de
  terceros (costo cero P17 y privacidad).
- Descubribilidad: solo `/` es indexable en producción, con título "Refaccionaria · Refacciones
  para tu moto" y su propia descripción. Las variantes de la dirección apuntan a la misma canónica.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-13 | brecha | ¿Cómo plantear la portada si el catálogo aún no existe? | Portada completa como se diseñó. Se implementa después de la spec del catálogo, de la que toma productos, motos y búsqueda, y se libera con ella | usuario |
| 2026-12-13 | brecha | ¿Hay datos reales del negocio? | Provisionales, marcados como datos de prueba y configurables sin tocar la página. Los reales los da el cliente antes de producción | usuario |
| 2026-12-13 | brecha | ¿De dónde sale "Lo que más se pide"? | Los más vendidos, con los destacados del admin como respaldo | usuario |
| 2026-12-13 | supuesto | ¿Cuántos productos y qué ventana de ventas? | Hasta 6 productos, ventas de los últimos 30 días, solo activos con existencia | /specify |
| 2026-12-13 | supuesto | ¿Qué pasa si la base no responde? | La portada se muestra sin la sección de productos y con el selector vacío (CA10) | /specify |
| 2026-12-13 | supuesto | Texto del mensaje de WhatsApp | "Hola, busco una refacción para mi moto" | /specify |
| 2026-12-13 | implícita | Idioma, modo y movimiento | Solo `es-MX`, solo modo claro, movimiento solo como respuesta en controles | `docs/seo.md`, `docs/design/brief.md` |
| 2026-12-13 | implícita | Datos estructurados y vista previa | Negocio local (`AutoRepair`) en la landing, Open Graph sí y `twitter:*` no | `docs/seo.md` → Reglas del sitio |
| 2026-12-13 | implícita | Observaciones del evaluador de diseño | Se corrigen en esta spec (sección Diseño, K11) | `docs/design/acta-sistema.md`, `docs/roadmap.md` |
| 2026-12-13 | implícita | Fuentes del sistema | Autoalojadas, cierra la deuda 001/R25 | `docs/roadmap.md` |
| 2026-12-13 | implícita | Cambio respecto a 001 | La página "en construcción" de la raíz se sustituye por la portada. 001 CA14 se mantiene | `docs/specs/001-proyecto-base/spec.md` |

## Notas para /plan
- Depende de la spec del catálogo (productos, motos, compatibilidad, búsqueda y ficha). Esta spec
  no se planea antes de que el plan del catálogo esté aprobado.
- HTML generado por el Worker (`seo.rendering: hybrid`). El plan del catálogo decide entre React
  SSR y JSX de Hono (`docs/seo.md`).
- Las ventas llegan con el objetivo 3 y los destacados con el panel de admin. Hasta entonces, la
  sección de productos no aparece (CA4).
- Datos del negocio en configuración, como `vars` u otra fuente sin secretos. Pendiente en el
  roadmap: datos reales antes de producción.
- `system.md` prevé generar la imagen para compartir en el Worker. Para la variante general basta
  una imagen fija construida con los tokens; la decisión es del plan.

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-13 | Creada en `draft` | /specify |
| 2026-12-13 | Aprobada | usuario |
