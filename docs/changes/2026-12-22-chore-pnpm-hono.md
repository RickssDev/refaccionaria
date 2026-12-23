---
lane: chore
status: released                 # open → done → released · escalated (→ escalated_to)
released: v0.3.0 (2026-12-23)
base: d943aff
relates: []
covers: []
escalated_to: null
---

# Chore: pnpm y Hono con sus correcciones de seguridad

## Problema
`pnpm audit` marca dos vulnerabilidades publicadas después de la última revisión:

- **pnpm** (>= 12.0.0 < 12.10.0), crítica, GHSA-jg5c-8mvg-5wph: la versión declarada en un paquete puede
  escribir archivos fuera del almacén. Usamos 12.9.1. Afecta a la instalación, no a la tienda, pero
  detiene `/release` y el job `security` de CI.
- **Hono** (< 4.13.26), baja, GHSA-fchq-xxfc-3c5m: solo los adaptadores de AWS Lambda, que no usamos.

## Cambio
| Paquete | De | A | Fecha | Verificación |
|---|---|---|---|---|
| pnpm | 12.9.1 | 12.29.0 | 2026-12-10 | MIT, github.com/pnpm/pnpm, procedencia firmada, sin retirar |
| hono | 4.13.23 | 4.13.27 | 2026-12-14 | MIT, github.com/honojs/hono, procedencia firmada, sin scripts de instalación |

Son las más altas con 7 días publicadas (ADR 0004).

- Hono 4.13.24 corrige un tipo recursivo de `JSONParsed`; 4.13.26 y 4.13.27 son solo de seguridad.
- pnpm: revisadas las notas de 12.10.0 a 12.30.1; nada incompatible con los ajustes de
  `pnpm-workspace.yaml` que usamos.

## Escalado
`lane-check` al empezar y al cerrar: no escala.

## Verificación
- `pnpm audit`: sin vulnerabilidades (antes, 1 crítica y 1 baja). En el lockfile solo cambian pnpm y Hono.
- Worker 449, rendimiento 9, Node 359 (4 omitidas: 3 piden Docker y 1 es solo de CI), dev-server 1 y
  navegador 72, todo en verde. Lint, tipos y build sin errores.
- Sin correr: gitleaks, semgrep y osv-scanner (`pnpm security`), porque Docker estaba cerrado. Los corre
  `/review 002`, que incluye este cambio.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-22 | implícita | ¿Dónde se hace? | En la rama de la spec 002, con ficha y commit propios, para que su revisión no se detenga | usuario (aprobó actualizar antes de la revisión) |
