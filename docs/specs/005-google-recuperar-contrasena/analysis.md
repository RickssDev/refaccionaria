---
result: pass
round: 2
mode: delta
constitution_version: 1.0.1
date: 2026-12-29
spec_sha: cbc5331d0c96
plan_sha: 995cfb3e1c2a
tasks_sha: 9c5aab49526b
---

# Análisis · 005 Entrar con Google y recuperar la contraseña

## Resumen
Pasa. El mismo analista independiente comprobó las correcciones de la ronda 1: los 19 hallazgos quedaron resueltos y
aparecieron cuatro menores (2 medios y 2 bajos), corregidos después de su informe y revisados sin subagente.
Conteo de los nuevos: CRÍTICA 0 · ALTA 0 · MEDIA 2 · BAJA 2

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 16 / 16 |
| Amenazas con control y test | 18 / 18 (TM17 es un límite aceptado por el usuario) |
| Principios de la constitución evaluados | 22 / 22 |

## Seguimiento de rondas anteriores
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| A1 | ALTA | resuelto con efecto nuevo (→ A21) | spec CA5, CA9 y CA13; plan, transacción de recuperación; T023, T063 |
| A2 | ALTA | resuelto | permisos solo de cliente; 403 con otra cuenta; T040, T049 |
| A3 | ALTA | resuelto | excepción acotada a `mail/templates.tsx`; T012 |
| A4 | ALTA | resuelto | `contrasena:crear`; T041, T042 |
| A5 | MEDIA | resuelto con efecto nuevo (→ A20) | T070 y T047 como dependencias; filas en la base local |
| A6 | MEDIA | resuelto con efecto nuevo (→ A22) | `ports.ts` en T011; T037, T034 y T030 en orden |
| A7 | MEDIA | resuelto | límite conocido en la spec; TM17; T024 |
| A8 | MEDIA | resuelto | T035, T024 y T040 conservan el enlace de confirmar |
| A9 | MEDIA | resuelto | plan, "Unir y confirmar"; TM18 |
| A10 | MEDIA | resuelto | ADR 0011, TM10, T060 |
| A11 | MEDIA | resuelto | regla 5 del plan; CA2; T063 |
| A12 | MEDIA | resuelto | T032 cubre CA10 |
| A13 | MEDIA | resuelto | regla 3 del plan; T062 |
| A14 | BAJA | resuelto | T071 |
| A15 | BAJA | resuelto | plan, "Rutas" |
| A16 | BAJA | resuelto | plan, `site-url.ts` |
| A17 | BAJA | resuelto | T062 |
| A18 | BAJA | resuelto | plan, "Límites"; T040 |
| A19 | BAJA | resuelto | spec, Decisiones |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A20 | Inconsistencia | MEDIA | T038 | Medía una página que exige la letra de Google antes de que exista el botón | corregido: la mide T065 |
| A21 | Inconsistencia (CA9, CA10) | MEDIA | design.md, T023 | Los textos no decían que recuperar desconecta Google | corregido: textos en design.md y caso en T023 |
| A22 | Inconsistencia | BAJA | plan, T028, ADR 0012 | `Mailer` aparecía en dos lugares | corregido: solo `src/server/ports.ts` |
| A23 | Inconsistencia | BAJA | `criterios-mail-aviso.json` | Exigía una fecha fija | corregido: vale con cualquier fecha |

## Decisiones pendientes del usuario
Ninguna.
