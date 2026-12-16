---
result: fail
round: 1
mode: full
constitution_version: 1.0.0
date: 2026-12-15
spec_sha: eebf2eb998bb
plan_sha: 420285c31a0b
tasks_sha: c80428ab33c9
---

# Análisis · 003 Catálogo de productos

## Resumen
No pasa: no hay hallazgos críticos, pero hay 9 altos que producirían retrabajo si se implementa así. Los
más serios: la 404 en HTML no funcionaría solo con `errors.ts` porque la ruta de estáticos intercepta
todo; las imágenes al compartir no llegarían a staging ni a producción; el filtro sin JavaScript
contradice CA2 de la portada (002); y la spec no declara que cambia comportamiento de la 001. Análisis
independiente (subagente de contexto limpio); cada hallazgo se verificó abriendo el archivo citado.
Conteo: CRÍTICA 0 · ALTA 9 · MEDIA 10 · BAJA 8

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 13 / 13 (CA8 incompleto: A3, A4) |
| Amenazas con control y test | 9 / 9 (parámetros de ruta sin amenaza: A7) |
| Principios de la constitución evaluados | 22 / 22 |

## Seguimiento de rondas anteriores
Primera ronda.

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Inconsistencia | ALTA | `spec.md` → `extends: []`; `plan.md` → `errors.ts`, `robots.ts` | La 404 fuera de `/api` pasa de JSON a HTML, lo que contradice 001 CA12, y se amplían las rutas indexables de 001 CA14. La spec no declara `extends: [001]` ni tiene la fila `contradicción` (la decisión del usuario solo está en el plan) | La spec declara `extends: [001]` y una fila `contradicción` 001 CA12 → 404 HTML con fuente `usuario`; test: T021 y `test/robots.test.ts` en verde · `/specify --edit` |
| A2 | Inconsistencia | ALTA | `plan.md` → Cambios por módulo; T040; `src/server/assets.ts` | `app.all('/*', serveAssets)` atiende toda ruta sin coincidencia y responde la 404 JSON; `app.notFound` nunca se alcanza | Toda ruta inexistente fuera de `/api`, también la que cae en estáticos, responde la 404 HTML; `/api/*` responde JSON; test: T021 sobre `/no-existe`, `/img/no-existe.svg` y `/api/no-existe` · `/plan --fix`, `/tasks --fix` |
| A3 | Cobertura | ALTA | spec CA8; `plan.md` → Descubribilidad; tareas | Ningún módulo ni tarea crea la imagen general 1200×630 de los listados, y la 002 CA6 también la necesita | Catálogo, categoría y marca llevan `og:image` absoluto a un archivo que existe (200, 1200×630), con dueño fijado entre 003 y 002; test: T017 · `/plan --fix`, `/tasks --fix` |
| A4 | Inconsistencia | ALTA | `plan.md` → Contratos, Rollout; ADR 0006; T008, T035 | Los PNG por producto solo se generan en local (ignorados por git, tras desplegar): en staging y producción el `og:image` daría 404 | En cualquier entorno, el `og:image` de una ficha activa responde 200; test: caso de T017 sobre la build y T095 en staging · `/plan --fix` |
| A5 | Constitución (P21) | ALTA | `plan.md` → P21; T033, T035; `system.md` → Tarjeta para compartir | Los SVG servidos como `<img>` y la tarjeta de satori llevan colores literales fuera de stylelint; sin test de tokens ni del peso ≤ 300 kB de la tarjeta | Todo color de `public/img/**/*.svg` y de la tarjeta sale de `tokens.css` y la tarjeta pesa ≤ 300 kB; test en `test-node` · `/plan --fix`, `/tasks --fix` |
| A6 | Constitución (P20) | ALTA | `plan.md` → P20; T023 | Lighthouse/axe solo mide catálogo y ficha; resultados, sin resultados, moto sin piezas, 404 y 503 quedan en verificación manual | Toda pantalla de la spec con Accesibilidad 100; test: T023 ampliado a esas pantallas · `/tasks --fix` |
| A7 | Seguridad (P10) | ALTA | `plan.md` → Contratos, TM1; T012, T019 | `:categoria`, `:marca` y `:slug` llegan a SQL sin esquema zod ni caso de abuso | Todo parámetro de ruta se valida con un esquema de `src/shared/schemas`; slugs con `'`, `%`, `_`, `<`, `..` o demasiado largos → 404 propia, nunca 500; test: T012, T019 · `/plan --fix`, `/tasks --fix` |
| A8 | Conflicto con 002 | ALTA | `plan.md` → Decisiones "Filtro por moto sin JavaScript"; 002 CA2 | Sin JS, el plan lista todos los modelos y años y valida después; 002 CA2 exige que, también sin JS, solo se puedan elegir modelos de la marca elegida, y la portada reutiliza `filtro-moto.tsx` | Un único comportamiento sin JS para el selector, aceptado en las dos specs; test: T015 y el de 002 CA2 · decisión del usuario |
| A9 | Cobertura | ALTA | spec CA2, CA3, CA5, CA13; 002 CA5 | Ningún artefacto dice de dónde sale el número de WhatsApp; la 002 pide que salga de la configuración del negocio | El enlace es `https://wa.me/<número configurado>?text=<mensaje codificado>` con una sola fuente compartida con 002; test: `href` exacto en T015, T016, T020 · `/plan --fix` |
| M1 | Inconsistencia | MEDIA | spec CA8; `plan.md` → Descubribilidad `/buscar`; T017 | La spec pide canónica a la base en la búsqueda; el plan dice que `/buscar` no lleva canónica | `/buscar` con `noindex` y canónica a `/catalogo`; test: T017 · `/plan --fix` |
| M2 | Inconsistencia | MEDIA | `plan.md` → Contratos `/catalogo`; T019 | Marca o modelo inexistente: el plan responde 200 y las tareas 404 | Marca o modelo inexistente → 404; combinación existente pero incoherente → 200 "Aún no tenemos piezas…"; test: T015, T019 · `/plan --fix` |
| M3 | Ambigüedad | MEDIA | `plan.md` → P17; T015 | "Ningún `src`/`href` absoluto a otro origen" choca con el enlace obligatorio a WhatsApp y la canónica absoluta | Ningún recurso cargado (`img`, `script`, hojas, `@font-face`, íconos) apunta a otro origen; los enlaces de navegación no cuentan; test: T015 · `/plan --fix` |
| M4 | Conflicto con 002 | MEDIA | `plan.md` → `/buscar` con `q` vacío; 002 CA3 | 002 exige que la búsqueda vacía desde la portada no salga de ella, también sin JS; `/buscar` redirige al catálogo | Búsqueda vacía enviada desde la portada vuelve a la portada en `#buscar` con su mensaje (estado "búsqueda vacía" del diseño 002); desde el catálogo, al catálogo; test: T016 · `/plan --fix` |
| M5 | Conflicto con 002 | MEDIA | spec → Notas para /plan; `plan.md` → Esquema; 002 CA4 | La nota promete el orden de "Lo que más se pide", pero el plan no define destacados ni ranking por ventas | La 003 no entrega el ranking: se quita de la nota y la 002 lo planea · `/specify --edit` |
| M6 | Constitución (P3) | MEDIA | ADR 0006; `scripts/check-deps.mjs`; T003 | La fila de `@resvg/resvg-wasm` no tiene fecha exacta y la tabla no tiene la columna de scripts que exige `check-deps` | Cada dependencia del ADR 0006 con fecha exacta (resvg-wasm 2.6.2: 2024-03-26) y scripts de instalación; test: T002 y `pnpm lint` · `/plan --fix` |
| M7 | Constitución (P2) | MEDIA | `tasks.md` → P2; T034, T038, T041, T042 | T034 no depende de T013, y T038, T041 y T042 no dependen de T015 ni de T017 | Cada tarea que añade comportamiento declara `depende:` de su test · `/tasks --fix` |
| M8 | Cobertura | MEDIA | `plan.md` → Decisiones; spec CA10; T015 | Ningún test comprueba el rótulo visible "Datos de prueba" | Con `is_demo = 1` fuera de producción, las páginas muestran "Datos de prueba"; test: T015 · `/tasks --fix` |
| M9 | Ambigüedad | MEDIA | `plan.md` → `inventory_movements` | No se define el signo de `quantity` por `kind`, del que depende la disponibilidad | Convención de signo por `kind` en el plan y forzada por el esquema; test: T006 rechaza una venta con signo incorrecto · `/plan --fix` |
| M10 | Constitución (P11) | MEDIA | `plan.md` → `price_cents INTEGER`; T006 | Por la afinidad de tipos de SQLite, `INTEGER` guarda 12.5 | `price_cents` y `cost_cents` rechazan no enteros; test: T006 inserta 12.5 · `/plan --fix` |
| B1 | Ambigüedad | BAJA | spec CA10; `plan.md` → Rollout | En staging la carga es un paso del despliegue, no algo que ocurra al arrancar | La redacción de CA10 coincide con el paso en staging · `/specify --edit` |
| B2 | Ambigüedad | BAJA | spec CA13; `plan.md`; T018, T020 | No se dice qué responde `/sitemap.xml` cuando D1 falla | `/sitemap.xml` responde 503 en texto plano; caso en T020 · `/plan --fix` |
| B3 | Cobertura de riesgos | BAJA | `plan.md` → Impacto; T050; `docs/seo.md` | "SE3 mitigada" frente a "implementada"; el TODO de JS ≤ 100 KB de `seo.md` no se cierra | T050 deja SE3 implementada y pendiente de `/seo verify`, y cierra el TODO con X1 · `/tasks --fix` |
| B4 | Inconsistencia | BAJA | `plan.md` → Cambios por módulo; T005, T012, T014 | El plan no lista `eslint.config.js`, `test/catalog-query.test.ts` ni `test/helpers/catalog-fixture.ts` | Todo archivo de las tareas figura en el plan · `/plan --fix` |
| B5 | Duplicación | BAJA | 002 → Decisiones; T004 | Las dos specs se atribuyen el autoalojamiento de las fuentes | La 002 consume lo que crea T004 · al planear la 002 |
| B6 | Constitución (P13) | BAJA | `plan.md` → P13 | El script de datos de prueba inserta productos y movimientos sin auditoría; "solo lectura" no lo cubre | El Constitution Check explica que los datos de prueba fuera de producción no son operaciones del negocio · `/plan --fix` |
| B7 | Inconsistencia | BAJA | `docs/architecture.md` → Datos | La entidad Producto incluye "código" y "medidas", que el esquema no tiene | T090 concilia la entidad con el esquema real · nota de T090 |
| B8 | Ambigüedad | BAJA | spec CA3; T016 | Un `q` solo con espacios no está definido | Se trata como vacío; caso en T016 · `/tasks --fix` |

## Decisiones pendientes del usuario
- **A8:** filtro por moto sin JavaScript. (a) En dos pasos: se elige la marca y un botón recarga la página con solo sus modelos, y después sus años; cumple 002 CA2 tal como está. (b) Lista completa agrupada por marca con validación en el servidor; cambia 002 CA2.
- **Aprobar las correcciones:** editar la spec 003 (A1, B1, M5), con lo que vuelve a `draft` hasta tu aprobación, y corregir plan y tareas con el resto (`/plan 003 --fix`, `/tasks 003 --fix`).

## Aceptados
