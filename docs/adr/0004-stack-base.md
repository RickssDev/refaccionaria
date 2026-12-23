---
id: 0004
status: accepted
date: 2026-12-04
---

# ADR 0004 · Stack base: dependencias, acceso a datos y herramientas de seguridad

## Contexto
La spec `001-proyecto-base` crea el proyecto sobre el stack del ADR 0002. La constitución (P3)
exige verificar y registrar cada dependencia; la arquitectura dejaba para esta spec el acceso a
datos; `docs/security.md` propone gitleaks, semgrep y osv-scanner, que no están instalados. Una
prueba de concepto desechable (2026-12-04, carpeta temporal fuera del repo) comprobó las
versiones de esta tabla: pruebas en el runtime de Workers con D1 y migraciones, `vite build`,
`vite dev` sobre la misma D1 local que `wrangler d1 migrations apply --local`, rechazo de paquetes
de menos de 7 días, reglas de ESLint para SQL y de stylelint para valores literales.

## Decisión

### Dependencias directas (verificadas el 2026-12-04)
Versión exacta (sin `^`/`~`), la más alta con ≥ 7 días publicada y compatible con las demás.
Todas con repositorio público activo y mantenedores identificables.

| Paquete | Versión | Fecha de la versión | Licencia | Repositorio | Scripts de instalación |
|---|---|---|---|---|---|
| hono | 4.13.27 | 2026-12-14 | MIT | github.com/honojs/hono | ninguno |
| zod | 4.6.7 | 2026-10-12 | MIT | github.com/colinhacks/zod | ninguno |
| react | 19.3.1 | 2026-10-14 | MIT | github.com/react/react | ninguno |
| react-dom | 19.3.1 | 2026-10-14 | MIT | github.com/react/react | ninguno |
| wrangler | 4.169.0 | 2026-11-27 | MIT OR Apache-2.0 | github.com/cloudflare/workers-sdk | ninguno |
| vite | 8.4.0 | 2026-11-26 | MIT | github.com/vitejs/vite | ninguno |
| @cloudflare/vite-plugin | 1.70.2 | 2026-11-25 | MIT | github.com/cloudflare/workers-sdk | ninguno |
| @vitejs/plugin-react | 6.3.0 | 2026-11-09 | MIT | github.com/vitejs/vite-plugin-react | ninguno |
| typescript | 6.0.3 | 2026-04-16 | Apache-2.0 | github.com/microsoft/TypeScript | ninguno |
| vitest | 5.1.2 | 2026-11-25 | MIT | github.com/vitest-dev/vitest | ninguno |
| @cloudflare/vitest-plugin | 1.9.2 | 2026-11-24 | MIT | github.com/cloudflare/workers-sdk | ninguno |
| eslint | 10.16.0 | 2026-11-27 | MIT | github.com/eslint/eslint | ninguno |
| @eslint/js | 10.0.1 | 2026-02-06 | MIT | github.com/eslint/eslint | ninguno |
| typescript-eslint | 8.74.0 | 2026-11-23 | MIT | github.com/typescript-eslint/typescript-eslint | ninguno |
| eslint-plugin-react-hooks | 7.1.1 | 2026-04-17 | MIT | github.com/facebook/react | ninguno |
| globals | 17.14.0 | 2026-11-01 | MIT | github.com/sindresorhus/globals | ninguno |
| stylelint | 18.1.0 | 2026-11-20 | MIT | github.com/stylelint/stylelint | ninguno |
| stylelint-declaration-strict-value | 1.13.0 | 2026-11-11 | MIT | github.com/AndyOGo/stylelint-declaration-strict-value | ninguno |
| @types/react | 19.3.3 | 2026-11-25 | MIT | github.com/DefinitelyTyped/DefinitelyTyped | ninguno |
| @types/react-dom | 19.3.0 | 2026-09-09 | MIT | github.com/DefinitelyTyped/DefinitelyTyped | ninguno |
| @types/node | 24.19.4 | 2026-11-25 | MIT | github.com/DefinitelyTyped/DefinitelyTyped | ninguno |
| yaml | 2.9.1 | 2026-09-11 | ISC | github.com/eemeli/yaml | ninguno |

- Gestor: pnpm 12.29.0 (2026-12-10, MIT), fijado en `packageManager`; Node 24 LTS (`engines`,
  `engineStrict`).
- `minimumReleaseAge: 10080` (7 días) también para las transitivas.
- **Scripts de instalación aprobados** (transitivos, descargan binarios): `esbuild` y `workerd`
  (`allowBuilds`). Con `strictDepBuilds: true`, cualquier otro hace fallar la instalación.
- **Override:** `ws` 8.23.0 (2026-11-12) para corregir GHSA-37g9-w4hg-h9qr (alta, DoS), que llega
  por `miniflare` (solo desarrollo y pruebas). Comprobado: auditoría limpia y pruebas en verde.
  Se retira cuando `miniflare` traiga una versión corregida (decisión del usuario, 2026-12-04).
- **Override:** `cross-spawn` 7.1.2 (2026-11-29, MIT, sin scripts de instalación; verificado el
  2026-12-07) para corregir GHSA-m6qr-m48x-3xhh (crítica) y GHSA-w3gc-668g-rf8f (alta), inyección
  de comandos en Windows, que llega por `eslint` (solo desarrollo). Se aplicó al cumplir los 7 días
  (decisión del usuario, 2026-12-04). Se retira cuando `eslint` traiga ≥ 7.1.1.
- **Override:** `minimatch` 11.0.10 (2026-11-30, BlueOak-1.0.0, sin scripts de instalación y con
  las mismas dependencias que 11.0.9; verificado el 2026-12-07) para corregir GHSA-3924-r96c-gp9w
  (baja), que llega por `eslint` (solo desarrollo). Se aplicó al cumplir los 7 días (decisión del
  usuario, 2026-12-04). Se retira cuando `eslint` traiga ≥ 11.0.10.
- Ajustes de versión comprobados: TypeScript 6.0 y no 7 (`typescript-eslint` exige < 6.1);
  `@cloudflare/vitest-plugin` en lugar de `@cloudflare/vitest-pool-workers`, que está obsoleto.

### Acceso a datos
SQL directo con consultas preparadas de D1 (`prepare().bind()`), en módulos de repositorio del
servidor y con validación zod de las filas en la frontera. Migraciones SQL escritas a mano en
`migrations/` con `wrangler d1 migrations` (decisión del usuario, 2026-12-04).

### Herramientas de seguridad
Se ejecutan como **contenedores Docker** con imagen fijada por versión y digest, en local
(`pnpm security`, requiere Docker Desktop encendido) y en CI (decisión del usuario, 2026-12-04):

| Herramienta | Imagen | Versión | Digest | Fecha | Licencia |
|---|---|---|---|---|---|
| gitleaks | `ghcr.io/gitleaks/gitleaks` | v8.30.1 | `sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f` | 2026-03-21 | MIT |
| semgrep (reglas propias en `.semgrep/`, `--metrics=off`) | `semgrep/semgrep` | 1.187.0 | `sha256:0c8dfa7aa1ca8c50233ec9110e8cd88d139dedd603d56507493f74c6f4b3e062` | 2026-11-24 | LGPL-2.1 |
| osv-scanner | `ghcr.io/google/osv-scanner` | v2.7.1 | `sha256:a70ffffc2bfd33482953e5d6b64c6fcdb30239717a07b0f0d3ab2859ce3e4cde` | 2026-11-09 | Apache-2.0 |

Acciones de GitHub, fijadas por SHA (verificadas el 2026-12-04):

| Acción | Versión | SHA | Fecha | Licencia |
|---|---|---|---|---|
| `actions/checkout` | v7.0.1 | `3d3c42e5aac5ba805825da76410c181273ba90b1` | 2026-07-20 | MIT |
| `actions/setup-node` | v7.1.0 | `949feb2413d6458794dcd2491c4babbbce0c15c1` | 2026-10-08 | MIT |
| `pnpm/action-setup` | v6.1.1 | `73e46992e05b19abd31f2f3c20e0e7370d762115` | 2026-11-03 | MIT |

Servicios externos que usan las herramientas (decisión del usuario, 2026-12-04): osv.dev y el
registro de npm reciben nombres y versiones de paquetes. semgrep no contacta semgrep.dev porque
usa reglas propias del proyecto: las del registro tienen una licencia que restringe
redistribuirlas en un repo público.

## Alternativas consideradas
- Drizzle ORM — tipos del esquema, pero añade dos dependencias y migraciones generadas que hay que revisar a mano (P8).
- Herramientas con winget/pip — instalaciones globales en la máquina del usuario; elegido Docker.
- Herramientas solo en CI — `/implement` no podría correr SAST antes de cada commit.
- Excepción temporal para `ws` — dejaría una alta abierta que bloquea `/release`.
- `create-cloudflare` como plantilla — instala lo más reciente, sin respetar la antigüedad mínima; el equivalente se arma a mano con las versiones de esta tabla y se audita igual.

## Consecuencias
- Positivas: dependencias mínimas y conocidas; `pnpm lint` falla si una dependencia directa no está en esta tabla; las herramientas no se instalan en el sistema.
- Negativas: los escaneos locales requieren Docker encendido; el SQL se escribe a mano; el override de `ws` hay que revisarlo al actualizar `wrangler`.
- Excepción a ADR 0001: las tablas "Dependencias directas", "Herramientas de seguridad" y "Acciones de GitHub" son un registro vivo (las lee `scripts/check-deps.mjs`). Subir o añadir una versión es una `/chore` o una spec que edita la fila con su fecha de verificación; el resto del ADR no se edita.
