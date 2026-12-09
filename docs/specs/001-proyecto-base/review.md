---
spec: 001-proyecto-base
verdict: changes_requested
round: 1
date: 2026-12-09
base: 4b825dc642cb6eb9a060e54bf8d69288fbee4904
head: 477af2c
human_signoff: pending
---

# Review · 001 Proyecto base

## Resumen
Cambios pedidos. La base está sólida: suite, lint, tipos, build y CI en verde, y los 12 controles
TM# existen con su prueba. Pero cuatro criterios no se cumplen en todos sus casos:
- con `pnpm dev`, la salud responde 503 (CA3);
- el enmascarado deja en claro nombres, celulares, domicilios y sueldos (CA13);
- el log de errores copia el mensaje original sin sanear (CA13, TM6);
- el lint de estilos acepta literales en propiedades abreviadas como `background` y `border` (CA6).

Revisión hecha por cuatro subagentes independientes (spec; constitución y calidad; seguridad;
accesibilidad y SEO) más la verificación propia de alcance, release y `pnpm dev`. El plugin
`design` no está habilitado, así que el revisor de accesibilidad aplicó la lista de la skill.

Conteo: bloqueante 4 · importante 5 · menor 17

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` (dos veces) | ✅ Worker 97/97 · Node 80 + 1 omitido (solo con `CI=true`); sin intermitencias; línea base: ninguna |
| `pnpm lint` | ✅ |
| `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ |
| `python .ai/bin/aidd.py validate docs/specs/001-proyecto-base` | ✅ 0 errores (avisos conocidos: `seo.site_url` vacío, spec grande) |
| CI `ai-dd` en `main` (`477af2c`) y en el PR #3 | ✅ validate, quality y security |
| `pnpm dev` + `GET /api/health` | ❌ 503 `service_unavailable` (R1) |

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `test-node/deps.test.ts` | ✅ | |
| CA2 | `test-node/deps.test.ts` | ✅ | |
| CA3 | `test/health.test.ts`, `test/migrations.test.ts` | ❌ | Las pruebas pasan, pero con `pnpm dev` la salud da 503 (R1) |
| CA4 | `test/migrations.test.ts` | ⚠ | Con una sola migración, el caso N-1 equivale a la base vacía (R19) |
| CA5 | `test-node/failing-suite.test.ts`, `test-node/lint-rules.test.ts` | ⚠ | El caso de tipos no usa la configuración del proyecto (R7) |
| CA6 | `test-node/lint-rules.test.ts` | ❌ | Literales en `background`, `border`, `outline`, `font` y `line-height` pasan el lint (R4); SQL con variable intermedia solo lo detecta semgrep (R5) |
| CA7 | `test-node/security-config.test.ts`; PR #1 | ✅ | |
| CA8 | workflow `ai-dd`; PR #1, #2 y #3 | ✅ | |
| CA9 | `test-node/deps.test.ts` | ✅ | |
| CA10 | `test-node/build-audit.test.ts` | ⚠ | `run_worker_first` y `not_found_handling` sin prueba (R6) |
| CA11 | `test/security-headers.test.ts` | ✅ | |
| CA12 | `test/errors.test.ts` | ✅ | |
| CA13 | `test/logger.test.ts`, `test/errors.test.ts` | ❌ | R2 y R3 |
| CA14 | `test/robots.test.ts`, `test/construccion-page.test.ts`; Lighthouse 100 | ✅ | Errores en `/` en producción sin `noindex` (R10, menor) |

## Conformidad con el plan
- Cambios fuera del plan: ninguno (`scope.md`: 0 archivos sin tarea).
- Partes del plan sin implementar: ninguna. T044, T048 y T049 no tienen diff de código porque solo tocan
  documentación, la configuración de GitHub y `.ai/project.yaml`.
- Desvío: `request.failed` registra `name`, `message` y `stack`; el plan (Observabilidad) define
  `error_name` y `stack`, sin el mensaje (R3).

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P1 Spec aprobada | ✅ | Commits `feat(001)/docs(001)` con tareas; `aidd.py drift` sin huecos |
| P2 Test primero | ✅ (❌ aceptado en el arranque) | Notas "comprobado rompiendo" en `tasks.md` |
| P3 Dependencias verificadas | ✅ | `check-deps` en `pnpm lint`; `minimumReleaseAge`; los overrides no se contrastan con el ADR (R20) |
| P4 Secretos fuera del repo | ✅ | gitleaks en historial y árbol; `.gitignore` sin `.dev.vars.*` (R22) |
| P5 Arquitectura con ADR | ✅ | ADR 0004 |
| P6 Producción con aprobación | ➖ | Sin despliegue |
| P7 Rollback documentado | ✅ | `docs/deployment.md` |
| P8 Migraciones | ⚠ | Prueba de bases vacía y anterior; nada impide editar una migración ya aplicada (R19) |
| P9 Autorización | ✅ | `PUBLIC_ROUTES` + `test/routes-registry.test.ts` |
| P10 SQL parametrizado | ⚠ | ESLint solo detecta el caso directo; la variable intermedia, solo semgrep (R5) |
| P11 Dinero en centavos | ✅ | `toPrecision` no está prohibido (R12) |
| P12, P13, P15, P16 | ➖ | Fuera de alcance |
| P14 Logs sin datos sensibles | ❌ | R2, R3 |
| P17 Costo cero | ✅ | |
| P18 Vulnerabilidades | ✅ | SCA limpia; `pnpm security` se cuelga en local (R9) |
| P19 Contrato | ✅ | `src/shared/schemas` |
| P20 Accesibilidad | ⚠ | Lighthouse 100 y prueba de contraste; la constitución pide axe (R8) |
| P21 Solo el sistema de diseño | ❌ | R4; tokens solo en una dirección (R13) |
| P22 SEO técnico | ✅ | Regla de `noindex` y canónica aplicada y probada |

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks (Docker, historial y árbol) | ✅ 0 hallazgos (local, 2026-12-09) |
| semgrep (Docker, reglas propias) | ✅ en CI (PR #3 y `main`); en local se cuelga sin terminar (R9) |
| pnpm audit + osv-scanner | ✅ crít: 0 · alta: 0 · media: 0 · baja: 0 (CI; local el 2026-12-08) |
| Contenedores | ➖ no aplica |

| Tema OWASP | Resultado | Evidencia |
|---|---|---|
| A01:2025 Control de acceso y CORS | ➖ | Sin rutas autenticadas; sin CORS (probado) |
| A02:2025 Cabeceras, CSP y configuración | ✅ | `security-headers.ts`, `run_worker_first`; endurecimiento extra en R23; `vars` por defecto en R21 |
| A03:2025 Cadena de suministro y CI/CD | ✅ | Versiones exactas, 7 días, digests, SHA; `packageManager` sin hash (R24) |
| A05:2025 Inyección | ✅ | ESLint + semgrep; escape de la canónica (ver R5) |
| A09:2025 Logs | ❌ | R2, R3 |
| A10:2025 Errores | ✅ | Respuesta genérica con `request_id`, probada |
| Instrucciones para agentes | ✅ | Ninguna en el código ni en los comentarios |

## Observabilidad
- Eventos de auditoría de la spec: no aplica (spec → Auditoría: No aplica).
- Datos sensibles en logs del código tocado: sí. `redact` no cubre nombres, celulares, domicilios ni
  sueldos (R2), y `onError` copia `err.message` y `stack` en claro (R3).
- `request_id` en los logs nuevos: sí (`logger.ts`, probado en `test/request-id.test.ts`).

## SEO
| Tema | Resultado | Evidencia |
|---|---|---|
| 1. Rastreo | ➖ | `robots.txt` y `sitemap.xml` fuera de alcance (spec, plan) |
| 2. Códigos HTTP y 404 | ✅ | `/no-existe` → 404 con `noindex` |
| 3. Indexación y canónica | ✅ | `robots.ts`; `test/robots.test.ts` |
| 4. Metadatos | ✅ | `test/construccion-page.test.ts` |
| 5. Contenido sin JS | ✅ | HTML del servidor sin `<script>` |
| 6–9 | ➖ | Sin imágenes, Open Graph, datos estructurados ni varios idiomas en esta spec |
| 10. Rendimiento | no determinado | Lighthouse SEO no medido |
| 11. Entornos | ✅ | `noindex` en local; staging y producción probados |
| 12. Íconos | ❌ menor | Sin favicon ni `theme-color` (R25) |
- Sección "Descubribilidad" del plan aplicada: sí (`/` y `/api/*`), cada fila con su prueba.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R1 | bloqueante | `vite.config.ts:10`, `package.json:11` | CA3: con `pnpm dev`, `GET /api/health` da 503. Con `root: src/client`, el plugin de Cloudflare guarda D1 en `src/client/.wrangler/`, pero `predev` migra `./.wrangler/`. Evidencia: log `health.db_unavailable`; existen las dos carpetas de estado. Ninguna prueba ejercita el comando de desarrollo. | Que `pnpm dev` aplique las migraciones a la misma base que usa el servidor de desarrollo (fijar la ruta de estado del plugin), con una prueba que lo compruebe. |
| R2 | bloqueante | `src/shared/observability/redact.ts:5-12`, `test/logger.test.ts:24-27` | CA13: no se enmascaran `nombre`, `celular`, `movil`, `whatsapp`, `domicilio`, `sueldo`, `clave`, `privateKey`, `session` ni `credential`. La prueba fija lo contrario: espera `cliente[].nombre` sin enmascarar. | Cubrir nombres de clientes, teléfonos, direcciones, salarios y credenciales en español e inglés, también anidados, con sus casos en `logger.test.ts`, y corregir la aserción de `nombre`. |
| R3 | bloqueante | `src/server/errors.ts:14`, `test/errors.test.ts:44-55` | CA13 y TM6: `request.failed` escribe `err.message` y `err.stack` sin sanear; un `password = hunter2` en el mensaje llega al log. La prueba del log no comprueba la ausencia del dato, y el campo difiere del plan (`error_name`). | Registrar `error_name` y una traza sin el mensaje, como define el plan, y que la prueba exija que `hunter2` no aparezca en el log. |
| R4 | bloqueante | `.stylelintrc.json:6-18`, `test-node/fixtures/lint/bad.css` | CA6 y P21: `background: #fff`, `border: 1px solid red`, `outline`, `font: 18px serif`, `line-height: 22px` y los anchos o altos literales pasan el lint. La fixture solo cubre `color`, `font-size` y `padding`. | Cubrir abreviadas y dimensiones (`expandShorthand` o propiedades explícitas), con esos casos en `bad.css` y en la aserción de líneas. |
| R5 | importante | `eslint.config.js:9-16`, `test-node/lint-rules.test.ts:30-36` | CA6 dice "cuando se ejecuta el lint". El SQL armado en una variable intermedia (`bad-sql.ts:7-8`) solo lo detecta semgrep, en `pnpm security` y CI, no `pnpm lint`. El plan lo decidió así (T053). | Decisión: llevarlo a ESLint con su prueba (línea 8), o aceptar que semgrep en CI cubre el caso y registrarlo en el plan. |
| R6 | importante | `wrangler.jsonc:9-10`, `test-node/build-audit.test.ts` | CA10, CA11 y CA14: quitar `run_worker_first` o cambiar `not_found_handling` no hace fallar ninguna prueba; los estáticos saldrían sin cabeceras, sin `noindex` y sin `request_id`. | Que `build-audit.test.ts` exija ambos valores, como hace con `send_metrics`. |
| R7 | importante | `test-node/lint-rules.test.ts:62-68` | CA5: el error de tipos se prueba con `tsc --ignoreConfig --strict`, no con `pnpm typecheck`; un `include` roto en los tsconfig no se detectaría. | Compilar la fixture con la configuración del proyecto (`tsc -p` con un tsconfig que extienda `tsconfig.worker.json`). |
| R8 | importante | `docs/specs/001-proyecto-base/plan.md` (P20), `test-node/contrast.test.ts` | P20 se verifica con axe sin violaciones serias; el plan lo marca ✅ con una prueba de contraste propia y Lighthouse manual, sin registrarlo como excepción. | Decisión: excepción aceptada con fecha (axe llega con la primera spec de pantallas) o axe sobre el HTML renderizado ahora (dependencia nueva con ADR). |
| R9 | importante | `scripts/security.mjs:21-32` | En local, `pnpm security` se quedó más de 500 s en semgrep dos veces (salida 124) y dejó contenedores corriendo; no hay límite de tiempo. En CI pasa en ~55 s. | Límite de tiempo por herramienta con mensaje claro y `--rm`/`--init` para que el contenedor termine con el proceso; investigar el cuelgue sobre la carpeta de OneDrive. |
| R10 | menor | `src/server/middleware/robots.ts:32` | CA14: en producción, un error (500) o un método distinto de GET sobre `/` sale sin `noindex`. | `noindex` si `status >= 400` o el método no es GET/HEAD, con prueba. |
| R11 | menor | `test/request-id.test.ts:38-55` | "Todos los logs de la petición" se prueba con una sola línea y sin el caso de id inválido. | Probar con una petición de varias líneas (salud 503) y con id inválido. |
| R12 | menor | `eslint.config.js:18` | P11: `toPrecision` no está prohibido. | Añadirlo al selector y a `bad-money.ts`. |
| R13 | menor | `test-node/tokens.test.ts:40-48` | P21: un token nuevo en `tokens.css` que no esté en `system.md` pasa. | Comprobación en las dos direcciones. |
| R14 | menor | `test-node/security-config.test.ts:108-114` | CA7: la clave ficticia se detecta con la configuración por defecto de gitleaks, no con `.gitleaks.toml`. | Escanear una copia fuera de la carpeta de fixtures con la configuración del repo. |
| R15 | menor | `.gitleaks.toml:17-19` | La excepción cubre toda la carpeta `test-node/fixtures/secrets/`. | Limitarla a `fake-key.env`. |
| R16 | menor | `src/server/pages/construccion.ts`, `test/construccion-page.test.ts` | AGENTS.md pide identificadores en inglés (`construccionPage`). | Renombrar en una ficha `/refactor`. |
| R17 | menor | `request-log.ts:11`, `robots.ts:35` | `new URL(c.req.url).pathname` duplicado; Hono expone `c.req.path`. | Usar `c.req.path`. |
| R18 | menor | `src/server/assets.ts:7`, `app.ts:30` | `app.all('/*')` reenvía cualquier método a `ASSETS`. | Solo GET y HEAD; 405 con el formato común para el resto. |
| R19 | menor | `test/migrations.test.ts:42-46` | P8 y CA4: con una sola migración, el caso N-1 equivale a la base vacía; nada impide editar una migración ya aplicada. | Huella fija de las migraciones publicadas y caso N-1 explícito cuando haya dos o más. |
| R20 | menor | `scripts/check-deps.mjs`, `pnpm-workspace.yaml:11-16` | P3: los overrides no se contrastan con el ADR 0004. | Validar `overrides` contra las filas "Override" del ADR. |
| R21 | menor | `wrangler.jsonc:21-24` | Los `vars` por defecto son `local` y `debug`; un deploy sin `--env` saldría así. | Valores seguros en el nivel superior al configurar el despliegue. |
| R22 | menor | `.gitignore:7` | Falta `.dev.vars.*`, que Wrangler también lee. | Ignorar `.dev.vars.*` salvo `.example`. |
| R23 | menor | `src/server/middleware/security-headers.ts:5-16` | Faltan `Permissions-Policy` y `Cross-Origin-Opener-Policy`. | Añadirlas con su prueba. |
| R24 | menor | `package.json:9` | `packageManager` sin hash de integridad. | `pnpm@12.9.1+sha512.<hash>`, registrado en el ADR. |
| R25 | menor | `src/server/pages/construccion.ts`, `docs/seo.md:45-56` | Sin favicon ni `theme-color`; `seo.md` sigue con "no determinado" y "Brechas: ninguna". Fuentes del sistema sin `@font-face` autoalojado. | Actualizar `seo.md` con las brechas y asignarlas a la spec de portada. |
| R26 | menor | `docs/specs/001-proyecto-base/tasks.md:5`, `test-node/security-config.test.ts:40-43`, `contrast.test.ts`/`tokens.test.ts` | Mantenimiento: `impl_base` abreviado no lo resuelve `review-pack`; la prueba de TM10 no fija `persist-credentials` ni la ausencia de `${{ }}` en `run:`; ayudas de prueba duplicadas. | Hash completo; aserciones extra; mover ayudas a `test-node/helpers.ts`. |

## Preparación para release
- Rollback factible: sí. No hay despliegue; la migración `0001` solo crea una tabla y `deployment.md`
  describe `wrangler rollback`.
- Migraciones compatibles con la versión anterior: sí, no hay versión anterior.
- Feature flags: no aplica.
- Docs actualizadas (architecture, deployment, observability, security): sí (T090, T091).
  `docs/seo.md` está desactualizado (R25).
- Vulnerabilidades críticas o altas sin excepción: ninguna.
- Cobertura de riesgos: la spec no atiende riesgos `RS/OB/RD/SE`; ningún estado se cambió a mitigado.

## Tareas añadidas
Decisión del usuario (2026-12-09): corregir los bloqueantes, R6, R7 y R9, y los menores baratos.
- T054 → T055 ← R1
- T056 → T057 ← R2
- T058 → T059 ← R3
- T060 → T061 ← R4
- T062 ← R6
- T063 ← R7
- T064 → T065 ← R9
- T066 → T067 ← R10
- T068 → T069 ← R12
- T070 → T071 ← R15, R22
- T072 → T073 ← R23
- T074 ← R25

T092 desmarcada; spec en `approved`, con CA3, CA6 y CA13 sin marcar hasta que pasen sus pruebas.

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-09:
- **R5** → roadmap: el SQL armado en una variable intermedia lo detecta semgrep (`pnpm security` y el job `security`, obligatorio en `main`), no `pnpm lint`; se acepta como lo decidió el plan (T053).
- **R8** → roadmap: excepción a P20 hasta la primera spec con pantallas: axe (con su ADR) llega ahí; hoy cubren Lighthouse 100 y `contrast.test.ts`.
- **R11** → roadmap: probar el `request_id` en una petición con varias líneas de log y con id inválido.
- **R13** → roadmap: comprobación de tokens en las dos direcciones.
- **R14** → roadmap: detectar la clave ficticia con `.gitleaks.toml`, no con la configuración por defecto.
- **R16** → roadmap: identificadores en inglés (`construccionPage`) en una ficha `/refactor`.
- **R17** → roadmap: usar `c.req.path`.
- **R18** → roadmap: solo GET y HEAD hacia `ASSETS`; 405 para el resto.
- **R19** → roadmap: huella de migraciones publicadas y caso N-1 real cuando haya dos.
- **R20** → roadmap: `check-deps` contrasta los overrides con el ADR 0004.
- **R21** → roadmap: `vars` seguros por defecto al configurar el despliegue.
- **R24** → roadmap: `packageManager` con hash de integridad.
- **R26** → roadmap: `impl_base` con hash completo, aserciones extra del workflow y ayudas de prueba compartidas.
