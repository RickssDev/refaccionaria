---
spec: 001-proyecto-base
verdict: changes_requested
round: 2
date: 2026-12-09
base: 477af2c
head: 99ad40a
human_signoff: pending
---

# Review · 001 Proyecto base

## Resumen
Cambios pedidos, ronda 2. Los 13 hallazgos de la ronda 1 que tenían tarea (R1–R4, R6, R7, R9, R10,
R12, R15, R22, R23, R25) están resueltos, con su prueba. Quedan dos importantes nuevos:
- el enmascarado de logs aún deja en claro nombres de clientes en casos comunes (CA13);
- la prueba del límite de tiempo de `pnpm security` no fallaría si se quitara el control (CA7).

Modo `--rerun` sobre `477af2c..99ad40a`. El `code.diff` ocupa 35,5 KB, así que la revisión la hizo
un único subagente independiente con los encargos de spec, constitución y calidad, y seguridad.
Verifiqué cada hallazgo en el código. Los "Aceptados sin tarea" de la ronda 1 no se reabren.

Conteo: bloqueante 0 · importante 2 · menor 5

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` | ✅ Worker 116/116 · Node 92 + 1 omitido (solo con `CI=true`) |
| `pnpm lint` | ✅ |
| `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ |
| `python .ai/bin/aidd.py validate docs/specs/001-proyecto-base` | ✅ 0 errores |
| `pnpm security` en local (Docker Desktop) | ✅ 100 s, sin hallazgos ni contenedores huérfanos |
| CI del PR #4 (`99ad40a`) | ✅ validate, quality y security |
| `pnpm dev` + `GET /api/health` | ✅ 200 `{status:'ok',db:'ok'}` (2026-12-09) |

## Seguimiento de la ronda 1
| ID | Estado | Evidencia |
|---|---|---|
| R1 | resuelto | `vite.config.ts:19` (`persistState` en la raíz); `test-node/dev-server.test.ts` exige 200 sobre `pnpm dev` |
| R2 | resuelto en lo que pedía T056; variantes abiertas → R27 | `redact.ts:9-16,25-28`; `test/logger.test.ts` |
| R3 | resuelto | `src/server/errors.ts:13-23`; `test/errors.test.ts:57-71` |
| R4 | resuelto | `.stylelintrc.json`; `bad.css:3-12`; `lint-rules.test.ts:59-60` |
| R6 | resuelto | `test-node/build-audit.test.ts:53-57` |
| R7 | resuelto | `test-node/lint-rules.test.ts:65-89,109-127` |
| R9 | resuelto; la prueba no cubre el control → R28 | `scripts/security.mjs:38,61-63,84-91,129-136` |
| R10 | resuelto | `src/server/middleware/robots.ts:30-37`; `test/robots.test.ts:66-87` |
| R12 | resuelto | `eslint.config.js:18-19`; `bad-money.ts:8` |
| R15 | resuelto | `.gitleaks.toml:19`; `security-config.test.ts:98-102` |
| R22 | resuelto | `.gitignore:9-10`; `security-config.test.ts:104-112` |
| R23 | resuelto | `security-headers.ts:21,31-32`; `test/security-headers.test.ts:20-24` |
| R25 | resuelto | `docs/seo.md` (fila de `/`, brechas SE1–SE3); `docs/roadmap.md` |

## Criterios de aceptación
Sin cambios respecto a la ronda 1, salvo:
| CA | Estado | Nota |
|---|---|---|
| CA3 | ✅ | R1 resuelto |
| CA6 | ✅ | R4 y R12 resueltos |
| CA7 | ⚠️ | R28: el límite de tiempo existe y funciona (comprobado a mano), pero su prueba no lo protege |
| CA13 | ❌ | R27: `{ cliente: 'Juan Pérez' }`, `clienteNombre`, `apellido` y `cliente.contacto.nombre` salen sin enmascarar |

## Conformidad con el plan
`scope.md`: 20 archivos de código, ninguno sin tarea. T074 no tiene diff de código porque solo
cambia `docs/seo.md` y `docs/roadmap.md`.

## Constitution Check (sobre el código)
Sin cambios respecto a la ronda 1. P11 se refuerza con `toPrecision`.

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks (historial y árbol) | ✅ sin hallazgos; la excepción cubre solo `fake-key.env` |
| semgrep (reglas propias) | ✅ 0 hallazgos en 34 archivos; ahora escanea una copia temporal (montar la carpeta de OneDrive lo colgaba) |
| pnpm audit · osv-scanner | ✅ sin vulnerabilidades |

Cabeceras nuevas: `Permissions-Policy` y `Cross-Origin-Opener-Policy`. Ningún tema del checklist
empeora.

## Observabilidad
❌ R27: hay datos personales que todavía pueden llegar a los logs. Sigue cumpliéndose que el log de
errores no copia el mensaje original (R3).

## SEO
`noindex` en errores y en peticiones que no son GET ni HEAD (R10). El inventario de `/` está en
`docs/seo.md`. Las brechas SE1–SE3 van al objetivo 2.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R27 | importante | `src/shared/observability/redact.ts:5-16,25-28` | CA13: siguen sin enmascarar `{ cliente: 'Juan Pérez' }` y `{ customer: 'Ana' }` (texto directo), `clienteNombre`, `nombreDelCliente`, `apellido`/`apellidos`, `cliente.contacto.nombre` (el padre solo cuenta un nivel), `numeroMovil` y las claves con acento (`teléfono`, `contraseña`), porque `normalize` no quita acentos. | Enmascarar el texto de una clave de cliente, añadir apellidos y variantes, heredar el contexto de cliente a los objetos anidados y quitar acentos al normalizar, con un caso de prueba por variante. |
| R28 | importante | `test-node/security-config.test.ts:139-143` | La prueba del límite solo comprueba la constante `STEP_TIMEOUT_MS`. Seguiría en verde sin `timeout` en `run()`/`docker()` y sin el `docker rm -f` (`scripts/security.mjs:51,86-89`). | Probar el comportamiento: que `docker()` pase el límite al proceso y borre el contenedor cuando se excede. |
| R29 | menor | `src/shared/observability/redact.ts:10` | `clave` por contenido enmascara `claveProducto`, `claveSat` y `claveParte`, datos operativos del catálogo. | `clave` exacta (y `claveAcceso`, `claveApi`, `clavePrivada`), con `claveProducto` como caso de control. |
| R30 | menor | `scripts/security.mjs:94-107,130` | La copia temporal incluye archivos nuevos no ignorados, pero el comentario y la nota de T065 dicen "solo lo versionado". Si falla la copia, la carpeta temporal no se borra. El prefijo `refa-gitleaks-` se usa también para semgrep. | Corregir el texto, borrar la carpeta si la copia falla y usar un prefijo neutro. |
| R31 | menor | `scripts/security.mjs:72,137` | Si `pnpm audit` excede el límite, el mensaje habla de un contenedor que no existe. En Windows, con `shell: true`, `pnpm` puede quedar huérfano. | Mensaje propio para los pasos sin Docker y `taskkill /T` en Windows. |
| R32 | menor | `vite.config.ts:10`, nota de T055 | `vite build` sigue creando `src/client/.wrangler/deploy/config.json`. La nota de T055 dice que esa carpeta ya no se crea, y `wrangler deploy` desde la raíz podría no encontrar la redirección. | Corregir la nota y verificarlo al configurar el despliegue. |
| R33 | menor | `test-node/dev-server.test.ts:37-50` | En una máquina con `.wrangler/state/v3` ya migrado, la prueba pasaría sin `predev`. Solo lo prueba en un checkout limpio (CI). | Aceptable mientras corra en CI. Para local: estado temporal compartido por variable de entorno. |

## Preparación para release
Sin cambios respecto a la ronda 1: no hay despliegue configurado, y el rollback y las migraciones
siguen siendo factibles.

## Tareas añadidas
Decisión del usuario (2026-12-09): corregir R27 y R28, y los menores baratos (R29, R30 y la nota de
R32). El resto, al roadmap.
- T075 → T076 ← R27, R29
- T077 → T078 ← R28, R30
- T079 ← R30 (texto), R32 (nota)

T092 desmarcada; spec en `approved`, con CA7 y CA13 sin marcar hasta que pasen sus pruebas.

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-09 (además de los de la ronda 1, en `history/review.r1.md`):
- **R31** → roadmap: mensaje propio y `taskkill /T` cuando `pnpm audit` excede el límite de `pnpm security`.
- **R32** → roadmap: comprobar dónde busca `wrangler deploy` la redirección `src/client/.wrangler/deploy/config.json` al configurar el despliegue.
- **R33** → roadmap: probar `predev` también en local, con un estado temporal compartido.
