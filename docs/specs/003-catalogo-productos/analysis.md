---
result: pass
round: 2
mode: delta
constitution_version: 1.0.0
date: 2026-12-15
spec_sha: 82c5ea868244
plan_sha: 14651051de92
tasks_sha: 2d1a0580bed2
---

# Análisis · 003 Catálogo de productos

## Resumen
Pasa. La ronda 1 ([history/analysis.r1.md](history/analysis.r1.md)) quedó resuelta salvo B5, que se
difiere a la 002, y las correcciones dejaron 9 detalles nuevos, sin críticos ni altos: N1 ya se
corrigió en la spec y los demás se aceptan como notas obligatorias de sus tareas. Análisis delta con
un subagente de contexto limpio (diff de ~68 KB); cada hallazgo se verificó en el archivo citado.
Conteo: CRÍTICA 0 · ALTA 0 · MEDIA 6 · BAJA 3

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 13 / 13 |
| Amenazas con control y test | 9 / 9 |
| Principios de la constitución evaluados | 22 / 22 (ronda 1; sin cambio de versión) |

## Seguimiento de rondas anteriores
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| A1 | ALTA | resuelto con efecto nuevo (→ N1, corregido) | spec `extends: [001]`, filas `contradicción` 001 CA12 (usuario) e `implícita` 001 CA14 |
| A2 | ALTA | resuelto | plan: `errors.ts` y `assets.ts`; T040; T021 sobre `/no-existe`, `/img/no-existe.svg`, `/api/no-existe` |
| A3 | ALTA | resuelto | `/og/catalogo.png` de la 003; T017, T024, T051 |
| A4 | ALTA | resuelto con efecto nuevo (→ N2, N3) | `og-images` en `predev`/`prebuild`; T095 pide 200 en staging |
| A5 | ALTA | resuelto | P21 con `design-assets.test.ts` (T025); peso en T024 |
| A6 | ALTA | resuelto | T023: Accesibilidad 100 en las 9 pantallas |
| A7 | ALTA | resuelto | `CatalogSlug`; TM1; T012, T019, T032, T043 |
| A8 | ALTA | resuelto (→ N4) | dos pasos sin JS en spec, plan, T015, T041, T048 |
| A9 | ALTA | resuelto | `negocio.ts`; T052; `href` exacto en T015, T016 |
| M1 | MEDIA | resuelto | `/buscar` `noindex` y canónica a `/catalogo`; T017 |
| M2 | MEDIA | resuelto | inexistente → 404, incoherente → 200; T015, T019 |
| M3 | MEDIA | resuelto | P17 sobre recursos cargados; T015 |
| M4 | MEDIA | resuelto con efecto nuevo (→ N5, N8) | `origen=portada` → `/?busqueda=vacia#buscar`; T016, T045 |
| M5 | MEDIA | resuelto | "Lo que más se pide" lo planea la 002 |
| M6 | MEDIA | resuelto con efecto nuevo (→ N7) | ADR 0006 con fecha exacta y columna de scripts |
| M7 | MEDIA | resuelto | dependencias test → implementación añadidas, sin ciclos |
| M8 | MEDIA | resuelto | T015: rótulo "Datos de prueba" |
| M9 | MEDIA | resuelto | `CHECK` de signo por `kind`; T006 |
| M10 | MEDIA | resuelto | `typeof(...) = 'integer'`; T006 |
| B1 | BAJA | resuelto | CA10: staging al desplegar |
| B2 | BAJA | resuelto con efecto nuevo (→ N6) | `/sitemap.xml` 503; caso en T020 |
| B3 | BAJA | resuelto | T050 |
| B4 | BAJA | resuelto | plan lista los archivos |
| B5 | BAJA | abierto, aceptado | se resuelve al planear la 002 |
| B6 | BAJA | resuelto | P13 explica los datos de prueba |
| B7 | BAJA | resuelto | T090 y plan → Impacto |
| B8 | BAJA | resuelto | T016, T045 |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A10 (N1) | Constitución (P1) | MEDIA | `spec.md` → Historial | El Historial decía "Vuelve a `draft`" sin fila de reaprobación | Corregido: fila "Aprobada de nuevo tras /analyze r1" (usuario, 2026-12-15) |
| A11 (N2) | Ambigüedad | MEDIA | `plan.md` → `og-images.ts`, Rollout; T051 | En `prebuild` no hay D1: no se dice de dónde lee los productos | `og-images` lee `scripts/seed/catalogo-demo.ts`, sin D1; test: T024 sin base local, un PNG por slug del archivo |
| A12 (N3) | Seguridad (CA10, TM6) | MEDIA | `plan.md` → Decisiones; `prebuild`; T051 | La build de producción copiaría las tarjetas de productos de prueba a `dist` | Ningún artefacto de producción incluye `/og/productos/*` de prueba; test: T024 con entorno de producción, solo `catalogo.png` |
| A13 (N4) | Ambigüedad | MEDIA | `plan.md` → Contratos `/catalogo`; T015, T041 | No se define qué muestran los pasos intermedios del filtro (solo marca, o marca y modelo) | Paso intermedio: listado completo sin filtrar con la hoja "Tu moto" abierta en el siguiente campo, encabezado del catálogo y `noindex` con canónica a `/catalogo`; desde la portada, el paso intermedio ocurre en `/catalogo`; test: T015, T017 |
| A14 (N5) | Inconsistencia | MEDIA | spec CA3; `plan.md` → `/buscar` | La excepción `origen=portada` no está en la spec | La spec recoge la excepción con una fila de Decisiones que cita 002 CA3 |
| A15 (N6) | Inconsistencia | MEDIA | T046, T047 | El 503 de `/sitemap.xml` quedó en T046, pero el archivo lo crea T047 | El 503 en texto plano del sitemap lo hace T047 (que pasa a depender de T020 y T046); T046 se completa sin él |
| A16 (N7) | Cobertura de riesgos (P3) | BAJA | ADR 0006 → "Dependencias de desarrollo"; `check-deps.mjs` | `check-deps` solo busca la sección "Dependencias directas" | `check-deps` valida las filas del ADR 0006 igual que las del 0004; test: T002 falla con una versión distinta o una fila incompleta en el 0006 |
| A17 (N8) | Seguridad | BAJA | `plan.md` → `CatalogQuery.origen`; T012, T016 | `origen` no está restringido en el esquema ni probado | `origen` solo acepta `portada`; otro valor nunca cambia el `Location`; test: T012 (`//evil.com` inválido) y T016 (`origen=https://evil.com` → `/catalogo`) |
| A18 (N9) | Inconsistencia | BAJA | T052 | Promete los `href` de T016 y T020 sin depender de ellas | T052 depende también de T016 y T020 |

## Decisiones pendientes del usuario
Ninguna.

## Aceptados
Aceptados por el usuario el 2026-12-15:
- **A11** → nota de T051: leer los productos de `scripts/seed/catalogo-demo.ts`, nunca de D1; T024 sin base local.
- **A12** → nota de T024, T051: con el entorno de producción no se generan ni copian `/og/productos/*` de prueba; solo `catalogo.png`.
- **A13** → nota de T015, T041: pasos intermedios con listado completo, hoja "Tu moto" abierta en el siguiente campo, `noindex` y canónica a `/catalogo`.
- **A13** → nota de T017: caso de `noindex` y canónica en `?marca=x` y `?marca=x&modelo=y`.
- **A14** → spec: añadir la fila de Decisiones de la excepción `origen=portada` (002 CA3) al cerrar la implementación (T092).
- **A15** → nota de T046, T047: el 503 en texto plano del sitemap va en T047, que depende de T020 y T046.
- **A16** → nota de T002, T003: `check-deps` valida la tabla del ADR 0006 y T002 lo prueba.
- **A17** → nota de T012, T016, T032: `origen` como enumeración `portada`; casos de redirección ajena.
- **A18** → nota de T052: depende de T015, T016 y T020.
- **B5** → plan: la 002 consume las fuentes que crea T004 (al planear la 002).
