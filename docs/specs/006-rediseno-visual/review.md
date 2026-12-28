---
spec: 006-rediseno-visual
verdict: approved
round: 2
date: 2026-12-28
base: 6d9a22b
head: d3f4cdd
human_signoff: RickssDev 2026-12-28
---

# Review · 006 Rediseño visual

## Resumen
R1 a R26 quedaron corregidos y probados. Un revisor independiente leyó las correcciones: R8 y R14 estaban a medias y se
completaron. No quedan bloqueantes ni importantes. R27 a R33 los aceptó el usuario.
Conteo de esta ronda: bloqueante 0 · importante 0 · menor 5, todos corregidos. Ronda 1: [review.r1.md](history/review.r1.md).

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` | ✅ Worker 914; Node y navegador 664 (4 omitidas, como antes) |
| `pnpm lint` · `pnpm typecheck` · `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs` en las pantallas que cambiaron | ✅ |
| CI del PR 17 (`validate`, `quality`, `security`) | ✅ sobre `d3f4cdd` |

## Criterios de aceptación
| CA | Estado | Nota |
|---|---|---|
| CA1 a CA13 | ✅ | con prueba; las nuevas se comprobaron rompiendo lo que protegen |

## Conformidad con el plan
- Cambios fuera del plan: ninguno; cada archivo tiene su tarea.
- Partes del plan sin implementar: ninguna.

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P20 Accesibilidad | ✅ | el foco nunca queda tapado; axe, 44 px y colores forzados en el navegador |
| P21 Sistema de diseño | ✅ | trazos de los íconos revisados; excepciones escritas en `system.md` |
| Los demás aplicables | ✅ | sin dependencias nuevas, migraciones ni cambios de permisos |

## Seguridad
| Herramienta | Resultado |
|---|---|
| Secretos (gitleaks) | ✅ 0 hallazgos |
| SAST (semgrep) | ✅ 0 hallazgos |
| SCA (`pnpm audit`, osv-scanner) | ✅ sin vulnerabilidades conocidas |

Temas OWASP: sin cambios desde la ronda 1, todos ✅. `raw()` queda limitado a dos archivos por `test-node/html-crudo.test.ts`.

## Observabilidad
- Sin eventos, logs ni datos nuevos.

## SEO
| Tema | Resultado | Evidencia |
|---|---|---|
| Temas de la ronda 1 | ✅ | `test/*-seo.test.ts` y Lighthouse en verde; tabla de rutas de `docs/seo.md` corregida |

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R34 | menor | `public/styles/acceso.css` | R8 a medias: desde 900 px volvía el filete en todo el menú del panel | Corregido; prueba a 1440 px |
| R35 | menor | `public/styles/catalogo.css` | R14 a medias: "Primero la marca" salía cortado en el filtro lateral | Corregido; prueba del ancho |
| R36 | menor | `public/styles/base.css` | El menú dependía de funciones de CSS que faltan en navegadores viejos | Corregido: filas fijas y ancho de respaldo |
| R37 | menor | `spec.md`, CA12 | No decía que el dibujo del tipo en la tarjeta es decorativo | Corregido |
| R38 | menor | `public/js/acceso.js` | El ancla de la pregunta regresaba el foco después de cargar (lo mostró el CI) | Corregido; prueba |

## Preparación para release
- Rollback factible: sí, basta revertir el Worker; no hay migraciones ni datos.
- Docs actualizadas (architecture, deployment, seo, changelog): sí.

## Tareas añadidas
- Ninguna nueva: R34 a R38 se cerraron dentro de T077, T078, T081 y T087.

## Aceptados sin tarea
- Ninguno nuevo; R27 a R33 están en la ronda 1.
