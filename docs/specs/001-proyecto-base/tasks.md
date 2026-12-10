---
spec: 001-proyecto-base
plan: plan.md
status: approved
impl_base: 4b825dc642   # árbol vacío de git: el repo no tenía commits al empezar
---

# Tareas · 001 Proyecto base

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- `[P]` = paralelizable con las demás `[P]` de su grupo una vez cumplidas sus dependencias (no
  comparte archivos con otra tarea abierta).
- Lo generado por un comando cuenta como un archivo: `android/ (generado por npx cap add android)`.
- `[-]` = obsoleta (`— obsoleta: <motivo> (AAAA-MM-DD)`): no cuenta como abierta ni como hecha.
- Bajo una tarea: `  - nota: …`, `  - bloqueo: AAAA-MM-DD — <qué falta> — <skill a ejecutar>`.
- La comprobación a mano va en la tarea que construye la pieza:
  `hecho cuando: T010 pasa · verificación manual: <qué, dónde, contra qué>`.

Rutas de servidor relativas a `src/server/` cuando se indica `server/…`; las demás, desde la raíz.

## Constitution Check
Sobre el Constitution Check de [plan.md](plan.md) (constitución 1.0.0, en `draft`). Lo que el
desglose podría romper:

| Principio | Resultado | Comprobación en las tareas |
|---|---|---|
| P1 Spec aprobada | ✅ | Toda tarea sale del plan; commits por grupo en verde (T047); `drift` en el job `validate` (T046, probado en T024) |
| P2 Test primero | ❌ aceptado: excepción de arranque para T001, T002 y T005 (aprobada por el usuario el 2026-12-04; plan → Constitution Check). T018 comprueba que cada valor revertido hace fallar su aserción. Telemetría y mapas de código se fijan en T050, después de T023. El resto: cada implementación `depende:` de su prueba |
| P3 Dependencias verificadas | ✅ | Solo T001 instala, y solo las versiones de la tabla del ADR 0004 (incluidas `@types/node` y `yaml`); imágenes por digest y acciones por SHA (T045, T046), comprobados en T024 |
| P4 Secretos fuera del repo | ✅ | T002 crea `.dev.vars.example` sin valores; la fixture de T024 es una clave ficticia excluida por `.gitleaks.toml` (T045) solo para el escaneo del repo |
| P5 Arquitectura con ADR | ✅ | Sin decisiones fuera del ADR 0004; T090 actualiza la arquitectura |
| P6 Producción con aprobación | ➖ | Sin despliegue (T095–T098 no aplican) |
| P7 Rollback documentado | ✅ | Plan → Rollout; T091 lo lleva a `docs/deployment.md` |
| P8 Migraciones versionadas | ✅ | T011 (test) antes de T031 (migración) |
| P9 Autorización en el servidor | ✅ | T017 (test del registro de rutas) antes de T040 |
| P10 Entrada validada, SQL parametrizado | ✅ | T012 y T021 antes de T033 y T041 |
| P11 Dinero en centavos | ✅ | T021 antes de T041 (lint de `toFixed`/`parseFloat`) |
| P12 Existencias por movimientos | ➖ | Sin inventario |
| P13 Auditoría | ➖ | Sin eventos de auditoría |
| P14 Logs sin datos sensibles | ✅ | T014 antes de T034; `no-console` en T041 |
| P15 Pagos | ➖ | Sin pagos |
| P16 Chatbot | ➖ | Sin chatbot |
| P17 Costo cero | ✅ | Sin servicios de pago; CI en repo público (T046) |
| P18 Vulnerabilidades y amenazas | ✅ | Cada TM# con tarea de test y de control (Cobertura); `pnpm audit` limpio en T001 |
| P19 Contrato cliente-servidor | ✅ | T030 crea los esquemas antes de las rutas que los usan |
| P20 Accesibilidad | ✅ | T016 y T025 antes de T038–T039; verificación manual de Lighthouse en T039 |
| P21 Solo el sistema de diseño | ✅ | T025 (tokens = `system.md`) antes de T038; stylelint en T041 |
| P22 SEO técnico | ✅ | T016 antes de T039 |

Las tareas que tocan rutas protegidas (`wrangler.jsonc` en T005, `.github/workflows/` en T046,
`AGENTS.md` en T090, `wrangler.jsonc` también en T050) y las que escriben en GitHub (T047 push, T048 protección de `main`) piden
confirmación explícita del usuario antes de ejecutarse.

## Preparación
- [x] T001 Crear el manifiesto con las versiones exactas del ADR 0004 (incluye `@types/node` y `yaml`), los scripts (`dev` con `predev` de migraciones locales, `build`, `test` con las dos configs, `lint`, `typecheck`), `engines` y `packageManager`; `pnpm-workspace.yaml` con `minimumReleaseAge: 10080`, `engineStrict`, `strictDepBuilds: true`, `allowBuilds` (`esbuild`, `workerd`) y `overrides.ws: 8.23.0`; instalar. Excepción de arranque de P2: su prueba es T018 — `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml (generado por pnpm install)` — hecho cuando: `pnpm install` termina sin errores y `pnpm audit --audit-level=high` no reporta vulnerabilidades · verificación manual: `pnpm add -E <paquete publicado hace < 7 días>` se rechaza con el motivo, y `pnpm install` con Node 22 (nvm) se detiene indicando la versión requerida — cubre: CA1, CA2, CA5
  - nota: verificación manual 2026-12-04: `pnpm add -D -E cross-spawn@7.1.1` (publicado el 2026-11-28) se rechaza por `minimumReleaseAge` con el motivo. `pnpm install --config.node-version=22.23.3` se detiene con `ERR_PNPM_UNSUPPORTED_ENGINE` (wanted `>=24 <25`). Node 22 se simula con `node-version` porque el shim de nvm ejecuta pnpm con el Node activo.
  - nota: `pnpm audit` encontró, al instalar eslint, `cross-spawn` <7.1.1 (GHSA-ghv9-86vm-4v8m crítica; GHSA-m6qr-m48x-3xhh y GHSA-w3gc-668g-rf8f altas) y `minimatch` 11.0.9 (GHSA-3924-r96c-gp9w baja). Las versiones corregidas tienen menos de 7 días. Decisión del usuario (2026-12-04): seguir con las demás tareas en local y aplicar los overrides cuando maduren, con su fila en el ADR 0004 y antes de T047.
  - nota: desbloqueada 2026-12-07 — override `cross-spawn` 7.1.2 (la más alta con ≥ 7 días; corrige la crítica y las dos altas), registrado en el ADR 0004; `pnpm audit --audit-level=high` limpio. `minimatch` 11.0.10 (baja) se aplicó el 2026-12-08 como override, registrado en el ADR 0004; `pnpm audit` sin vulnerabilidades.
- [x] T002 [P] Fijar el runtime y los archivos de entorno: `.gitignore` añade `worker-configuration.d.ts`; `.dev.vars.example` sin valores. Excepción de arranque de P2: su prueba es T018 — `.node-version`, `.gitignore`, `.dev.vars.example` — hecho cuando: los tres existen y `git check-ignore .dev.vars worker-configuration.d.ts` los reporta ignorados — cubre: CA1 — depende: T001
- [x] T003 [P] Configurar TypeScript por entorno: raíz con referencias; Worker para `src/server`, `src/shared` y `test/`; app para `src/client` y `src/shared` — `tsconfig.json`, `tsconfig.worker.json`, `tsconfig.app.json` — hecho cuando: `tsc -b` corre sin errores sobre los archivos existentes — cubre: CA5 — depende: T001
  - nota: verificado junto con T004/T008: `tsc -b` necesita `tsconfig.node.json` y archivos de entrada.
- [x] T004 [P] Configurar TypeScript de Node (configs, `scripts/` y `test-node/`, excluye `test-node/fixtures/`) y generar los tipos del Worker — `tsconfig.node.json`, `worker-configuration.d.ts (generado por wrangler types)` — hecho cuando: `pnpm typecheck` termina sin errores — cubre: CA5 — depende: T003, T005
  - nota: archivo extra justificado: `src/client/env.d.ts` (referencia de tipos de Vite) para que `tsconfig.app.json` tenga entrada antes de T030/T043; también lo usa el SPA.
- [x] T005 Crear la configuración del Worker y de Vite (ruta protegida: confirmar con el usuario). Excepción de arranque de P2. Worker: `compatibility_date` fijo; `assets.binding: ASSETS`; `run_worker_first: true`; `not_found_handling: none`; D1 `DB` local con `migrations_dir`; `vars` `ENVIRONMENT=local`, `LOG_LEVEL=debug` y `SITE_URL=""`; `observability.logs.enabled: true`. Vite: `react()`, `cloudflare()`. Telemetría y mapas de código **no** se fijan aquí (T050, después de su prueba) — `wrangler.jsonc`, `vite.config.ts` — hecho cuando: `pnpm build` termina sin errores — cubre: CA5 — depende: T001
  - nota: confirmado por el usuario el 2026-12-04 (ruta protegida, también para T050). El build se verificó con un Worker temporal, borrado al terminar; hoy emite `index.js.map`, que T050 quita.
- [x] T006 Configurar Vitest para Workers (`cloudflareTest` con `wrangler.jsonc` y `TEST_MIGRATIONS`) y para Node (`test-node/**/*.test.ts`, excluye `fixtures/`), con `passWithNoTests` y un setup que aplica las migraciones y tolera que `migrations/` aún no exista — `vitest.config.ts`, `vitest.node.config.ts`, `test/setup/apply-migrations.ts` — hecho cuando: `pnpm test` corre ambas suites y termina con código 0 sin pruebas — cubre: CA4, CA5 — depende: T005
  - nota: archivo extra justificado: `test/env.d.ts` tipa `TEST_MIGRATIONS` en `Cloudflare.Env` para el setup.
- [x] T007 Crear la configuración base de lint: ESLint con `@eslint/js`, `typescript-eslint`, `react-hooks` y `globals`, que ignora `test-node/fixtures/`, `dist/` y `worker-configuration.d.ts`; stylelint sin reglas propias aún, que ignora las fixtures — `eslint.config.js`, `.stylelintrc.json` — hecho cuando: `pnpm exec eslint .` y `pnpm exec stylelint "**/*.css" --allow-empty-input` terminan sin errores — cubre: CA5 — depende: T003
- [x] T008 Crear el esqueleto del servidor: `index.ts` exporta la app real; `app.ts` con `createApp(opciones)` y Hono vacío (las pruebas pueden crear instancias con rutas extra y un entorno simulado); `env.ts` con Bindings `DB`, `ASSETS`, `ENVIRONMENT`, `LOG_LEVEL`, `SITE_URL` y Variables `requestId`, `log` — `src/server/index.ts`, `src/server/app.ts`, `src/server/env.ts` — hecho cuando: `pnpm typecheck` y `pnpm build` terminan sin errores — depende: T004, T006

## Tests (antes de implementar)
Todas fallan por la razón esperada antes de su tarea de implementación.

- [x] T010 [P] Escribir la prueba de salud: 200 `{status:"ok",db:"ok"}` con base migrada; 503 con `ErrorResponse` si falta `app_meta`; el cuerpo no contiene versiones, rutas ni configuración — `test/health.test.ts` — hecho cuando: falla por la razón esperada (ruta inexistente) — cubre: CA3 — depende: T008
- [x] T011 [P] Escribir la prueba de migraciones: base vacía + todas y base en N-1 + la última → mismo `sqlite_master` — `test/migrations.test.ts` — hecho cuando: falla por la razón esperada (sin migraciones) — cubre: CA4 — depende: T008
  - nota: el caso N-1 pasa desde el principio con cero migraciones (ambos esquemas vacíos); se comprueba de verdad en T031.
- [x] T012 [P] Escribir la prueba del identificador de petición: conserva un UUID válido; reemplaza texto arbitrario, 200 caracteres y `\r\n`; el mismo id aparece en la cabecera y en las líneas de log (`console.log` espiado) — `test/request-id.test.ts` — hecho cuando: falla por la razón esperada (sin cabecera) — cubre: CA11 — depende: T008
  - nota: el caso de CR/LF no se puede enviar (la API `Headers` rechaza CR/LF antes de llegar al Worker); los caracteres de control se prueban con un tabulador interno. Archivo extra justificado: `test/helpers/test-env.ts` (entorno simulado con `ASSETS` y variables) compartido por T012, T013, T015 y T016.
- [x] T013 [P] Escribir la prueba de errores: una instancia de `createApp` con una ruta extra que lanza un error con texto sensible, ejecutada con `app.request` → 500 genérico; ruta inexistente → 404; ambos validan con `ErrorResponse` y no contienen el mensaje, la traza ni rutas internas — `test/errors.test.ts` — hecho cuando: falla por la razón esperada — cubre: CA12 — depende: T008
- [x] T014 [P] Escribir la prueba del logger: cada término de la lista del plan (incluidos tarjeta, `cvv`, `pan`, `calle`, `colonia`, `cp`, `zip`), anidado y en arreglos, queda `[redacted]`; un correo en texto libre se enmascara; `name` a secas se conserva; los ciclos no rompen; `LOG_LEVEL` filtra, y si falta o no es válido el nivel es `info`; cada línea es JSON con `timestamp`, `level`, `request_id`, `message` — `test/logger.test.ts` — hecho cuando: falla por la razón esperada (módulos inexistentes) — cubre: CA13 — depende: T008
- [x] T015 [P] Escribir la prueba de cabeceras de seguridad: CSP exacta del plan, `X-Frame-Options: DENY`, `nosniff` y `Referrer-Policy` en la raíz, en `/api/health`, en un 404 y en un estático servido por un `ASSETS` simulado; HSTS solo con `ENVIRONMENT=production` (`createApp` + `app.request` con entorno simulado); un preflight `OPTIONS` desde otro origen no recibe `Access-Control-Allow-Origin` — `test/security-headers.test.ts` — hecho cuando: falla por la razón esperada — cubre: CA14 — depende: T008
  - nota: el caso "sin CORS" pasa desde el principio (prueba una ausencia); se comprueba rompiéndolo en T037.
- [x] T016 [P] Escribir las pruebas de noindex y de la raíz (`createApp` + `app.request` con entorno simulado): en local y en producción sin `SITE_URL`, todo lleva `X-Robots-Tag: noindex` y la raíz la meta noindex; en producción con `SITE_URL`, la raíz no lleva noindex y tiene `<link rel="canonical" href="{SITE_URL}/">`, mientras `/api/health` y un 404 sí llevan noindex; la raíz con `lang="es-MX"`, título y descripción del plan, un solo `h1` "Sitio en construcción" y enlace a los estilos — `test/robots.test.ts`, `test/construccion-page.test.ts` — hecho cuando: fallan por la razón esperada — cubre: CA14 — depende: T008
  - nota: /analyze A31 — añadir casos: `SITE_URL` inválida o no absoluta → noindex; `SITE_URL` con `/` final → canónica sin `//`; estático de `ASSETS` simulado en producción → noindex.
- [x] T017 [P] Escribir la prueba del registro de rutas: toda ruta registrada en la app real (`index.ts`) está en `PUBLIC_ROUTES` y no existe ninguna ruta de prueba — `test/routes-registry.test.ts` — hecho cuando: falla por la razón esperada (lista inexistente) — depende: T008
- [x] T018 [P] Escribir la prueba de dependencias: `check-deps` aprueba el repo y falla con una dependencia de más, con un rango `^`, con una versión distinta de la del ADR, con una fila incompleta y con un `allowBuilds` no listado (manifiestos temporales); `pnpm-workspace.yaml` leído con `yaml` tiene `minimumReleaseAge ≥ 10080`, `engineStrict` y `strictDepBuilds: true`; `engines.node` es `>=24 <25` — `test-node/deps.test.ts` — hecho cuando: falla por la razón esperada (script inexistente) y, al revertir temporalmente cada valor de configuración de T001/T002, la aserción correspondiente falla (excepción de arranque de P2) — cubre: CA1, CA2, CA9 — depende: T006
  - nota: prueba de reversión (excepción de arranque de P2): `minimumReleaseAge` 1440, `engineStrict: false`, `strictDepBuilds: false`, `allowBuilds` con `sharp`, `engines` `>=22` y `.node-version` 22 → cada uno hace fallar su aserción; restaurados.
  - nota: archivo extra justificado: `test-node/helpers.ts` (lectura de archivos y JSONC) compartido por las pruebas de Node.
- [x] T019 [P] Crear las fixtures de ESLint: SQL interpolado y concatenado en `prepare`/`exec`, más SQL interpolado en una variable que luego llega a `prepare` (lo detecta semgrep); `toFixed`, `parseFloat` y `Number.parseFloat`; `console.log` y `style=` en JSX — `test-node/fixtures/lint/bad-sql.ts`, `test-node/fixtures/lint/bad-money.ts`, `test-node/fixtures/lint/bad-ui.tsx` — hecho cuando: los tres existen y están excluidos de `pnpm lint` — cubre: CA5, CA6 — depende: T007
- [x] T020 [P] Crear las fixtures de stylelint (color, tamaño de fuente y espaciado literales) y de tipos (tipo incompatible, y un archivo correcto) — `test-node/fixtures/lint/bad.css`, `test-node/fixtures/lint/bad-types.ts`, `test-node/fixtures/lint/good.ts` — hecho cuando: los tres existen y están excluidos de `pnpm lint` y de `pnpm typecheck` — cubre: CA5, CA6 — depende: T007
- [x] T021 Escribir la prueba de reglas: ESLint, stylelint y `tsc` sobre las fixtures → error con archivo y línea por cada violación; `good.ts` pasa — `test-node/lint-rules.test.ts` — hecho cuando: falla por la razón esperada (reglas inexistentes; `tsc` ya falla en `bad-types.ts`) — cubre: CA5, CA6 — depende: T019, T020
  - nota: las fixtures se lintan como si vivieran en `src/` (`lintText` con `filePath` virtual), porque las reglas aplican al código del proyecto. Las pruebas de `tsc` pasan desde el principio (comprueban TypeScript, como T022); usan `--ignoreConfig`, que TypeScript 6 exige para compilar archivos sueltos.
- [x] T022 [P] Escribir la prueba de suite fallida: `vitest run` sobre una fixture con una prueba que falla → código ≠ 0 — `test-node/failing-suite.test.ts`, `test-node/fixtures/failing/failing.test.ts`, `test-node/fixtures/failing/vitest.config.ts` — hecho cuando: pasa (comprueba el comportamiento de Vitest ya instalado) — cubre: CA5 — depende: T006
- [x] T023 [P] Escribir la auditoría del build: `vite build` a carpeta temporal → sin `.map`, sin `vite.svg`, sin "Vite + React"; `index.html` con `lang="es-MX"` y `noindex`; `wrangler.jsonc` con `send_metrics: false` y `upload_source_maps: false` — `test-node/build-audit.test.ts` — hecho cuando: falla por la razón esperada (falta `src/client/index.html`; telemetría y mapas aún sin fijar) — cubre: CA10 — depende: T006
- [x] T024 [P] Escribir la prueba de configuración de seguridad: el workflow fija las acciones por los SHA del ADR 0004, tiene `permissions: contents: read`, no usa `pull_request_target`, tiene `timeout-minutes ≤ 10` y jobs `validate` (con `aidd.py validate` y `aidd.py drift`), `quality` y `security` con todas las etapas; las imágenes de `security.mjs` y del workflow coinciden en versión y digest con el ADR; semgrep solo con `--config .semgrep/` y `--metrics=off`, sin `--config p/` ni `--config auto`, y excluye las fixtures. Con Docker: gitleaks con una configuración sin allowlist falla sobre la clave ficticia y sobre un `.dev.vars` de prueba, y semgrep falla sobre `bad-sql.ts`. Sin Docker: `skip` con motivo, salvo con `CI=true`, donde falla — `test-node/security-config.test.ts`, `test-node/fixtures/secrets/fake-key.env` — hecho cuando: falla por la razón esperada (workflow y script inexistentes) — cubre: CA7, CA8 — depende: T006
  - nota: la clave ficticia usa un nombre genérico (no imita el formato de ningún proveedor) para que la protección contra secretos de GitHub no bloquee el push; gitleaks la detecta por entropía.
- [x] T025 [P] Escribir las pruebas de tokens y contraste: cada token de las tablas de `docs/design/system.md` existe en `public/styles/tokens.css` con el mismo valor; los pares texto/fondo de `construccion.css` cumplen ≥ 4.5:1 — `test-node/tokens.test.ts`, `test-node/contrast.test.ts` — hecho cuando: fallan por la razón esperada (archivos inexistentes) — depende: T006

## Implementación
- [x] T030 [P] Crear los esquemas compartidos: `ErrorResponse` con los códigos `not_found`, `internal_error` y `service_unavailable`; `HealthResponse`; `RequestId = z.uuid()` — `src/shared/schemas/error.ts`, `src/shared/schemas/health.ts`, `src/shared/schemas/request-id.ts` — hecho cuando: `pnpm typecheck` pasa y T010, T012 y T013 compilan contra ellos — cubre: CA3, CA11, CA12 — depende: T010, T012, T013
- [x] T031 [P] Crear la primera migración — `migrations/0001_app_meta.sql` — hecho cuando: T011 pasa y `pnpm dev` la aplica en local — cubre: CA3, CA4 — depende: T011
  - nota: `wrangler d1 migrations apply DB --local` la aplica (lo que corre `predev`).
- [x] T032 Implementar la comprobación de salud — `src/server/routes/health.ts`, `src/server/app.ts` — hecho cuando: T010 pasa · verificación manual: `pnpm dev` y `GET /api/health` → 200 `{"status":"ok","db":"ok"}` — cubre: CA3 — depende: T030, T031
  - nota: la base de las pruebas es compartida dentro de cada archivo; `test/health.test.ts` vuelve a migrar desde cero tras cada caso. Comprobado rompiendo la salud (cuerpo con `version`) → T010 falla.
- [x] T033 Implementar el middleware de identificador de petición — `src/server/middleware/request-id.ts`, `src/server/app.ts` — hecho cuando: las aserciones de cabecera de T012 pasan — cubre: CA11 — depende: T030, T032
  - nota: comprobado rompiendo la validación (aceptar cualquier cabecera) → T012 falla.
- [x] T034 [P] Implementar el enmascarado y el logger — `src/shared/observability/redact.ts`, `src/server/observability/logger.ts` — hecho cuando: T014 pasa — cubre: CA13 — depende: T014
  - nota: comprobado quitando `email` de la lista → T014 falla.
- [x] T035 Implementar el log de petición con el logger por petición — `src/server/middleware/request-log.ts`, `src/server/app.ts` — hecho cuando: T012 pasa completo (mismo id en cabecera y logs; ruta sin query string) — cubre: CA11, CA13 — depende: T033, T034
  - nota: comprobado registrando la URL completa → T012 falla. La aserción original pasaba igual porque `redact` enmascara el correo de la query; se añadió un folio sin forma de correo (`privado-7731`) para que pruebe el control.
- [x] T036 Implementar los errores comunes (`onError`, `notFound`, `errorResponse`) y el paso a estáticos con 404 común — `src/server/errors.ts`, `src/server/assets.ts`, `src/server/app.ts` — hecho cuando: T013 pasa — cubre: CA12 — depende: T030, T035
  - nota: comprobado devolviendo `err.message` al cliente → T013 falla. Archivo extra: ninguno.
- [x] T037 Implementar las cabeceras de seguridad — `src/server/middleware/security-headers.ts`, `src/server/app.ts` — hecho cuando: T015 pasa y la CSP de staging/producción es la del plan aunque `ENVIRONMENT=local` la relaje (si hiciera falta para `vite dev`) — cubre: CA14 — depende: T015, T036
  - nota: CSP única en todos los entornos (no hizo falta relajarla en local: la raíz es HTML del servidor sin scripts). Comprobado añadiendo `'unsafe-inline'` y `Access-Control-Allow-Origin: *` → T015 falla.
- [x] T038 [P] Escribir los tokens del sistema de diseño — `public/styles/tokens.css` — hecho cuando: `test-node/tokens.test.ts` pasa — depende: T025
  - nota: `--leading-*` (interlineado de la tabla tipográfica) y `--shadow-1` se añaden además de los que lee la prueba; el corte de 900 px y el movimiento reducido van en `@media`. Comprobado cambiando un color → T025 falla.
- [x] T051 Escribir los estilos de la página "en construcción" solo con `var(--…)` — `public/styles/construccion.css` — hecho cuando: `test-node/contrast.test.ts` pasa — cubre: CA14 — depende: T025, T038
  - nota: comprobado poniendo `--color-rule` como texto → `contrast.test.ts` falla.
- [x] T039 Implementar noindex, canónica y la ruta de la raíz según la regla del plan (`INDEXABLE_ROUTES = ['/']`, `ENVIRONMENT`, `SITE_URL`) — `src/server/middleware/robots.ts`, `src/server/pages/construccion.ts`, `src/server/app.ts` — hecho cuando: T016 pasa · verificación manual: Lighthouse Accesibilidad = 100 en Chrome sobre `pnpm dev`, a 390 y 1440 px — cubre: CA14 — depende: T016, T037, T051
  - nota: T016 pasa; comprobado quitando la condición de producción → T016 falla.
  - nota: verificación manual OK 2026-12-08 (agente, a petición del usuario) — Lighthouse 13.6.0 sobre Chrome 158 instalado, `pnpm dev` en `http://localhost:5173/`: Accesibilidad 100 a 390 px (móvil) y 100 a 1440 px (escritorio), sin auditorías fallidas. Lighthouse se instaló solo en el scratchpad, sin scripts y con dependencias de ≥ 7 días (`npm --before`).
- [x] T040 Declarar las rutas públicas — `src/server/routes/public-routes.ts`, `src/server/app.ts` — hecho cuando: T017 pasa — depende: T017, T039
  - nota: comprobado quitando `/api/health` de la lista → T017 falla.
- [x] T041 Añadir las reglas de lint de la constitución. ESLint: SQL en `prepare`/`exec`; `toFixed`, `parseFloat` y `Number.parseFloat`; `no-console` salvo en `logger.ts`; `style=` en JSX. Stylelint: `declaration-strict-value` para color, tamaños, espaciados, radios, sombras y duraciones, con `tokens.css` exento — `eslint.config.js`, `.stylelintrc.json` — hecho cuando: T021 pasa y `pnpm lint` sigue en verde sobre `src/` — cubre: CA5, CA6 — depende: T021, T039
  - nota: las reglas SQL también aplican a `test/**`; `test/migrations.test.ts` lleva una exención justificada (identificador desde `sqlite_master`). Stylelint con `scale-unlimited/declaration-strict-value`; `tokens.css` exento por `overrides`.
- [x] T042 Implementar la comprobación de dependencias contra el ADR; `lint` encadena `node scripts/check-deps.mjs` — `scripts/check-deps.mjs`, `package.json` — hecho cuando: T018 pasa y `pnpm lint` la ejecuta — cubre: CA1, CA2, CA9 — depende: T018, T041
  - nota: `check-deps` también falla con una fila del ADR sin dependencia en `package.json` y con una fecha que no es AAAA-MM-DD.
- [x] T043 Crear el esqueleto del SPA sin restos de plantilla: `index.html` con `lang="es-MX"`, título propio, `noindex` y enlace a `/styles/tokens.css`; `main.tsx` monta "Panel en construcción"; Vite toma `src/client/index.html` como entrada y `public/` como carpeta pública — `src/client/index.html`, `src/client/main.tsx`, `vite.config.ts` — hecho cuando: las aserciones de HTML de T023 pasan — cubre: CA10 — depende: T023, T038
  - nota: Vite usa `root: src/client`, `publicDir: public` y `outDir: dist`; el plugin de Cloudflare recibe `configPath` absoluto. El SPA solo se sirve como estático (`/index.html`); la raíz la responde el Worker.
- [x] T044 [P] Registrar la auditoría de la plantilla en la tabla "Auditoría de la plantilla": título y favicon de Vite; `vite.svg`; mapas de código; telemetría de Wrangler; `not_found_handling`; 404 y `onError` por defecto de Hono; CORS (mantener sin CORS, probado en T015); `lang`; `noindex`. Cada fila con acción y su prueba — `docs/architecture.md` — hecho cuando: cada fila "corregir" o "mantener" cita una prueba existente que pasa — cubre: CA10 — depende: T036, T039, T043, T050
  - nota: citas de principios revisadas contra la constitución (la telemetría cita la decisión del plan sobre servicios externos, no P17).
- [x] T045 Implementar los escaneos de seguridad en Docker: gitleaks; semgrep con `--config .semgrep/`, `--metrics=off` y `test-node/fixtures/` excluido; `pnpm audit` + osv-scanner; imágenes por versión y digest del ADR 0004; mensaje claro si Docker no responde. `.gitleaks.toml` usa las reglas por defecto, añade una regla de ruta que falla con `.dev.vars` o `.env*` versionados (salvo los `.example`) y permite solo `test-node/fixtures/secrets/`. `package.json` añade el script `security` — `scripts/security.mjs`, `.gitleaks.toml`, `package.json` — hecho cuando: las aserciones de script, imágenes y gitleaks de T024 pasan y `pnpm security` termina en verde con Docker encendido — cubre: CA7 — depende: T024, T042, T053
  - nota: `pnpm security` en verde con Docker (gitleaks en historial y árbol, semgrep 0 hallazgos, `pnpm audit` y osv-scanner limpios) tras el override de `minimatch` 11.0.10 (ADR 0004).
- [x] T046 Crear el workflow de CI (ruta protegida: confirmar con el usuario): jobs `validate` (`aidd.py validate` y `aidd.py drift`), `quality` y `security`, en paralelo y sin `needs`; acciones por los SHA del ADR 0004 e imágenes por digest; `permissions: contents: read`; `timeout-minutes: 10`; disparadores `push` y `pull_request` a `main` — `.github/workflows/ai-dd.yml` — hecho cuando: T024 pasa completo — cubre: CA8 — depende: T024, T045
  - nota: confirmado por el usuario el 2026-12-07. `test-node/security-config.test.ts` pasa completo con Docker (11 casos; el de "Docker obligatorio en CI" solo corre con `CI=true`).
- [x] T047 Renombrar la rama local a `main`, hacer los commits del arranque según la estrategia del plan (un commit por grupo en verde, `feat(001): T0xx …` con `Cubre:`) y el primer push a `main` (confirmar con el usuario antes de subir) — repositorio remoto `origin` (rama `main`) — hecho cuando: `git branch --show-current` es `main`, `pnpm test`, `pnpm lint`, `pnpm typecheck` y `pnpm build` pasan en local y el CI del push queda en verde · verificación manual: `pnpm test` dura < 2 min y la duración total del workflow (de inicio a fin) es < 10 min — cubre: CA5, CA8 — depende: T040, T044, T046
  - nota: push confirmado por el usuario el 2026-12-07. Primer push 2026-12-08 (`45af4f9`); CI run 47961474456 en verde (validate, quality, security). Verificación manual: `pnpm test` 61 s; workflow 59 s de inicio a fin. Commits por grupo en verde (A30): `47cc611`, `84bebce`, `45af4f9`.
  - nota: /analyze A30 — commit cada vez que la suite completa (`pnpm test` y `pnpm lint`) quede en verde durante `/implement`; si no ocurre antes de T047, un único commit de arranque `feat(001): …` con todos los IDs de tarea y `Cubre:`.
- [x] T048 Proteger `main` en GitHub (confirmar con el usuario) — configuración de rama de `RickssDev/refaccionaria` (`gh api`) — hecho cuando: `main` exige PR y los checks `validate`, `quality` y `security`, y no admite force-push ni borrado · verificación manual: un PR de prueba con una clave ficticia fuera de la carpeta de fixtures queda en rojo y no se puede fusionar; el PR se cierra sin fusionar — cubre: CA7, CA8 — depende: T047
  - nota: confirmado por el usuario el 2026-12-08. `main` exige PR (0 aprobaciones: un solo desarrollador), checks `validate`, `quality` y `security` con rama al día, conversaciones resueltas, también para administradores; sin force-push ni borrado.
  - nota: verificación manual OK 2026-12-08 — PR #1 con la clave ficticia en `docs/prueba-t048.md`: `security` en rojo (gitleaks `leaks found: 1`), fusión `BLOCKED`; cerrado sin fusionar y rama borrada.
- [x] T049 Actualizar la configuración del flujo: `security.tools.*.status` a `instalada`/`en-ci`, `protected_paths: [wrangler.jsonc]` y `verification` con los comandos reales — `.ai/project.yaml` — hecho cuando: `python .ai/bin/aidd.py validate` pasa — depende: T046
  - nota: herramientas `en-ci` (las tres vía `pnpm security` en Docker), `protected_paths: [wrangler.jsonc]` y `verification` con los seis comandos en verde (2026-12-08). `aidd.py validate` pasa. Hecho en `feat/001-cierre` (A32).
  - nota: /analyze A32 — tras T048, se hace en la rama y el PR de T090.

- [x] T050 Fijar la telemetría y los mapas de código después de su prueba: `send_metrics: false` y `upload_source_maps: false` en el Worker; `build.sourcemap: false` en Vite (ruta protegida: confirmar con el usuario) — `wrangler.jsonc`, `vite.config.ts` — hecho cuando: T023 pasa completo y, al revertir cada valor, su aserción falla — cubre: CA10 — depende: T023, T043
  - nota: prueba de reversión: `sourcemap: true`, `send_metrics: true` y `upload_source_maps: true` → cada uno hace fallar T023; restaurados. A33: `vite.config.ts` cuenta en "Raíz (config)".
  - nota: /analyze A33 — `vite.config.ts` (T043, T050) cuenta en la fila "Raíz (config)" de la trazabilidad.
- [x] T053 [P] Escribir las reglas propias de semgrep: SQL interpolado o armado en una variable que llega a `prepare`/`exec`; `dangerouslySetInnerHTML`; asignación a `innerHTML`; `eval`/`new Function`; `child_process` con texto interpolado — `.semgrep/rules.yml` — hecho cuando: semgrep (Docker) con esas reglas falla sobre `test-node/fixtures/lint/bad-sql.ts` y pasa sobre `src/` — cubre: CA6, CA8 — depende: T019, T024
  - nota: semgrep (Docker, reglas propias) detecta las líneas 5, 6 y 8 de `bad-sql.ts` y no reporta nada en el repo (`pnpm security`). Las reglas con `metavariable-regex` van dentro de `patterns:`.
## Correcciones de /review (ronda 1)
Test antes que la corrección (P2): cada corrección `depende:` de su prueba, que falla hoy.

- [x] T054 Probar el comando de desarrollo de punta a punta: levanta `pnpm dev` en un puerto libre, espera a que responda y exige `GET /api/health` → 200 `{ status: 'ok', db: 'ok' }`; cierra el proceso al terminar — `test-node/dev-server.test.ts` — hecho cuando: el test falla hoy con 503 — cubre: CA3
  - nota: añadida por /review: R1
  - nota: falla antes de T055 con 503 (`health.db_unavailable`). Termina el árbol de procesos con `taskkill /T` en Windows y grupo de procesos en Linux.
- [x] T055 Hacer que el servidor de desarrollo use la base que migra `predev`: `cloudflare({ persistState })` apunta a la carpeta de estado de Wrangler en la raíz del repo — `vite.config.ts` — hecho cuando: T054 pasa y `src/client/.wrangler` ya no se crea — cubre: CA3 — depende: T054
  - nota: añadida por /review: R1
  - nota: `persistState: { path: <raíz>/.wrangler/state }`; el plugin añade `v3`, igual que Wrangler. T054 pasa dos veces seguidas y la base de D1 ya no se guarda en `src/client/.wrangler/state`. Corregido por T079 (R32): `vite build` sigue creando ahí `deploy/config.json`, la redirección hacia `dist/`.
- [x] T056 Ampliar las pruebas de enmascarado: claves `nombre` (bajo un padre `cliente*`), `nombreCompleto`, `celular`, `movil`, `whatsapp`, `domicilio`, `sueldo`, `clave`, `privateKey`, `credential` y `session`, también anidadas; la prueba anidada exige `cliente[].nombre` enmascarado — `test/logger.test.ts` — hecho cuando: los casos nuevos fallan hoy y los existentes siguen en verde — cubre: CA13
  - nota: añadida por /review: R2
  - nota: 12 casos nuevos fallan antes de T057 (10 claves, el anidado con `cliente[].nombre` y `cliente`/`clienteFrecuente` frente a `producto.nombre`).
- [x] T057 Ampliar la lista de claves sensibles de `redact` para cubrir T056 sin enmascarar `name`, `productName` ni `description` — `src/shared/observability/redact.ts` — hecho cuando: T056 pasa — cubre: CA13 — depende: T056
  - nota: añadida por /review: R2
  - nota: `nombre`/`name` solo bajo un padre `cliente*`/`customer*` (los arreglos heredan la clave); `movil` como clave exacta para no tocar palabras como `automovil`. Comprobado rompiendo: sin la regla de cliente, 2 casos fallan; restaurado.
- [x] T058 Probar que el log de `request.failed` no contiene el mensaje del error: con la ruta que lanza `password = hunter2`, la línea lleva `error_name` y `stack`, y ninguna línea contiene `hunter2` — `test/errors.test.ts` — hecho cuando: el test falla hoy — cubre: CA13
  - nota: añadida por /review: R3
  - nota: falla antes de T059 (`name`/`message` en lugar de `error_name`; `hunter2` en el log).
- [x] T059 Registrar en `onError` solo `error_name` y la traza sin su primera línea (la que repite el mensaje), como define el plan — `src/server/errors.ts` — hecho cuando: T058 pasa — cubre: CA13 — depende: T058
  - nota: añadida por /review: R3
  - nota: `error_name` y solo los marcos `at …` de la traza (el encabezado repite el mensaje, aunque tenga saltos de línea). Comprobado rompiendo: sin el filtro de marcos, T058 falla; restaurado.
- [x] T060 Ampliar la fixture de estilos con literales en `background`, `border`, `outline`, `font`, `line-height`, `width` y `max-height`, y la aserción de líneas — `test-node/fixtures/lint/bad.css`, `test-node/lint-rules.test.ts` — hecho cuando: las líneas nuevas fallan hoy (no se reportan) — cubre: CA6
  - nota: añadida por /review: R4
  - nota: las líneas 6–12 (`background`, `border`, `outline`, `font`, `line-height`, `width`, `max-height`) fallan antes de T061; `.correcto` añade sus equivalentes con tokens y `width: 100%`.
- [x] T061 Cubrir abreviadas y dimensiones en stylelint (`expandShorthand: true` y propiedades `background`, `border*`, `outline*`, `font`, `line-height`, anchos y altos) — `.stylelintrc.json` — hecho cuando: T060 pasa y `pnpm lint` sigue en verde sobre `public/styles` — cubre: CA6 — depende: T060
  - nota: añadida por /review: R4
  - nota: `expandShorthand: true` con `line-height`, anchos de borde y contorno y dimensiones; `100%` y `fit/min/max-content` permitidos. `pnpm lint` en verde sobre `public/styles`.
- [x] T062 Fijar `assets.run_worker_first: true` y `assets.not_found_handling: "none"` en la auditoría de build — `test-node/build-audit.test.ts` — hecho cuando: pasa, y al cambiar cada valor en `wrangler.jsonc` su aserción falla (comprobado y restaurado) — cubre: CA10, CA11, CA14
  - nota: añadida por /review: R6
  - nota: comprobado rompiendo: `run_worker_first: false` y `not_found_handling: "404-page"` hacen fallar la aserción, cada uno; `wrangler.jsonc` restaurado sin diff.
- [x] T063 Probar el error de tipos con la configuración del proyecto: la fixture se compila con un tsconfig temporal que extiende `tsconfig.worker.json` (`tsc -p`), no con `--ignoreConfig` — `test-node/lint-rules.test.ts` — hecho cuando: pasa, y al sacar `strict` del tsconfig del Worker el caso falla (comprobado y restaurado) — cubre: CA5
  - nota: añadida por /review: R7
  - nota: tsconfig temporal en `node_modules/.tmp` que extiende `tsconfig.worker.json` (`tsc -p`); las entradas relativas de `types` se reescriben como absolutas desde el propio tsconfig. Caso nuevo con parámetro sin tipo (TS7006) e índice sin comprobar (TS2322). Comprobado rompiendo: `strict: false` hace fallar el caso; restaurado sin diff.
- [x] T064 Probar que `pnpm security` no se cuelga: cada `docker run` lleva `--rm` e `--init`, y cada herramienta tiene un límite de tiempo que termina con un mensaje que nombra la herramienta — `test-node/security-config.test.ts` — hecho cuando: las aserciones fallan hoy — cubre: CA7
  - nota: añadida por /review: R9
  - nota: los 3 casos fallan antes de T065 (4 `['run'` en el script; sin `STEP_TIMEOUT_MS` ni `stepFailure`). Se prueban sin Docker, sobre los ayudantes exportados.
- [x] T065 Añadir `--rm`, `--init` y un límite de 5 min por herramienta con mensaje claro a los escaneos — `scripts/security.mjs` — hecho cuando: T064 pasa y `pnpm security` termina en local en < 5 min (sin hallazgos) o falla con el mensaje de tiempo excedido — cubre: CA7 — depende: T064
  - nota: añadida por /review: R9
  - nota: desbloqueada 2026-12-09 — con Docker encendido, `pnpm security` terminaba por el límite de 5 min con un mensaje claro y sin contenedores huérfanos; la causa era montar la carpeta del repo (en OneDrive): semgrep ahora escanea una copia temporal con los archivos versionados y los nuevos no ignorados (`workingTreeCopy()`, igual que gitleaks) y la prueba de la fixture SQL monta una copia de las reglas. `pnpm security` en 100 s, sin hallazgos.
- [x] T066 Probar `noindex` en errores y métodos no GET en producción con `SITE_URL`: un 500 en `/` y un `POST /` llevan `X-Robots-Tag: noindex` — `test/robots.test.ts` — hecho cuando: el test falla hoy — cubre: CA14
  - nota: añadida por /review: R10
  - nota: POST / y un 500 en / fallaban antes de T067; el 500 se prueba con una app mínima que monta el middleware real (la página de la raíz no puede fallar a propósito). Caso de control: HEAD / sigue indexable.
- [x] T067 Poner `noindex` cuando el estado es ≥ 400 o el método no es GET/HEAD — `src/server/middleware/robots.ts` — hecho cuando: T066 pasa — cubre: CA14 — depende: T066
  - nota: añadida por /review: R10
  - nota: noindex si el método no es GET/HEAD o el estado es ≥ 400; T066 pasa dos veces.
- [x] T068 Añadir `toPrecision` a la fixture de dinero y a la aserción de líneas — `test-node/fixtures/lint/bad-money.ts`, `test-node/lint-rules.test.ts` — hecho cuando: la línea nueva falla hoy — cubre: CA6
  - nota: añadida por /review: R12
  - nota: la línea 8 (`toPrecision`) falla antes de T069.
- [x] T069 Prohibir `toPrecision` junto a `toFixed` — `eslint.config.js` — hecho cuando: T068 pasa — cubre: CA6 — depende: T068
  - nota: añadida por /review: R12
  - nota: selector `/^(toFixed|toPrecision)$/`; T068 pasa dos veces y `pnpm lint` sigue en verde.
- [x] T070 Probar la configuración de secretos: la excepción global de `.gitleaks.toml` es exactamente `test-node/fixtures/secrets/fake-key.env`, y `git check-ignore` reporta `.dev.vars.staging` ignorado y `.dev.vars.example` no — `test-node/security-config.test.ts` — hecho cuando: las aserciones fallan hoy — cubre: CA7
  - nota: añadida por /review: R15, R22
  - nota: fallaban antes de T071: la excepción era la carpeta entera y `.dev.vars.staging`/`.production` no se ignoraban; `.dev.vars.example` y `.dev.vars` son casos de control.
- [x] T071 Limitar la excepción de gitleaks al archivo de la fixture e ignorar `.dev.vars.*` salvo `.dev.vars.example` — `.gitleaks.toml`, `.gitignore` — hecho cuando: T070 pasa y `pnpm security` no reporta la fixture — cubre: CA7 — depende: T070
  - nota: añadida por /review: R15, R22
  - nota: desbloqueada 2026-12-09 — `pnpm security` en local: gitleaks no reporta la fixture (excepción solo para `fake-key.env`), sin hallazgos.
- [x] T072 Exigir `Permissions-Policy` (cámara, micrófono y geolocalización desactivados) y `Cross-Origin-Opener-Policy: same-origin` en toda respuesta — `test/security-headers.test.ts` — hecho cuando: el test falla hoy — cubre: CA11
  - nota: añadida por /review: R23
  - nota: fallaba antes de T073 en las 4 rutas (raíz, API, 404 y estático).
- [x] T073 Añadir las dos cabeceras — `src/server/middleware/security-headers.ts` — hecho cuando: T072 pasa y Lighthouse sigue sin cambios en `/` — cubre: CA11 — depende: T072
  - nota: añadida por /review: R23
  - nota: Lighthouse Accesibilidad sigue en 100 a 390 y 1440 px sobre `pnpm dev` (2026-12-09); cabeceras vistas en la respuesta real.
- [x] T074 Actualizar el inventario de `docs/seo.md`: fila de `/` con su evidencia (pruebas de robots y página), y como brechas favicon y `theme-color`, Open Graph, `robots.txt` y `sitemap.xml`, asignadas a la spec de portada; las fuentes del sistema sin `@font-face`, al roadmap — `docs/seo.md`, `docs/roadmap.md` — hecho cuando: `seo.md` no dice "no determinado" para `/` ni "Brechas: ninguna" — cubre: CA14
  - nota: añadida por /review: R25
  - nota: `/` con evidencia en el inventario; brechas de íconos y `theme-color`, Open Graph y `robots.txt`/`sitemap.xml` (ver `docs/seo.md`) asignadas al objetivo 2 del roadmap; fuentes autoalojadas a "Pendientes y deuda".

## Correcciones de /review (ronda 2)

- [x] T075 Probar el enmascarado de nombres de clientes en todas sus formas: texto directo bajo `cliente`/`customer`, `clienteNombre`, `nombreDelCliente`, `apellido`/`apellidos`, `cliente.contacto.nombre`, `numeroMovil`, `teléfono` y `contraseña` (con acento) se enmascaran; `claveAcceso` también; `producto.nombre` y `claveProducto` se conservan — `test/logger.test.ts` — hecho cuando: los casos nuevos fallan hoy y los de control pasan — cubre: CA13
  - nota: añadida por /review: R27, R29
  - nota: 14 casos fallaban antes de T076 (variantes, acentos, texto directo, anidado y `claveProducto`/`claveSat`/`claveParte`); `claveAcceso`/`claveApi`/`clavePrivada` y `automovil` ya pasaban y quedan como control.
- [x] T076 Ampliar el enmascarado: texto bajo una clave de cliente, apellidos y variantes, contexto de cliente heredado a los objetos anidados, normalización sin acentos y `clave` solo como clave exacta o de acceso — `src/shared/observability/redact.ts` — hecho cuando: T075 pasa, y comprobado rompiendo la herencia del contexto de cliente — cubre: CA13 — depende: T075
  - nota: añadida por /review: R27, R29
  - nota: T075 pasa dos veces; comprobado rompiendo la herencia del contexto de cliente (falla el caso anidado) y la normalización sin acentos (fallan `teléfono`, `contraseña` y `dirección`); restaurado sin diferencias.
- [x] T077 Probar el control de tiempo de `pnpm security` por comportamiento: `docker()` con un `spawn` falso pasa `timeout: STEP_TIMEOUT_MS` y, ante `ETIMEDOUT`, llama a `docker rm -f <nombre>`; y la copia temporal se borra aunque falle a medio copiar — `test-node/security-config.test.ts` — hecho cuando: las aserciones fallan hoy — cubre: CA7
  - nota: añadida por /review: R28, R30
  - nota: 3 casos fallaban antes de T078 (`docker` y `workingTreeCopy` no se exportaban); el caso "termina a tiempo" es el control: sin límite excedido no hay `rm -f`.
- [x] T078 Hacer `docker()` y la copia temporal comprobables: `spawn` inyectable, copia envuelta en `try` que borra la carpeta si falla, prefijo `refa-scan-` y comentarios que dicen "versionados y nuevos no ignorados" — `scripts/security.mjs` — hecho cuando: T077 pasa, comprobado quitando el `timeout` y el `rm -f`, y `pnpm security` sigue sin hallazgos — cubre: CA7 — depende: T077
  - nota: añadida por /review: R28, R30
  - nota: T077 pasa dos veces; comprobado quitando el `timeout`, el `rm -f` y el borrado de la copia (falla cada caso); restaurado sin diferencias. `pnpm security` en local: 121 s, sin hallazgos ni contenedores ni carpetas temporales.
- [x] T079 Corregir las notas de T055 (`vite build` aún crea `src/client/.wrangler/deploy/config.json`) y de T065 (la copia incluye archivos nuevos no ignorados) — `docs/specs/001-proyecto-base/tasks.md` — hecho cuando: las dos notas dicen lo que hace el código
  - nota: añadida por /review: R30, R32
  - nota: comprobado: tras `vite build` solo existe `src/client/.wrangler/deploy/config.json` (carpeta ignorada por git), sin `state`; notas de T055 y T065 corregidas.

## Integración y documentación
- [x] T090 Actualizar `docs/architecture.md` si cambió la estructura (módulos con rutas reales, acceso a datos por SQL directo, `wrangler.jsonc` y `run_worker_first`) y los comandos reales de `AGENTS.md` (ruta protegida: confirmar con el usuario), en una rama y un PR hacia `main` — `docs/architecture.md`, `AGENTS.md` — hecho cuando: ningún `TODO(init)` de comandos queda en `AGENTS.md` y el PR queda en verde y se fusiona (verifica el PR en verde de CA8) — depende: T048
  - nota: cambio a `AGENTS.md` confirmado por el usuario el 2026-12-08; ya no quedan `TODO(init)` de comandos. `architecture.md`: módulos con rutas reales y estado, SQL directo (ADR 0004), `wrangler.jsonc` y `run_worker_first`; `aidd.py drift` sin huecos. Entra por el PR #2 hacia `main`, que se fusiona con los tres checks en verde (CA8).
- [x] T091 Actualizar `docs/deployment.md` y `docs/observability.md` si cambiaron variables, entornos, pasos de deploy, logs, eventos de auditoría o métricas. Deployment: comandos, CI y Rollout del plan (`LOG_LEVEL=info`, `SITE_URL`). Observability: logs y correlación *en uso* en `src/shared/observability`. Security: herramientas `instalada`/`en-ci` vía Docker con reglas propias de semgrep, ruta protegida `wrangler.jsonc`, osv.dev y el registro de npm en "Servicios externos aprobados" — `docs/deployment.md`, `docs/observability.md`, `docs/security.md` — hecho cuando: los tres reflejan lo implementado — depende: T049
  - nota: A21 — `deployment.md`: CI, protección de `main`, comandos, `ENVIRONMENT`/`LOG_LEVEL`/`SITE_URL`, `run_worker_first` suma una invocación por estático al plan gratuito, webhooks → objetivo 3 y login → objetivo 2. `observability.md`: logs y correlación en uso (`src/shared/observability`, `src/server/observability`). `security.md`: herramientas `en-ci` vía Docker con reglas propias, `wrangler.jsonc` protegido, osv.dev y registro de npm aprobados. A32: en `feat/001-cierre`.
  - nota: /analyze A21 — anotar en `docs/deployment.md` que `run_worker_first` suma una invocación del Worker por archivo estático al consumo del plan gratuito; webhooks fuera → objetivo 3; eventos de login fuera → objetivo 2.
  - nota: /analyze A32 — tras T048, se hace en la rama y el PR de T090.
- [x] T092 Marcar spec como `implemented`
  - nota: desmarcada por /review ronda 1 (changes_requested, 2026-12-09).
  - nota: spec en `implemented` con CA1–CA14 marcados (todos con prueba en verde, tabla de Cobertura) y README actualizado; entra por PR hacia `main` (A32).
  - nota: /analyze A32 — tras T048, se hace en la rama y el PR de T090.

## Despliegue (lo ejecuta `/release`)
Sin despliegue configurado (`deploy.strategy: none`). `/release` registra la versión y el
CHANGELOG. No hay verificaciones que exijan staging, dispositivo físico ni tienda.
- [x] T095 Desplegar a staging y verificar criterios de aceptación
  - No aplica: sin entorno de staging; los criterios se verifican en local y en CI (T047, T048).
- [x] T096 Aprobación humana para producción
  - No aplica: `deploy.strategy: none`; v0.1.0 no se despliega (sin staging ni producción).
- [x] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
  - No aplica: `deploy.strategy: none`; v0.1.0 queda como tag sin despliegue.
- [x] T098 Marcar spec como `released`
  - nota: released v0.1.0 (2026-12-09).

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T018 | T001, T002, T042 |
| CA2 | T018 | T001, T042 |
| CA3 | T010, T054 | T030, T031, T032, T055 |
| CA4 | T011 | T006, T031 |
| CA5 | T021, T022, T063 | T001, T003, T004, T005, T006, T007, T041, T047 |
| CA6 | T021, T024, T060, T068 | T041, T053, T061, T069 |
| CA7 | T024, T064, T070, T077 | T045, T048, T065, T071, T078 |
| CA8 | T024 | T046, T047, T048, T053 |
| CA9 | T018 | T042 |
| CA10 | T023, T062 | T043, T044, T050 |
| CA11 | T012, T062, T072 | T030, T033, T035, T073 |
| CA12 | T013 | T030, T036 |
| CA13 | T014, T056, T058, T075 | T034, T035, T057, T059, T076 |
| CA14 | T015, T016, T025, T062, T066 | T037, T039, T051, T067, T074 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T001, T042 | T018 |
| TM2 | T001 | T018 |
| TM3 | T045, T048, T071 | T024, T070 |
| TM4 | T033 | T012 |
| TM5 | T036 | T013 |
| TM6 | T034, T041, T057, T059 | T014, T021, T056, T058 |
| TM7 | T037, T073 | T015, T072 |
| TM8 | T032 | T010 |
| TM9 | T041, T053 | T021, T024 |
| TM10 | T046 | T024 |
| TM11 | T043, T050 | T023 |
| TM12 | T045, T046 | T024 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| Raíz (config) | T001, T002, T003, T004, T006, T007, T055, T061, T069, T071 |
| `wrangler.jsonc` | T005, T050 |
| `src/server` | T008, T032, T033, T035, T036, T037, T039, T040, T059, T067, T073 |
| `src/shared/schemas` | T030 |
| `src/shared/observability` | T034, T057 |
| `src/client` | T043, T050 |
| `public/styles` | T038, T051 |
| `migrations/` | T031 |
| `scripts/` | T042, T045, T065 |
| Seguridad (config: `.gitleaks.toml`, `.semgrep/rules.yml`) | T045, T053 |
| `.github/workflows/ai-dd.yml` | T046 |
| `test/` (Workers) | T010–T017, T056, T058, T066, T072 |
| `test-node/` (Node) | T018–T025, T054, T060, T062, T063, T064, T068, T070 |
| GitHub (protección de `main`) | T047, T048 |
| Impacto en arquitectura (docs, `AGENTS.md`, `project.yaml`) | T044, T049, T074, T090, T091 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| Suite local < 2 min; CI < 10 min | T024 (`timeout-minutes`) · T047 (verificación manual de duración) |
| Costo cero | T046, T047 (Actions gratis en repo público; sin servicios de pago) |
| Ninguna herramienta envía código a servicios no aprobados | T024, T045 |
| Descubribilidad: nada indexable, noindex | T016, T039 |
| Página "en construcción" WCAG 2.2 AA | T016, T025, T039 (verificación manual Lighthouse), T051 |
