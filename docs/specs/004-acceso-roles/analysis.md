---
result: fail
round: 1
mode: full
constitution_version: 1.0.0
date: 2026-12-23
spec_sha: b3db0ad5328e
plan_sha: 504676f9e62a
tasks_sha: 654da4366e43
---

# Análisis · 004 Acceso y roles

## Resumen
No pasa: hay una violación de P10 en los scripts y seis hallazgos altos, casi todos huecos del plan y criterios de
hecho imposibles en su orden. Ninguno cambia el enfoque: se corrigen con `--fix`. Lo hizo un revisor de
contexto limpio; los hallazgos A1 a A3, A5 y A7 se comprobaron además abriendo los archivos o con una prueba.
Conteo: CRÍTICA 1 · ALTA 6 · MEDIA 14 · BAJA 6

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 15 / 15 (con todas sus cláusulas, 11 / 15) |
| Amenazas con control y test | 14 / 14 |
| Principios de la constitución evaluados | 22 / 22 |

## Seguimiento de rondas anteriores
Primera ronda.

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Constitución (P10) | CRÍTICA | plan "Primer admin"; T025, T052, T053 | El script metería nombre y correo como texto en el SQL; P10 exige parámetros y no hay excepción | `/plan --fix`, `/tasks --fix`: valores enlazados y validados con zod (test: nombre con `'`, `;`, `--` y salto de línea se guarda literal). Comprobado que es posible desde un script en la D1 local |
| A2 | Seguridad | ALTA | plan "Cambios de personal"; T048 | La condición "el valor cambia" ya es falsa cuando toca borrar las sesiones: no se cierran (CA6) | `/plan --fix`, `/tasks --fix` (test: 0 sesiones tras cada operación y la cookie vieja no revive al reactivar) |
| A3 | Conflicto con 003 | ALTA | plan "Descubribilidad"; 003 CA9 | `robots.txt` debía bloquear las rutas privadas; la 004 no lo hace y no lo declara | `/specify --edit` (test: `robots.txt` en producción con el comportamiento elegido) |
| A4 | Cobertura | ALTA | CA7; T010, T012, T013 | Sin test: con la actual incorrecta no cambia nada; la nueva sirve y la vieja deja de servir | `/tasks --fix` |
| A5 | Constitución (P7) | ALTA | T091 | El rollback de la 004 no llega a `docs/deployment.md` | `/tasks --fix` |
| A6 | Inconsistencia | ALTA | T037, T021 | Criterio contradictorio, y ninguna tarea prueba el control de acceso aislado de las rutas reales | `/plan --fix`, `/tasks --fix` |
| A7 | Inconsistencia | ALTA | T031, T052, T053; `tsconfig.worker.json` | Un script de Node no puede importar `password.ts` si este importa otro módulo: sin extensión falla Node y con ella falla `tsc` | `/plan --fix`, `/tasks --fix` (test: ejecutar el comando real) |
| A8 | Constitución (P9) | MEDIA | plan, regla 2; P9 | P9 se comprueba con 401; las páginas redirigen | Enmienda PATCH y `/tasks --fix` |
| A9 | Seguridad | MEDIA | plan "Entrar", "Sesión" | Una sesión puede nacer de una contraseña sustituida mientras se calculaba el hash | `/plan --fix`, `/tasks --fix` |
| A10 | Ambigüedad | MEDIA | plan "Límites" | No se define el sexto intento simultáneo ni el quinto intento correcto | `/plan --fix`, `/tasks --fix` |
| A11 | Seguridad | MEDIA | CA5; plan "Contraseñas" | Se puede "poner la propia" repitiendo la temporal | `/plan --fix`, `/tasks --fix` |
| A12 | Ambigüedad | MEDIA | plan "Sesión" | Sin duración de la cookie: el cliente perdería la sesión al cerrar el navegador | `/plan --fix`, `/tasks --fix` |
| A13 | Ambigüedad | MEDIA | plan "Pantallas"; T049 | Sin zona horaria para las horas mostradas | `/plan --fix`, `/tasks --fix` |
| A14 | Cobertura | MEDIA | T043, T048 | Ninguna tarea hace la consulta que lista al personal | `/tasks --fix` |
| A15 | Inconsistencia | MEDIA | T034 | Su criterio pide pruebas que llegan en T048 | `/tasks --fix` |
| A16 | Inconsistencia | MEDIA | T042 | Pide T013 completa, que usa una ruta de T046 | `/tasks --fix` |
| A17 | Inconsistencia | MEDIA | plan "Rutas"; T022, T042 | `POST /salir` sin clasificación única, y sin decir quién revisa el origen en rutas públicas | `/plan --fix`, `/tasks --fix` |
| A18 | Inconsistencia | MEDIA | T046, T051, T053 | Las cuentas de prueba llegan después de necesitarse | `/tasks --fix` |
| A19 | Riesgos (RD2) | MEDIA | ADR 0009; spec "Cobertura de riesgos" | RD2 sin clasificar | `/specify --edit`, `/plan --fix`, `/tasks --fix` |
| A20 | Seguridad | MEDIA | ADR 0009; T027 | Memoria con varios hashes a la vez y carga del p95 sin definir | `/plan --fix`, `/tasks --fix` |
| A21 | Cobertura | MEDIA | T013–T015, T019, T028 | Cláusulas sueltas de CA1, CA2, CA10 y del diseño sin test | `/tasks --fix` |
| A22 | Ambigüedad | BAJA | plan "Límites" | Cuándo se usa la clave fija de conexión | `/plan --fix` |
| A23 | Ambigüedad | BAJA | plan "Rutas" | Casos límite sin respuesta definida | `/plan --fix`, `/tasks --fix` |
| A24 | Seguridad | BAJA | ADR 0009; T005 | Commit abreviado, sin suma ni lista cerrada de variantes | `/tasks --fix` |
| A25 | Inconsistencia | BAJA | `docs/deployment.md` | `SESSION_SECRET` ya no hace falta | `/tasks --fix` |
| A26 | Inconsistencia | BAJA | `design.md`; T001 | Dos decisiones del diseño cambian el sistema y no están en T001 | `/tasks --fix` |
| A27 | Inconsistencia | BAJA | T036, T054, T060 | Redacción de RS2.a, CA8 de más en T036 y alcance corto de T054 | `/tasks --fix` |

## Decisiones pendientes del usuario
Ninguna. Resueltas el 2026-12-23: páginas privadas con `noindex` y sin bloqueo en `robots.txt` (A3); se aclara P9
(A8); se acepta por ahora que alguien pueda bloquear el acceso de otra persona fallando con su correo.

## Aceptados
Ninguno.
