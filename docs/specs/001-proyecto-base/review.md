---
spec: 001-proyecto-base
verdict: approved
round: 3
date: 2026-12-09
base: 99ad40a
head: 4a3f4cf
human_signoff: RickssDev 2026-12-09
---

# Review · 001 Proyecto base

## Resumen
Aprobada, ronda 3. Los cuatro hallazgos con tarea de la ronda 2 (R27–R30) y la nota de R32 están
resueltos, con pruebas que fallan si se quita el control. Hay un hallazgo menor nuevo (R34), que el
usuario aceptó al roadmap.

Modo `--rerun` sobre `99ad40a..4a3f4cf`. El `code.diff` ocupa 13,1 KB, por debajo del umbral, así
que la revisión la hice yo, releyendo los archivos desde cero. Rondas anteriores:
`history/review.r1.md` y `history/review.r2.md`.

Conteo: bloqueante 0 · importante 0 · menor 1

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` | ✅ Worker 134/134 · Node 95 + 1 omitido (solo con `CI=true`) |
| `pnpm lint` | ✅ |
| `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ |
| `python .ai/bin/aidd.py validate docs/specs/001-proyecto-base` | ✅ 0 errores |
| `pnpm security` en local (Docker Desktop) | ✅ 121 s, sin hallazgos, sin contenedores ni carpetas temporales sobrantes |
| CI del PR #4 (`4a3f4cf`) | ✅ validate, quality y security |

## Seguimiento de la ronda 2
| ID | Estado | Evidencia |
|---|---|---|
| R27 | resuelto | `redact.ts:13-19,25-49`: texto bajo `cliente`/`customer`, apellidos y variantes, contexto heredado y acentos. En `test/logger.test.ts`, romper la herencia o la normalización hace fallar sus casos (nota de T076). |
| R28 | resuelto | `scripts/security.mjs` exporta `docker(tool, args, runner)`. `security-config.test.ts` falla sin el `timeout` y sin el `rm -f` (nota de T078). |
| R29 | resuelto | `clave` solo como clave exacta o de acceso. `claveProducto`, `claveSat` y `claveParte` se conservan. |
| R30 | resuelto | `workingTreeCopy` borra la carpeta si la copia falla. Prefijo `refa-scan-` y comentarios corregidos. |
| R32 (nota) | resuelto | La nota de T055 ya dice que `vite build` crea `src/client/.wrangler/deploy/config.json`. Comprobar el despliegue sigue en el roadmap. |

## Criterios de aceptación
Todos los criterios ✅. CA3, CA6, CA7 y CA13 se recuperan en esta ronda (detalle de cada criterio en
`history/review.r1.md`).

## Conformidad con el plan
`scope.md`: 4 archivos de código, todos citados por una tarea. T079 solo toca `tasks.md`.

## Constitution Check (sobre el código)
Sin cambios respecto a la ronda 1.

## Seguridad
gitleaks, semgrep, pnpm audit y osv-scanner sin hallazgos, en local y en CI. La copia temporal del
árbol de trabajo excluye lo ignorado (`.dev.vars`, `.env*`, `node_modules`, `.wrangler`).

## Observabilidad
✅ Ningún log del código tocado deja en claro nombres, teléfonos, direcciones, salarios ni
credenciales en los formatos probados. La excepción es R34, aceptada al roadmap.

## SEO
Sin cambios respecto a la ronda 2.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R34 | menor | `src/shared/observability/redact.ts:44` | `{ cliente: ['Juan', 'Ana'] }` (lista de textos bajo una clave de cliente) sale sin enmascarar. Las listas de objetos sí heredan el contexto. | Enmascarar los textos de una lista cuando la clave es `cliente`/`customer`, con su caso en `logger.test.ts`. |

## Preparación para release
Sin cambios respecto a la ronda 1: no hay despliegue configurado, y el rollback y las migraciones
siguen siendo factibles. La deuda aceptada en las tres rondas va al roadmap en `/release`.

## Tareas añadidas
Ninguna.

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-09 (además de los de las rondas 1 y 2, en `history/`):
- **R34** → roadmap: enmascarar las listas de textos bajo `cliente`/`customer` en los logs.
