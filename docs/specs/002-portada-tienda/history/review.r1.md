---
spec: 002-portada-tienda
verdict: changes_requested
round: 1
date: 2026-12-22
base: 628abd4
head: f02f767
human_signoff: pending
---

# Review · 002 Portada de la tienda

## Resumen
Sin bloqueantes: los once criterios se cumplen y la suite, la seguridad y las mediciones de diseño pasan. Hay seis importantes: un sello que puede mostrar años que no son los de la moto elegida (R1), cuatro pruebas que no detectarían una rotura (R2, R3, R5, R6) y una regla de SQL con un hueco (R4). El usuario decidió el 2026-12-22 corregirlos antes de liberar, junto con cuatro menores (R7, R13, R17, R18).

Cinco revisores independientes de solo lectura: spec y seguridad (perfil `critical`), constitución y calidad, accesibilidad y SEO (perfil `standard`). El `code.diff` mide 178 KB, así que cada uno empezó por los archivos de su encargo. La sesión principal revisó plan y alcance, y comprobó cada hallazgo contra el código o en el navegador. El plugin `design` no está habilitado: se aplicó la lista de la skill.

Conteo: bloqueante 0 · importante 6 · menor 19

## Verificación automática
| Comando | Resultado |
|---|---|
| Pruebas del Worker | ✅ 449/449 |
| Rendimiento con 2,000 productos | ✅ 9/9 |
| Pruebas de Node (`node`, `node-dev`) | ✅ 362 y 1/1; se omite solo el caso exclusivo de CI |
| Navegador y Lighthouse | ✅ 72/72; las nuevas de portada y axe (48), dos corridas en verde |
| `pnpm lint` · `pnpm typecheck` · `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs` sobre la build | ✅ Portada 11/11 puertas y 16/16 KPIs; búsqueda vacía 11/11 y 17/17 |
| `evaluate.mjs` sobre `pnpm dev` | ✅ Sin base 11/11 y 16/16; `/buscar` con moto 11/11 y 8/8 (antes de actualizar pnpm y Hono) |

La suite se ejecutó por partes, que juntas equivalen a `pnpm test`, sobre el contenido de `f02f767`.

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `test-node/lighthouse.test.ts`, `test/home-page.test.ts` | ✅ | |
| CA2 | `test-node/lighthouse.test.ts`, `test/catalog-search.test.ts` | ⚠ | Se cumple; la prueba del selector es floja (R2) |
| CA3 | `test/catalog-search.test.ts`, `test/home-page.test.ts` | ⚠ | Los resultados son correctos; el sello puede mostrar otro rango de años (R1) |
| CA4 | `test/home-top.test.ts` | ✅ | Falta fijar el borde de 30 días con devoluciones (R8, menor) |
| CA5 | `test/negocio.test.ts`, `test/home-page.test.ts` | ⚠ | Se cumple; la prueba no detecta textos escritos a mano (R3) |
| CA6 | `test/home-seo.test.ts`, `test-node/og-images.test.ts` | ✅ | |
| CA7 | `test-node/icons.test.ts`, `test/home-seo.test.ts` | ✅ | |
| CA8 (abuso) | `test/home-abuse.test.ts` | ✅ | |
| CA9 (abuso) | `test/home-abuse.test.ts` | ✅ | |
| CA10 | `test/home-unavailable.test.ts` | ✅ | |
| CA11 | `test/home-page.test.ts` | ✅ | |

## Conformidad con el plan
- Cambios fuera del plan: ninguno sin tarea (`scope.md`, 51 archivos). El rango incluye la ficha `2026-12-22-chore-pnpm-hono`.
- Partes del plan sin implementar: ninguna. T050 y T051 son solo de documentación.

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P1 Spec aprobada · P2 Test primero | ✅ | Orden de `tasks.md`; un commit por tarea |
| P3 Dependencias | ✅ | `axe-core` (ADR 0007); pnpm y Hono (ADR 0004 y ficha) |
| P4 Secretos | ✅ | gitleaks sin hallazgos |
| P5 Arquitectura · P6 Producción · P7 Rollback | ✅ | ADR 0005–0007; sin despliegue configurado |
| P8 Migraciones | ✅ | `0003` solo crea un índice; `test/migrations.test.ts` |
| P9 Autorización | ✅ | Sin rutas nuevas; `test/routes-registry.test.ts` |
| P10 Entrada validada | ✅ con hallazgo | El SQL usa `bind`; la regla de lint declarada no ve las consultas armadas con `join` (R4) |
| P11 Centavos · P12 Existencias | ✅ | `formatMxn`; ventas y disponibilidad por movimientos |
| P13 Auditoría · P15 Pagos · P16 Chatbot | ➖ | La portada solo lee |
| P14 Logs | ✅ | `home.tsx:51`; `test/home-unavailable.test.ts` |
| P17 Costo cero | ✅ | Sin recursos de terceros; la consulta usa el índice |
| P18 Vulnerabilidades y amenazas | ✅ | TM1–TM6 con control y prueba |
| P19 Contrato | ✅ | `HomeQuery` en `src/shared/schemas` |
| P20 Accesibilidad | ✅ | axe sin violaciones, Lighthouse 100, teclado con foco visible |
| P21 Sistema de diseño | ✅ | stylelint y `test-node/design-assets.test.ts`; documentación por actualizar (R18) |
| P22 SEO técnico | ✅ | Ver SEO |

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks | ✅ 0 hallazgos |
| semgrep | ✅ 0 hallazgos (5 reglas, 69 archivos); ver R4 y R23 |
| `pnpm audit` y osv-scanner | ✅ 0 vulnerabilidades (542 paquetes) |
| Contenedores · DAST | ➖ no aplica · propuesta, hasta que exista staging |

| Tema OWASP (2025) | Resultado | Evidencia |
|---|---|---|
| A01 Control de acceso y exposición | ✅ | Columnas explícitas en `repository.ts:42-46`; las unidades vendidas no salen |
| A02 Configuración | ✅ | CSP `'self'` sin relajar; `portada.js` es un archivo propio |
| A03 Cadena de suministro | ✅ | El lockfile solo cambia pnpm, Hono y axe-core |
| A04 Criptografía · A07 Autenticación · A08 Integridad | ➖ | Sin datos personales, sesiones ni escrituras |
| A05 Inyección | ✅ | `bind` en todo valor; JSX y JSON-LD escapados |
| A06 Diseño y consumo de recursos | ✅ con menores | R21, R22 |
| A09 Registro | ✅ | Solo ruta y tipo de error, con `request_id` |
| A10 Errores | ✅ | La portada degrada con 200; `/buscar` responde 503 propio |

| Amenaza | Test | Estado |
|---|---|---|
| TM1 · TM3 · TM6 | `test/home-abuse.test.ts`, `test/home-top.test.ts`, `test/home-seo.test.ts` | ✅ |
| TM2 | `test/catalog-search.test.ts` | ✅ |
| TM4 | `test/home-unavailable.test.ts` | ✅ |
| TM5 | `test/home-unavailable.test.ts`, `test/home-top.test.ts` | ✅ por visita; el número de visitas queda en R21 |

## Observabilidad
- Eventos de auditoría: no aplica, la portada solo lee.
- Datos sensibles en logs del código tocado: ninguno.
- `request_id` presente en `catalog.unavailable`: sí, probado.

## SEO
Sobre las respuestas de la build servida en local con `ENVIRONMENT=production`.

| Tema | Resultado | Evidencia |
|---|---|---|
| 1. Rastreo | ✅ | `robots.txt` y `sitemap.xml` con 16 URL, sin `/buscar` |
| 2. Códigos y errores | ✅ | 404 real con `noindex` |
| 3. Indexación y canónica | ✅ | Con parámetros, `noindex` y canónica a `/` |
| 4. Metadatos · 5. Sin JavaScript · 6. Imágenes | ✅ | Título de 40 caracteres, un `h1`, imágenes con medidas |
| 7. Compartir | ✅ con menor | Etiquetas completas; título y `alt` de la tarjeta (R19) |
| 8. Datos estructurados | ✅ | `AutoRepair` igual a lo visible |
| 9. Idiomas | ➖ | Solo es-MX |
| 10. Rendimiento | ✅ | Peso, JS y CLS dentro del límite en `evaluate.mjs` (K5–K7) |
| 11. Entornos | no determinado | Sin staging ni producción; el `noindex` local y de staging está probado |
| 12. Íconos | ✅ | Los tres enlaces en todas las páginas; archivos con 200 |

- Sección "Descubribilidad" del plan aplicada: sí. Dos filas no se prueban completas (R20).

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R1 | importante | `src/server/pages/parts/renglon.tsx:17` | El sello elige la compatibilidad por marca y modelo, sin mirar el año. Con dos rangos del mismo modelo (2010–2014 y 2019–2024) y una moto 2020, puede decir "2010–2014". Viene de la 003 y afecta a `/buscar` y a `/catalogo` | El sello muestra el rango que contiene el año elegido. Test: pieza con dos rangos en ambas páginas |
| R2 | importante | `test-node/lighthouse.test.ts:335-338` | La prueba del selector pasaría con años o modelos de más: solo mira uno presente y uno ausente | Comparar las listas exactas y el vaciado al cambiar de marca |
| R3 | importante | `test/home-page.test.ts:98-108` | Compara la página con los valores actuales: promesas, horario, dirección o teléfono escritos a mano pasarían | Cambiar la configuración en la prueba y comprobar que cambian la página y el JSON-LD |
| R4 | importante | `eslint.config.js:9-16`, `.semgrep/rules.yml:3-32` | La regla de SQL (P10) no ve las consultas armadas con `[...].join(' ')`, como las de `repository.ts:240-250`. El SQL actual es seguro. Es anterior a la 002 | Un valor interpolado en un arreglo que llega a `prepare` hace fallar el lint, salvo constantes permitidas. Test con un caso malo y uno bueno |
| R5 | importante | `test-node/lighthouse.test.ts`, `public/js/portada.js:10-24` | Nada comprueba que lo que entra con movimiento (anaquel, buscador, más pedidos) termine visible. Si se rompe, el buscador queda oculto con la suite en verde | Con movimiento activo, recorrer la página y comprobar que cada `[data-reveal]` queda visible |
| R6 | importante | `test-node/lighthouse.test.ts:280` | La prueba de desborde a 390 px no puede fallar: en modo celular Chrome agranda `innerWidth`. Medido: con un elemento de 600 px, los dos valores dan 600. La página actual mide 390 | Comparar con el ancho pedido y comprobarlo forzando un desborde |
| R7 | menor | `test/negocio.test.ts:41-61` | Fija los datos de prueba: poner los reales rompe la suite | Comprobar formato y coherencia, y las funciones con entradas propias |
| R8 | menor | `src/server/catalog/repository.ts:243-244` | Una devolución resta por su fecha aunque la venta sea de hace más de 30 días. Sigue el plan, pero ningún test lo fija | Un caso en `test/home-top.test.ts` |
| R9 | menor | `src/server/pages/buscar.tsx:71-76` | El aviso de moto a medias sin resultados no tiene test | Caso `?q=zzz&marca=italika` |
| R10 | menor | `src/server/pages/portada.tsx:24` | El JSON-LD pondría ciudad, estado y CP dentro de `streetAddress`. Hoy están vacíos | Cada parte en su campo |
| R11 | menor | `test-node/lighthouse.test.ts:355` | Ninguna prueba pide `/og/portada.png` al servidor | Añadirla a la lista de recursos |
| R12 | menor | `test-node/lighthouse.test.ts` | Peso, JS y CLS solo se miden a mano | Medirlos en la prueba de navegador |
| R13 | menor | `public/js/portada.js:20` | Lo que está en el 12 % inferior de la primera pantalla no se ve hasta desplazar. Medido a 390×932: la segunda fila del anaquel, casi entera a la vista, sigue oculta | Mostrar al cargar lo que ya está dentro de la ventana |
| R14 | menor | `public/styles/portada.css:186-192`, `:224` | Sin JavaScript, M-1 y M-4 sí se mueven; el acta pide el dibujo quieto | Condicionarlas a `.js` o corregir el acta |
| R15 | menor | `src/server/pages/parts/busca-portada.tsx:25-36` | Sin JavaScript, el error de búsqueda vacía puede no anunciarse al cargar | `autofocus` en el campo con error |
| R16 | menor | `public/styles/portada.css:155-158` | A 900 px, los nombres de "Lo que más se pide" se parten en tres líneas | Columnas más flexibles entre 900 y 1199 px |
| R17 | menor | `public/styles/catalogo.css:237` | "Ver pieza→" sale sin espacio en catálogo y resultados | `gap` en `.ver` |
| R18 | menor | `docs/design/system.md:285-287`, `:328` | Los íconos siguen como pendientes y la portada apunta al candidato anterior | Actualizar ambas filas |
| R19 | menor | `scripts/og-images.ts:58`, `src/server/routes/home.tsx:60` | El título y el `alt` de la imagen al compartir no siguen la regla del sistema (título de la página) | Alinearlos o anotar la excepción en `system.md` |
| R20 | menor | `test/home-seo.test.ts`, `test/catalog-search.test.ts` | `/?…` y `/buscar` con moto no prueban título, descripción y canónica completos | Completar los dos casos |
| R21 | menor | `src/server/routes/home.tsx`, `src/server/routes/catalog.tsx:238` | Sin límite de visitas ni caché, un abuso gastaría la cuota diaria de D1; `/buscar` no tiene límite de tiempo. Hoy todo es local | Anotarlo en "Antes de publicar" y dar a `/buscar` el mismo límite |
| R22 | menor | `src/server/routes/home.tsx:27-38` | Al pasar los 2 s se responde, pero las lecturas pendientes siguen | No lanzar más consultas tras el límite |
| R23 | menor | `.semgrep/rules.yml` | Ninguna regla vigila `raw()`; sus tres usos actuales son seguros | Prohibirlo fuera de `layout.tsx` |
| R24 | menor | `src/server/routes/catalog.tsx:226-259` | La resolución de la moto repite lo de `/catalogo` | Una sola función |
| R25 | menor | `src/server/pages/parts/local.tsx:17` | El rótulo "Motos y cuatrimotos" está escrito a mano | Leerlo de `NEGOCIO` |

**Descartado:** "la nota de la foto de la calle se corta en ventanas bajas" (WCAG 1.4.10). Medido a 320×256, 390×500, 667×375, 844×390 y 1280×600: el título y el final del párrafo quedan a la vista al desplazarse.

## Preparación para release
- Rollback factible: sí, `wrangler rollback`; el índice puede quedarse. Aún no hay despliegue configurado.
- Migraciones compatibles con la versión anterior: sí, `0003` solo añade un índice.
- Docs actualizadas: `architecture.md`, `deployment.md`, `observability.md` y `seo.md` sí; `design/system.md`, falta R18.
- Antes de publicar: datos reales del negocio y las funciones que anuncian las promesas, ya anotado en `docs/deployment.md`.

## Tareas añadidas
- T052, T053 ← R1
- T056 ← R2
- T058 ← R3
- T054, T055 ← R4
- T056 ← R5
- T056 ← R6
- T059 ← R7
- T056, T057 ← R13
- T056, T057 ← R17
- T060 ← R18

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
