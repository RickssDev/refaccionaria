---
spec: 006-rediseno-visual
status: approved         # aprobado por el usuario el 2026-12-28
constitution_version: 1.0.1
created: 2026-12-24
---

# Plan · 006 Rediseño visual de la tienda y el panel

## Enfoque técnico
Se cambian la capa de presentación y muy poco más: las páginas siguen siendo HTML del Worker con JSX de Hono, con
las mismas rutas, permisos y consultas. Primero se sustituyen los tokens (sistema 2.0.0) y se crea una hoja común,
`base.css`, con el encabezado, la tarjeta de pieza, los campos, los botones y los avisos; después cada grupo de
pantallas pasa al diseño aprobado ([`c3`](design.md)). El buscador vive en el encabezado de todas las páginas
públicas, así que desaparecen los que tenían la portada y los resultados, y la búsqueda vacía lleva siempre al
catálogo. No hay migraciones, paquetes ni JavaScript nuevos: el menú y el filtro del celular se abren con
`<details>`. Todo va en una rama y se libera junto, para que nunca convivan dos diseños. Mientras dura el trabajo, las
pantallas que faltan toman sus estilos viejos de una hoja temporal, `retiro.css`, que se borra al terminar el panel.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec y diseño aprobados el 2026-12-24 | manual: `python .ai/bin/aidd.py drift` |
| P2 Test primero | ✅ | Cada cambio tiene su prueba en Trazabilidad. Las que fijaban el diseño anterior se reescriben antes que la pantalla; las de comportamiento no se relajan | manual: orden de `tasks.md` y `/review` |
| P3 Dependencias | ✅ | Ningún paquete. La letra Saira son dos archivos verificados ([ADR 0010](../../adr/0010-direccion-atardecer-y-saira.md)) | lint: `check-deps.mjs`; test: `test-node/fuentes.test.ts` (SHA-256 y licencia) |
| P4 Secretos | ✅ | No hay secretos nuevos | lint: gitleaks en el CI (`pnpm security`) |
| P5 Arquitectura con ADR | ✅ | ADR 0010: dirección visual, letra y recursos de terceros. No añade servicios | manual: `/analyze` |
| P6 Producción con aprobación | ✅ | Sin despliegue configurado; `/release` sigue exigiendo la aprobación | manual: `/release` |
| P7 Rollback | ✅ | Ver Rollout: basta volver a la versión anterior del Worker | manual: `/review` |
| P8 Migraciones | ➖ | No cambia la base de datos | — |
| P9 Autorización en el servidor | ✅ | Rutas y permisos sin cambios; el encabezado público no enlaza a ningún panel | test: `test/access-matrix.test.ts`, `test/routes-registry.test.ts`, `test/encabezado.test.ts` |
| P10 Entrada validada | ✅ | El buscador usa `parseCatalogQuery`; se retiran `origen` y `busqueda`. Ningún SQL nuevo | test: `test/catalog-query.test.ts`, `test/catalog-abuse.test.ts`; lint: reglas de SQL |
| P11 Dinero en centavos | ✅ | Los precios siguen pasando por `formatMxn` | test: `test/catalog-pages.test.ts` (importe exacto en la tarjeta) |
| P12 Existencias por movimientos | ✅ | Solo lectura: la tarjeta dice "Agotado" con el mismo dato | test: `test/catalog-pages.test.ts` |
| P13 Auditoría | ✅ | No cambian las operaciones de personal ni sus eventos | test: `test/audit.test.ts` |
| P14 Logs | ✅ | Ningún log nuevo; el texto buscado sigue fuera de ellos | test: `test/catalog-unavailable.test.ts`, `test/home-unavailable.test.ts` |
| P15 Pagos | ➖ | No toca pagos | — |
| P16 Chatbot | ➖ | No toca el chatbot | — |
| P17 Costo cero | ✅ | Letra, fotos y logotipos servidos desde el propio sitio | test: "ningún recurso de otro origen" en `test/home-page.test.ts` y `test/catalog-pages.test.ts` |
| P18 Vulnerabilidades y amenazas | ✅ | `pnpm audit` sin hallazgos (2026-12-24); modelo de amenazas abajo | lint: `pnpm audit` y osv-scanner en el CI |
| P19 Contrato compartido | ✅ | El cambio de parámetros se hace en `src/shared/schemas/catalog.ts` | lint: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | Contraste, foco también sobre negro, 320 px y toque de 44 px (más de lo que pide axe) | test: axe, también con el menú y el filtro abiertos, y Lighthouse 100 en `test-node/lighthouse.test.ts` y `test-node/account-pages.test.ts`; toque de 44 px y 320 px en `test-node/diseno-navegador.ts`; `test-node/contrast.test.ts` |
| P21 Solo el sistema de diseño | ✅ | Primera tarea: `system.md` 2.0.0 y `tokens.css`. La última quita los tokens en retiro | lint: Stylelint; test: `test-node/tokens.test.ts`, `test-node/design-assets.test.ts`, `test-node/paleta.test.ts` |
| P22 SEO en rutas públicas | ✅ | No cambian títulos, descripciones, canónicas ni qué se indexa | test: `test/home-seo.test.ts`, `test/catalog-seo.test.ts`; Lighthouse SEO ≥ 90 |

Resultado: 19 cumplen, 3 no aplican y ninguno se viola.

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `docs/design/system.md`, `system.html`, `creative-direction.md`, `anti-cliches.md`, `public/styles/tokens.css` | Primera tarea: "Cambios a incorporar al sistema" de [design.md](design.md). Los tokens viejos que aún usa alguna página quedan en una tabla "En retiro (006)" hasta la última tarea | medio: afecta a todo el sitio |
| `public/fonts/` | Saira 800 (`woff2`, `woff`) y su licencia en `OFL.txt` | bajo |
| `public/styles/base.css` (nuevo) | Lo común: texto, encabezado, menú, franjas, pie, botones, campos, etiquetas, avisos, migas, paginación y tarjeta de pieza | alto: la cargan todas las páginas |
| `public/styles/catalogo.css`, `portada.css`, `acceso.css` | Se reescriben; cada página carga solo la suya | medio |
| `public/styles/retiro.css` (temporal) | El `catalogo.css` de hoy, sin lo que ya da `base.css`: hojas, renglones, sellos y cabeceras viejas. `layout.tsx` la enlaza en toda página que no diga que ya está rediseñada; la tarea que compone una página la quita ahí y pone su hoja propia. Se borra con la última | bajo: no llega a la versión |
| `src/shared/config/negocio.ts` | `tipos` (los 8, con slug y nombre) sustituye a `anaquel`; salen `dibujo` y el orden viejo | bajo |
| `src/shared/schemas/catalog.ts` | Se retiran `origen`, `HomeQuery` y `parseHomeQuery` | medio: contrato |
| `src/server/pages/layout.tsx` | Carga `base.css` y la página su hoja (hoy enlaza `catalogo.css` para todas); precarga Saira; color de tema `--color-bar`; `Layout` recibe el tipo actual, el texto buscado y la moto | alto: todas las páginas |
| `src/server/pages/parts/encabezado.tsx`, `pie.tsx`, `iconos.tsx`, `cielo.tsx`, `marcas.tsx` (nuevos) | Encabezado con buscador, menú y tipos; pie; íconos en línea; cielo con siluetas; logotipos con el nombre como respaldo | medio |
| `src/server/pages/parts/tarjeta.tsx`, `etiquetas.tsx`, `tipos.tsx` (nuevos) | Sustituyen a `renglon.tsx`, `sello.tsx` e `indice.tsx` | medio |
| `src/server/pages/parts/filtro-moto.tsx`, `migas.tsx`, `paginacion.tsx` | Aspecto nuevo; el filtro puede conservar el texto buscado | medio |
| `src/server/pages/catalogo.tsx`, `buscar.tsx`, `ficha.tsx`, `no-encontrado.tsx`, `no-disponible.tsx` | Pantallas de `c3`; "Tu moto" y tipos de pieza en `<details>` | medio |
| `src/server/pages/portada.tsx`, `src/server/routes/home.tsx` | Orden nuevo y sin escenas; los tipos muestran cuántas piezas hay; el texto alterno de la imagen al compartir es el título de la página, como pide el sistema (002/R19) | medio |
| `src/server/routes/catalog.tsx` | `/buscar` sin texto → `/catalogo`; pasa al encabezado la moto y el texto | medio |
| `src/server/catalog/repository.ts` | Se retira `homeCategories`: la portada usa `listCategories`, como el catálogo | bajo |
| `src/server/pages/acceso/*`, `src/server/pages/panel/*`, `panel-layout.tsx` | Pantallas de `c3`; sale el toldo y el talón pasa a "Contraseña temporal" | medio |
| `public/js/acceso.js` | Solo sus selectores (`.talon` y el aviso) | medio: "Ver", "Copiar" y el foco |
| `public/img/` | Entran `tipos/` (8 fotos), `cielo/` (2 siluetas) y `marcas/` (6 logotipos); se redibujan `productos/` y `categorias/` con los mismos nombres; sale `portada/` | bajo |
| `public/favicon.svg`, `favicon-32.png`, `favicon.ico`, `apple-touch-icon.png`, `scripts/icons.ts` | "R" sobre franjas; el script admite un fondo que no es de un solo color | bajo |
| `scripts/og-images.ts`, `scripts/assets/` (nuevo) | Tarjetas general y de pieza; siluetas en PNG, porque en WebP no se dibujan (comprobado) | bajo |
| Se borran | `parts/busca-portada.tsx`, `parts/local.tsx`, `parts/renglon.tsx`, `parts/sello.tsx`, `parts/indice.tsx`, `public/js/portada.js`, `public/img/portada/` | bajo |

## Contratos y datos
Sin migraciones ni cambios en los datos de prueba.

**Buscador.** Un solo campo `q` por página, en el encabezado, con `GET /buscar`. Si la página tiene una moto
completa, el formulario la lleva en campos ocultos.

| Dirección | Hoy | Con esta spec |
|---|---|---|
| `/buscar?q=texto` | resultados | igual |
| `/buscar?q=texto&marca=…&modelo=…&anio=…` | resultados de esa moto, con enlace a todas | igual |
| `/buscar?q=` (sin moto, con una completa o a medias) | portada con aviso, o catálogo de esa moto | 302 a `/catalogo` completo (CA2) |
| `/buscar` con una moto que no existe, con o sin texto | 404 | igual: la moto se valida antes que el texto |
| `/buscar?marca=…` sin `q` | catálogo de esa moto | igual |
| `/buscar`, `origen=…`, `/?busqueda=vacia` | redirigen o muestran el aviso | `/buscar` → `/catalogo`; los otros dos parámetros se ignoran |

**Filtro "Tu moto".** En la portada y el catálogo envía a `/catalogo`; en resultados, a `/buscar` con el texto que ya
se buscó, para no perderlo. Sin resultados, a `/catalogo`. Sin JavaScript sigue en dos pasos: con la moto a medias,
el servidor manda el `<details>` abierto para que a 390 px se pueda terminar.

```ts
// src/shared/config/negocio.ts — en el orden del menú
tipos: { slug: string; nombre: string }[]
// src/server/pages/layout.tsx
type LayoutProps = DocumentoProps & {
  demo: boolean
  actual?: { tipo: string } | 'todo' | 'cuenta'
  busca?: { q?: string; moto?: Required<MotoSeleccion> }
}
```

**Encabezado sin base de datos.** Los 8 tipos salen de la configuración, así que la 404, la 503 y el acceso los
muestran aunque D1 falle. La portada los cruza con la base: si un tipo no existe, no aparece; si D1 falla, salen sin
conteo.

**Pantallas y estados.** Las de [design.md](design.md) → "Pantallas". Qué ve cada rol no cambia (spec 004).

## Estrategia de pruebas
- **Worker (Vitest):** nuevo `test/encabezado.test.ts` (contenido en todas las páginas públicas, también sin base).
  Se adaptan `home-page`, `home-top`, `home-abuse`, `home-unavailable`, `negocio`, `catalog-pages`,
  `catalog-search`, `catalog-query`, `catalog-abuse`, `catalog-demo`, `catalog-performance` y `account-pages`, y la
  ayuda `renglones()` de `test/helpers/catalog-fixture.ts` pasa a `tarjetas()`. En `home-seo` cambia solo el color de
  tema, y en `account-seo`, solo dónde está "Mi cuenta".
- **Cada prueba se adapta en el bloque que la rompe.** Al cerrar cada bloque pasa la suite completa.
- **Textos prohibidos (CA11), una sola lista** en `test/helpers/textos-prohibidos.ts`: carrito, descuento, oferta,
  cupón, opiniones, reseñas, estrellas, meses sin intereses, MSI, devoluciones, porcentajes y cifras con "+". Se
  busca en el texto visible de las páginas públicas, las de cuenta y las del panel.
- **Ninguna prueba pasa por no encontrar nada:** la que mide un grupo de elementos exige que no esté vacío, y todo
  caso que pase al escribirse se comprueba rompiendo lo que protege.
- **Node:** nuevos `test-node/paleta.test.ts` (ningún color ni recurso anterior; ningún token sin uso) y
  `test-node/fuentes.test.ts`. Se adaptan `design-assets`, `tokens`, `contrast`, `icons` y `og-images`.
- **Navegador:** `test-node/diseno-navegador.ts` (nuevo) reúne las comprobaciones de la tienda y las llama
  `lighthouse.test.ts`, que ya tiene el servidor levantado, en lugar del bloque de la portada anterior: primera
  pantalla, tarjetas por fila, menú sin JavaScript, textos extremos, toque de 44 px (la regla de `evaluate.mjs`),
  peso, JavaScript y CLS. La 404, la 503 y la portada sin base se miden con las copias que esa prueba ya sirve. Los
  del panel van en `test-node/account-pages.test.ts`.
- **`evaluate.mjs`** con `design/criterios-<página>.json` sobre la build local, en cada pantalla. Las páginas con
  sesión se miden con las cuentas de prueba, como en la 004.
- **Pruebas que no se tocan:** permisos, sesiones, límites, auditoría, logs, consultas, SEO del catálogo y
  rendimiento de entrada. Si una falla, el error es del rediseño.
- Las pruebas de navegador son las más lentas: van en su grupo y no se añade otro servidor.

## Modelo de amenazas
Entradas externas: el texto buscado y la moto, ahora en todas las páginas; nombres de piezas y personas; archivos de
terceros. Edición del OWASP Top 10: 2025.

| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Tampering: código en el texto buscado, que ahora se repite en el campo del encabezado, o en el nombre de una pieza o persona | A05:2025 Injection | `encabezado.tsx`, `tarjeta.tsx`, panel | JSX escapa todo; límite de 100 letras; CSP sin código en línea | `test/catalog-abuse.test.ts`, `test/encabezado.test.ts`, `test/account-pages.test.ts` |
| TM2 | Tampering: marca, modelo o año inventados que acaban en los campos ocultos de cada búsqueda | A05:2025 Injection | `catalog.tsx`, `encabezado.tsx` | Solo viaja una moto completa que existe en la base; lo inválido responde 404 | `test/catalog-search.test.ts` |
| TM3 | Spoofing: usar `/buscar` para mandar a otro sitio | A01:2025 Broken Access Control | `catalog.tsx` | Los destinos son fijos (`/catalogo` y sus parámetros validados) | `test/catalog-search.test.ts` |
| TM4 | DoS: el conteo por tipo hace más cara cada visita a la portada | A06:2025 Insecure Design | `home.tsx`, `repository.ts` | Número fijo de consultas; productos y movimientos se leen por índice (`categories`, con 8 filas, se recorre entera); límite de 2 s; ninguna consulta para armar el encabezado. Las lecturas crecen con las piezas activas, como ya pasa en el catálogo: el tope por visitante sigue siendo 002/R21, en "Antes de publicar" | `test/home-abuse.test.ts`, `test/catalog-performance.test.ts`, `test/home-unavailable.test.ts` |
| TM5 | Tampering: un logotipo o foto de terceros trae código, enlaces remotos o datos de ubicación | A08:2025 Software or Data Integrity Failures | `public/img/` | SVG solo con trazos y mostrados como `<img>`; fotos sin metadatos | `test-node/design-assets.test.ts` |
| TM6 | Information disclosure: el diseño nuevo enseña a un visitante, cliente o empleado una entrada que no le toca | A01:2025 Broken Access Control | `encabezado.tsx`, `panel-layout.tsx` | El menú del panel sale del rol en el servidor; el público no enlaza a paneles | `test/encabezado.test.ts`, `test/access-matrix.test.ts`, `test/account-pages.test.ts` |
| TM7 | Tampering: un nombre larguísimo tapa "Cancelar", "Salir" o de quién es la cuenta que se va a desactivar | A06:2025 Insecure Design | `base.css`, `acceso.css` | Los textos se parten y ningún control se encoge ni sale de la pantalla | `test-node/account-pages.test.ts`, `test-node/lighthouse.test.ts` |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: encabezado con nombre, buscador, "Mi cuenta" y WhatsApp; menú de tipos; sin JavaScript | `encabezado.tsx`, `layout.tsx`, `base.css` | `test/encabezado.test.ts`; `test-node/lighthouse.test.ts` (qué se ve a 390, 900 y 1440 px; menú con JavaScript apagado) |
| CA2: buscar por nº de parte o nombre, conservar la moto y búsqueda vacía al catálogo | `encabezado.tsx`, `catalog.tsx`, `schemas/catalog.ts` | `test/catalog-search.test.ts`, `test/catalog-query.test.ts` |
| CA3: primera pantalla de la portada | `portada.tsx`, `portada.css` | `test-node/lighthouse.test.ts` · verificación manual: `evaluate.mjs` con `criterios-portada.json` contra `c3` |
| CA4: orden de la portada, sin escenas, y secciones que se ocultan sin huecos | `portada.tsx`, `home.tsx` | `test/home-page.test.ts`, `test/home-unavailable.test.ts`, `test-node/design-assets.test.ts` (sin animaciones) |
| CA5: tarjetas, 3, 2 y 1 por fila, filtro a un lado | `tarjeta.tsx`, `catalogo.tsx`, `buscar.tsx`, `catalogo.css` | `test/catalog-pages.test.ts`, `test-node/lighthouse.test.ts` (columnas a 1440, 390 y 320 px; filtro alcanzable con teclado) · verificación manual: `criterios-catalogo.json`, `criterios-resultados.json` y `criterios-sin-resultados.json` contra `c3` |
| CA6: primera pantalla de la ficha y sus datos | `ficha.tsx`, `catalogo.css` | `test/catalog-pages.test.ts`, `test-node/lighthouse.test.ts` · verificación manual: `criterios-ficha.json` y `criterios-ficha-agotada.json` contra `c3` |
| CA7: acceso, 404 y 503 con el mismo diseño y errores junto a su campo | `pages/acceso/`, `no-encontrado.tsx`, `no-disponible.tsx` | `test/account-pages.test.ts`, `test/errors.test.ts`, `test-node/account-pages.test.ts` · verificación manual: `criterios-entrar*.json`, `criterios-registro-error.json`, `criterios-contrasena.json` y `criterios-no-encontrada.json` contra `c3` |
| CA8: panel de admin, empleado y cliente, aparte de la tienda, con sección actual, acción principal y acciones de riesgo distinguibles | `panel-layout.tsx`, `pages/panel/`, `sin-permiso.tsx`, `acceso.css` | `test/account-pages.test.ts`, `test-node/account-pages.test.ts` (sin desborde a 390 y 320 px) · verificación manual: `criterios-admin.json`, `criterios-empleado.json`, `criterios-cuenta.json`, `criterios-personal*.json` y `criterios-sin-permiso.json` contra `c3` |
| CA9: paleta nueva en páginas, ícono e imagen al compartir | `tokens.css`, `favicon.svg`, `icons.ts`, `og-images.ts` | `test-node/paleta.test.ts`, `test-node/tokens.test.ts`, `test-node/icons.test.ts`, `test-node/og-images.test.ts` · verificación manual: ícono a 16 px y las dos tarjetas contra `design/favicon.svg`, `compartir-general.html` y `compartir-producto.png` |
| CA10: fotos rotuladas y registradas, dibujo de respaldo, logotipos con nombre y aviso | `portada.tsx`, `marcas.tsx`, `tarjeta.tsx`, `public/img/` | `test/home-page.test.ts` (rótulo, nombre y aviso), `test/catalog-pages.test.ts` (dibujo), `test-node/design-assets.test.ts` (cada foto y logotipo tiene su fila en `LICENCIAS.md`) |
| CA11: nada que la tienda aún no tenga | todas las páginas | `test/encabezado.test.ts` y `test/account-pages.test.ts` (la misma lista de textos prohibidos en la tienda, la cuenta y el panel) · verificación manual: ninguna cifra inventada, al recorrer las 19 pantallas |
| CA12: lo de 002, 003 y 004 sigue igual, salvo los reemplazos que enumera | todas | Las pruebas que no se tocan de "Estrategia de pruebas"; `test/account-seo.test.ts` ("Mi cuenta" en la barra, mismo HTML con y sin sesión), `test/home-page.test.ts` ("Ver piezas"), `test-node/og-images.test.ts` (tarjeta de pieza) |
| CA13 (abuso): textos larguísimos, sin espacios o con marcado | `base.css`, `encabezado.tsx`, `tarjeta.tsx`, panel | `test/catalog-abuse.test.ts`, `test/account-pages.test.ts`; `test-node/lighthouse.test.ts` y `test-node/account-pages.test.ts` a 320, 390 y 1440 px |
| RNF: WCAG 2.2 AA y nada solo con color | `base.css`, `etiquetas.tsx` | axe en todas las páginas, `test-node/contrast.test.ts`, `test/catalog-pages.test.ts` (cada estado lleva texto) |
| RNF: toque de 44 px y 320 px sin desplazamiento horizontal | todas las hojas | `test-node/lighthouse.test.ts` (tienda, 404 y 503) y `test-node/account-pages.test.ts` (acceso, cuenta y panel) |
| RNF: movimiento reducido | `base.css` | `test-node/design-assets.test.ts` (transiciones solo sin movimiento reducido, sin `@keyframes`) |
| RNF: JavaScript ≤ 100 KB, portada ≤ 600 KB, demás ≤ 450 KB, CLS ≤ 0.1 | recursos y estilos | `test-node/lighthouse.test.ts` |
| RNF: SEO ≥ 90 y descubribilidad sin cambios | `layout.tsx` | `test-node/lighthouse.test.ts`, `test/home-seo.test.ts` (con el color de tema nuevo), `test/catalog-seo.test.ts`, `test/account-seo.test.ts` |
| RNF: costo cero, todo desde el propio sitio | `public/` | `test/home-page.test.ts`, `test/catalog-pages.test.ts` |
| TM1 | `encabezado.tsx`, `tarjeta.tsx` | `test/catalog-abuse.test.ts`, `test/encabezado.test.ts`, `test/account-pages.test.ts` |
| TM2 | `catalog.tsx` | `test/catalog-search.test.ts` |
| TM3 | `catalog.tsx` | `test/catalog-search.test.ts` |
| TM4 | `home.tsx` | `test/home-abuse.test.ts`, `test/catalog-performance.test.ts`, `test/home-unavailable.test.ts` |
| TM5 | `public/img/` | `test-node/design-assets.test.ts` |
| TM6 | `encabezado.tsx`, `panel-layout.tsx` | `test/encabezado.test.ts`, `test/access-matrix.test.ts`, `test/account-pages.test.ts` |
| TM7 | `base.css`, `acceso.css` | `test-node/account-pages.test.ts`, `test-node/lighthouse.test.ts` |

## Observabilidad
No aplica un cambio: la spec no añade operaciones, datos ni permisos.
- Logs nuevos: ninguno. `catalog.unavailable` se conserva en la portada y el catálogo, sin el texto buscado.
- Eventos de auditoría: los de la 004, sin cambios (`test/audit.test.ts`).
- Métricas y alertas: ninguna nueva.
- Cómo se verifica tras el deploy: `catalog.unavailable` y 5xx no aumentan respecto a la versión anterior.

## Descubribilidad
| Ruta | Indexable | Título | Descripción | Canónica | Sitemap | Datos estructurados | Test |
|---|---|---|---|---|---|---|---|
| `/` | sin cambios | sin cambios | sin cambios | sin cambios | sin cambios | `AutoRepair`, sin cambios | `test/home-seo.test.ts` |
| `/catalogo`, `/catalogo/[categoria]`, `/catalogo/marca/[marca]` | sin cambios | sin cambios | sin cambios | sin cambios | sin cambios | — | `test/catalog-seo.test.ts` |
| `/producto/[slug]` | sin cambios | sin cambios | sin cambios | sin cambios | sin cambios | `Product` y `Offer`, sin cambios | `test/catalog-seo.test.ts` |
| `/buscar`, acceso, cuenta, paneles, 404 | no, como hoy | sin cambios | sin cambios | sin cambios | no | — | `test/catalog-seo.test.ts`, `test/account-seo.test.ts` |

- El `h1` de la portada pasa del nombre del negocio a "Refacciones para tu moto y cuatrimoto"; sigue siendo uno.
- El encabezado enlaza los 8 tipos de pieza desde todas las páginas: los buscadores llegan antes a cada uno.
- Renderizado: HTML del servidor, igual que hoy.
- Imagen para compartir: las mismas direcciones con el diseño nuevo, dibujadas al compilar (ADR 0006).
- Brechas `SE` que atiende: ninguna.

## Rollout
- Feature flag: no aplica. Sin despliegue configurado (`deploy.strategy: none`), y dos diseños a la vez obligarían a
  mantener dos sistemas (P21). La rama se fusiona solo completa.
- Orden de despliegue, al configurarlo: solo el Worker con sus estáticos.
- Compatibilidad: sin cambios en la base. Una página vieja abierta sigue funcionando: `origen` y `busqueda` se
  ignoran sin error.
- Rollback: `wrangler rollback`. No hay datos que revertir.
- Antes de publicar (se actualiza `docs/deployment.md`): las 2 fotos de la 002 dejan de existir; en su lugar, las 8
  fotos y 2 siluetas de muestra, y confirmar el uso de los logotipos.
- Métricas a vigilar: 5xx, `catalog.unavailable`, lecturas diarias de D1 y peso de la portada.

## Decisiones (→ ADR si son arquitectónicas)
- **Dirección "Atardecer", letra Saira y recursos de terceros** (decisión del usuario, 2026-12-24) →
  [ADR 0010](../../adr/0010-direccion-atardecer-y-saira.md).
- **Una sola spec** con 13 criterios (decisión del usuario, 2026-12-24; está en la spec). Las tareas van en bloques:
  sistema y recursos, encabezado, catálogo y ficha, portada, acceso y cuenta, panel, ícono y tarjetas, cierre.
- **Búsqueda vacía con moto elegida → catálogo completo**, no el de esa moto: es lo que dice CA2 ("catálogo completo
  desde cualquier página").
- **La portada cuenta piezas por tipo** (el diseño aprobado lo muestra). La 002 lo evitaba por costo (TM5); medido el
  2026-12-24 en SQLite con 2,000 productos: 0.4 ms y con los productos por índice, y es la misma consulta que ya hace el catálogo.
- **Los tipos del encabezado viven en la configuración**, no en la base: así salen en la 404 y con D1 caída. `test/encabezado.test.ts`
  comprueba que cada enlace responde 200 con los datos de prueba.
- **`<details>` para el menú y el filtro.** Comprobado el 2026-12-24 en Chrome 159: a 900 y 1440 px el filtro se ve,
  se recorre con teclado y lo anuncia el lector, con y sin JavaScript. El navegador que no sepa mostrarlo abierto
  conserva el botón para abrirlo.
- **Imágenes al compartir con las mismas herramientas.** Comprobado el 2026-12-24: general, 74 KB; de pieza, entre 47 y
  72 KB (límite 300 KB).
- **Las siluetas del cielo no llevan rótulo visible** (CA10): son dibujos hechos a partir de una foto y no muestran a
  nadie reconocible; su origen está en `LICENCIAS.md`. Así está el diseño aprobado.
- **Los tokens y estilos viejos se retiran al final**, no al principio, para que las pantallas que faltan se vean
  completas y la suite pase al cerrar cada bloque.
- **El brief no se edita:** guarda la entrevista original. La decisión nueva queda en `creative-direction.md`.
- **Color de tema:** `--color-bar`, para que la barra del navegador siga a la del sitio.
- **Línea base de dependencias:** `pnpm audit` sin vulnerabilidades (2026-12-24).
- **Deuda que se cierra:** 002/R12 (peso, JavaScript y CLS medidos), 002/R19 (título y texto alterno de la imagen al compartir), 003/T057
  (modelo largo en el filtro) y 004/R19 (círculo de la opción de rol con tokens). 002/R14, 002/R15, 002/R16,
  002/R25 y 003/R18 dejan de aplicar: lo que describen desaparece.

## Impacto en arquitectura
- `docs/architecture.md`: módulos de rutas, catálogo, páginas, configuración, estilos y recursos, y herramientas.
- `docs/seo.md`: `h1` de la portada, íconos, color de tema e imagen al compartir.
- `docs/deployment.md`: "Antes de publicar".
- `docs/roadmap.md`: deuda cerrada y retirada, y las fotos de muestra que hay que sustituir (hoy dice 2).
- `docs/security.md`: sin cambios; la superficie de ataque es la misma.

## Riesgos y mitigaciones
- **Cambio grande en una sola rama.** Va por bloques, con las pruebas en verde en cada commit, y no se libera a medias.
- **Perder un comportamiento al reescribir pruebas.** Solo se reescriben las que fijan aspecto; `/review` compara las
  aserciones retiradas con lo que la spec reemplaza.
- **El rojo de acción se confunde con el de error.** El error es más oscuro y siempre lleva ícono y texto.
- **Un tipo de pieza del encabezado sin categoría en la base real** daría 404. Se añade a "Antes de publicar" y lo
  cubre la prueba con los datos de prueba.
- **El dueño de una marca pide retirar su logotipo.** Se borra un archivo y queda el nombre escrito.
- **El amortiguador usa el dibujo de su categoría:** cambiar los datos de prueba está fuera de alcance.
- **La suite de navegador tarda más.** Se reutiliza el servidor que ya levanta Lighthouse.
