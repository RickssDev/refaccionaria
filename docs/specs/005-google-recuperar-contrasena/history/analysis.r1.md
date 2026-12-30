---
result: fail
round: 1
mode: full
constitution_version: 1.0.1
date: 2026-12-29
spec_sha: 4fe0aca60d84
plan_sha: 184ed837c76b
tasks_sha: 0c1f03ea643d
---

# Análisis · 005 Entrar con Google y recuperar la contraseña

## Resumen
No pasa: 4 hallazgos ALTOS que producirían retrabajo o dejarían un acceso abierto. Ninguno crítico. Lo hizo un analista
independiente que comparó los documentos con el código.
Conteo: CRÍTICA 0 · ALTA 4 · MEDIA 9 · BAJA 6

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 16 / 16 |
| Amenazas con control y test | 16 / 16 (TM3 y TM4 decían controlar más de lo que controlan) |
| Principios de la constitución evaluados | 22 / 22 (P9 y P21 con observación) |

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A1 | Seguridad | ALTA | plan, transacción de recuperación; spec CA9, CA13 | Recuperar no toca `google_sub`: un dueño anterior del correo seguiría entrando con Google | decisión del usuario → /specify --edit, /plan --fix |
| A2 | Constitución (P9) | ALTA | plan, "Permisos"; spec, "Quién puede hacer qué" | El plan da `correo:confirmar` a los tres roles y la spec solo al cliente; falta el código con otra cuenta abierta | /plan --fix |
| A3 | Constitución (P21) | ALTA | plan, `templates.tsx`; T029; `eslint.config.js` | Los correos aceptados llevan estilos en línea, que ESLint prohíbe, y nada comprueba sus valores | /plan --fix |
| A4 | Inconsistencia (004 CA5) | ALTA | plan, `POST /cuenta/crear-contrasena` | Con `contrasena:cambiar` la podría usar el personal, también con la temporal pendiente | /plan --fix |
| A5 | Inconsistencia | MEDIA | T032, T046, T048, T065 | Piden medir páginas que con sus dependencias aún no se pueden abrir | /tasks --fix |
| A6 | Inconsistencia | MEDIA | T011, T020, T030, T034, T043 | Faltan dependencias de código | /tasks --fix |
| A7 | Seguridad | MEDIA | plan, TM12 | Quien sepa un correo puede gastar sus 3 solicitudes | decisión del usuario |
| A8 | Inconsistencia (CA7) | MEDIA | T035 | Cambiar la contraseña podría anular el enlace de confirmación | /plan --fix |
| A9 | Seguridad | MEDIA | plan, unir y confirmar | Sin las condiciones que se revisan al escribir ni prueba de doble uso | /plan --fix |
| A10 | Ambigüedad | MEDIA | plan, `google.ts` | No se dice de dónde sale la dirección de regreso ni qué pasa sin `SITE_URL` | /plan --fix |
| A11 | Seguridad | MEDIA | ADR 0011; TM4 | La unión sola confía en un correo que pudo cambiar de dueño | con A1 |
| A12 | Cobertura (CA10) | MEDIA | T032, T038 | Ninguna tarea es dueña del aviso al recuperar | /tasks --fix |
| A13 | Ambigüedad | MEDIA | plan, regla 3 | No se dice qué pasa si Google no da nombre | /plan --fix |
| A14 | Inconsistencia | BAJA | T071 | El enlace local lleva al puerto 5173 y la prueba usa otro | /tasks --fix |
| A15 | Inconsistencia | BAJA | c2, correos | La maqueta pone el token en la ruta y el plan en `?t=` | /plan --fix |
| A16 | Duplicación | BAJA | `mail/site-url.ts` | Ya existe `siteUrl()` | /plan --fix |
| A17 | Cobertura | BAJA | T062 | Ninguna tarea prueba el `noindex` de las rutas que redirigen | /tasks --fix |
| A18 | Ambigüedad | BAJA | `confirm_user` | No se dice si cuenta el correo del registro | /plan --fix |
| A19 | Inconsistencia | BAJA | spec, Decisiones | CA5 cambia 004 CA10 y la fila es `supuesto` | /specify --edit |

## Decisiones pendientes del usuario
Resueltas el 2026-12-29:
- **A1 y A11:** recuperar desconecta Google; con un correo que no sea de Gmail ni de Google Workspace, unir pide siempre la contraseña.
- **A7:** se acepta como límite conocido y se anota en la spec.
