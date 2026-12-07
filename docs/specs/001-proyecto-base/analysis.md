---
result: pass
round: 2
mode: delta
constitution_version: 1.0.0
date: 2026-12-04
spec_sha: 51ac1c087c44
plan_sha: 3ceef023022f
tasks_sha: 63f29851c864
---

# Análisis · 001 Proyecto base

## Resumen
Resultado **pass**. Los 27 hallazgos abiertos de la ronda 1 quedaron resueltos (A01 con una
excepción a P2 aceptada por el usuario). La ronda 2 encontró 4 hallazgos nuevos, ninguno crítico
ni alto, y el usuario los aceptó como notas de tarea. Modo delta con subagente independiente
(perfil `standard`, modelo sonnet), porque el diff superaba 30 KB. Ronda anterior:
[history/analysis.r1.md](history/analysis.r1.md).
Conteo: CRÍTICA 0 · ALTA 0 · MEDIA 2 · BAJA 2

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 14 / 14 |
| Amenazas con control y test | 12 / 12 |
| Principios de la constitución evaluados | 22 / 22 (1 ❌ aceptado: P2 en el arranque) |

## Seguimiento de rondas anteriores
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| A01 | CRÍTICA | resuelto | plan → P2 "❌ aceptado … aprobado por el usuario el 2026-12-04"; T050 fija telemetría y mapas después de T023; T018 y T023 con prueba de reversión |
| A02 | ALTA | resuelto | plan → Decisiones (osv.dev y npm aprobados; semgrep con reglas propias); T024, T053, T091 |
| A03 | ALTA | resuelto | ADR 0004: digests, SHA, fechas y licencias; TM12 con T045/T046 y T024 |
| A04 | ALTA | resuelto | ADR 0004 con `@types/node` y `yaml`; T001, T018 |
| A05 | ALTA | resuelto | plan → Logs; T014 |
| A06 | ALTA | resuelto | plan P1; T046 (`drift` en `validate`); T024 |
| A07 | MEDIA | resuelto con efecto nuevo (→ A30) | plan → Decisiones (estrategia de commits); T047 renombra a `main` |
| A08 | MEDIA | resuelto | plan → Estrategia de pruebas; T008, T013, T015, T016, T017 |
| A09 | MEDIA | resuelto | T044 depende de T036, T039, T043 y T050; CORS en T015 |
| A10 | MEDIA | resuelto | T039 declara `app.ts`; T043 declara `vite.config.ts`; T051 |
| A11 | MEDIA | resuelto | T019 (SQL en variable), T020 (tamaño de fuente) |
| A12 | MEDIA | resuelto | T045 (regla de ruta en `.gitleaks.toml`), T024 |
| A13 | MEDIA | resuelto | T015 (estático con `ASSETS` simulado) |
| A14 | MEDIA | resuelto | T045 (semgrep excluye fixtures), T024 (gitleaks sin allowlist) |
| A15 | MEDIA | resuelto | T018 |
| A16 | MEDIA | resuelto | `strictDepBuilds: true` en plan, T001 y T018 |
| A17 | MEDIA | resuelto | plan → Logs y Rollout; T014 |
| A18 | MEDIA | resuelto | plan → P20 (justificación) |
| A19 | MEDIA | resuelto | T024 (`CI=true` sin Docker falla) |
| A20 | MEDIA | resuelto | plan → Decisiones (diferida a la primera spec con SPA) |
| A21 | MEDIA | aceptado | nota de T091 |
| A22 | MEDIA | resuelto con efecto nuevo (→ A31) | spec CA14 y Decisiones (contradicción, usuario); plan P22 y Descubribilidad |
| A23 | BAJA | resuelto | tasks → Constitution Check |
| A24 | BAJA | resuelto | T001 sin el script `security`; T045 lo crea |
| A25 | BAJA | resuelto | plan → Cambios por módulo e Impacto |
| A26 | BAJA | resuelto | T006 |
| A27 | BAJA | resuelto con efecto nuevo (→ A32) | T090 por PR en verde |
| A28 | BAJA | resuelto | T047 (duración total del workflow) |
| A29 | BAJA | resuelto | el usuario aprobó la constitución y el sistema de diseño el 2026-12-04 |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A30 | Ambigüedad | MEDIA | plan → Decisiones (commits); T047 | Commits por grupo en verde no siempre posibles: algunas pruebas quedan en rojo hasta tareas posteriores (T024 → T045, T046, T053) | Aceptado → nota de T047 |
| A31 | Cobertura | BAJA | T016; plan → Noindex | Faltan casos: `SITE_URL` inválida, `SITE_URL` con `/` final, estático en producción con noindex | Aceptado → nota de T016 |
| A32 | Inconsistencia | MEDIA | T049, T091, T092; plan → Orden en GitHub | Tras proteger `main`, no se dice cómo llegan a `main` esos cambios | Aceptado → nota de T049, T091, T092 |
| A33 | Inconsistencia | BAJA | plan → Cambios por módulo; tasks → Cobertura | `vite.config.ts` (T043, T050) no figura en "Raíz (config)" | Aceptado → nota de T050 |

## Decisiones pendientes del usuario
Ninguna.

## Aceptados
Aceptados por el usuario el 2026-12-04:
- **A21** → nota de T091: anotar en `docs/deployment.md` que `run_worker_first` suma una invocación por archivo estático al consumo del plan gratuito; webhooks fuera → objetivo 3; eventos de login fuera → objetivo 2.
- **A30** → nota de T047: commit cada vez que la suite completa quede en verde; si no ocurre antes de T047, un único commit de arranque `feat(001)` con todos los IDs y `Cubre:`.
- **A31** → nota de T016: casos de `SITE_URL` inválida, con `/` final y estático en producción con noindex.
- **A32** → nota de T049, T091, T092: tras T048, en la rama y el PR de T090.
- **A33** → nota de T050: `vite.config.ts` cuenta en "Raíz (config)".
