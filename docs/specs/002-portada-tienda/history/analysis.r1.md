---
result: fail
round: 1
mode: full
constitution_version: 1.0.0
date: 2026-12-22
spec_sha: 0d952599330f
plan_sha: d1bb34a88ee0
tasks_sha: 6f1057c46776
---

# Análisis · 002 Portada de la tienda

## Resumen
Falla por un problema de accesibilidad del diseño aprobado (A1) y porque los tokens previstos no alcanzan
para construirlo (A2). El resto son huecos localizados que se corrigen sin cambiar el enfoque. Lo hizo un
subagente independiente (perfil `critical`, opus); cada hallazgo se comprobó después contra los archivos.
Conteo: CRÍTICA 1 · ALTA 1 · MEDIA 8 · BAJA 6

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 11 / 11 (CA1, CA5 y CA10 con huecos: A4, A6, A9) |
| Amenazas con control y test | 6 / 6 (TM5 parcial: A13) |
| Principios de la constitución evaluados | 22 / 22 (P20 y P21 no se cumplen: A1, A2, A10) |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Constitución (P20) | CRÍTICA | design.md M-6 y Accesibilidad; T046 | Las promesas aún no recorridas quedan con opacidad 0.22: contraste 1.59:1 (mínimo 4.5:1). Ninguna prueba prevista cuenta la opacidad | Todo texto visible ≥ 4.5:1 en cualquier punto de la escena, con test de opacidad efectiva al inicio y a la mitad — `/design-spec --fix`, `/plan --fix`, `/tasks --fix` |
| A2 | Inconsistencia (P21) | ALTA | plan → tokens; T001, T002, T045, T046 | Faltan duraciones (160, 500 ms) y medidas de c7 que stylelint rechaza como literales; `--n`, `--k` y `--x` no pueden declararse fuera de `tokens.css`; T046 no pide lint | `pnpm lint` y `tokens.test.ts` en verde al cerrar T045 y T046 — `/plan --fix`, `/tasks --fix` |
| A3 | Dependencias | MEDIA | T020, T036, T045 | T020 comprueba la tarjeta que crea T036, pero T045 exige T020 en verde sin depender de T036 | Que el grafo permita cumplir T045 — `/tasks --fix` |
| A4 | Cobertura | MEDIA | K11, K13; T023 | El pliegue a 900 y 1024 px y el campo "Año" entero no los mide nadie: `criterios.json` los deja "aparte" | Test en navegador a los cuatro anchos — `/plan --fix`, `/tasks --fix` |
| A5 | Inconsistencia | MEDIA | plan → Configuración; T030; `test/catalog-demo.test.ts:23` | La dirección falsa sale en el pie de todas las páginas; rotularla "Datos de prueba" en producción rompe la prueba de la 003 | Dirección del pie rotulada en `/` y `/catalogo` en producción, sin contradecir 003 CA10 — `/plan --fix`, `/tasks --fix` |
| A6 | Inconsistencia | MEDIA | CA5; c7; T010, T012 | La tercera promesa es distinta en la spec y en el diseño, y nadie fija el contenido de `promesas` | Tres títulos exactos en los tests — `/specify --edit`, `/tasks --fix` |
| A7 | Suposición desmentida | MEDIA | T011, T012, T014, T024; `catalog-fixture.ts:11` | El fixture fecha las ventas en 2026-12-15 fijo: las pruebas de 30 días fallarían desde el 2027-01-14; faltan dependencias y marcado en nº de parte y compatibilidad | Pruebas independientes de la fecha — `/tasks --fix` |
| A8 | Ambigüedad | MEDIA | plan → `/buscar`; CA3; T016, T034 | Sin definir: repetir la búsqueda pierde la moto, año fuera de rango, año sin modelo, y CA3 no dice "sin moto elegida" | Casos en la tabla y en `catalog-search.test.ts` — `/specify --edit`, `/plan --fix`, `/tasks --fix` |
| A9 | Cobertura | MEDIA | CA10; T046 | No se dice cómo servir la portada con la base caída para medirla | Modo reproducible — `/plan --fix`, `/tasks --fix` |
| A10 | Constitución (P21) | MEDIA | T020, T040, T046 | Nada comprueba colores literales en SVG escritos en JSX ni retrasos literales; 90 ms no coincide con `--stagger` (80 ms) | Test para ambos y un solo valor — `/design-spec --fix`, `/tasks --fix` |
| A11 | Constitución (P2) | BAJA | T032, T039, T040 | Añaden comportamiento sin depender de su test | Dependencias y caso de moto en `catalog-repository.test.ts` — `/tasks --fix` |
| A12 | Inconsistencia | BAJA | plan → Configuración; T010 | Los días y el teléfono se escriben dos veces (visible y para buscadores) y sí pueden diferir | Test de equivalencia — `/tasks --fix` |
| A13 | Cobertura (P17) | BAJA | plan → P17, TM5; `repository.ts` | Cada visita a `/` contaría todos los productos por categoría; el número fijo de consultas no tiene test | Lectura acotada y test que cuente las consultas — `/plan --fix`, `/tasks --fix` |
| A14 | Ambigüedad | BAJA | plan → `layout.tsx`; T012, T038 | Sin servicios, el menú enlazaría a una sección que no existe | Test sin servicios — `/tasks --fix` |
| A15 | Inconsistencia | BAJA | `design/criterios.json` K10 | El nombre sigue diciendo "0 al publicar" | Actualizar el texto — `/design-spec --fix` |
| A16 | Documentación | BAJA | T043, T044, T051, T090 | Referencias a la página provisional en `architecture.md` y 001/R16; su prueba queda en rojo entre T043 y T044 | Incluirlas y cerrar ambas tareas en un commit — `/tasks --fix` |

Riesgos y brechas: SE1.a, SE1.b, SE2.a, 001/R8, 001/R25 y 003/R33 están dentro con criterio, cambio y test;
SE3.a y SE3.b, fuera e implementadas en la 003. Ninguno se declara mitigado con correcciones pendientes.

## Decisiones pendientes del usuario
Ninguna. Resueltas el 2026-12-22:
- A1: las promesas empiezan tenues pero legibles, con opacidad de 0.65 (5.3:1), y pasan a tinta completa.
- A6: la tercera promesa es la del diseño, "Pregunta antes de comprar"; se corrige la spec.
