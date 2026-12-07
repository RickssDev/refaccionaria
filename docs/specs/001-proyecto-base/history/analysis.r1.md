---
result: fail
round: 1
mode: full
constitution_version: 1.0.0
date: 2026-12-04
spec_sha: a700670c4941
plan_sha: f818dc23f5af
tasks_sha: 52caa67367d7
---

# Análisis · 001 Proyecto base

## Resumen
Resultado **fail**. Hay un hallazgo crítico: la configuración de arranque va antes de sus pruebas
(P2) sin una excepción registrada. Hay cinco altos que el usuario decidió corregir: servicios
externos no aprobados, digests y SHA ausentes, dependencias faltantes, términos de enmascarado y
`drift` fuera de CI. Además, la decisión sobre A22 cambia el CA14 de la spec. Lo hizo un
subagente independiente (perfil `critical`, modelo opus), y cada hallazgo se verificó contra el
archivo citado.
Conteo: CRÍTICA 1 · ALTA 5 · MEDIA 16 · BAJA 7

## Cobertura
| Métrica | Valor |
|---|---|
| Criterios con tarea de test e implementación | 14 / 14 (CA1 y CA2: comportamiento solo manual, A16) |
| Amenazas con control y test | 11 / 11 (TM2 solo config; TM3 con `skip` posible, A16, A19) |
| Principios de la constitución evaluados | 22 / 22 |

## Seguimiento de rondas anteriores
Primera ronda.

## Hallazgos nuevos
| ID | Categoría | Severidad | Ubicación | Hallazgo | Corrección |
|---|---|---|---|---|---|
| A01 | Constitución (P2) | CRÍTICA | tasks T001, T002, T005 frente a T018, T023; plan → Constitution Check P2 | Los controles de CA1, CA2, CA10 y TM11 (`minimumReleaseAge`, `engines`, `.node-version`, `send_metrics`, `upload_source_maps`, `build.sourcemap`) se configuran antes de sus pruebas; P2 figura ✅ sin excepción. T022 nace en verde | `/plan --fix`: excepción de arranque aceptada por el usuario (2026-12-04), limitada a T001, T002 y T005; cada prueba posterior falla al revertir el valor (test: T018/T023 con el valor revertido). `/tasks --fix`: telemetría y mapas de código se fijan después de T023 |
| A02 | Seguridad | ALTA | spec RNF; `docs/security.md` → Servicios externos aprobados; plan → Impacto; T045, T091 | osv-scanner y `pnpm audit` envían la lista de paquetes a osv.dev y al registro; semgrep con `--config p/…` descarga reglas de semgrep.dev | `/plan --fix`: osv.dev y el registro de npm aprobados (usuario, 2026-12-04); reglas de semgrep versionadas en el repo. Test: T024 falla si hay `--config p/` o `--config auto` |
| A03 | Seguridad (P3) | ALTA | ADR 0004 → Herramientas y Acciones; T024, T045, T046 | El ADR no registra digests de imágenes ni SHA, fecha y licencia de acciones (ni licencia de pnpm); la sustitución de imágenes no está en el modelo de amenazas | `/plan --fix`: ADR con digest, SHA, fecha y licencia; amenaza de imagen sustituida con control (digest) y test (T024 compara digests con el ADR) |
| A04 | Cobertura (P3) | ALTA | T004, T018, T024; ADR 0004 | Faltan `@types/node` y un parser YAML, y solo T001 instala | `/plan --fix`: añadir `@types/node` 24.19.4 (2026-11-25, MIT, sin scripts) y `yaml` 2.9.1 (2026-09-11, ISC, sin scripts) al ADR (usuario, 2026-12-04). `/tasks --fix` T001. Test: T018 (check-deps aprueba el repo) |
| A05 | Constitución (P14) | ALTA | plan → Logs; T014, T034 | La lista de enmascarado no cubre datos de tarjeta (`card`, `tarjeta`, `cvv`, `pan`) ni componentes de dirección (`calle`, `colonia`, `cp`, `zip`, `street`) | `/plan --fix` (lista) y `/tasks --fix` T014: cada término nuevo queda `[redacted]` (test: T014) |
| A06 | Constitución (P1) | ALTA | plan → P1; T046 | `aidd.py drift` existe pero solo se verifica a mano | `/plan --fix` y `/tasks --fix`: el job `validate` corre `drift` (test: T024 lo exige en el workflow) |
| A07 | Inconsistencia | MEDIA | plan → P1; T047; rama `master` | Un solo commit inicial contra commit por tarea; nadie renombra `master` a `main` | `/plan --fix`: fijar la estrategia de commits del arranque. `/tasks --fix` T047: la rama local es `main` (comprobable con `git branch --show-current`) |
| A08 | Ambigüedad | MEDIA | plan → Estrategia de pruebas; T013, T015, T016, T037 | Con `SELF.fetch` no se puede añadir la ruta que lanza ni cambiar `ENVIRONMENT` | `/plan --fix`: esos casos usan la app con un entorno simulado; la ruta que lanza no existe en la app real (test: T017 sigue pasando) |
| A09 | Cobertura / orden | MEDIA | T044 | Su condición depende de T036 y T039, que no están en `depende:`; la fila CORS no tiene prueba | `/tasks --fix` T044 |
| A10 | Inconsistencia (archivos) | MEDIA | T039; T043; T005 | T039 no declara `src/server/app.ts`; `index.html` en `src/client/` exige configurar raíz y entrada de Vite, que ninguna tarea declara | `/tasks --fix` T039, T043 |
| A11 | Cobertura | MEDIA | spec CA6; T020 | Falta una fixture de tamaño literal y de SQL armado en una variable | `/tasks --fix` T019/T020; test: T021 |
| A12 | Cobertura | MEDIA | spec CA7; T024, T048 | gitleaks no detecta por nombre de archivo un `.dev.vars` forzado | `/plan --fix`: un `.dev.vars`/`.env` versionado hace fallar el escaneo (test: T024) |
| A13 | Cobertura | MEDIA | spec CA14; T015 | No se prueban las cabeceras en un archivo estático | `/tasks --fix` T015: caso de estático con binding simulado |
| A14 | Seguridad / CI | MEDIA | T045, T046, T047; T019 | semgrep escanearía las fixtures con SQL a propósito; no se dice cómo T024 corre gitleaks sin el allowlist | `/plan --fix`: las fixtures quedan fuera de semgrep y la prueba de gitleaks usa una configuración sin allowlist (test: T024; CI en verde en T047) |
| A15 | Cobertura | MEDIA | spec CA9; T018 | Faltan los casos de versión distinta del ADR y de fila incompleta | `/tasks --fix` T018, T042 |
| A16 | Cobertura | MEDIA | CA1, CA2, TM2; T001, T018 | El rechazo de builds no listados depende de un ajuste no declarado; el comportamiento solo es manual | `/plan --fix`: declarar el ajuste (`strictDepBuilds` o equivalente de pnpm 12) y probarlo, o dejar constancia de que es solo manual |
| A17 | Constitución (P14) | MEDIA | plan → Logs, Rollout; T034 | No hay valor por defecto de `LOG_LEVEL` | `/plan --fix`: `info` si falta o no es válido (test: T014); `LOG_LEVEL=info` en Rollout |
| A18 | Constitución (P20) | MEDIA | P20 ("axe"); plan → P20 | Se sustituye axe sin justificarlo | `/plan --fix`: justificarlo en el Constitution Check (página estática sin DOM de componentes; evitar una dependencia), con la prueba de contraste y Lighthouse manual |
| A19 | Seguridad | MEDIA | plan → security-config; T024 | La parte de gitleaks puede saltarse en CI | `/tasks --fix` T024: con `CI=true` y sin Docker, falla en vez de saltarse |
| A20 | Cobertura | MEDIA | spec → Notas para /plan; architecture.md → Frontend | La librería de queries no se decide ni se difiere | `/plan --fix`: diferida a la primera spec con SPA |
| A21 | Cobertura de riesgos | MEDIA | plan → Riesgos, Rollout | Se rozan límites del plan gratuito (`run_worker_first`), webhooks y eventos de login sin declarar dentro/fuera | Aceptado → nota de T091 (ver Aceptados) |
| A22 | Ambigüedad / Decisiones | MEDIA | spec → Decisiones (supuestos de raíz y salud) | El supuesto de la raíz contradice `docs/seo.md` (`/` indexable) | Decisión del usuario (2026-12-04): **la raíz es indexable en producción**. `/specify --edit 001`: CA14 y fila `contradicción` con fuente `usuario`. Después `/plan --fix`: canónica solo con URL del sitio configurada (P22) |
| A23 | Inconsistencia | BAJA | tasks → Constitution Check | Cita "T048 push, T049 protección" (son T047 y T048) | `/tasks --fix` |
| A24 | Inconsistencia | BAJA | T001 vs T045 | El script `security` se crea en T001 apuntando a un archivo inexistente | `/tasks --fix`: solo en T045 |
| A25 | Inconsistencia | BAJA | plan → Impacto, Cambios por módulo | La tabla de auditoría la llena T044, no T090; faltan `.gitleaks.toml` y las reglas de semgrep en la tabla de módulos | `/plan --fix` |
| A26 | Ambigüedad | BAJA | T006 | Vitest sale con 1 sin pruebas; `readD1Migrations` sin carpeta | `/tasks --fix` T006 |
| A27 | Cobertura | BAJA | plan → Trazabilidad CA8; T047, T048 | No se verifica un PR en verde | `/tasks --fix`: el PR de T090 verifica el verde |
| A28 | Ambigüedad | BAJA | spec RNF; T046 | `timeout-minutes` es por job y no asegura el total | `/tasks --fix` T047: medir la duración total del workflow |
| A29 | Constitución (gobierno) | BAJA | `docs/constitution.md`, `docs/design/system.md` en `draft` | Se planifica contra una constitución y un sistema de diseño sin aprobar | Resuelto: el usuario aprobó ambos el 2026-12-04 |

## Decisiones pendientes del usuario
Ninguna: resueltas el 2026-12-04. A29: el usuario aprobó la constitución 1.0.0 y el sistema de
diseño. A21: aceptado como nota de T091.

## Aceptados
Aceptados por el usuario el 2026-12-04:
- **A21** → nota de T091: anotar en `docs/deployment.md` que `run_worker_first` suma una invocación por archivo estático al consumo del plan gratuito, y dejar fuera con destino los webhooks (objetivo 3) y los eventos de login (objetivo 2).
