---
spec: 002-portada-tienda
status: approved
constitution_version: 1.0.0
created: 2026-12-22
---

# Plan · 002 Portada de la tienda

## Enfoque técnico
La raíz deja de responder "en construcción" y pasa a ser una página del Worker con JSX de Hono, igual que
el catálogo (ADR 0005): mismo `Layout`, mismos renglones, sellos y campos de moto. Lo propio de la portada
son su hoja de estilos, el dibujo del local y un script de movimiento de unos 2 KB. Los datos del negocio
(horario, dirección, teléfono, servicios, promesas y destacados) viven en un solo archivo de configuración.
De la base salen tres cosas: las motos, las categorías y "Lo que más se pide"; si la base falla, la página
sale completa sin ellas. El formulario de la portada va a `/buscar`, que ahora entiende texto, moto o los
dos a la vez.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec y diseño aprobados (2026-12-14); ajustados el 2026-12-22 con las decisiones del usuario | manual: `python .ai/bin/aidd.py drift` |
| P2 Test primero | ✅ | Cada cambio tiene su test en Trazabilidad, que se escribe antes | manual: orden de `tasks.md` y `/review` |
| P3 Dependencias | ✅ | Solo `axe-core` 4.14.1, de desarrollo y ya presente por `lighthouse` ([ADR 0007](../../adr/0007-axe-accesibilidad.md)) | test: `test-node/deps.test.ts`; lint: `check-deps.mjs` |
| P4 Secretos | ✅ | La configuración del negocio es pública; no hay secretos nuevos | lint: gitleaks en `pnpm security` |
| P5 Arquitectura con ADR | ✅ | Sigue los ADR 0005 y 0006; ADR 0007 para axe | manual: `/analyze` |
| P6 Producción con aprobación | ✅ | Sin despliegue configurado; `/release` sigue exigiendo la aprobación | manual: `/release` |
| P7 Rollback | ✅ | Ver Rollout | manual: `/review` |
| P8 Migraciones | ✅ | `0003` solo crea un índice (expand); la versión anterior lo ignora | test: `test/migrations.test.ts` |
| P9 Autorización | ✅ | Ninguna ruta nueva: `/` y `/buscar` ya están en `PUBLIC_ROUTES`; los íconos son archivos estáticos | test: `test/routes-registry.test.ts` |
| P10 Entrada validada | ✅ | `/` y `/buscar` leen sus parámetros con zod; SQL preparado | test: `test/home-abuse.test.ts`, `test/catalog-search.test.ts`; lint: regla de SQL existente |
| P11 Centavos | ✅ | Importes con `formatMxn` en el renglón compartido | test: `test/home-page.test.ts` |
| P12 Existencias por movimientos | ✅ | Ventas y disponibilidad se calculan sumando movimientos; no se guarda ningún total | test: `test/home-top.test.ts` |
| P13 Auditoría | ➖ | La portada solo lee (spec → Auditoría) | — |
| P14 Logs | ✅ | El fallo de lectura se registra con `request_id`, ruta y tipo de error, sin parámetros | test: `test/home-unavailable.test.ts` |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Sin servicios ni recursos de terceros. El índice evita leer toda la tabla de movimientos en cada visita, que cuenta para el límite diario de D1; las categorías se leen sin contar productos | test: `test/home-page.test.ts` (ningún recurso de otro origen), `test/home-top.test.ts` (la consulta usa el índice), `test/home-unavailable.test.ts` (número de consultas) |
| P18 Vulnerabilidades y amenazas | ✅ | Modelo de amenazas abajo; `pnpm audit` sin hallazgos altos (2026-12-22) | test: TM1–TM6; SCA en CI |
| P19 Contrato | ✅ | Reutiliza `ProductListItem` y `CatalogQuery`; `HomeQuery` va en `src/shared/schemas` | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | axe sin violaciones serias ni críticas, Lighthouse 100 en portada y catálogo, y contraste ≥ 4.5:1 contando la opacidad en toda la escena de "Cuenta clara" | test: `test-node/lighthouse.test.ts`; manual: `evaluate.mjs` y recorrido con teclado |
| P21 Solo el sistema de diseño | ✅ | Los cambios del acta entran primero en `system.md` y `tokens.css`; los íconos, los dibujos en JSX y la tarjeta usan solo colores del sistema; ningún retraso literal | lint: stylelint; test: `test-node/design-assets.test.ts`, `test-node/tokens.test.ts` |
| P22 SEO técnico | ✅ | HTML completo sin JS, título y descripción propios, canónica absoluta, `noindex` fuera de producción y con parámetros | test: `test/home-seo.test.ts`, `test/robots.test.ts`, `test-node/lighthouse.test.ts` (SEO ≥ 90) |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `docs/design/system.md`, `docs/design/system.html` | Primera tarea: tabla "Cambios a incorporar al sistema" de [design.md](design.md) | bajo |
| `public/styles/tokens.css` | `--text-display`, su interlineado, las duraciones 160, 360, 500, 700, 900 y 1400 ms, la opacidad 0.65 y todas las medidas propias de c7 que stylelint no admite como literal (láminas de 48 y 72 px, columnas, alturas de foto y de escena, anchos máximos) | bajo |
| `migrations/0003_ventas_por_fecha.sql` (nuevo) | Índice `inventory_movements(kind, created_at)` | bajo |
| `src/shared/config/negocio.ts` | Descripción, dirección por partes, horario, teléfono, servicios, promesas, slugs destacados y anaquel, y la marca `datosDePrueba` | bajo |
| `src/shared/schemas/catalog.ts` | `HomeQuery` (`busqueda`: solo `vacia`; lo demás se ignora) | bajo |
| `src/server/catalog/repository.ts` | `topProducts()` y `homeCategories()` (nuevos; la segunda no cuenta productos); `searchCatalog()` acepta `moto`; la condición por moto se comparte con `listCatalog()` | medio: toca la búsqueda de la 003 |
| `src/server/routes/catalog.tsx` | `/buscar` atiende texto, moto o ambos (tabla de Contratos); la resolución de la moto se comparte con `/catalogo` | medio: cambia el contrato de la 003 |
| `src/server/pages/buscar.tsx` | Encabezado y enlace cuando la búsqueda lleva moto; aviso si la moto quedó a medias; el campo "Buscar otra vez" conserva la moto | medio |
| `src/server/routes/home.tsx` (nuevo) | `GET /`: lee motos, categorías y más pedidos; si la base falla, responde 200 sin ellos y lo registra | medio |
| `src/server/pages/portada.tsx` (nuevo) y `parts/local.tsx`, `parts/busca-portada.tsx` (nuevos) | Pantalla del candidato c7 y sus estados | medio |
| `src/server/pages/parts/filtro-moto.tsx`, `parts/renglon.tsx` | Extraer los tres campos de moto; nivel de encabezado del renglón (`h2` o `h3`) y variante de la portada | bajo |
| `src/server/pages/layout.tsx` | Íconos y `theme-color` en todas las páginas; hoja de estilos y script de cabecera por página; imagen general de la portada; menú con Servicios (solo si hay lista) y Dónde estamos en la portada; dirección del pie rotulada mientras sea de prueba | medio: lo usan todas las páginas |
| `src/server/app.ts` | `/` pasa a la portada | bajo |
| `src/server/pages/construccion.ts`, `public/styles/construccion.css`, `test/construccion-page.test.ts` | Se eliminan; lo que siga vigente de su prueba pasa a `test/home-page.test.ts` | bajo |
| `public/styles/portada.css`, `public/js/portada.js` (nuevos) | Estilos y movimiento M-1 a M-6 del candidato c7 | medio |
| `public/img/portada/` (nuevo) | Las dos fotos de muestra en dos tonos, con `data-origen="muestra"` al usarlas | bajo |
| `public/favicon.svg`, `favicon-32.png`, `favicon.ico`, `apple-touch-icon.png` (nuevos) y `scripts/icons.ts` (nuevo) | Íconos dibujados desde el SVG del diseño con resvg y guardados en el repositorio | bajo |
| `scripts/og-images.ts` | Variante `portada` (`public/og/portada.png`) y relleno lateral de 72 px en todas las tarjetas | bajo |
| `package.json`, `scripts/check-deps.mjs`, `test-node/deps.test.ts` | `axe-core` y el ADR 0007 | bajo |
| `vite.config.ts` | `SIN_BASE=1` arranca el servidor de desarrollo con una base vacía en memoria, para ver los estados de base caída | bajo |
| `test-node/browser.ts` (nuevo), `test-node/lighthouse.test.ts` | Pestañas de Chrome para axe y para las pruebas de la portada en navegador | medio: necesita antes la ficha `fix/limpieza-lighthouse` |
| `test/`, `test-node/` | Pruebas nuevas y ajuste de `robots`, `migrations`, `catalog-search`, `catalog-performance`, `contrast`, `design-assets` y `og-images` | bajo |

## Contratos y datos

### `GET /`
| Dirección | Respuesta |
|---|---|
| `/` | 200, portada |
| `/?busqueda=vacia` | 200, con el error junto al campo; `noindex` y canónica a `/` |
| `/?cualquier=cosa` | 200, la misma portada; `noindex` y canónica a `/` |
| Base de datos caída o sin respuesta en 2 s | 200 con selector vacío, sin "Lo que más se pide" y con el anaquel de la configuración |

### `GET /buscar` (amplía la 003)
| `q` | Moto | Respuesta |
|---|---|---|
| vacío | ninguna | Como hoy: a `/?busqueda=vacia#buscar` si viene de la portada; si no, a `/catalogo` |
| vacío | marca, o marca y modelo, o completa | 302 a `/catalogo` con esos parámetros: el catálogo sigue pidiendo lo que falte, sin JavaScript |
| con texto | ninguna | Como hoy |
| con texto | completa | Piezas que coinciden **y** le quedan a esa moto, incluidas las universales; "Resultados para «balatas»", "Para tu Italika FT150 2020" y enlace "Ver para todas las motos". Sin coincidencias: "No encontramos «balatas» para tu Italika FT150 2020" con el mismo enlace |
| con texto | a medias | Resultados del texto, con el aviso "Mostramos piezas de todas las motos" y enlace para terminar de elegir en `/catalogo` |

- La moto se valida como en `/catalogo`: marca o modelo inexistente, modelo sin marca o año sin modelo → 404
  propia; un modelo de otra marca se ignora.
- Un año fuera del rango del modelo cuenta como moto a medias: resultados del texto con el aviso.
- "Buscar otra vez" y la paginación conservan la moto; el enlace "Ver para todas las motos" la quita.
- `/buscar` sigue con `noindex` siempre.

### "Lo que más se pide"
`topProducts(db, { includeDemo, featured, now })` → hasta 6 `ProductListItem`:
1. Unidades netas de los últimos 30 días: suma con signo invertido de `venta`, `cancelacion` y
   `devolucion`; solo cuentan los productos con total mayor que 0. Orden: unidades, nombre, id.
2. Si faltan, se completa con los slugs `destacados` de la configuración, en su orden y sin repetir.
3. Siempre activos, con existencia y, en producción, sin datos de prueba. Lista vacía → sin sección.

La cantidad vendida se queda dentro de la consulta: `ProductListItem` no la tiene.

### Migración `0003_ventas_por_fecha.sql`
```sql
CREATE INDEX inventory_movements_kind_date ON inventory_movements (kind, created_at);
```

### Configuración del negocio
```ts
datosDePrueba: true            // rotula los datos del negocio en cualquier entorno mientras sea true
descripcion, direccion { calle, colonia, … }, telefono { texto, internacional }
horario: [{ dias: ['Monday', …], texto: 'Lunes a viernes', abre: '09:00', cierra: '18:00' }, …]
promesas: [{ titulo, detalle }], servicios: string[], destacados: string[]
anaquel: [{ slug, nombre, dibujo }]
```
La página y los datos estructurados `AutoRepair` leen el mismo objeto; una prueba comprueba que el texto
visible de días y teléfono equivale a su valor para buscadores. Las promesas son las tres de c7: "Envío gratis
en zona centro", "Paga con tarjeta o en efectivo en tienda" y "Pregunta antes de comprar".

Rótulos: en la portada, "Datos de prueba" junto a los datos del taller. En el pie de todas las páginas, la
dirección lleva "(dato de prueba)", como hoy. El aviso "Datos de prueba: productos, precios…" del catálogo
sigue saliendo solo en local y staging (003 CA10).

### Pantalla
Sigue el candidato [c7](design/candidatos/c7-portada.html) y sus estados, con estas precisiones:
- **Anaquel:** las primeras seis categorías reales (Llantas, Balatas, Baleros, Aceites, Filtros y Bujías), con
  los dibujos del catálogo. El candidato mostraba "Piezas de motor" y "Tornillería", que no existen y
  darían 404. Con la base disponible solo se enlazan categorías que existan.
- **"Ver pieza":** el nombre accesible empieza por el texto visible, como en el catálogo (axe lo marcó en c7).
- **Búsqueda vacía:** `portada.js` pone el foco en el campo. Sin JavaScript la página abre en `#buscar` con
  el mensaje visible. No se usa `autofocus`, que los navegadores ignoran si la dirección trae `#`.
- **Movimiento:** `portada.js` va en la cabecera sin `defer`: marca la página al instante (sin parpadeo) y
  prepara el resto al terminar de cargar el HTML. No hay estilos ni scripts en línea (CSP). El avance de cada
  renglón y sello lo escribe el script; la hoja de estilos no declara propiedades propias (regla de P21).
- **"Cuenta clara":** los renglones empiezan con opacidad 0.65 y ningún texto baja de 4.5:1 en la escena.

## Estrategia de pruebas
- **Worker (Vitest):** `test/home-page.test.ts`, `test/home-seo.test.ts`, `test/home-abuse.test.ts`,
  `test/home-unavailable.test.ts`, `test/home-top.test.ts` y `test/negocio.test.ts`; se amplían
  `test/catalog-search.test.ts`, `test/migrations.test.ts`, `test/robots.test.ts` y
  `test/catalog-performance.test.ts`.
- **Node:** `test-node/icons.test.ts` (tamaños, y que los PNG guardados salen del SVG),
  `test-node/og-images.test.ts`, `test-node/design-assets.test.ts` (colores; en `portada.css` solo se
  animan `transform`, `opacity` y `clip-path`, y hay versión reducida).
- **Navegador (Chrome del sistema, en `test-node/lighthouse.test.ts`):** axe en portada (reposo, búsqueda vacía
  y sin base) y en las páginas del catálogo a 390 y 1440 px; primera pantalla a 390, 900, 1024 y
  1440 px (CA1) y campo "Año" entero a 900 y 1024 px; contraste con opacidad en "Cuenta clara" al inicio y a la
  mitad de la escena; selector en cadena
  (CA2); foco del error (CA3); Lighthouse en `/`. Comparte servidor y Chrome con lo que ya existe.
- **Diseño:** `evaluate.mjs` con los tres archivos `design/criterios*.json` sobre la página servida, y
  comparación con c7. El estado sin base se sirve con `SIN_BASE=1 pnpm exec vite dev` (comprobado el
  2026-12-22: `/catalogo` responde su 503).

## Modelo de amenazas
La portada no pide datos ni sesión. Entradas externas: la dirección de `/`, los parámetros de `/buscar` y
los textos de productos que escribirá el panel.

| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Tampering: marcado guardado en nombre, nº de parte o compatibilidad que se ejecuta en la portada | A05:2025 Injection | `portada.tsx`, `renglon.tsx` | JSX escapa el texto; la vista previa y el JSON-LD solo usan la configuración | `test/home-abuse.test.ts` |
| TM2 | Tampering: inyección por `q`, `marca`, `modelo` o `anio` en la búsqueda combinada | A05:2025 Injection | `catalog.tsx`, `repository.ts` | `CatalogQuery` y consultas preparadas | `test/catalog-search.test.ts` |
| TM3 | Information disclosure: ventas, costos, existencias, productos inactivos o agotados | A01:2025 Broken Access Control | `topProducts()` | Columnas explícitas; el total vendido no sale de la consulta; filtro de activos con existencia | `test/home-abuse.test.ts` |
| TM4 | Information disclosure: detalles internos cuando la base falla | A10:2025 Mishandling of Exceptional Conditions | `home.tsx` | Respuesta normal sin esa sección; el detalle solo va al log | `test/home-unavailable.test.ts` |
| TM5 | DoS: cargar la portada en bucle agota las lecturas de D1 o la deja esperando | A06:2025 Insecure Design | `home.tsx`, migración 0003 | Número fijo de consultas, índice por tipo y fecha, y límite de 2 s | `test/home-top.test.ts`, `test/home-unavailable.test.ts` |
| TM6 | Tampering: variantes de la dirección que crean portadas duplicadas o redirecciones a otro sitio | A06:2025 Insecure Design | `home.tsx`, `catalog.tsx`, `robots.ts` | Parámetros ajenos ignorados; canónica fija; las redirecciones solo usan rutas propias y valores validados | `test/home-abuse.test.ts`, `test/catalog-search.test.ts` |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: primera pantalla con el negocio, sin buscador, y "Catálogo" en el menú | `portada.tsx`, `local.tsx`, `portada.css` | `test-node/lighthouse.test.ts` (posiciones a 390, 900, 1024 y 1440 px), `test/home-page.test.ts` (orden) · verificación manual: `evaluate.mjs` con `criterios.json` contra `c7-portada.html` a 390, 900, 1024 y 1440 px |
| CA2: selector en cadena y resultados por moto, también sin JavaScript | `busca-portada.tsx`, `filtro-moto.js`, `catalog.tsx` | `test-node/lighthouse.test.ts` (en navegador), `test/catalog-search.test.ts` (redirecciones sin JS) |
| CA3: búsqueda por texto, sola o con la moto elegida; vacía, se queda en la portada con el mensaje anunciado | `busca-portada.tsx`, `portada.js`, `home.tsx` | `test/home-page.test.ts`, `test/catalog-search.test.ts`, `test-node/lighthouse.test.ts` (foco) · verificación manual: `evaluate.mjs` con `criterios-busqueda-vacia.json` |
| CA4: hasta 6 más vendidos en 30 días, completados con destacados; sin ellos, no hay sección | `repository.ts`, `negocio.ts`, `portada.tsx` | `test/home-top.test.ts`, `test/home-page.test.ts` |
| CA5: promesas, horario, dirección, teléfono y WhatsApp desde la configuración | `negocio.ts`, `portada.tsx` | `test/negocio.test.ts`, `test/home-page.test.ts` |
| CA6: título, descripción, canónica, un `h1`, vista previa y datos de negocio local iguales a los visibles | `layout.tsx`, `home.tsx`, `og-images.ts` | `test/home-seo.test.ts`, `test/robots.test.ts`, `test-node/og-images.test.ts` · verificación manual: abrir `og/portada.png` contra `design/compartir-general.html` |
| CA7: monograma en la pestaña, ícono de iOS, color de tema y `/favicon.ico` sin 404 | `layout.tsx`, `icons.ts`, `public/` | `test-node/icons.test.ts`, `test/home-seo.test.ts`, `test-node/lighthouse.test.ts` (`/favicon.ico` 200) · verificación manual: pestaña clara y oscura en Chrome |
| CA8 (abuso): marcado en un producto se ve como texto | páginas `.tsx` | `test/home-abuse.test.ts` |
| CA9 (abuso): sin datos internos ni portadas duplicadas | `repository.ts`, `home.tsx`, `robots.ts` | `test/home-abuse.test.ts` |
| CA10: base caída → portada sin productos y fallo en el log | `home.tsx`, `portada.tsx` | `test/home-unavailable.test.ts` · verificación manual: `evaluate.mjs` con `criterios-sin-base.json` |
| CA11: servicios informativos desde la configuración; lista vacía, sin sección | `negocio.ts`, `portada.tsx` | `test/home-page.test.ts` |
| TM1 | `portada.tsx`, `renglon.tsx` | `test/home-abuse.test.ts` |
| TM2 | `catalog.tsx`, `repository.ts` | `test/catalog-search.test.ts` |
| TM3 | `repository.ts` | `test/home-abuse.test.ts` |
| TM4 | `home.tsx` | `test/home-unavailable.test.ts` |
| TM5 | `home.tsx`, `0003_ventas_por_fecha.sql` | `test/home-top.test.ts`, `test/home-unavailable.test.ts` |
| TM6 | `home.tsx`, `catalog.tsx`, `robots.ts` | `test/home-abuse.test.ts`, `test/catalog-search.test.ts` |
| CA3, búsqueda combinada de texto y moto | `catalog.tsx`, `repository.ts`, `buscar.tsx` | `test/catalog-search.test.ts`, `test-node/lighthouse.test.ts` (axe) · verificación manual: `evaluate.mjs` con los `criterios-resultados.json` de la 003 |
| Movimiento M-1, M-2, M-3, M-5 y M-6, con versión reducida y sin JavaScript | `portada.css`, `portada.js` | `test-node/design-assets.test.ts` · verificación manual: `evaluate.mjs` K14 y K16, y capturas reducida y sin JS contra las de c7 |
| K11: campo "Año" entero a 900 y 1024 px | `portada.css` | `test-node/lighthouse.test.ts` |
| Contraste ≥ 4.5:1 durante la escena de "Cuenta clara" (P20) | `portada.css`, `portada.js` | `test-node/lighthouse.test.ts` |
| Movimiento M-4 (solo puntero fino) | `portada.css` | `test-node/design-assets.test.ts` · verificación manual: apuntar al anaquel a 1440 px |
| RNF: WCAG 2.2 AA con teclado | páginas | `test-node/lighthouse.test.ts` (axe) · verificación manual: recorrido con teclado a 390 y 1440 px |
| RNF: usable sin JavaScript | páginas, formulario `GET` | `test/home-page.test.ts`, `test/catalog-search.test.ts` |
| RNF: Lighthouse SEO ≥ 90 y Accesibilidad 100 a 390 y 1440 px | páginas | `test-node/lighthouse.test.ts` |
| RNF: peso ≤ 450 KB, JS ≤ 100 KB, CLS ≤ 0.1 | `public/`, `portada.tsx` | verificación manual: `evaluate.mjs` K5, K6 y K7 |
| RNF: ningún recurso de terceros | páginas, `public/` | `test/home-page.test.ts` |
| RNF: solo `/` indexable y canónica única | `robots.ts`, `home.tsx` | `test/home-seo.test.ts`, `test/robots.test.ts` |
| Rendimiento con 2,000 productos: p95 < 500 ms en `/` y en la búsqueda combinada | `repository.ts` | `test/catalog-performance.test.ts` |

## Observabilidad
La spec no toca datos sensibles, autenticación ni permisos; reutiliza un log existente.
- Logs: `catalog.unavailable` → `error` → `request_id`, `route: '/'`, `error_name` (`TimeoutError` si pasó
  el límite de 2 s). Es el mismo evento del catálogo, para vigilar uno solo.
- Eventos de auditoría: no aplica (solo lectura).
- Métricas y alertas: ninguna nueva. Como la portada responde 200 aunque la base falle, ese log es la única
  señal del problema.
- Cómo se verifica tras el deploy: sin despliegue configurado; en staging, `GET /` 200 con "Lo que más se
  pide" y ningún `catalog.unavailable` con `route: '/'`.

## Descubribilidad
| Ruta | Indexable | Título | Descripción | Canónica | Sitemap | Datos estructurados | Test |
|---|---|---|---|---|---|---|---|
| `/` | sí, en producción, con `SITE_URL` y sin parámetros | "Refaccionaria · Refacciones para tu moto" | propia | `SITE_URL/` | sí (ya está, 003) | `AutoRepair` (nombre, dirección, horario, teléfono, URL e imagen) | `test/home-seo.test.ts` |
| `/?…` | no | la misma | la misma | `SITE_URL/` | no | los mismos | `test/home-seo.test.ts` |
| `/buscar` con moto | no (sin cambios) | "Resultados para «…» · Refaccionaria" | propia | `SITE_URL/catalogo` | no | — | `test/catalog-search.test.ts` |

- Imagen para compartir: `/og/portada.png`, 1200×630, dibujada en `predev` y `prebuild` por `og-images.ts`.
- Brechas que atiende: SE1.a, SE1.b y SE2.a, dentro.

## Rollout
- Feature flag: no aplica. Reemplaza una página provisional que nadie usa todavía.
- Orden de despliegue: sin despliegue configurado (`deploy.strategy: none`). Al configurarlo: migración
  `0003` → `pnpm build` → Worker.
- Compatibilidad: el índice no afecta a la versión anterior del Worker.
- Rollback: `wrangler rollback`; vuelve la página "en construcción" y la búsqueda solo por texto. El índice
  puede quedarse.
- Antes de publicar: datos reales del negocio (`datosDePrueba: false`) y las funciones que prometen las
  promesas (envío por código postal, pago en línea y apartado), que llegan con el objetivo 3.
- Métricas a vigilar tras el deploy: 5xx y latencia p95 en `/` y `/buscar`, y logs `catalog.unavailable`.

## Decisiones (→ ADR si son arquitectónicas)
- **Texto y moto se combinan en la búsqueda** (decisión del usuario, 2026-12-22). Cambia `/buscar`, que es de
  la 003, así que la spec declara `extends: [001, 003]`. Usa piezas visuales que ya existen, sin valores nuevos.
- **Las fotos de muestra también salen en producción**, rotuladas, hasta tener las reales (decisión del
  usuario, 2026-12-22). La spec (K10) y [design.md](design.md) ya lo recogen. La licencia de Pexels, enlazada en
  `design/img/LICENCIAS.md`, se vuelve a leer antes de publicar.
- **axe entra en esta spec** (decisión del usuario, 2026-12-22) → [ADR 0007](../../adr/0007-axe-accesibilidad.md).
  Comprobado con una prueba de concepto el 2026-12-22. Cierra 001/R8.
- **Una sola spec con 11 criterios** (decisión del usuario, 2026-12-22).
- **Destacados en la configuración**, no en la base: la spec dice que hasta el panel se cambian ahí. El panel
  añadirá la columna cuando exista. En local y staging se listan seis productos de prueba.
- **Ventas netas:** una venta cancelada o devuelta no cuenta. Opciones: contar solo `venta` (más simple, pero
  premia lo que se devuelve) o el neto; se elige el neto.
- **Índice por tipo y fecha:** sin él, cada visita leería todos los movimientos, y el plan gratuito de D1
  limita las lecturas por día (P17).
- **Límite de 2 s a la base:** "no responde" también puede ser que se quede esperando. Pasado ese tiempo la
  portada sale sin productos.
- **Íconos guardados en el repositorio**, no generados en cada build: cambian casi nunca y una prueba
  comprueba que salen del SVG. `favicon.ico` es el PNG de 32 px en su contenedor. Comprobado el
  2026-12-22: resvg los dibuja en 0.9 y 4.3 KB.
- **Fuentes:** ya son propias desde la 003; aquí no hay nada que hacer (001/R25).
- **Línea base de dependencias:** `pnpm audit --audit-level=high` sin vulnerabilidades (2026-12-22).

## Impacto en arquitectura
- `docs/architecture.md`: la fila `lang="es-MX"` deja de citar la prueba de la página provisional; Páginas públicas (la raíz es la portada), Rutas (`home.tsx`), Catálogo (más pedidos y
  búsqueda con moto), Configuración del negocio, Estilos y recursos, Migraciones y Herramientas (`icons.ts`).
- `docs/seo.md`: inventario de `/`, SE1 y SE2 implementadas y las líneas sin actualizar de 003/R33.
- `docs/deployment.md`: migración `0003` y la lista "Antes de publicar".
- `docs/roadmap.md`: se cierran 001/R8, 001/R16, 001/R25 y las observaciones del evaluador; se añade sustituir las dos
  fotos de muestra.

## Riesgos y mitigaciones
- **Datos de prueba en producción** (dirección y horario falsos, también para Google): mientras
  `datosDePrueba` sea `true` salen rotulados, y `docs/deployment.md` exige los reales antes de publicar. El
  código no impide desplegar con ellos: lo frena la aprobación humana de `/release`.
- **Promesas sin función:** la portada habla de envíos y pagos que aún no existen. Aceptable en local; no debe
  publicarse antes del objetivo 3.
- **`Layout` lo usan todas las páginas:** las pruebas de la 003 deben seguir en verde sin cambiarse, salvo las
  de `/buscar` que este plan amplía.
- **Las escenas de scroll en celulares lentos:** se pausan fuera de pantalla y solo mueven propiedades baratas;
  con movimiento reducido no corren.
- **Conflicto con `fix/limpieza-lighthouse`:** toca `lighthouse.test.ts` y el roadmap; debe estar en `main`
  antes de `/implement`.
