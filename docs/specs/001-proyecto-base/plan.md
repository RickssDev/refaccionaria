---
spec: 001-proyecto-base
status: approved   # draft | approved | blocked
constitution_version: 1.0.0
created: 2026-12-04
---

# Plan · 001 Proyecto base

## Enfoque técnico
Un solo Worker de Hono atiende **todas** las peticiones (`run_worker_first: true`): así cada
respuesta, incluidos los archivos estáticos, pasa por la misma cadena de middleware. La cadena es:
identificador de petición → logger con enmascarado → cabeceras de seguridad → noindex → rutas.
Lo que ninguna ruta atiende se busca en `ASSETS`, y si tampoco existe se responde 404 con el
formato común. Vite y `@cloudflare/vite-plugin` construyen el Worker y un esqueleto de SPA React
sin pantallas, para que build, lint y la auditoría de la plantilla se resuelvan una sola vez. Las
reglas comprobables de la constitución se vuelven reglas de lint (SQL, dinero, estilos, `console`)
y pruebas. La cadena de suministro se cierra con versiones exactas, `minimumReleaseAge`, scripts
de instalación aprobados y un script que compara `package.json` con el ADR 0004. Los escaneos de
seguridad corren en Docker, igual en local que en CI, y `main` queda protegida: solo recibe
cambios por PR con CI en verde.

## Constitution Check
Hecho contra la constitución 1.0.0, que sigue en `draft`.

| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec 001 `approved`; commits `feat(001): T0xx …` con `Cubre:` (estrategia de arranque en Decisiones) | test: el job `validate` corre `python .ai/bin/aidd.py drift` (T024 lo exige en el workflow) |
| P2 Test primero | ❌ aceptado: en el arranque no existe Vitest hasta instalar, así que la configuración de T001, T002 y T005 (antigüedad mínima, `engines`, `.node-version`, `strictDepBuilds`, `allowBuilds`) precede a su prueba (T018). Cada prueba posterior se comprueba fallando con el valor revertido; telemetría y mapas de código se fijan después de su prueba (T023). El resto de las tareas sigue prueba primero — aprobado por el usuario el 2026-12-04 | manual: orden de tareas en `/implement` y prueba de reversión anotada en T018 y T023; `/review` |
| P3 Dependencias verificadas | ✅ | Tabla del ADR 0004 (incluye `@types/node` y `yaml`); versiones exactas; `minimumReleaseAge: 10080`; `strictDepBuilds: true` con `allowBuilds` solo `esbuild` y `workerd`; imágenes de Docker por digest y acciones por SHA registrados en el ADR | test: `test-node/deps.test.ts` (check-deps, config de pnpm), `test-node/security-config.test.ts` (digests y SHA = ADR) · lint: `node scripts/check-deps.mjs` en `pnpm lint` |
| P4 Secretos fuera del repo | ✅ | `.dev.vars` ignorado; `.dev.vars.example` sin valores; gitleaks local y en CI; `main` protegida | test: `test-node/security-config.test.ts` (fixture con clave ficticia → gitleaks falla) · manual: CI rojo con la fixture |
| P5 Arquitectura con ADR | ✅ | ADR 0004 (dependencias, acceso a datos, herramientas). Sin servicios externos nuevos | manual: `/analyze` y `/review` comparan con `docs/architecture.md` |
| P6 Producción con aprobación | ➖ | Esta spec no despliega (`deploy.strategy: none`) | — |
| P7 Rollback documentado | ✅ | Sección Rollout: sin despliegue; se fija qué hará falta al configurarlo | manual: sección Rollout en `/analyze` |
| P8 Migraciones versionadas | ✅ | `migrations/0001_app_meta.sql`; prueba sobre base vacía y sobre la anterior | test: `test/migrations.test.ts` |
| P9 Autorización en el servidor | ✅ | No hay roles todavía; las rutas públicas se declaran en `PUBLIC_ROUTES` y una prueba exige que toda ruta registrada esté ahí. La spec de inicio de sesión cambia esa regla por "pública o con middleware de rol" | test: `test/routes-registry.test.ts` |
| P10 Entrada validada, SQL parametrizado | ✅ | `X-Request-Id` validado con zod; lint que prohíbe plantillas o concatenación en `prepare`/`exec` | lint: `no-restricted-syntax` (P10) · test: `test/request-id.test.ts`, `test-node/lint-rules.test.ts` |
| P11 Dinero en centavos | ✅ | Aún no hay importes; el lint ya prohíbe `toFixed`, `parseFloat` y `Number.parseFloat` en `src/` (el módulo de redondeo llega con la primera spec de dinero) | lint: `no-restricted-syntax`/`no-restricted-properties` (P11) · test: `test-node/lint-rules.test.ts` |
| P12 Existencias por movimientos | ➖ | No hay inventario; la regla de lint contra `UPDATE … SET stock` llega con la spec de inventario | — |
| P13 Auditoría | ➖ | No hay operaciones de dinero ni de inventario (spec → Auditoría: No aplica) | — |
| P14 Logs sin datos sensibles | ✅ | Logger JSON con `request_id`; enmascarado recursivo por lista de claves (incluye tarjeta y partes de dirección); nivel por entorno con `info` por defecto si falta o no es válido; `no-console` fuera del logger | test: `test/logger.test.ts`, `test/request-id.test.ts` · lint: `no-console` |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Plan gratuito de Workers; GitHub Actions gratis en repo público; Docker local | manual: ninguna integración de pago en ADR 0004 |
| P18 Vulnerabilidades y amenazas | ✅ | Línea base SCA limpia con override de `ws`; modelo de amenazas abajo; gitleaks, semgrep y osv-scanner instalados (Docker) y en CI | test: `test-node/security-config.test.ts` · manual: `pnpm security` y CI en verde |
| P19 Contrato cliente-servidor | ✅ | `src/shared/schemas/{error,health,request-id}.ts`; el servidor y las pruebas los importan, nadie los redefine | test: las pruebas parsean las respuestas con esos esquemas · lint: `tsc -b` |
| P20 Accesibilidad | ✅ | Página "en construcción" con `lang="es-MX"`, `<title>`, un `h1` y colores de tokens con contraste ≥ 4.5:1. Sin axe en esta spec: la única pantalla es HTML estático del servidor, sin componentes ni DOM en las pruebas de Workers, y axe exigiría un entorno DOM y dependencias nuevas. Una prueba propia cubre los puntos comprobables (idioma, título, encabezado, contraste) y Lighthouse los demás. axe entra con la primera spec de componentes React | test: `test/construccion-page.test.ts`, `test-node/contrast.test.ts` · manual: Lighthouse Accesibilidad = 100 en Chrome sobre `pnpm dev` |
| P21 Solo el sistema de diseño | ✅ | `public/styles/tokens.css` generado a mano desde `system.md`; stylelint prohíbe literales; ESLint prohíbe `style=` en JSX | lint: stylelint `declaration-strict-value`, `no-restricted-syntax` (JSX style) · test: `test-node/tokens.test.ts` (tokens.css = tablas de `system.md`) |
| P22 SEO técnico | ✅ | `INDEXABLE_ROUTES = ['/']`. La raíz es indexable solo con `ENVIRONMENT=production` y `SITE_URL` configurada (título y descripción propios; canónica absoluta desde `SITE_URL`). En cualquier otro caso, y en toda otra ruta, `X-Robots-Tag: noindex` y, en la raíz, `<meta name="robots" content="noindex">` | test: `test/robots.test.ts`, `test/construccion-page.test.ts` |

Conteo: 14 ✅ · 7 ➖ · 1 ❌ aceptado (P2, excepción de arranque).

## Cambios por módulo
Todo es nuevo: el repositorio aún no tiene código.

| Módulo | Cambio | Riesgo |
|---|---|---|
| Raíz (config) | `package.json` (scripts, `engines`, `packageManager`, versiones exactas), `pnpm-workspace.yaml` (`minimumReleaseAge`, `engineStrict`, `allowBuilds`, `overrides.ws`), `.node-version`, `tsconfig.json` + `tsconfig.{worker,app,node}.json`, `vite.config.ts`, `vitest.config.ts` (Workers), `vitest.node.config.ts` (Node), `eslint.config.js`, `.stylelintrc.json`, `.dev.vars.example`, `.gitignore` (añadir `worker-configuration.d.ts`). `pnpm-workspace.yaml` declara además `strictDepBuilds: true` | Medio: config del pool de Workers frente a Vitest 5 (comprobado en la prueba de concepto) |
| `wrangler.jsonc` (nuevo, ruta protegida) | Worker, `compatibility_date` fijo, `assets` con `binding: ASSETS`, `run_worker_first: true`, `not_found_handling: none`, D1 `DB` local, `vars` `ENVIRONMENT=local`, `LOG_LEVEL=debug` y `SITE_URL=""`, `send_metrics: false`, `upload_source_maps: false`, `observability.logs.enabled: true` | Medio: ruta protegida, se edita en una tarea visible |
| `src/server` | `index.ts` (export), `app.ts` (crea la app y la cadena), `env.ts` (tipos de Bindings y Variables), `middleware/request-id.ts`, `middleware/request-log.ts`, `middleware/security-headers.ts` (`secureHeaders` de Hono), `middleware/robots.ts`, `errors.ts` (`onError`, `notFound`, `errorResponse`), `observability/logger.ts`, `routes/health.ts`, `routes/public-routes.ts`, `pages/construccion.ts` (HTML de la raíz), `assets.ts` (paso a `ASSETS` con 404 común) | Medio: el orden de la cadena define qué cabeceras lleva cada respuesta |
| `src/shared/schemas` | `error.ts` (`ErrorResponse`, códigos), `health.ts` (`HealthResponse`), `request-id.ts` (`RequestId = z.uuid()`) | Bajo |
| `src/shared/observability` | `redact.ts` (lista de claves y enmascarado recursivo, sin E/S) | Medio: una clave faltante filtra datos personales en el futuro |
| `src/client` | `index.html` (`lang="es-MX"`, título propio, `noindex`, sin `vite.svg`), `main.tsx` (monta un aviso "Panel en construcción") | Bajo |
| `public/styles` | `tokens.css` (tokens de `system.md`), `construccion.css` (estilos de la raíz solo con `var(--…)`) | Bajo |
| `migrations/` | `0001_app_meta.sql`: `CREATE TABLE app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`; la salud la usa para comprobar que la base está migrada | Bajo |
| `scripts/` | `check-deps.mjs` (compara `package.json` y `allowBuilds` con las tablas del ADR 0004: versión exacta y fila completa), `security.mjs` (corre gitleaks, semgrep y osv-scanner en Docker con imágenes por digest; excluye `test-node/fixtures/` de semgrep; falla con mensaje claro si Docker no responde) | Medio: el parseo del ADR depende del formato de la tabla |
| Seguridad (config, nuevo) | `.gitleaks.toml` (reglas por defecto + regla de ruta que falla con `.dev.vars` o `.env*` versionados salvo `.env.example`/`.dev.vars.example`; allowlist solo para `test-node/fixtures/secrets/`), `.semgrep/rules.yml` (reglas propias: SQL interpolado o armado en variable que llega a `prepare`/`exec`, `dangerouslySetInnerHTML`, `innerHTML`, `eval`/`new Function`, `child_process` con texto interpolado) | Medio: reglas propias con menos cobertura que las del registro |
| `.github/workflows/ai-dd.yml` (nuevo, ruta protegida) | Jobs `validate` (`aidd.py validate` y `aidd.py drift`), `quality` (install `--frozen-lockfile`, lint, typecheck, test, build) y `security` (gitleaks con historial completo, semgrep, `pnpm audit` y osv-scanner). `permissions: contents: read`, acciones fijadas por SHA, `timeout-minutes: 10`, `pull_request` y `push` a `main` | Medio: ruta protegida y cadena de suministro de CI |
| `test/` (Workers) | Pruebas de integración con `SELF.fetch` y `env.DB` | — |
| `test-node/` (Node) | Pruebas de config, lint, build, dependencias, tokens y contraste; `fixtures/` excluidas de lint, tsc y la suite principal | — |
| GitHub (fuera del repo) | Protección de `main`: PR obligatorio, checks `validate`, `quality` y `security` requeridos, sin force-push ni borrado. Se configura con `gh api`, con confirmación del usuario | Medio: si se configura antes del primer push, bloquea el commit inicial |

## Contratos y datos

### Endpoints
| Método y ruta | Respuesta | Errores |
|---|---|---|
| `GET /api/health` | `200 { "status": "ok", "db": "ok" }` (`HealthResponse`) | `503 { "error": { "code": "service_unavailable", "message": "Servicio no disponible" }, "request_id": "<uuid>" }` |
| `GET /` | `200 text/html`: aviso "Sitio en construcción"; noindex o canónica según la regla de noindex | — |
| cualquier otra | archivo de `ASSETS` si existe | `404 { "error": { "code": "not_found", "message": "No encontrado" }, "request_id": "…" }` |
| error no controlado | — | `500 { "error": { "code": "internal_error", "message": "Ocurrió un error inesperado" }, "request_id": "…" }` |

- `ErrorResponse = { error: { code: string, message: string }, request_id: string }`. El catálogo
  inicial de códigos es `not_found`, `internal_error` y `service_unavailable`. Mensajes genéricos
  en español; nunca el `message` original del error.
- **Cabeceras de toda respuesta:** `X-Request-Id`; `Content-Security-Policy: default-src 'self';
  script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self';
  object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  `X-Frame-Options: DENY`; `X-Content-Type-Options: nosniff`;
  `Referrer-Policy: strict-origin-when-cross-origin`; `Strict-Transport-Security` solo con
  `ENVIRONMENT=production`; `X-Robots-Tag: noindex` según la regla de noindex.
- **`X-Request-Id`:** se acepta si `RequestId.safeParse` (UUID, 36 caracteres) lo aprueba; si no,
  `crypto.randomUUID()`. Se guarda en `c.var.requestId` y en el logger de la petición.
- **Noindex:** una respuesta es indexable solo si `ENVIRONMENT === 'production'`, `SITE_URL` es una
  URL absoluta válida y la ruta está en `INDEXABLE_ROUTES` (`['/']`). En cualquier otro caso lleva
  `X-Robots-Tag: noindex`, y la raíz además `<meta name="robots" content="noindex">`. Cuando es
  indexable, la raíz lleva `<link rel="canonical" href="{SITE_URL}/">` (sin barra doble) y no lleva
  la meta noindex.

### Datos
- `migrations/0001_app_meta.sql`: tabla `app_meta(key TEXT PRIMARY KEY, value TEXT NOT NULL)`.
  Sirve para que la salud compruebe que la base está migrada (`SELECT COUNT(*) FROM app_meta`) y,
  más adelante, para metadatos de la aplicación. No guarda datos personales.
- Migraciones: `wrangler d1 migrations apply DB --local` en `predev`; en las pruebas,
  `readD1Migrations` + `applyD1Migrations` en el setup. Nunca se edita una migración aplicada (P8).

### Logs (contrato del logger)
`{ "timestamp", "level", "request_id", "actor_id"?, "message", "context"? }` en una línea JSON.
Niveles `debug < info < warn < error`, filtrados por `LOG_LEVEL`; si falta o no es válido, `info`. `context` pasa siempre por
`redact()`. Sin coincidencia exacta de nombre: se compara la clave normalizada (minúsculas, sin
`_`, `-` ni espacios) que **contenga** alguno de estos términos: `password`, `contrasena`, `token`,
`secret`, `cookie`, `authorization`, `signature`, `apikey`, `email`, `correo`, `phone`,
`telefono`, `address`, `direccion`, `calle`, `colonia`, `street`, `zip`, `postal`, `cp` (clave
exacta), `card`, `tarjeta`, `cvv`, `cvc`, `pan` (clave exacta), `salary`, `salario`, `body`,
`customername`, `fullname`, `firstname`, `lastname`, `nombrecliente`. El valor se reemplaza por `"[redacted]"`. El recorrido
es recursivo en objetos y arreglos, con límite de profundidad 8 y protección contra ciclos.
Además, todo texto con forma de correo se enmascara aunque su clave no esté en la lista. `name`
a secas no se enmascara (nombres de productos).

### Contrato compartido
`src/shared/schemas` es la fuente de verdad (P19). El servidor construye las respuestas con esos
tipos, y las pruebas las validan con `Schema.parse`. No hay generación de código.

### Pantallas
Sin pantallas diseñadas (spec → sin interfaz). La raíz es un aviso de texto: `h1` "Sitio en
construcción" y un párrafo, con colores `--color-text` sobre `--color-bg` (15.0:1). El SPA monta
"Panel en construcción" y no tiene ruta pública en esta spec (se sirve solo como archivo
estático).

## Estrategia de pruebas
- **Workers** (`vitest.config.ts`, `@cloudflare/vitest-plugin`, D1 en memoria con las
  migraciones aplicadas en el setup): integración por `SELF.fetch` para el comportamiento con la
  configuración local. Los casos que necesitan otra configuración (`ENVIRONMENT=production`,
  `SITE_URL`, `LOG_LEVEL`) o una ruta que lanza usan `createApp(opciones)` y
  `app.request(url, init, envSimulado)`. La ruta que lanza solo existe en esa instancia de prueba,
  nunca en la app real (T017 lo comprueba). Los estáticos usan un binding `ASSETS` simulado.
  - `health`: 200 con base migrada; 503 con base sin migrar (se borra `app_meta` en la prueba);
    el cuerpo no contiene versiones ni configuración.
  - `request-id`: conserva un UUID válido; reemplaza texto arbitrario, uno de 200 caracteres y
    uno con `\r\n`; mismo id en la cabecera y en los logs (con `console.log` espiado).
  - `errors`: una ruta de prueba que lanza un error con mensaje y "stack" sensibles → 500 sin
    esos textos; ruta inexistente → 404; ambos validan con `ErrorResponse`.
  - `logger`: cada clave de la lista, anidada y dentro de arreglos, queda `[redacted]`; un correo
    en texto libre se enmascara; los ciclos no rompen; el nivel filtra.
  - `security-headers` (también sobre un estático de `ASSETS` simulado), `robots` (local; producción
    sin `SITE_URL`; producción con `SITE_URL` → raíz indexable con canónica, `/api/health` noindex),
    `construccion-page`, `routes-registry`, `migrations` (base
    vacía y base en la migración N-1 → mismo `sqlite_master`; con una sola migración, N-1 es la
    base vacía, y la prueba queda lista para las siguientes).
- **Node** (`vitest.node.config.ts`): config y herramientas.
  - `deps`: `check-deps` aprueba el repo, falla con una dependencia de más, con un rango `^`, con
    una versión distinta de la del ADR, con una fila incompleta y con un `allowBuilds` no listado;
    `pnpm-workspace.yaml` (leído con `yaml`) tiene `minimumReleaseAge ≥ 10080`, `engineStrict` y
    `strictDepBuilds: true`; `engines.node` es `>=24 <25`.
  - `lint-rules`: ESLint, stylelint y `tsc` sobre `test-node/fixtures/` (SQL interpolado y
    concatenado, `toFixed`, `parseFloat`, `console.log`, `style=` en JSX, color y espaciado
    literales, tipo incompatible) → error con archivo y línea; un archivo correcto pasa.
  - `failing-suite`: `vitest run` sobre una fixture con una prueba que falla → código ≠ 0.
  - `build-audit`: `vite build` a una carpeta temporal → sin `.map`, sin `vite.svg`, sin
    "Vite + React", `index.html` con `lang="es-MX"` y `noindex`; `wrangler.jsonc` con
    `send_metrics: false` y `upload_source_maps: false`.
  - `security-config`: el workflow fija acciones por SHA de 40 caracteres, `permissions:
    contents: read`, sin `pull_request_target`, `timeout-minutes ≤ 10`; las imágenes de
    `security.mjs` coinciden en versión y digest con el ADR 0004; el job `validate` corre `drift`;
    semgrep solo con `--config .semgrep/`, `--metrics=off`, sin `--config p/` ni `--config auto`, y
    excluye las fixtures. Con Docker: gitleaks con una configuración sin allowlist falla sobre la
    fixture de clave ficticia y sobre un `.dev.vars` de prueba; semgrep con las reglas propias
    falla sobre `bad-sql.ts`. Sin Docker se marca `skip` con motivo, salvo con `CI=true`, donde falla.
  - `tokens`: cada token de las tablas de `system.md` existe en `tokens.css` con el mismo valor.
  - `contrast`: los pares texto/fondo usados en `construccion.css` cumplen ≥ 4.5:1, calculado
    desde `tokens.css`.
- Los tests nuevos asíncronos se ejecutan dos veces en `/implement` (contrato → tests inestables).
- CA2 y CA1 (versión de Node): además de las pruebas de config, verificación manual de un
  `pnpm add -E <paquete reciente>` rechazado y de `pnpm install` con Node 22 (nvm) rechazado.

## Modelo de amenazas
Puntos de entrada: la instalación (registro npm), el repositorio público y su CI, y las
peticiones HTTP al Worker. Límites de confianza: registro → máquina/CI, colaborador → repositorio,
navegador → Worker, Worker → logs.

| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Tampering: versión maliciosa recién publicada de una dependencia directa o transitiva | A03:2025 | instalación | `minimumReleaseAge: 10080`; versiones exactas; tabla del ADR obligatoria (`check-deps`) | `test-node/deps.test.ts` · manual: `pnpm add` de un paquete reciente rechazado |
| TM2 | Elevation: script de instalación arbitrario | A03:2025 | instalación | `allowBuilds` solo `esbuild` y `workerd`; los demás hacen fallar la instalación | `test-node/deps.test.ts` |
| TM3 | Information disclosure: secreto subido al repo público | A02:2025 | repo / CI | gitleaks local y en CI con historial; regla de ruta contra `.dev.vars`/`.env*` versionados; `main` protegida con checks requeridos; `.dev.vars` ignorado | `test-node/security-config.test.ts` (fixture) · manual: PR con la fixture queda en rojo y sin poder fusionarse |
| TM4 | Tampering / Repudiation: `X-Request-Id` manipulado para falsear o ensuciar logs | A09:2025 | middleware request-id | Solo UUID válido; si no, uno nuevo | `test/request-id.test.ts` |
| TM5 | Information disclosure: trazas, rutas o consultas en errores | A10:2025 | `errors.ts` | `onError` y `notFound` con mensaje genérico; el detalle va solo al log | `test/errors.test.ts` |
| TM6 | Information disclosure: datos personales o tokens en logs | A09:2025 | logger / redact | Enmascarado recursivo; `no-console` fuera del logger; ruta sin query string en el log de petición | `test/logger.test.ts` · `test-node/lint-rules.test.ts` |
| TM7 | Tampering: clickjacking, inyección de contenido, detección de tipo | A02:2025 | security-headers | CSP restrictiva, `frame-ancestors 'none'`, `X-Frame-Options`, `nosniff` en toda respuesta | `test/security-headers.test.ts` |
| TM8 | Information disclosure: la salud revela versiones o configuración | A02:2025 | `routes/health.ts` | Respuesta fija `{status, db}` o error genérico | `test/health.test.ts` |
| TM9 | Injection: SQL armado con texto en código futuro | A05:2025 | lint | `no-restricted-syntax` en `prepare`/`exec` | `test-node/lint-rules.test.ts` |
| TM10 | Tampering: acción de CI comprometida o PR de un fork que obtiene permisos | A03:2025 / A08:2025 | workflow | Acciones por SHA; `permissions: contents: read`; sin `pull_request_target`; CI sin secretos | `test-node/security-config.test.ts` |
| TM11 | Information disclosure: telemetría o mapas de código no deseados | A02:2025 | wrangler / build | `send_metrics: false`, `upload_source_maps: false`, build sin `.map` | `test-node/build-audit.test.ts` |
| TM12 | Tampering: imagen de Docker de una herramienta sustituida en el registro | A03:2025 | `scripts/security.mjs` / workflow | Imágenes por digest `sha256` registrado en el ADR 0004, no solo por etiqueta | `test-node/security-config.test.ts` |

Casos de abuso de la spec → amenazas: CA2 → TM1 · CA7 → TM3 · CA11 → TM4 · CA12 → TM5 ·
CA13 → TM6. CA14 (no marcado abuso) → TM7.

Riesgo aceptado: no hay límite de peticiones en `/api/health`, porque la consulta es trivial. El
límite por IP llega con la spec de inicio de sesión (spec → Fuera de alcance).

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: instalación limpia, solo scripts aprobados, runtime incorrecto se detiene | `package.json`, `pnpm-workspace.yaml`, `.node-version` | `test-node/deps.test.ts` · verificación manual: `pnpm install` con Node 22 (nvm) rechazado, y `pnpm install` desde clon limpio sin errores |
| CA2 (abuso): paquete de < 7 días rechazado | `pnpm-workspace.yaml` | `test-node/deps.test.ts` (config) · verificación manual: `pnpm add -E <paquete publicado hoy>` rechazado con el motivo |
| CA3: `pnpm dev` migra la base y la salud responde ok / 503, sin revelar nada | `package.json` (`predev`), `migrations/0001_app_meta.sql`, `routes/health.ts` | `test/health.test.ts` · verificación manual: `pnpm dev` + `GET /api/health` |
| CA4: migraciones sobre base vacía y anterior → mismo esquema | `migrations/`, `vitest.config.ts` | `test/migrations.test.ts` |
| CA5: comandos verdes; error a propósito → fallo | scripts de `package.json`, configs | `test-node/lint-rules.test.ts`, `test-node/failing-suite.test.ts`, `test-node/build-audit.test.ts` · CI `quality` |
| CA6: lint de SQL, dinero y estilos literales con archivo y línea | `eslint.config.js`, `.stylelintrc.json` | `test-node/lint-rules.test.ts` |
| CA7 (abuso): secreto → escaneo falla y no se integra | `scripts/security.mjs`, workflow, protección de `main` | `test-node/security-config.test.ts` · verificación manual: PR de prueba con la fixture en rojo y bloqueado |
| CA8: CI con todas las etapas; rojo ante fallo; primer envío verde | `.github/workflows/ai-dd.yml` | `test-node/security-config.test.ts` (estructura) · verificación manual: primer push y PR en verde en GitHub |
| CA9: dependencias en el ADR; comprobación automática | `scripts/check-deps.mjs`, ADR 0004 | `test-node/deps.test.ts` |
| CA10: auditoría de la plantilla; build limpio; cada "corregir" con prueba | `docs/architecture.md` (tabla), `wrangler.jsonc`, `vite.config.ts`, `src/client/index.html` | `test-node/build-audit.test.ts` |
| CA11 (abuso): request id en respuesta y logs; inválido se reemplaza | `middleware/request-id.ts`, `observability/logger.ts` | `test/request-id.test.ts` |
| CA12 (abuso): 500/404 con formato común y sin detalles internos | `errors.ts`, `assets.ts`, `schemas/error.ts` | `test/errors.test.ts` |
| CA13 (abuso): logs enmascarados y estructurados | `shared/observability/redact.ts`, `observability/logger.ts` | `test/logger.test.ts` |
| CA14: noindex (raíz indexable solo en producción con `SITE_URL`), cabeceras de seguridad y aviso en la raíz | `middleware/robots.ts`, `middleware/security-headers.ts`, `pages/construccion.ts` | `test/robots.test.ts`, `test/security-headers.test.ts`, `test/construccion-page.test.ts` |
| TM1: versión maliciosa reciente | `pnpm-workspace.yaml`, `check-deps` | `test-node/deps.test.ts` |
| TM2: script de instalación arbitrario | `allowBuilds` | `test-node/deps.test.ts` |
| TM3: secreto en el repo público | `scripts/security.mjs`, workflow, protección de `main` | `test-node/security-config.test.ts` |
| TM4: request id manipulado | `middleware/request-id.ts` | `test/request-id.test.ts` |
| TM5: detalles internos en errores | `errors.ts` | `test/errors.test.ts` |
| TM6: datos personales en logs | `redact.ts`, `logger.ts`, `no-console` | `test/logger.test.ts`, `test-node/lint-rules.test.ts` |
| TM7: clickjacking e inyección de contenido | `middleware/security-headers.ts` | `test/security-headers.test.ts` |
| TM8: la salud revela configuración | `routes/health.ts` | `test/health.test.ts` |
| TM9: SQL armado con texto | `eslint.config.js` | `test-node/lint-rules.test.ts` |
| TM10: CI comprometido | `.github/workflows/ai-dd.yml` | `test-node/security-config.test.ts` |
| TM11: telemetría y mapas de código | `wrangler.jsonc`, `vite.config.ts` | `test-node/build-audit.test.ts` |
| TM12: imagen de Docker sustituida | `scripts/security.mjs`, workflow, ADR 0004 | `test-node/security-config.test.ts` |
| RNF: suite local < 2 min; CI < 10 min | configs de Vitest; workflow | `test-node/security-config.test.ts` (`timeout-minutes ≤ 10`) · verificación manual: duración de `pnpm test` en la salida |
| RNF: costo cero | ADR 0004, workflow | verificación manual: sin servicios de pago; repo público con Actions gratis |
| RNF: ninguna herramienta envía código a servicios no aprobados | `scripts/security.mjs`, workflow | `test-node/security-config.test.ts` (`--metrics=off`, sin `--config auto`) |
| RNF: descubribilidad (nada indexable; noindex) | `middleware/robots.ts`, `pages/construccion.ts` | `test/robots.test.ts` |
| RNF: página "en construcción" WCAG 2.2 AA | `pages/construccion.ts`, `public/styles/` | `test/construccion-page.test.ts`, `test-node/contrast.test.ts` · verificación manual: Lighthouse Accesibilidad = 100 a 390 y 1440 px |

## Observabilidad
La spec no toca datos sensibles, autenticación ni permisos, pero **crea** la capacidad de logs y
correlación que `docs/observability.md` marca como *propuesta*. Al terminar quedan *en uso*.
- Logs nuevos:
  - `request.completed` → `info` → `method`, `path` (sin query string), `status`, `duration_ms`, `request_id`.
  - `request.failed` → `error` → `error_name`, `stack`, `request_id` (sin el cuerpo ni las cabeceras).
  - `health.db_unavailable` → `warn` → `request_id`.
- Eventos de auditoría: ninguno (spec → Auditoría: No aplica).
- Métricas y alertas: ninguna nueva. El panel de Cloudflare queda para cuando haya despliegue.
- Cómo se verifica tras el deploy: sin despliegue. Al configurarlo, `GET /api/health` y buscar
  su `X-Request-Id` en Workers Logs.

## Descubribilidad
| Ruta | Indexable | Título | Descripción | Canónica | Sitemap | Datos estructurados | Test |
|---|---|---|---|---|---|---|---|
| `/` | sí, solo en producción con `SITE_URL` configurada; si no, noindex (decisión del usuario, 2026-12-04) | "Refaccionaria · Sitio en construcción" | "Refaccionaria de motos y cuatrimotos. Sitio en construcción." | `{SITE_URL}/` | no (el sitemap llega con el catálogo) | — (el `AutoRepair` llega con la portada) | `test/robots.test.ts`, `test/construccion-page.test.ts` |
| `/api/*` | no | — | — | — | no | — | `test/robots.test.ts` |

- Renderizado de las rutas nuevas: igual que `seo.rendering` (HTML del Worker).
- Imagen para compartir: no aplica (nada se comparte ni se indexa).
- Brechas `SE` que atiende: ninguna.

## Rollout
- Feature flag: no aplica.
- Orden de despliegue: sin despliegue configurado (`deploy.strategy: none`). Al configurarlo:
  crear las bases D1 de staging y producción y poner su `database_id` en `wrangler.jsonc`
  (entornos), `wrangler d1 migrations apply DB --env <entorno> --remote` antes de
  `wrangler deploy --env <entorno>`; `vars`: `ENVIRONMENT=staging|production`, `LOG_LEVEL=info` y, en producción, `SITE_URL` con el dominio definitivo (sin él, la raíz sigue con noindex).
- Compatibilidad: no hay versión anterior.
- Rollback: al configurarse, `wrangler rollback`. La migración `0001` solo crea una tabla, así que
  no hace falta revertirla.
- Métricas a vigilar tras el deploy: tasa de 5xx y respuestas de `/api/health`.
- **Orden en GitHub (local → repo):** (1) proyecto base en verde en local, con la rama local
  renombrada a `main`; (2) commits del arranque en `main` y primer push, con confirmación del usuario; (3) CI en verde sobre ese push; (4) protección
  de `main` con `gh api`, con confirmación; (5) desde ahí, todo por rama y PR.

## Decisiones (→ ADR si son arquitectónicas)
- Spec de 14 criterios en una sola: se mantiene (decisión del usuario, 2026-12-04; spec → Decisiones).
- Dependencias y versiones → **ADR 0004**. Verificadas el 2026-12-04; la tabla del ADR es la
  fuente que lee `check-deps`. TypeScript 6.0.3 por `typescript-eslint`;
  `@cloudflare/vitest-plugin` porque `@cloudflare/vitest-pool-workers` está obsoleto (comprobado
  con una prueba de concepto el 2026-12-04).
- Acceso a D1: SQL directo con consultas preparadas y zod, sin ORM → ADR 0004 (decisión del usuario, 2026-12-04).
- Herramientas de seguridad en Docker, en local y en CI → ADR 0004 (decisión del usuario, 2026-12-04).
- Vulnerabilidad previa `ws` (alta, GHSA-37g9-w4hg-h9qr): override a 8.23.0 → ADR 0004 (decisión
  del usuario, 2026-12-04). Comprobado con una prueba de concepto el 2026-12-04.
- `main` protegida: PR obligatorio y checks requeridos (decisión del usuario, 2026-12-04).
- Servicios externos aprobados para las herramientas: osv.dev y el registro de npm, que reciben
  solo nombres y versiones de paquetes, ya públicos en el repo (decisión del usuario, 2026-12-04;
  /analyze A02). semgrep no contacta semgrep.dev: corre con reglas **propias** versionadas en
  `.semgrep/rules.yml`. Las reglas del registro tienen una licencia que restringe redistribuirlas, y
  el repo es público.
- Dependencias añadidas al ADR 0004: `@types/node` 24.19.4 y `yaml` 2.9.1, verificadas el 2026-12-04
  (decisión del usuario, 2026-12-04; /analyze A04). Digests de imágenes y SHA de acciones
  registrados en el ADR (/analyze A03).
- `strictDepBuilds: true` explícito: un paquete con scripts de instalación que no esté en
  `allowBuilds` hace fallar la instalación. Es el comportamiento observado en la prueba de
  concepto (`ERR_PNPM_IGNORED_BUILDS`), declarado para no depender del valor por defecto (/analyze A16).
- Excepción a P2 en el arranque (T001, T002, T005), aprobada por el usuario el 2026-12-04 (/analyze A01).
- **Estrategia de commits del arranque** (/analyze A07): la rama local se renombra a `main`. Como
  no se hace commit sin `pnpm test` y `pnpm lint` en verde, se hace un commit por cada grupo que
  deja la suite en verde: la preparación (T001–T008), y luego cada prueba junto con su
  implementación (p. ej. T010 + T030–T032). Mensaje `feat(001): T0xx, T0yy …` con `Cubre:` y la ruta
  de `tasks.md`. El primer push es en T047.
- Librería de *queries* del SPA: diferida a la primera spec con pantallas de SPA (paneles), con su
  ADR. Esta spec no tiene llamadas del SPA a la API (/analyze A20).
- Raíz indexable en producción solo con `SITE_URL` (decisión del usuario, 2026-12-04; /analyze A22).
- React/Vite incluidos desde la 001 (implícita: ADR 0002). El SPA es un esqueleto sin rutas.
- `run_worker_first: true` en lugar de servir los estáticos directo: cabeceras y request id en
  toda respuesta (CA11, CA14), a costa de una invocación del Worker por archivo. Opciones:
  `_headers` de assets (no da request id ni logs) o una lista de rutas (los estáticos quedarían
  sin cabeceras).
- `wrangler.jsonc` en lugar de `wrangler.toml` (formato recomendado por Cloudflare). La ruta
  protegida se actualiza en `docs/security.md` y en `.ai/project.yaml`.
- Dos configs de Vitest (Workers y Node) encadenadas en `pnpm test`, en lugar de `projects`, para
  no mezclar el plugin de Workers con las pruebas de herramientas.
- `pnpm-workspace.yaml` usa `allowBuilds` (pnpm 12), no `onlyBuiltDependencies` (comprobado con
  una prueba de concepto el 2026-12-04).
- Tokens en `public/styles/tokens.css`: un solo archivo que sirven el Worker (raíz) y el SPA.
- Lista de enmascarado en `src/shared/observability/redact.ts`. Resuelve la inconsistencia de
  `docs/observability.md` (`packages/shared`) con ADR 0003 y la arquitectura (`src/shared`).
- Salud contra `app_meta` (migración 0001) y no `SELECT 1`, para que detecte una base sin migrar (CA3).
- Comandos reales que se fijan en `AGENTS.md`: `pnpm install`, `pnpm dev`, `pnpm test`,
  `pnpm lint` (ESLint + stylelint + check-deps), `pnpm typecheck` (`wrangler types && tsc -b`),
  `pnpm build` y `pnpm security`.

## Impacto en arquitectura
Se actualiza en T090:
- `docs/architecture.md`: tabla "Módulos" con las rutas reales; "Datos" con el acceso por SQL
  directo; `wrangler.jsonc` y `run_worker_first`. La tabla "Auditoría de la plantilla" (CA10) la
  llena T044.
- `AGENTS.md`: comandos reales (ruta protegida fuera de `/init`: tarea visible y con confirmación).
- `docs/security.md`: herramientas a `instalada` / `en-ci` (vía Docker, reglas de semgrep propias);
  ruta protegida `wrangler.jsonc`; osv.dev y el registro de npm en "Servicios externos aprobados".
- `docs/observability.md`: logs y correlación a *en uso*; ruta `src/shared/observability`.
- `docs/deployment.md`: comandos y CI reales.
- `.ai/project.yaml`: `security.tools.*.status`, `security.agent.protected_paths`, `verification` con los comandos.

## Riesgos y mitigaciones
- **CSP frente a `vite dev`:** el HMR de Vite inyecta scripts en línea y la CSP estricta podría
  romper el SPA en desarrollo. Si pasa, se relaja solo con `ENVIRONMENT=local`, y una prueba
  asegura que staging y producción mantienen la CSP estricta.
- **`ASSETS` en las pruebas de Workers:** puede no haber estáticos construidos. Las pruebas de
  404 usan rutas que no existen y se aísla `assets.ts` con un binding simulado.
- **Docker apagado en local:** `pnpm security` falla con un mensaje claro, nunca pasa en silencio.
  CI siempre los corre.
- **Parseo del ADR por `check-deps`:** se fija el formato de la tabla y una prueba lo cubre. Un
  cambio de formato rompe `pnpm lint`, no lo vuelve permisivo.
- **Primer push antes de la protección:** el commit inicial va directo a `main`, una sola vez,
  con confirmación. Después, todo va por PR.
- **Repo público:** todo lo versionado es visible. Ningún dato real del cliente; gitleaks en cada PR.
- **Versiones envejecen antes de `/implement`:** las de la tabla siguen siendo válidas (≥ 7 días);
  si una cambia, se re-verifica y se actualiza la fila.
- **Límite de invocaciones del plan gratuito** por `run_worker_first`: irrelevante en local; se
  medirá cuando haya despliegue (riesgo de límites del plan gratuito en `docs/architecture.md`).
