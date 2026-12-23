---
spec: 002-portada-tienda
verdict: approved
round: 2
date: 2026-12-22
base: 628abd4
head: 9daddd4
human_signoff: RickssDev 2026-12-22
---

# Review · 002 Portada de la tienda

## Resumen
Aprobada, sin bloqueantes ni importantes abiertos. Los seis importantes de la ronda 1 (R1–R6) y los cuatro menores elegidos (R7, R13, R17, R18) están corregidos y comprobados; los otros quince están en el roadmap.

Rango de esta ronda: `f02f767..9daddd4`. La ronda 1 revisó `628abd4..f02f767` con cinco revisores independientes ([history/review.r1.md](history/review.r1.md)). Desviación del proceso: el `code.diff` mide unos 34 KB, algo más de los 30 KB para los que toca un subagente; lo releyó la sesión principal, que también escribió las correcciones. En esa relectura se vio que R4 seguía incompleta y se terminó con T062 y T063.

Conteo de hallazgos nuevos: bloqueante 0 · importante 0 · menor 0

## Verificación automática
| Comando | Resultado |
|---|---|
| Pruebas del Worker | ✅ 457/457; también con otros datos válidos del negocio |
| Rendimiento con 2,000 productos | ✅ 9/9 |
| Pruebas de Node (`node`, `node-dev`) | ✅ 364 y 1/1; se omite solo el caso exclusivo de CI |
| Navegador y Lighthouse | ✅ 77/77: portada 23 (más de dos corridas en verde), axe y Lighthouse 54 |
| `pnpm lint` · `pnpm typecheck` · `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs` sobre `pnpm dev` | ✅ Portada 11/11 puertas y 16/16 KPIs; `/buscar` con moto 11/11 y 8/8 |

La suite se ejecutó por partes, que juntas equivalen a `pnpm test`. Tras T062 y T063, que solo tocan el lint y su prueba, se repitieron `pnpm lint` y las pruebas de Node.

## Seguimiento de la ronda 1
| ID | Severidad | Estado | Evidencia |
|---|---|---|---|
| R1 | importante | resuelto | `renglon.tsx` compara el año; T052 falla sin el arreglo en `/buscar` y en `/catalogo` |
| R2 | importante | resuelto | Listas exactas; falla con un año de más |
| R3 | importante | resuelto | Falla al escribir a mano el teléfono, una promesa o el teléfono del JSON-LD |
| R4 | importante | resuelto | Doce casos malos señalados y ninguno bueno; falla al meter un valor en `findProduct` |
| R5 | importante | resuelto | Falla si la entrada no se muestra |
| R6 | importante | resuelto | Mide contra el ancho pedido; un control fuerza el desborde y lo detecta |
| R7 | menor | resuelto | La suite del Worker pasa con otros datos, sin servicios y con `datosDePrueba: false` |
| R13 | menor | resuelto | A 390×932 nada a la vista queda oculto; falla con la condición anterior |
| R17 | menor | resuelto | Separación medida en portada, catálogo y resultados |
| R18 | menor | resuelto | `docs/design/system.md` |

## Criterios de aceptación
CA1 a CA11 ✅. Los tres con reserva en la ronda 1 quedan sin ella: CA2 (R2), CA3 (R1) y CA5 (R3). La tabla de tests por criterio está en la ronda 1.

## Conformidad con el plan
- Cambios fuera del plan: ninguno sin tarea (`scope.md`).
- Partes del plan sin implementar: ninguna.

## Constitution Check (sobre el código)
Se reevalúan los principios que toca el diff; el resto sigue como en la ronda 1.

| Principio | Resultado | Evidencia |
|---|---|---|
| P2 Test primero | ✅ | T052, T054, T056 y T062 fallan antes de su corrección |
| P10 Entrada validada | ✅ | La regla de lint revisa cada parte del SQL del servidor |
| P20 Accesibilidad | ✅ | axe sin violaciones y Lighthouse 100 tras los cambios |
| P21 Sistema de diseño | ✅ | `gap` con token; `system.md` al día |

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks | ✅ 0 hallazgos |
| semgrep | ✅ 0 hallazgos |
| `pnpm audit` y osv-scanner | ✅ 0 vulnerabilidades |
| Contenedores · DAST | ➖ no aplica · propuesta, hasta que exista staging |

El diff no añade rutas, entradas ni dependencias. TM1–TM6 siguen con control y prueba.

## Observabilidad
Sin cambios respecto a la ronda 1: el diff no toca registros.

## SEO
Sin cambios en metadatos, rutas ni datos estructurados respecto a la ronda 1, donde los temas aplicables pasan. Entornos sigue `no determinado`: no hay staging ni producción.

## Hallazgos
Ninguno nuevo.

## Preparación para release
- Rollback factible: sí, `wrangler rollback`; el índice puede quedarse. Aún no hay despliegue configurado.
- Migraciones compatibles con la versión anterior: sí, `0003` solo añade un índice.
- Docs actualizadas: `architecture.md`, `deployment.md`, `observability.md` y `seo.md` y `design/system.md`, sí.
- Antes de publicar: datos reales del negocio y las funciones que anuncian las promesas, ya anotado en `docs/deployment.md`.

## Tareas añadidas
- T062, T063 ← R4 (las demás, en la ronda 1)

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-22:
- **R8** → roadmap: fijar en una prueba que una devolución resta por su fecha en "Lo que más se pide"
- **R9** → roadmap: prueba del aviso de moto a medias sin resultados
- **R10** → roadmap: ciudad, estado y CP en su campo del JSON-LD
- **R11** → roadmap: la prueba de recursos pide también `/og/portada.png`
- **R12** → roadmap: medir peso, JS y CLS de la portada en la prueba de navegador
- **R14** → roadmap: sin JavaScript, M-1 y M-4 quietas como dice el acta, o corregir el acta
- **R15** → roadmap: sin JavaScript, anunciar el error de búsqueda vacía (`autofocus`)
- **R16** → roadmap: nombres de "Lo que más se pide" en menos líneas entre 900 y 1199 px
- **R19** → roadmap: título y `alt` de la imagen al compartir según `system.md`, o anotar la excepción
- **R20** → roadmap: probar título, descripción y canónica completos en `/?…` y `/buscar` con moto
- **R21** → roadmap: límite de visitas o caché antes de publicar, y límite de tiempo en `/buscar`
- **R22** → roadmap: no lanzar más lecturas en `/` tras el límite de 2 s
- **R23** → roadmap: regla de semgrep que prohíba `raw()` fuera de `layout.tsx`
- **R24** → roadmap: una sola función para resolver la moto en `/catalogo` y `/buscar`
- **R25** → roadmap: leer de la configuración el rótulo del dibujo del local
