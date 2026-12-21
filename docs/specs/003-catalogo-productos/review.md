---
spec: 003-catalogo-productos
verdict: approved
round: 2
date: 2026-12-21
base: d0bd5b8
head: f738b21
human_signoff: RickssDev 2026-12-21
---

# Review · 003 Catálogo de productos

## Resumen
Aprobada, sin bloqueantes. Los tres de la ronda 1 (R1, R2, R3) y sus once importantes están corregidos y comprobados. Aparece un importante nuevo, R32, que el usuario acepta como deuda, y dos menores (R33, R34).

Rango de esta ronda: `caf2f2e..f738b21` (`code.diff` de 50 KB). La ronda 1 revisó `d0bd5b8..caf2f2e` ([history/review.r1.md](history/review.r1.md)). Desviación del proceso: el diff supera los 30 KB y tocaba un subagente; lo revisó la sesión principal releyendo todo el diff, sin haber participado en escribir ese código.

Conteo: bloqueante 0 · importante 1 · menor 2

## Verificación automática
| Comando | Resultado |
|---|---|
| Pruebas del Worker | ✅ 351/351, más rendimiento 7/7 (dos corridas) |
| Pruebas de Node (`node`, `node-dev`) | ✅ 234/234 y 1/1; se omite solo el caso exclusivo de CI |
| Lighthouse | ⚠ Tres corridas: 18/18 en todas, pero la segunda salió con error al borrar el perfil de Chrome (`EPERM`, R32) |
| `pnpm lint` | ✅ |
| `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs` sobre `pnpm dev` | ✅ Catálogo 11/11 puertas y 9/9 KPIs; ficha, resultados y sin resultados 11/11 y 8/8 |

La suite se ejecutó por partes (Worker, rendimiento y los tres proyectos de Node), que juntas equivalen a `pnpm test`.

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `test/catalog-pages.test.ts`, `test/catalog-repository.test.ts` | ✅ | R1 y R8 corregidos; el usuario confirmó el lector de pantalla el 2026-12-21 |
| CA2 | `test/catalog-pages.test.ts` | ✅ | R5 y R6 corregidos; queda R34 (menor) |
| CA3 | `test/catalog-search.test.ts`, `test/catalog-repository.test.ts` | ✅ | R7: el orden exacta, prefijo y resto ya se distingue del alfabético |
| CA4 | `test/catalog-pages.test.ts` | ✅ | |
| CA5 | `test/catalog-pages.test.ts` | ✅ | R9: acotado a `ul.motos` y al dato "Tipo" |
| CA6 | `test/catalog-pages.test.ts`, `test-node/design-assets.test.ts` | ✅ | |
| CA7 | `test/money.test.ts`, `test/catalog-pages.test.ts` | ✅ | |
| CA8 | `test/catalog-seo.test.ts`, `test-node/og-images.test.ts` | ✅ | R4 y R12. Los productos reales usan la tarjeta del catálogo hasta el panel (decisión del usuario en la spec) |
| CA9 | `test/seo-files.test.ts` | ✅ | |
| CA10 | `test/catalog-demo.test.ts`, `test-node/seed-catalog.test.ts` | ✅ | R10: por HTTP en producción y con `ENVIRONMENT` vacío o desconocido |
| CA11 | `test/catalog-abuse.test.ts`, `test/catalog-query.test.ts` | ✅ | |
| CA12 | `test/catalog-abuse.test.ts` | ✅ | R3: tres direcciones fuera de rango con moto → 404 propia |
| CA13 | `test/catalog-unavailable.test.ts` | ✅ | |

## Conformidad con el plan
- Cambios fuera del plan: ninguno sin tarea (`scope.md`). El texto de ayuda de Modelo y el título de la lista de universales llevan su nota en `tasks.md`.
- Partes del plan sin implementar: el título "· Página N" (R17, aceptado).

## Constitution Check (sobre el código)
Se reevalúan los principios que toca el diff; el resto sigue como en la ronda 1.

| Principio | Resultado | Evidencia |
|---|---|---|
| P2 Pruebas primero | ✅ | Cada corrección de comportamiento depende de su tarea de prueba (T053, T058, T060, T065, T067) |
| P10 Consultas preparadas | ✅ | `universalOnly` añade un fragmento fijo; los valores siguen enlazados |
| P19 Contrato único | ✅ | `Category`, `CategoryCount`, `Brand` y `Model` son esquemas zod en `src/shared/schemas/catalog.ts` (R13) |
| P20 Accesibilidad | ✅ | "Ver pieza: <nombre>" contiene el texto visible (R1); Lighthouse 18/18 |
| P21 Solo tokens | ✅ | `catalogo.css` ya no declara propiedades; lo impide `property-disallowed-list`, y `tokens.test.ts` exige que todo token esté en `system.md` (R2) |
| P22 SEO | ✅ | Sin `twitter:*`, con prueba (R12) |
| Dependencias nuevas con ADR | ➖ | El diff no cambia dependencias |

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks, semgrep, `pnpm audit` y osv-scanner (`pnpm security`) | ✅ sin hallazgos |
| Contenedores | ➖ no aplica (Workers) |

| Tema OWASP (2025) | Resultado | Evidencia |
|---|---|---|
| A01 Costos y existencias | ✅ | Se buscan el costo y la existencia de los productos que la página muestra (R8) |
| A02 Datos de prueba en producción | ✅ | `showsDemo` solo admite `local` y `staging` (R10) |
| A05 Inyección | ✅ | Sin SQL nuevo armado con texto; sin `raw()` nuevos |
| A06 DoS por parámetros | ✅ | Planes de consulta sin `SCAN` con 2,000 productos (R30) |
| Rutas protegidas e instrucciones a agentes | ✅ | El diff no toca rutas protegidas ni contiene instrucciones a agentes |

## Observabilidad
- Eventos de auditoría de la spec emitidos y probados: no aplica (sin datos sensibles ni permisos).
- Datos sensibles en logs del código tocado: ninguno; el diff no cambia logs.
- `request_id` presente en los logs nuevos: no hay logs nuevos.

## SEO
Esta ronda no repitió la captura de 14 rutas de la ronda 1; se apoya en las pruebas sobre el HTML generado.

| Tema | Resultado | Evidencia |
|---|---|---|
| Títulos, descripciones, canónica y `h1` | ✅ | `test/catalog-seo.test.ts` |
| Open Graph | ✅ | La ficha real apunta a `/og/catalogo.png`, que la build sí genera (R4) |
| Exclusión de `twitter:*` | ✅ | Prueba en las indexables, `/buscar` y la 404 (R12) |
| `robots.txt` y `sitemap.xml` | ✅ | `test/seo-files.test.ts`, `test/catalog-demo.test.ts` |
- Sección "Descubribilidad" del plan aplicada: sí, salvo "Página N" (R17).

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R32 | importante | `test-node/lighthouse.test.ts:166` | Fallo intermitente en Windows: `rmSync(userDataDir)` da `EPERM` si Chrome aún no suelta su perfil. La prueba sale con error aunque sus 18 casos pasen, y deja el directorio `lh-003-*` en la carpeta temporal. Ocurrió en 1 de 3 corridas | `maxRetries` y `retryDelay` en `rmSync`, junto con R16 |
| R33 | menor | `docs/seo.md:102-104` | Dice que la ficha de un producto real apuntará a una imagen que no existe; desde R4 usa la del catálogo | Actualizar el pendiente |
| R34 | menor | `src/server/routes/catalog.tsx:66-94` | Sin JavaScript, al cambiar solo el modelo se reenvía el año anterior: con FT125 (2014–2023) y 2024 sale "Para tu Italika FT125 2024", una moto que no existe, con el aviso de sin piezas. Es la variante por año de R6 | Año fuera del rango del modelo → paso del modelo, sin año elegido; ajustar la prueba del año 1990 |

## Preparación para release
- Rollback factible: sí, `wrangler rollback`; el diff no añade migraciones.
- Migraciones compatibles con la versión anterior: sí, `0002_catalogo.sql` solo crea.
- Docs actualizadas (architecture, deployment): sí; queda R33 en `docs/seo.md`.
- Despliegue: aún sin configurar (`deploy.strategy: none`); lo decide `/release`.
- Cobertura de riesgos: SE3.a y SE3.b, implementadas y pendientes de `/seo verify` en producción.

## Tareas añadidas
- Ninguna.

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-21:
- **R32** → roadmap: reintentar el borrado del perfil de Chrome en la prueba de Lighthouse (fallo intermitente en Windows)
- **R33** → roadmap: actualizar en `docs/seo.md` el pendiente de la imagen al compartir de productos reales
- **R34** → roadmap: sin JavaScript, un año fuera del rango del modelo vuelve al paso del modelo

Aceptados por el usuario el 2026-12-16 (ronda 1). R21 ya no figura: lo resolvió `--pulsar` en T055.
- **R14** → roadmap: la 404 y la 503 sin canónica ni Open Graph
- **R15** → roadmap: `og:url` igual a la canónica en `/buscar` y la 404
- **R16** → roadmap: ayudas compartidas en `test-node` y directorio temporal en `beforeAll`
- **R17** → roadmap: título "· Página N" en las páginas > 1, o quitarlo del plan
- **R18** → roadmap: índice de tipos en 2 columnas como en c3
- **R19** → roadmap: anunciar el cambio de opciones del filtro y deshabilitar Año sin modelo
- **R20** → roadmap: origen y `alt` de la imagen según sea dibujo o foto propia (con el panel)
- **R22** → roadmap: manejador común de categoría y marca, y log `catalog.unavailable` compartido
- **R23** → roadmap: casts acotados y `failingD1()` compartido
- **R24** → roadmap: la prueba de comillas del seed compara el nombre guardado
- **R25** → roadmap: casos unitarios de `isIndexable` para los patrones del catálogo
- **R26** → roadmap: ancho y alto intrínsecos de las imágenes desde constantes compartidas
- **R27** → roadmap: registrar en `security.md` la excepción de P10 del seed
- **R28** → roadmap: registrar en el ADR 0006 las dependencias transitivas y su verificación
- **R29** → roadmap: `/buscar` con `q` vacío y otros parámetros inválidos lleva al catálogo
- **R31** → roadmap: pruebas de `pnpm dev` que detectan otro servidor abierto y no ensucian la D1 local
