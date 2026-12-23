---
result: fail
round: 2
mode: full
constitution_version: 1.0.1
date: 2026-12-23
spec_sha: 2ea3e6b0ff44
plan_sha: bc4984a81c4b
tasks_sha: 7eef599b9a62
---

# Análisis · 004 Acceso y roles

## Resumen
No pasa por un hallazgo alto (A28), que se corrige en el plan. Los 27 de la ronda 1 están atendidos. Revisor nuevo de
contexto limpio; completo porque cambió la versión de la constitución.
Conteo: CRÍTICA 0 · ALTA 1 · MEDIA 5 · BAJA 5

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 15 / 15 (con todas sus cláusulas, 14 / 15) |
| Amenazas con control y test | 15 / 15 |
| Principios de la constitución evaluados | 22 / 22 |

## Seguimiento de rondas anteriores
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| A1 | CRÍTICA | resuelto | T025, T052, T053; plan "Primer admin" |
| A2 | ALTA | resuelto | plan "Cambios de personal"; T023, T048 |
| A3 | ALTA | resuelto | spec CA9 y Decisiones; T020 |
| A4 | ALTA | resuelto | T012 |
| A5 | ALTA | resuelto | T091 |
| A6 | ALTA | resuelto con efecto nuevo (→ A29) | T055, T037 |
| A7 | ALTA | resuelto con efecto nuevo (→ A35) | plan "Cambios por módulo"; T025, T026, T031 |
| A8 | MEDIA | resuelto | constitución 1.0.1; T021 |
| A9 | MEDIA | resuelto con efecto nuevo (→ A31) | plan "Entrar, sin pistas"; T012, T032 |
| A10 | MEDIA | resuelto | plan "Límites"; T013 |
| A11 | MEDIA | resuelto | plan "Contraseñas"; T014 |
| A12 | MEDIA | resuelto | plan "Sesión"; T012 |
| A13 | MEDIA | resuelto | T019, T056 |
| A14 | MEDIA | resuelto | T043 |
| A15 | MEDIA | resuelto | T034 |
| A16 | MEDIA | resuelto | T042, T046 |
| A17 | MEDIA | resuelto | plan "Rutas"; T022, T037 |
| A18 | MEDIA | resuelto | T046, T053 |
| A19 | MEDIA | resuelto | spec "Cobertura de riesgos"; T062, T091 |
| A20 | MEDIA | resuelto | plan "Entrar, sin pistas"; T027 |
| A21 | MEDIA | resuelto | T013, T014, T015, T019, T028 |
| A22 | BAJA | resuelto | plan "Límites"; T013 |
| A23 | BAJA | resuelto | plan "Rutas"; T023 |
| A24 | BAJA | resuelto | ADR 0009; T005, T006 |
| A25 | BAJA | resuelto | T091 |
| A26 | BAJA | resuelto | T001 |
| A27 | BAJA | resuelto con efecto nuevo (→ A32) | T036, T054, T060 |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A28 | Seguridad | ALTA | plan "Límites", "Entrar, sin pistas"; T013, T014, T042 | La contraseña correcta de una cuenta desactivada o con temporal vencida no contaría como fallo: el bloqueo delataría el acierto (CA11) | `/plan --fix`, `/tasks --fix` (test: los cuatro fallos dejan las mismas anotaciones y el sexto da 429 en todos) |
| A29 | Inconsistencia | MEDIA | T037, T041, T042, T046 | Ninguna tarea conecta las páginas reales de 401, 403 y 503 al control de acceso | `/tasks --fix` |
| A30 | Seguridad | MEDIA | plan "Primer admin"; T025, T052 | Si la temporal del primer admin vence sin usarse, no hay forma de recuperar el acceso | `/plan --fix`, `/tasks --fix` |
| A31 | Seguridad | MEDIA | plan "Contraseñas"; T014, T043 | Rehacer el hash al entrar choca con la condición de la sesión y podría pisar una contraseña nueva | `/plan --fix`, `/tasks --fix` |
| A32 | Riesgos (RS2.a) | MEDIA | T060 | Diría que RS2.a está implementada en la API, donde aún no hay rutas privadas | `/tasks --fix` |
| A33 | Inconsistencia | MEDIA | T011, T030, T034 | Criterios que no se pueden cumplir con sus dependencias: Vitest no corre un archivo que importa módulos inexistentes | `/tasks --fix` |
| A34 | Ambigüedad | BAJA | plan "Rendimiento"; T027 | Las 10 entradas a la vez deben ser de cuentas y conexiones distintas | `/plan --fix`, `/tasks --fix` |
| A35 | Inconsistencia | BAJA | T030 | `schemas/auth.ts` tampoco puede importar módulos propios: lo usan los scripts | `/tasks --fix` |
| A36 | Ambigüedad | BAJA | plan "Rutas" | Cuatro casos límite sin respuesta definida | `/plan --fix`, `/tasks --fix` |
| A37 | Constitución (P10) | BAJA | fila P10 | En `scripts/` la regla de SQL la aplica semgrep, no ESLint | `/plan --fix`, `/tasks --fix` |
| A38 | Cobertura | BAJA | T091 | Nadie recorre el procedimiento del primer admin una vez escrito | `/tasks --fix` |

## Decisiones pendientes del usuario
Ninguna.

## Aceptados
Ninguno.
