---
result: fail
round: 1
mode: full
constitution_version: 1.0.1
date: 2026-12-24
spec_sha: b29e722e1872
plan_sha: 69f815dab1e9
tasks_sha: f40c6f00de21
---

# Análisis · 006 Rediseño visual

## Resumen
No pasa: no hay nada crítico, pero cuatro hallazgos altos dejarían pruebas en rojo entre un bloque y otro o pedirían
que dos pruebas sigan verdes sin tocarlas, cosa imposible con el diseño aprobado. Lo hizo un subagente que no participó en
la spec, el plan ni las tareas; cada hallazgo se comprobó después abriendo su archivo.
Conteo: CRÍTICA 0 · ALTA 4 · MEDIA 9 · BAJA 4

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 13 / 13 (CA11 y CA13, en parte: A7, A9) |
| Amenazas con control y test | 7 / 7 (TM4, por precisar: A11) |
| Principios de la constitución evaluados | 22 / 22, sin violaciones |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Inconsistencia | ALTA | tasks: "Bloques y commits", T021–T023, T030, T046 | El bloque 2 rompe pruebas que se adaptan en los bloques 3, 4 y 5: el menú (`home-page`, `catalog-pages`, `account-pages` de Worker y de navegador), la búsqueda vacía y el botón "Buscar refacción". T030 rompe `.renglon .ver` y T046 el `h1` que comprueba el control de axe | `/tasks --fix`: cada prueba se adapta en el bloque que la rompe; suite completa en verde al cerrar cada bloque |
| A2 | Inconsistencia | ALTA | T002, T005, T023; plan → Estrategia de pruebas | El color de tema lo fijan `test-node/design-assets.test.ts:92` y `test/home-seo.test.ts:93`; ninguna tarea los cambia y dos pasajes se contradicen sobre `home-seo` | `/plan --fix` y `/tasks --fix`: una tarea nombra los dos archivos |
| A3 | Inconsistencia | ALTA | T023; plan → Trazabilidad | `test/account-seo.test.ts:53` exige `nav` con "Catálogo … Mi cuenta"; con el diseño aprobado "Mi cuenta" está en la barra | `/tasks --fix`: se adapta en el bloque 2 y conserva el enlace a `/login` y el HTML idéntico con y sin sesión |
| A4 | Cobertura | ALTA | T044; `test/negocio.test.ts:83` | Nadie adapta la prueba de `anaquel` ni comprueba nombre y orden de los 8 `tipos` contra las categorías | `/plan --fix` y `/tasks --fix` |
| A5 | Inconsistencia | MEDIA | T019, T021, T044, T052 | Cuatro "hecho cuando" no se alcanzan en su orden; T044 y T046 se esperan entre sí | `/tasks --fix`: cada tarea se puede cerrar al terminarla, o se dice con cuál va |
| A6 | Inconsistencia | MEDIA | T023; plan → Cambios por módulo | El acceso, el panel y la portada usan clases de `catalogo.css` que se quedarían sin estilo hasta su bloque | `/plan --fix`: decir dónde viven los estilos viejos mientras tanto y cuándo se borran |
| A7 | Ambigüedad | MEDIA | spec CA4 y CA11; `docs/deployment.md` → Antes de publicar | CA11 prohíbe anunciar lo que no existe y CA4 pide las tres promesas, que hablan de envío y pago en línea. La lista de textos prohibidos no está escrita y solo se mira en las páginas públicas | `/specify --edit` y `/tasks --fix` |
| A8 | Inconsistencia | MEDIA | spec CA12; 002 CA1, CA2 y CA3; 003 CA8 | Cuatro cambios del diseño aprobado no están declarados como reemplazo: texto y moto en un solo formulario, botón "Buscar refacción", "Catálogo" a la vista a 390 px e imagen al compartir en forma de remisión | `/specify --edit` |
| A9 | Cobertura | MEDIA | plan P20; T018, T027, T042 | El toque de 44 px solo se mide a mano (axe exige menos), y a 320 px nadie mide la portada, la 404 ni la 503 | `/plan --fix` y `/tasks --fix`: prueba de navegador para ambas cosas |
| A10 | Cobertura | MEDIA | T018, T027, T041, T042, T051, T061 | Pruebas que pasarían sin medir nada: axe no entra en un `<details>` cerrado, `.bar *` y `.sheet` dejan de existir, y `home-abuse` compara con un `h1` que ya no es el de la portada | `/tasks --fix`: menú y filtro abiertos para axe, conjuntos no vacíos y cada caso comprobado rompiéndolo |
| A11 | Ambigüedad | MEDIA | T041, T042; plan TM4 | "Sin recorrer la tabla" no dice cuál: el conteo recorre `categories` (comprobado con `EXPLAIN QUERY PLAN`), y las lecturas por visita crecen con el catálogo | `/plan --fix` y `/tasks --fix`: precisar las tablas y enlazar 002/R21 |
| A12 | Inconsistencia | MEDIA | T005, T007; `design/img/LICENCIAS.md`; `design/marcas/italika.svg` | Los nombres de archivo del sitio no son los de la tabla, y `italika.svg` no lleva dentro el crédito que T005 exige | `/tasks --fix` |
| A13 | Cobertura de riesgos | MEDIA | plan → Decisiones; T072; `docs/roadmap.md` | 002/R19 pide también el texto alterno; 002/R25 queda sin objeto y no se cita; la línea de las 2 fotos de muestra quedaría falsa | `/plan --fix` y `/tasks --fix` |
| A14 | Cobertura | BAJA | spec → Diseño; `docs/design/brief.md` | La spec dice que el brief cambia; su encabezado dice que no se edita | `/specify --edit` |
| A15 | Ambigüedad | BAJA | T070, T071 | "Nombre de componente retirado" sin lista, y T071 no incluye los archivos con menciones | `/tasks --fix` |
| A16 | Inconsistencia | BAJA | spec CA10 y K14; plan → Decisiones | Las 2 siluetas cuentan como fotos rotuladas, pero no llevan rótulo; "Foto" y "Fotos de muestra" se mezclan | `/specify --edit` |
| A17 | Ambigüedad | BAJA | plan → Contratos y datos; T016 | No está definido `/buscar?q=` vacío con una moto que no existe; hoy responde 404 | `/plan --fix` y `/tasks --fix` |

## Decisiones pendientes del usuario
- **A7:** ¿las tres promesas del negocio se quedan como están, aunque el envío y el pago en línea todavía no existan?
  Recomendado: sí; "Antes de publicar" ya impide salir a producción sin esas funciones.
- **A8 y A16:** dejar escrito en la spec lo que el diseño aprobado ya cambia.

## Aceptados
Ninguno.
