---
spec: 006-rediseno-visual
plan: plan.md
status: approved         # aprobado por el usuario el 2026-12-28
impl_base: 3bef505
---

# Tareas · 006 Rediseño visual

Formato:
`- [ ] T### [P] <verbo + qué> — <archivos> — hecho cuando: <criterio> — cubre: CA# — depende: T###`
- T001–T089: trabajo. T090–T099: reservadas.
- `[P]` = paralelizable con las demás `[P]` de su grupo una vez cumplidas sus dependencias (no
  comparte archivos con otra tarea abierta).
- Lo generado por un comando cuenta como un archivo; una carpeta de recursos copiados del diseño, también.
- `[-]` = obsoleta (`— obsoleta: <motivo> (AAAA-MM-DD)`): no cuenta como abierta ni como hecha.
- Bajo una tarea: `  - nota: …`, `  - bloqueo: AAAA-MM-DD — <qué falta> — <skill a ejecutar>`.
- La comprobación a mano va en la tarea que construye la pieza.
- `evaluate.mjs` es `design-spec/scripts/evaluate.mjs` del plugin AI-DD, con `design/criterios-<página>.json` sobre
  la build servida en local. "Contra c3" es comparar con `design/candidatos/c3-<página>.html` a 390, 900 y 1440 px.
- Las direcciones, tipos, textos y reglas de cada tarea son los de "Contratos y datos" de [plan.md](plan.md); el
  aspecto, el de [design.md](design.md) y c3.
- **Bloques y commits:** un commit por bloque, o por parte de él que deje todo en verde. Al cerrar cada bloque pasa
  la suite completa (`test/` y `test-node/`). Cada prueba que un bloque rompe se adapta en ese mismo bloque; dentro de
  él puede estar en rojo hasta la tarea que la cumple.
- **Mientras dura el trabajo**, los nombres de clase comunes que ya existen (`btn`, `field`, `error`, `ayuda`, `wrap`,
  `mono`, `migas`, `acciones`) se conservan, y los estilos viejos que aún usa una página sin rediseñar (`sheet`,
  `page-head`, `lede`, `renglon`, `sello`…) viven en `public/styles/retiro.css`, que T067 borra.
- **Ninguna prueba pasa por no encontrar nada:** la que mide un grupo de elementos exige que no esté vacío, y todo caso
  que pase al escribirse se comprueba rompiendo lo que protege, y se anota.
- **Toque de 44 px** es la regla `G-toque` de `evaluate.mjs`: controles visibles, a 390 px y por debajo de 1024.

## Constitution Check
Revisión del desglose contra cada principio (el análisis completo está en [plan.md](plan.md)).

| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec, diseño y plan aprobados el 2026-12-24 | manual: `aidd.py status` |
| P2 Test primero | ✅ | Cada pantalla `depende:` de la tarea que reescribe su prueba | manual: dependencias de esta lista |
| P3 Dependencias | ✅ | T004 copia dos archivos de letra ya verificados; ninguna tarea instala paquetes | test: T003, `test-node/deps.test.ts` |
| P4 Secretos | ✅ | Ninguna tarea los toca | lint: gitleaks en el CI |
| P5 Arquitectura con ADR | ✅ | ADR 0010 aceptado antes de empezar | manual: `/review` |
| P6 Producción con aprobación | ✅ | T095–T098 son de `/release` | manual: `/release` |
| P7 Rollback | ✅ | T091 lo anota en `docs/deployment.md` | manual: T091 |
| P8 Migraciones | ➖ | Sin cambios en la base | — |
| P9 Autorización | ✅ | Ninguna tarea registra rutas ni cambia permisos | test: `test/access-matrix.test.ts`, T015, T060 |
| P10 Entrada validada | ✅ | T021 cambia el esquema compartido después de T016 | test: T016, T026 |
| P11 Centavos | ✅ | La tarjeta y la ficha usan `formatMxn` | test: T025 |
| P12 Existencias | ✅ | Solo lectura | test: T025 |
| P13 Auditoría | ✅ | T064 y T065 cambian aspecto, no operaciones | test: `test/audit.test.ts`, `test/staff.test.ts` |
| P14 Logs | ✅ | Sin logs nuevos | test: `test/catalog-unavailable.test.ts`, T041 |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Todo se sirve desde el sitio | test: T015, T040 |
| P18 Amenazas | ✅ | TM1–TM7 con control y prueba (Cobertura) | test: ver Cobertura |
| P19 Contrato | ✅ | T021 cambia el esquema una sola vez | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | axe (también con el menú y el filtro abiertos), teclado, toque de 44 px y 320 px en cada bloque | test: T017, T018, T027, T042, T051, T061 |
| P21 Sistema de diseño | ✅ | T001 y T002 van antes que cualquier estilo; T071 retira lo viejo | lint: stylelint; test: `test-node/tokens.test.ts`, T005, T070 |
| P22 SEO técnico | ✅ | `catalog-seo` no se toca; en `home-seo` cambia solo el color de tema (T013) y en `account-seo`, solo el lugar de "Mi cuenta" (T014) | test: esas tres y T042 |

## Bloque 1 · Sistema y recursos
- [x] T001 Llevar el sistema a la versión 2.0.0: cada fila de "Cambios a incorporar al sistema", los componentes, el movimiento, el ícono y las dos tarjetas para compartir del acta; las medidas de componentes de c3 con nombre de token; y una tabla "En retiro (006)" con los tokens viejos que aún usa algún estilo — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: cada fila del acta está en `system.md`, cada medida literal de c3 tiene token o una razón anotada, y `test-node/tokens.test.ts` falla solo por los tokens que faltan en `tokens.css` — cubre: CA9
  - nota: las 4 medidas de la 1.0.0 que ya nadie usaba (`--radius-lg`, `--duration-base`, `--ease-in-out`, `--ease-exit`) se quitaron; las 68 que aún usa alguna hoja están en "En retiro (006)"
- [x] T002 Poner los tokens 2.0.0 y declarar la letra Saira — `public/styles/tokens.css` — hecho cuando: `test-node/tokens.test.ts` pasa y `test-node/contrast.test.ts` sigue en 4.5:1 con las hojas viejas — cubre: CA9 — depende: T001
  - nota: cambian ya de valor los tokens que comparten nombre (colores, títulos, anchos del panel y del filtro): mientras se rediseña cada página, las viejas se ven con los colores nuevos
- [x] T003 [P] Escribir la prueba de la letra: SHA-256 de los dos archivos del ADR 0010, su aviso en `OFL.txt`, `font-display: swap` y que ninguna letra venga de otro sitio — `test-node/fuentes.test.ts` — hecho cuando: falla porque los archivos no existen — cubre: CA9
  - nota: comprobado rompiendo el archivo de letra, `font-display`, la dirección de la letra y un `@import` ajeno
- [x] T004 Copiar Saira 800 y su licencia — `public/fonts/saira-latin-800-normal.woff2`, `public/fonts/saira-latin-800-normal.woff`, `public/fonts/OFL.txt` — hecho cuando: T003 pasa — cubre: CA9 — depende: T002, T003
- [x] T005 [P] Adaptar la prueba de recursos y del color de tema: colores del sistema incluidos `--sol-*` y `--color-pieza-*`; el color de tema de `layout.tsx` es `--color-bar`; cada foto, silueta y logotipo de `public/img/` tiene su fila en `LICENCIAS.md`, con la ruta del sitio, y al revés (hasta T049, las dos de `public/img/portada/` valen con su fila en el `LICENCIAS.md` de la 002); SVG solo con trazos, sin `script`, `style`, eventos ni `href`, `url()` o `<image>` (el crédito va en un comentario); fotos sin metadatos EXIF ni XMP; el logotipo de Italika lleva dentro su autor y su licencia; los logotipos son el único recurso con colores ajenos al sistema — `test-node/design-assets.test.ts` — hecho cuando: falla porque faltan `public/img/tipos`, `cielo` y `marcas`, y cada regla se comprobó rompiéndola — cubre: CA9, CA10
  - nota: comprobado rompiendo cada regla: EXIF, XMP, fila que falta, fila sin enlace, archivo sin fila, `style`, evento, `script`, `<image>`, `url()`, crédito de Italika, color ajeno en ícono y dibujo, color de tema
- [x] T006 Redibujar piezas y categorías con los dibujos del acta, con los mismos nombres de archivo y `role="img"` — `public/img/productos/`, `public/img/categorias/` — hecho cuando: pasan los casos de dibujos de T005 — cubre: CA9, CA10 — depende: T002, T005
- [x] T007 Copiar las 8 fotos de tipo (`tipos/<slug>.webp`), las 2 siluetas y los 6 logotipos; poner en `italika.svg` el comentario con su autor, su origen y CC BY-SA 4.0; y añadir a cada fila de `LICENCIAS.md` su ruta en el sitio — `public/img/` (tipos/ + cielo/ + marcas/), `docs/specs/006-rediseno-visual/design/img/LICENCIAS.md` — hecho cuando: pasan los casos de fotos, siluetas y logotipos de T005 — cubre: CA10 — depende: T005
- [x] T008 [P] Adaptar la prueba de íconos: "R" en trazos sobre las cuatro franjas, y el ícono de iOS lleno hasta el borde, sin esquinas transparentes — `test-node/icons.test.ts` — hecho cuando: falla porque el ícono es el anterior — cubre: CA9
  - nota: lee los puntos del PNG con `test-node/pixeles.ts` (ayuda nueva, también de T010)
- [x] T009 Poner el ícono nuevo y admitir en el script un fondo de franjas — `public/favicon.svg`, `scripts/icons.ts`, `public/` (generado por node scripts/icons.ts: favicon-32.png + favicon.ico + apple-touch-icon.png) — hecho cuando: T008 pasa · verificación manual: se lee a 16 px en pestaña clara y oscura, contra `design/favicon.svg` — cubre: CA9 — depende: T002, T008
  - nota: verificación manual OK 2026-12-28 (capturas propias, a 16 px sobre claro y oscuro); el usuario la confirma en T073
- [x] T010 [P] Adaptar la prueba de imágenes al compartir: título de la general "Refacciones para tu moto y cuatrimoto" (el `h1` de la portada en T040), pieza en tarjeta con dibujo, nombre, nº de parte, moto y precio, márgenes de 72 px, sin texto cortado con el nombre más largo de los datos, pieza universal en gris, 1200×630 y ≤ 300 KB — `test-node/og-images.test.ts` — hecho cuando: falla por el título y la composición anteriores — cubre: CA9
  - nota: los 72 px se miden a los lados; arriba y abajo, 48 y 40 px como mínimo en la pieza de nombre más largo, igual que en el diseño
- [x] T011 Dibujar las tarjetas general y de pieza, con las siluetas en PNG — `scripts/og-images.ts`, `scripts/assets/` — hecho cuando: T010 y los casos de tarjetas de T005 pasan · verificación manual: contra `design/compartir-general.html` y `design/compartir-producto.png` — cubre: CA9 — depende: T004, T006, T007, T009, T010
  - nota: `portada.png` y `catalogo.png` llevan la misma tarjeta general; verificación manual OK 2026-12-28 (capturas propias contra las dos del diseño)
- [x] T012 [P] Actualizar la dirección creativa ("Atardecer") y los tres clichés que dejan de aplicar — `docs/design/creative-direction.md`, `docs/design/anti-cliches.md` — hecho cuando: dicen lo mismo que "Dirección creativa" y "Clichés" del acta, con fecha y fuente — depende: T001
- [x] T013 Usar `--color-bar` como color de tema — `src/server/pages/layout.tsx`, `test/home-seo.test.ts` — hecho cuando: el caso de T005 y `test/home-seo.test.ts` (`#141211`) pasan — cubre: CA9 — depende: T002, T005

## Bloque 2 · Encabezado, buscador y base
- [x] T015 [P] Escribir la prueba del encabezado y el pie en cada página pública (portada, catálogo, tipo, marca, resultados, sin resultados, ficha, entrar, crear cuenta, 404 y 503): nombre, un solo campo `q` con etiqueta, WhatsApp, "Mi cuenta", horario, dirección y teléfono de la configuración, los 8 tipos y "Todo el catálogo" con enlaces que responden 200, página actual marcada, campos ocultos solo con una moto completa, texto buscado escapado, ningún enlace a paneles, ningún recurso de otro origen, ningún texto de la lista de CA11 (la del plan), y que armarlo no consulta la base — `test/encabezado.test.ts`, `test/helpers/textos-prohibidos.ts` — hecho cuando: falla porque no hay buscador en el encabezado, y la lista detecta cada texto al ponerlo a mano — cubre: CA1, CA2, CA11, CA13
  - nota: comprobado rompiendo el escape del campo, la moto a medias, un "Carrito", un enlace al panel, una imagen de otro sitio y una consulta en la 404; faltaba el caso de moto a medias sin resultados y se añadió
- [x] T014 [P] Adaptar las pruebas del menú al encabezado nuevo: "Mi cuenta" en la barra de cada página pública, marcada en la cuenta, con el mismo HTML con y sin sesión, y "Todo el catálogo" y WhatsApp a la mano — `test/account-seo.test.ts`, `test/catalog-pages.test.ts`, `test/account-pages.test.ts` — hecho cuando: falla porque "Mi cuenta" sigue dentro del menú — cubre: CA1, CA12
- [x] T016 [P] Adaptar las pruebas de la búsqueda a la tabla de "Contratos y datos": `q` vacío sin moto, con una completa y con una a medias → `/catalogo`; moto sin `q` → catálogo de esa moto; moto que no existe → 404 con texto, con `q` vacío y sin `q`; `origen` y `busqueda` se ignoran; ningún destino fuera del sitio; y el buscador de la barra conserva el texto y la moto completa, en lugar de "Buscar otra vez" — `test/catalog-query.test.ts`, `test/catalog-search.test.ts` — hecho cuando: falla por los destinos y parámetros anteriores — cubre: CA2, CA12
  - nota: comprobado rompiendo el destino de `origen` y el orden de validar la moto antes que el texto
- [x] T024 [P] Adaptar las pruebas de la portada y la configuración a la búsqueda nueva: "Elige tu moto" con marca, modelo, año y "Ver piezas" hacia `/catalogo`, sin campo `q` propio; `/?busqueda=vacia` igual que la portada; menú y servicios en el encabezado; y los 8 `tipos` iguales en slug, nombre y orden a las categorías de los datos de prueba — `test/home-page.test.ts`, `test/home-unavailable.test.ts`, `test/negocio.test.ts` — hecho cuando: falla porque el formulario va a `/buscar` y `tipos` no existe — cubre: CA1, CA2, CA12
- [x] T017 [P] Adaptar la prueba de contraste: pares de `base.css` y de cada hoja que exista (también `retiro.css`), los textos sobre la barra contra `--color-bar`, los de las franjas contra cada `--sol-*`, el foco sobre blanco y sobre negro (≥ 3:1) y los contrastes que declara `system.md` 2.0.0 — `test-node/contrast.test.ts` — hecho cuando: falla porque `base.css` no existe — cubre: CA9
  - nota: los contrastes de `system.md` pasaban desde el principio: ahora se leen todos de sus tablas, no dos escritos a mano
- [x] T018 [P] Escribir las comprobaciones del encabezado en el navegador: qué se ve a 390, 900 y 1440 px; menú que se abre con teclado y con JavaScript apagado y contiene lo que no cabe; axe con el menú abierto a 390 px; toque de 44 px; foco visible sobre negro; un texto de 100 letras sin espacios en el buscador; y nada fuera de la pantalla a 320 px — `test-node/diseno-navegador.ts`, `test-node/lighthouse.test.ts` — hecho cuando: falla porque el encabezado es el anterior — cubre: CA1, CA13
  - nota: comprobado rompiendo el foco sobre negro, el toque del pie y el corte de textos largos
- [x] T034 Adaptar lo que el encabezado y la búsqueda rompen en las pruebas de navegador que ya existen. Se retiran dos casos de la portada anterior que dependen de la altura del encabezado: "primera pantalla: el negocio completo" (CA3 la reemplaza y T042 la cubre) y "a 390 × 932 nada queda oculto" (CA4 quita esas entradas y T043 lo comprueba). En `/login`, "Crear cuenta" solo tiene que existir hasta que T051 la exija a la vista. Se adaptan: búsqueda vacía que llega al catálogo, `/?busqueda=vacia` fuera de la lista de portadas, "Elige tu moto" en cadena hasta su catálogo, "Catálogo" dentro del menú a 390 px y la barra con una letra más ancha — `test-node/lighthouse.test.ts`, `test-node/account-pages.test.ts` — hecho cuando: falla por el encabezado anterior — cubre: CA1, CA2 — depende: T018
  - nota: "Mi cuenta" y "Menú" llevan ícono: la ayuda que busca textos a la vista acepta elementos con un `svg` dentro
- [x] T019 Añadir los 8 tipos en el orden del menú — `src/shared/config/negocio.ts` — hecho cuando: el caso de `tipos` de T024 y `pnpm typecheck` pasan — cubre: CA1 — depende: T024
  - nota: `anaquel` sigue hasta T044
- [x] T020 Crear íconos, encabezado y pie — `src/server/pages/parts/iconos.tsx`, `src/server/pages/parts/encabezado.tsx`, `src/server/pages/parts/pie.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan — cubre: CA1, CA2 — depende: T019
- [x] T021 Retirar `origen`, `HomeQuery` y `parseHomeQuery` (y las menciones a renglones del archivo), y mandar la búsqueda vacía al catálogo — `src/shared/schemas/catalog.ts`, `src/server/routes/catalog.tsx`, `src/server/routes/home.tsx` — hecho cuando: pasan los casos de destinos y parámetros de T016 (los tipos cuadran al terminar T022, que va en el mismo commit) — cubre: CA2, CA12 — depende: T016
- [x] T022 Quitar los buscadores repetidos: la portada queda con "Elige tu moto" (`GET /catalogo`) y los resultados sin su campo — `src/server/pages/portada.tsx`, `src/server/pages/buscar.tsx`, `src/server/pages/parts/busca-portada.tsx` — hecho cuando: ninguna página tiene dos campos `q`, `busca-portada.tsx` no existe, y pasan `pnpm typecheck` y los casos de "Elige tu moto" de T024 — cubre: CA2, CA12 — depende: T021, T024
  - nota: `motosData`, `CamposMoto` y la nueva `completa()` se comparten desde `filtro-moto.tsx`
- [x] T023 Crear la hoja común y usarla con el encabezado y el pie en todas las páginas de la tienda (precarga de Saira, y la moto y el texto buscado en el buscador), y dejar en la hoja temporal lo que aún usan las páginas sin rediseñar — `src/server/pages/layout.tsx`, `public/styles/base.css`, `public/styles/retiro.css` (el `catalogo.css` de hoy) — hecho cuando: T014, T015, T016, T017, T018, T024 y T034 pasan y la suite completa queda en verde · verificación manual: encabezado y pie contra c3 en portada, catálogo y entrar — cubre: CA1, CA2, CA9, CA12, CA13 — depende: T004, T013, T014, T015, T016, T017, T020, T022, T034
  - nota: `current` pasó a `actual` también en las 8 páginas que lo usaban; en la ficha el tipo se marca con `aria-current="true"`, porque la página es una pieza de ese tipo y no su listado. Los paneles conservan su barra vieja hasta T062

## Bloque 3 · Catálogo, resultados, ficha y páginas de error
- [x] T025 Adaptar las pruebas del catálogo, la ficha y las páginas de error, que ya no enlazan `retiro.css`: tarjeta que es un solo enlace con el nombre de la pieza, dibujo con medidas, nº de parte, "Le queda a", importe exacto, "Ver pieza" y "Agotado" con texto; tipos con su conteo; "Tu moto" con el paso intermedio abierto; ficha con tabla de datos, motos, descripción y el mensaje de agotada; la ayuda `tarjetas()` sustituye a `renglones()` en estas páginas — `test/catalog-pages.test.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: falla porque el listado son renglones — cubre: CA5, CA6, CA10, CA12 — depende: T023
  - nota: la tarjeta se lee en voz alta como se ve (nombre, nº de parte, moto, estado y precio), sin `aria-labelledby`: con solo el nombre, axe marcaba `label-content-name-mismatch` y se perdían el precio y "Agotado"
- [x] T026 Adaptar las pruebas de resultados y de abuso: moto elegida con enlace a todas las motos, filtro que conserva el texto, moto a medias, sin resultados con WhatsApp y tipos, y marcado o comillas en el texto y en el nombre de una pieza — `test/catalog-search.test.ts`, `test/catalog-abuse.test.ts`, `test/catalog-demo.test.ts` — hecho cuando: falla por la estructura nueva, y los casos de escape se comprobaron rompiéndolos — cubre: CA2, CA5, CA13 — depende: T021, T025
  - nota: comprobado rompiendo el escape del nombre en la tarjeta, del texto en el campo oculto y del título; también se adaptaron `test/catalog-performance.test.ts` y `test/encabezado.test.ts` (texto de la moto y campo oculto del filtro)
- [x] T027 Escribir las comprobaciones en el navegador: tarjetas por fila a 1440, 390 y 320 px; primera fila completa con precio a 1440 × 900; ficha con nombre, imagen, precio, disponibilidad y WhatsApp sin desplazarse a 390 y 1440 px; filtro alcanzable con teclado a 390, 900 y 1440 px, con y sin JavaScript; axe con el filtro abierto a 390 px, y su control de la etiqueta que falta; toque de 44 px; modelo largo sin cortar en el filtro (003/T057); nombre, moto y título de 250 letras sin nada fuera de la pantalla a 320, 390 y 1440 px, y tampoco en `/__404` y `/__503`; peso ≤ 450 KB, JavaScript ≤ 100 KB y CLS ≤ 0.1. El caso de "Ver pieza" y su flecha pasa a las tarjetas en catálogo y resultados — `test-node/diseno-navegador.ts`, `test-node/lighthouse.test.ts` — hecho cuando: falla por las columnas y la primera pantalla — cubre: CA5, CA6, CA7, CA13 — depende: T023
  - nota: comprobado rompiendo columnas, primera fila, primera pantalla de la ficha, filtro visible, toque, modelo largo, textos de 250 letras y peso; encontró que las migas no partían un nombre largo. axe no revisa un `<details>` cerrado aunque se vea desde 900 px: todas las páginas se revisan con el filtro abierto
- [x] T028 Crear las etiquetas, la tarjeta de pieza y la lista de tipos, con el dibujo de la categoría como respaldo — `src/server/pages/parts/etiquetas.tsx`, `src/server/pages/parts/tarjeta.tsx`, `src/server/pages/parts/tipos.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan — cubre: CA5, CA10 — depende: T025
  - nota: `imageOf` y `years` viven en `tarjeta.tsx` y `etiquetas.tsx`; `renglon.tsx` los usa hasta T046. `tipos.tsx` sustituye a `indice.tsx`, que se borró
- [x] T029 Adaptar el filtro (destino, texto conservado y paso intermedio abierto), las migas y la paginación — `src/server/pages/parts/filtro-moto.tsx`, `src/server/pages/parts/migas.tsx`, `src/server/pages/parts/paginacion.tsx` — hecho cuando: pasan los casos del filtro y de paginación de T025 y T026 — cubre: CA2, CA5 — depende: T025, T026
  - nota: con la moto a medias, el aviso de resultados lleva al filtro de la misma página, que ya conserva el texto
- [x] T030 Componer el catálogo y los resultados con tarjetas y el filtro a un lado, con `catalogo.css` y sin la hoja temporal — `src/server/pages/catalogo.tsx`, `src/server/pages/buscar.tsx`, `src/server/routes/catalog.tsx` — hecho cuando: T025 (menos la ficha) y T026 pasan — cubre: CA2, CA5, CA12, CA13 — depende: T028, T029
  - nota: `layout.tsx` recibe `rediseno` para no cargar `retiro.css`; se quita en T067
- [x] T031 Dar estilo a la tarjeta, el listado y el filtro — `public/styles/base.css`, `public/styles/catalogo.css` (nuevo contenido) — hecho cuando: pasan los casos de listado de T027 y T017 · verificación manual: `evaluate.mjs` y contra c3 en `catalogo`, `resultados` y `sin-resultados` — cubre: CA5, CA13 — depende: T027, T030
  - nota: verificación manual: `evaluate.mjs` pasa en `catalogo`, `resultados` y `sin-resultados`; capturas iguales a c3 a 390 y 1440 px. Falta el visto bueno del usuario, que va en T073
- [x] T032 Componer la ficha y su estilo, con `catalogo.css` y sin la hoja temporal — `src/server/pages/ficha.tsx`, `public/styles/catalogo.css` — hecho cuando: los casos de ficha de T025 y T027 pasan · verificación manual: `evaluate.mjs` y contra c3 en `ficha` y `ficha-agotada` — cubre: CA6 — depende: T031
  - nota: verificación manual: `evaluate.mjs` pasa en `ficha` y `ficha-agotada` (esta, con el nombre y el precio de una pieza agotada de los datos de prueba); capturas iguales a c3. Visto bueno del usuario en T073
- [x] T033 Componer la 404 y la 503, solo con `base.css` — `src/server/pages/no-encontrado.tsx`, `src/server/pages/no-disponible.tsx`, `public/styles/base.css` — hecho cuando: pasan sus casos de T025 y T027, `test/errors.test.ts`, `test/catalog-unavailable.test.ts` y axe en ambas · verificación manual: `evaluate.mjs` y contra c3 en `no-encontrada` — cubre: CA7 — depende: T031
  - nota: verificación manual: `evaluate.mjs` pasa en `no-encontrada`

## Bloque 4 · Portada
- [x] T040 Reescribir la prueba de la portada: orden de CA4, un `h1` "Refacciones para tu moto y cuatrimoto", "Elige tu moto" con `GET /catalogo`, promesas y datos de la configuración, tipos con foto y conteo, "Fotos de muestra", marcas con logotipo y nombre o solo con nombre si no hay archivo, aviso de los logotipos, secciones que se ocultan enteras (sin marcas, sin productos, sin servicios), texto alterno de la imagen al compartir igual al título de la página (002/R19), y sin `retiro.css` — `test/home-page.test.ts` — hecho cuando: falla por el orden y las secciones nuevas — cubre: CA3, CA4, CA10, CA12 — depende: T022
  - nota: comprobado rompiendo el texto alterno al compartir, el enlace de WhatsApp, el tipo que no existe y la marca sin logotipo
- [x] T041 Adaptar las pruebas de datos de la portada: conteo por tipo con `listCategories`, tipo que no existe en la base fuera, base caída o lenta con los 8 tipos sin conteo y sin marcas, número fijo de consultas, datos internos fuera, y "no es otra portada" comparado con el `h1` real de la portada — `test/home-top.test.ts`, `test/home-abuse.test.ts`, `test/home-unavailable.test.ts` — hecho cuando: falla porque los tipos no traen conteo — cubre: CA4, CA12 — depende: T032
  - nota: comprobado rompiendo el escape del nombre de la pieza en la tarjeta
- [x] T042 Sustituir en el navegador las comprobaciones de la portada anterior (local, escenas, entradas y "Cuenta clara"): primera pantalla de CA3 a 390 × 844 y 1440 × 900, "Lo que más se pide" con sus tarjetas, `h1` nuevo en el control de axe, y con `/` y `/__sin-base` nada fuera de la pantalla a 320, 390 y 1440 px con un nombre de 250 letras, toque de 44 px, peso ≤ 600 KB, JavaScript ≤ 100 KB y CLS ≤ 0.1. Se conservan los casos de "Elige tu moto" en cadena, los íconos con 200 y el control de desborde. En rendimiento, la portada con 2,000 productos responde en p95 < 500 ms y lee `products` e `inventory_movements` por índice (`categories` se recorre entera) — `test-node/diseno-navegador.ts`, `test-node/lighthouse.test.ts`, `test/catalog-performance.test.ts` — hecho cuando: falla por la primera pantalla — cubre: CA3, CA4, CA13 — depende: T032
  - nota: comprobado rompiendo la primera pantalla, las tarjetas por fila, el toque, los textos de 250 letras y el peso
- [x] T043 Cambiar los casos de movimiento: ninguna hoja tiene `@keyframes` ni animaciones, y las transiciones solo existen sin movimiento reducido y con duraciones del sistema — `test-node/design-assets.test.ts` — hecho cuando: falla por las escenas de `portada.css` — cubre: CA4 — depende: T032
  - nota: comprobado añadiendo una animación. Las transiciones que quedan usan solo duraciones del sistema, que valen 0 con movimiento reducido
- [x] T045 Crear el cielo y las marcas de moto — `src/server/pages/parts/cielo.tsx`, `src/server/pages/parts/marcas.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan — cubre: CA4, CA10 — depende: T007, T040
- [x] T046 Componer la portada, con los tipos y su conteo, el texto alterno de la imagen al compartir y sin la hoja temporal — `src/server/pages/portada.tsx`, `src/server/routes/home.tsx` — hecho cuando: T040, T041 y el caso de rendimiento de T042 pasan — cubre: CA3, CA4, CA10, CA11, CA12 — depende: T028, T040, T041, T042, T045
  - nota: la dirección del ancla sigue siendo `/#taller`, que ya enlaza el menú
- [x] T047 Dar estilo a la portada — `public/styles/portada.css`, `public/styles/base.css` — hecho cuando: T042 y T043 pasan · verificación manual: `evaluate.mjs` y contra c3 en `portada` — cubre: CA3, CA4 — depende: T042, T043, T046
  - nota: verificación manual: `evaluate.mjs` pasa (11 puertas y 10 KPIs); capturas iguales a c3 a 390 y 1440 px. Visto bueno del usuario en T073. `.moto`, `.datos` y `.foto-whatsapp` pasaron de `catalogo.css` a `base.css`, porque los usan las dos páginas
- [x] T044 Retirar `anaquel` y `homeCategories`, que ya nadie usa — `src/shared/config/negocio.ts`, `src/server/catalog/repository.ts`, `test/negocio.test.ts` — hecho cuando: ni `NEGOCIO.anaquel` ni `homeCategories` aparecen en `src/` ni en las pruebas, y `pnpm typecheck` y `test/negocio.test.ts` pasan — depende: T046
- [x] T048 Borrar las piezas del listado anterior y su ayuda de prueba `renglones()` — `src/server/pages/parts/` (renglon.tsx + sello.tsx + indice.tsx), `test/helpers/catalog-fixture.ts` — hecho cuando: no existen, nadie las importa y las pruebas del Worker pasan — depende: T032, T046
- [x] T049 Borrar el script y las fotos de la portada anterior, y la excepción de T005 para esas fotos — `public/js/portada.js`, `public/img/portada/`, `test-node/design-assets.test.ts` — hecho cuando: no existen, ninguna página los pide (`test/home-page.test.ts`) y la prueba falla con una foto sin fila en el `LICENCIAS.md` de la 006 — cubre: CA4, CA10 — depende: T043, T046
  - nota: comprobado con una foto sin fila. `parts/local.tsx` sigue: lo usan las páginas de acceso hasta el bloque 5

## Bloque 5 · Acceso y "Mi cuenta"
- [x] T050 Adaptar las pruebas de acceso y cuenta: mismo encabezado, sin `retiro.css`, avisos y errores con ícono, texto y `aria-describedby`, enlace a la otra opción, "Mi cuenta" con datos, salir y cambiar contraseña, ningún texto de la lista de CA11, y nombre con marcado como texto — `test/account-pages.test.ts` — hecho cuando: falla por la estructura nueva; los casos de autocompletado, foco, avisos únicos y horas no cambian — cubre: CA7, CA11, CA12, CA13 — depende: T047
  - nota: comprobado rompiendo el escape del nombre (contraseña y cuenta), el ícono del error, un "descuento" y el enlace a la otra opción. `test/auth-signup.test.ts` busca el texto del error después de su ícono
- [x] T051 Adaptar las comprobaciones de acceso y cuenta en el navegador: "Entrar" y "Crear cuenta" sin desplazarse a 390 y 1440 px también con error, "Ver" y un solo envío, toque de 44 px, y nombre y correo de 250 letras a 320, 390 y 1440 px; lo que se medía contra `.sheet` se mide contra el bloque nuevo — `test-node/account-pages.test.ts` — hecho cuando: falla por la estructura nueva — cubre: CA7, CA13 — depende: T047
  - nota: comprobado rompiendo la primera pantalla, el toque de "Ver", el corte de textos largos y el foco del aviso. En reposo se ven "Entrar" y "Crear cuenta"; con error, el aviso y el botón del formulario, como en c3
- [x] T052 Adaptar los campos, los avisos y "Salir", y ajustar los selectores del script — `src/server/pages/acceso/campos.tsx`, `public/js/acceso.js` — hecho cuando: pasan los casos de formularios de T050 y T051, y los del panel siguen en verde — cubre: CA7 — depende: T050, T051
  - nota: `caja`, `campos`, avisos y "Ver" van en `base.css`, porque también los usa el panel
- [x] T053 Componer entrar y crear cuenta con el cielo, y poner contraseña, las tres sin la hoja temporal — `src/server/pages/acceso/entrar.tsx`, `src/server/pages/acceso/registro.tsx`, `src/server/pages/acceso/contrasena.tsx` — hecho cuando: pasan sus casos de T050 — cubre: CA7 — depende: T045, T052
- [x] T054 Componer "Mi cuenta", sin permiso y acceso no disponible, las tres sin la hoja temporal — `src/server/pages/panel/cuenta.tsx`, `src/server/pages/acceso/sin-permiso.tsx`, `src/server/pages/acceso/no-disponible.tsx` — hecho cuando: pasan sus casos de T050 y `test/auth-unavailable.test.ts` — cubre: CA7, CA12 — depende: T052
- [x] T055 Dar estilo al acceso y la cuenta, y pasar a la hoja temporal lo que aún usa el panel — `public/styles/acceso.css`, `public/styles/base.css`, `public/styles/retiro.css` — hecho cuando: T050, T051 y axe pasan · verificación manual: `evaluate.mjs` y contra c3 en `entrar`, `entrar-error`, `registro-error`, `contrasena` y `cuenta` — cubre: CA7, CA13 — depende: T053, T054
  - nota: verificación manual: `evaluate.mjs` pasa en las cinco pantallas; capturas iguales a c3 a 390 y 1440 px. Visto bueno del usuario en T073. `retiro.css` queda solo con lo del panel
- [x] T056 Borrar el dibujo del local y el toldo — `src/server/pages/parts/local.tsx`, `src/server/pages/acceso/campos.tsx` — hecho cuando: no existen, nadie los importa y `pnpm typecheck` pasa — depende: T046, T053

## Bloque 6 · Panel
- [x] T060 Adaptar las pruebas del panel: sin `retiro.css`, quién está dentro y su rol, menú según el rol con la sección actual, "Administrar personal" y "Dar de alta" como acción principal, acciones que quitan acceso con su clase, ícono y texto, estados con texto, contraseña temporal con su vigencia, ningún texto de la lista de CA11, y nombre con marcado en la lista y en la pregunta — `test/account-pages.test.ts` — hecho cuando: falla por la estructura nueva; los casos de permisos, conteo, vigencia y confirmación no cambian — cubre: CA8, CA11, CA12, CA13 — depende: T055
  - nota: falló en 11 casos por la estructura nueva; permisos, conteo, vigencia y confirmación no cambian, solo la ayuda que busca el renglón de una persona
  - nota: comprobado rompiendo el escape del nombre en la lista y en la barra, la sección actual, la acción principal, el ícono de peligro y el texto del estado
- [x] T061 Adaptar las comprobaciones del panel en el navegador: acción principal sin desplazarse a 390 y 1440 px, menú y relación sin desplazamiento horizontal a 390 y 320 px, teclado y foco en la pregunta, copiar la temporal, toque de 44 px, y nombre de 250 letras que no tapa "Salir", "Cancelar" ni de quién es la cuenta — `test-node/account-pages.test.ts` — hecho cuando: falla por la estructura nueva — cubre: CA8, CA13 — depende: T055
  - nota: falló en 7 casos; comprobado rompiendo el corte de palabras, los 44 px, la copia, el foco de la pregunta y la primera pantalla; corrido más de dos veces
  - nota: el control de 320 px ya no cuenta el texto solo para lector de pantalla
- [x] T062 Componer la estructura del panel, sin la hoja temporal, y los dos inicios — `src/server/pages/panel-layout.tsx`, `src/server/pages/panel/inicio-admin.tsx`, `src/server/pages/panel/inicio-empleado.tsx` — hecho cuando: pasan sus casos de T060 — cubre: CA8 — depende: T055, T060
- [x] T063 Componer la relación de personal — `src/server/pages/panel/personal.tsx`, `src/server/pages/panel/relacion.tsx`, `src/server/pages/panel/personal-acciones.tsx` — hecho cuando: pasan sus casos de T060 y `test/staff.test.ts` — cubre: CA8, CA12 — depende: T062
  - nota: "Administrar" dice "Cerrar" cuando está abierto; el nombre de la persona va dentro del enlace para lector de pantalla
- [x] T064 Componer el alta, con el círculo de la opción de rol calculado con tokens (004/R19) — `src/server/pages/panel/alta.tsx`, `public/styles/acceso.css` — hecho cuando: pasan sus casos de T060 y stylelint — cubre: CA8 — depende: T062
  - nota: `ErrorCampo` sale de `campos.tsx` para no repetir el error con ícono en el rol; el círculo solo usa tokens (004/R19)
- [x] T065 Convertir el talón en "Contraseña temporal", también en los nombres del código — `src/server/pages/panel/talon.tsx` (pasa a `temporal.tsx`), `src/server/routes/staff.tsx`, `public/js/acceso.js` — hecho cuando: pasan sus casos de T060, el de copiar de T061 y `test/staff.test.ts` — cubre: CA8 — depende: T061, T062
  - nota: también cambió la hoja de estilos: `.clave-temporal` sustituye a `.talon`
- [x] T066 Dar estilo al panel — `public/styles/acceso.css`, `public/styles/base.css` — hecho cuando: T060, T061 y axe pasan · verificación manual: `evaluate.mjs` y contra c3 en `admin`, `empleado`, `personal`, `personal-confirmar`, `personal-alta`, `personal-temporal` y `sin-permiso` — cubre: CA8, CA13 — depende: T063, T064, T065
  - nota: `evaluate.mjs` pasa en las 7 pantallas y las capturas a 390 y 1440 px coinciden con c3; la columna del estado mide 340 px desde 1200 px, como fija `system.md` (en c3 se veía de 232 px)
- [x] T067 Borrar la hoja temporal y lo que la enlazaba — `public/styles/retiro.css`, `src/server/pages/layout.tsx` — hecho cuando: no existe, ninguna página la pide y la suite completa queda en verde — cubre: CA9 — depende: T066
  - nota: de paso se quitó la propiedad `rediseno` en las páginas que la pasaban (una palabra en cada una) y el pie viejo de los paneles

## Bloque 7 · Cierre
- [x] T070 [P] Escribir la prueba de que no queda nada del diseño anterior en `src/`, `public/` y `scripts/`, comentarios incluidos: ni `#F5EFE3`, `#FFFDF7` o `#1F45A0`; ni `renglon`, `sello`, `indice-tipos`, `anaquel`, `toldo`, `talon`, `busca-portada`, `homeCategories`, `parseHomeQuery`, `portada.js`, `img/portada` o `retiro.css` (sin distinguir acentos ni mayúsculas); la tabla "En retiro (006)" no existe; todo token de `tokens.css` se usa en algún estilo o script, y todo token usado existe — `test-node/paleta.test.ts` — hecho cuando: falla por los tokens en retiro — cubre: CA9 — depende: T067
  - nota: falló por los 68 tokens en retiro, `--hueco-5` y la palabra "renglón" en comentarios y en dos nombres
  - nota: los tonos `--color-pieza-*` cuentan como usados si su color está en un dibujo de `public/`: un SVG servido como imagen no puede leer variables
- [x] T071 Quitar los tokens en retiro, los que nadie usa y las menciones que queden en comentarios — `docs/design/system.md`, `public/styles/tokens.css`, `src/` + `public/` + `scripts/` (solo comentarios) — hecho cuando: T070 y `test-node/tokens.test.ts` pasan — cubre: CA9 — depende: T044, T047, T048, T049, T056, T067, T070
  - nota: `--leading-renglon` pasa a `--leading-linea` y `HorarioRenglon` a `HorarioLinea`, también en `system.html`; mismo valor
  - nota: `--hueco-5` no sobraba: faltaba en la etiqueta "Le queda a" de las tarjetas en celular, como en c3 (`public/styles/base.css`)
- [x] T072 Actualizar SEO (`h1` de la portada, íconos, color de tema, imagen al compartir y su texto alterno) y el roadmap: 002/R12, 002/R19, 003/T057 y 004/R19 resueltas; 002/R14, 002/R15, 002/R16, 002/R25 y 003/R18 sin objeto; y las fotos que hay que sustituir, que ya no son las 2 de la portada anterior — `docs/seo.md`, `docs/roadmap.md` — hecho cuando: cada fila citada dice su estado y la prueba que lo demuestra — depende: T067
- [x] T073 Medir las 19 pantallas de la build, revisar que ninguna tenga cifras inventadas y dejar que el usuario las recorra — `docs/specs/006-rediseno-visual/design/criterios.json` — hecho cuando: `evaluate.mjs` pasa en las 19 con las puertas y KPIs del acta · verificación manual: el usuario ve la tienda y el panel en su navegador, en computadora y celular, y da su visto bueno — cubre: CA1, CA3, CA4, CA5, CA6, CA7, CA8, CA11 — depende: T071
  - nota: 2026-12-28, `evaluate.mjs` pasa en las 19 pantallas de la build (la ficha agotada, con el nombre y el precio de una pieza agotada de los datos de prueba); falta el recorrido del usuario
  - nota: recorrido del 2026-12-28: "el diseño se mira bien"; pidió que el panel del cliente sea independiente de la tienda → T074 y T075
  - nota: verificación manual OK 2026-12-28 (usuario), ya con el panel del cliente
- [x] T074 Probar que el cliente tiene su propio panel: barra con su nombre y rol, menú "Mi cuenta" y "Ver la tienda", sin buscador ni pie, también en "sin permiso" — `test/account-pages.test.ts`, `test-node/account-pages.test.ts` — hecho cuando: falla porque usa el encabezado de la tienda — cubre: CA8, CA13 — depende: T067
  - nota: añadida durante /implement: petición del usuario en T073
- [x] T075 Pasar "Mi cuenta" y el "sin permiso" del cliente a la estructura del panel — `src/server/pages/panel-layout.tsx`, `src/server/pages/panel/cuenta.tsx`, `src/server/pages/acceso/sin-permiso.tsx` — hecho cuando: T074 pasa · verificación manual: `evaluate.mjs` con `criterios-cuenta.json` y a 390 y 1440 px contra el panel de empleado — cubre: CA8, CA12, CA13 — depende: T074
  - nota: añadida durante /implement: petición del usuario en T073
  - nota: `evaluate.mjs` pasa en `cuenta`; capturas a 390 y 1440 px con la misma estructura que el panel de empleado. `primerNombre` pasa a `cuenta.tsx`, que ya importaban los otros inicios

## Correcciones de la revisión
- [x] T076 Probar en el navegador que el foco nunca queda bajo el menú abierto, que el teléfono mide 44 px a 1440 px, que un texto largo no tapa controles ni con moto elegida, y que las marcas y la sección actual se distinguen con colores forzados — `test-node/diseno-navegador.ts`, `test-node/account-pages.test.ts` — hecho cuando: falla por el menú, el teléfono, las marcas y la sección actual; lo que ya pase, comprobado rompiéndolo — cubre: CA1, CA3, CA8, CA13 — depende: T075
  - nota: añadida por /review: R1, R2, R8, R19, R22, R24
  - nota: comprobado rompiendo el enlace largo de "Tu moto"; el menú, el teléfono, las marcas, la "R" y la sección actual fallaron antes de su arreglo
- [x] T077 Hacer que el menú abierto empuje el contenido en vez de taparlo, dar alto de toque al teléfono, dejar la "R" en el panel y responder al foco en la tarjeta como al señalarla — `public/styles/base.css` — hecho cuando: T076 pasa en lo del encabezado — cubre: CA1, CA5, CA8 — depende: T076
  - nota: añadida por /review: R1, R12, R19, R22
  - nota: verificación manual: capturas del menú abierto a 390 y 899 px; `evaluate.mjs` pasa en portada, catálogo, resultados, sin resultados, ficha y "Entrar"
- [x] T078 Conservar el fondo blanco de los logotipos y distinguir la sección actual con colores forzados — `public/styles/portada.css`, `public/styles/acceso.css`, `public/styles/base.css` — hecho cuando: T076 pasa · verificación manual: captura con colores forzados — cubre: CA3, CA8 — depende: T076
  - nota: añadida por /review: R2, R8
  - nota: verificación manual: captura de las marcas y de la barra de tipos con colores forzados
  - nota: segunda vuelta: el filete del panel con colores forzados también desde 900 px, con su prueba a 1440 px
- [x] T079 Probar las tres pantallas de aviso que faltan, el panel sin nada de la tienda y con el valor esperado escrito, la sección actual de un admin en `/empleado`, el ícono de cada estado y acción de peligro, "Hacer empleado" como peligro, el error de "Rol" y la frase de "Crear cuenta" — `test/account-pages.test.ts`, `test/helpers/textos-prohibidos.ts` — hecho cuando: falla por lo que aún no se cumple; lo que ya pase, comprobado rompiéndolo — cubre: CA7, CA8, CA11 — depende: T075
  - nota: añadida por /review: R4, R11, R15, R16, R20, R21, R23
  - nota: comprobado quitando el botón de un aviso y metiendo los tipos de pieza en el panel
- [x] T080 Probar en el navegador el foco en el aviso de éxito, el regreso a la persona al cerrar, la pregunta sin JavaScript y los textos de 250 letras en la contraseña temporal y los inicios — `test-node/account-pages.test.ts` — hecho cuando: falla por el foco; lo que ya pase, comprobado rompiéndolo — cubre: CA8, CA13 — depende: T075
  - nota: añadida por /review: R6, R9, R10
  - nota: comprobado dejando sin partir la contraseña temporal
  - nota: la prueba sin JavaScript espera a que el foco llegue a la pregunta; 23 repeticiones sin fallo
- [x] T081 Marcar como peligro "Hacer empleado", poner su ícono al confirmar, y llevar el foco al aviso, a la pregunta y de vuelta a la persona — `src/server/pages/panel/personal-acciones.tsx`, `src/server/pages/panel/relacion.tsx`, `public/js/acceso.js` — hecho cuando: T079 y T080 pasan en "Personal" — cubre: CA8 — depende: T079, T080
  - nota: añadida por /review: R9, R10, R16, R21
  - nota: la persona se ancla en su fila (`relacion.tsx`), no en `personal.tsx`; `evaluate.mjs` pasa en `personal` y `personal-confirmar`
  - nota: con JavaScript la opción pierde su ancla: el navegador movía el foco otra vez a la pregunta (lo mostró el CI; comprobado en una página aparte y con su prueba)
- [x] T082 Marcar la sección del admin en `/empleado`, usar la etiqueta de estado en la contraseña temporal y ligar el error de "Rol" a sus opciones — `src/server/pages/panel/inicio-empleado.tsx`, `src/server/pages/panel/temporal.tsx`, `src/server/pages/panel/alta.tsx` — hecho cuando: T079 pasa en esas pantallas — cubre: CA8 — depende: T079
  - nota: añadida por /review: R11, R15, R16
  - nota: `evaluate.mjs` pasa en `empleado`, `personal-alta` y `personal-temporal`
- [x] T083 Quitar "Para comprar" de "Crear cuenta" — `src/server/pages/acceso/registro.tsx` — hecho cuando: T079 pasa — cubre: CA11 — depende: T079
  - nota: añadida por /review: R23
- [x] T084 Probar el año fuera de rango en el buscador del catálogo, el dibujo repetido sin texto, los dos menús con nombre distinto, qué elegir primero en modelo y año, y el gris sin moto elegida; y poner al día los textos del diseño anterior — `test/encabezado.test.ts`, `test/catalog-search.test.ts`, `test/catalog-pages.test.ts` — hecho cuando: falla por cada una — cubre: CA2, CA5 — depende: T075
  - nota: añadida por /review: R5, R12, R13, R14, R17, R25
- [x] T085 Pasar la moto al buscador del catálogo solo si el año entra en el rango del modelo — `src/server/routes/catalog.tsx`, `src/server/pages/catalogo.tsx` — hecho cuando: T084 pasa en ese caso — cubre: CA2 — depende: T084
  - nota: añadida por /review: R5
- [x] T086 Dejar sin texto el dibujo repetido de la tarjeta, nombrar distinto los tipos del lateral y decir qué elegir primero — `src/server/pages/parts/tarjeta.tsx`, `src/server/pages/parts/tipos.tsx`, `src/server/pages/parts/filtro-moto.tsx` — hecho cuando: T084 pasa en esos casos — cubre: CA5 — depende: T084
  - nota: añadida por /review: R12, R13, R14
  - nota: solo el dibujo del tipo queda sin texto; la imagen propia de la pieza lo conserva (003 CA6)
- [x] T087 Decir lo mismo desde el script del filtro y poner en gris el aviso sin moto elegida — `public/js/filtro-moto.js`, `src/server/pages/buscar.tsx`, `public/styles/catalogo.css` — hecho cuando: T084 pasa — cubre: CA5 — depende: T084
  - nota: añadida por /review: R14, R17
  - nota: segunda vuelta: "Primero la marca" salía cortado; un campo por renglón en el filtro lateral y por debajo de 380 px (`base.css`, `catalogo.css`), con prueba del ancho en el navegador
- [x] T088 Revisar también los trazos de los íconos en la prueba de colores y limitar el HTML sin escapar a sus dos archivos — `test-node/design-assets.test.ts`, `test-node/html-crudo.test.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: pasan, y fallan al meter un color en `TRAZOS` o un `raw()` en otra página — cubre: CA9, CA13 — depende: T075
  - nota: añadida por /review: R3, R7, R25
  - nota: comprobado con un `fill="#f00"` en `TRAZOS` y un `raw()` en otra página
- [x] T089 Escribir las dos medidas sin token entre las excepciones y corregir la tabla de rutas — `docs/design/system.md`, `docs/seo.md` — hecho cuando: describen el código — cubre: CA9 — depende: T077, T078
  - nota: añadida por /review: R18, R26

## Integración y documentación
- [x] T090 Actualizar la arquitectura con lo que lista "Impacto en arquitectura" del plan — `docs/architecture.md` — hecho cuando: rutas, páginas, configuración, estilos, recursos y herramientas describen el código — depende: T071
- [x] T091 Actualizar "Rollback" y "Antes de publicar" (fotos y siluetas de muestra, uso de los logotipos, tipos del menú contra las categorías reales) y el changelog — `docs/deployment.md`, `CHANGELOG.md` — hecho cuando: no queda ninguna mención a las dos fotos de la 002 — depende: T071
- [x] T092 Marcar la spec como `implemented` — `docs/specs/006-rediseno-visual/spec.md`, `docs/specs/README.md` — hecho cuando: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y `pnpm security` (o su job de CI) pasan, y los criterios están marcados — depende: T072, T073, T077, T078, T081, T082, T083, T085, T086, T087, T088, T089, T090, T091

## Despliegue (lo ejecuta `/release`)
Sin despliegue configurado (`deploy.strategy: none`): `/release` marca T095–T097 como no aplicables.
- [x] T095 Desplegar a staging y verificar criterios de aceptación
  - No aplica: sin entorno de staging; los criterios se verificaron en local y en CI.
  - Pendiente para cuando se configure el despliegue: la lista "Antes de publicar" de `docs/deployment.md`.
- [x] T096 Aprobación humana para producción
  - No aplica: `deploy.strategy: none`; v0.5.0 no se despliega.
- [x] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
  - No aplica: `deploy.strategy: none`; v0.5.0 queda como tag sin despliegue.
- [x] T098 Marcar spec como `released`
  - nota: released v0.5.0 (2026-12-28).

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T014, T015, T018, T024, T034, T073, T076 | T019, T020, T023, T077 |
| CA2 | T015, T016, T024, T026, T034, T084 | T020, T021, T022, T023, T029, T030, T085 |
| CA3 | T040, T042, T073, T076 | T046, T047, T078 |
| CA4 | T040, T041, T042, T043, T073 | T045, T046, T047, T049 |
| CA5 | T025, T026, T027, T073, T084 | T028, T029, T030, T031, T077, T086, T087 |
| CA6 | T025, T027, T073 | T032 |
| CA7 | T027, T050, T051, T073, T079 | T033, T052, T053, T054, T055 |
| CA8 | T060, T061, T073, T074, T076, T079, T080 | T062, T063, T064, T065, T066, T075, T077, T078, T081, T082 |
| CA9 | T003, T005, T008, T010, T017, T070, T088 | T001, T002, T004, T006, T009, T011, T013, T023, T067, T071, T089 |
| CA10 | T005, T025, T040 | T006, T007, T028, T045, T046, T049 |
| CA11 | T015, T050, T060, T073, T079 | T046, T083 |
| CA12 | T014, T016, T024, T025, T040, T041, T050, T060 y las pruebas que no se tocan | T021, T022, T023, T030, T046, T054, T063 |
| CA13 | T015, T018, T026, T027, T042, T050, T051, T060, T061, T076, T080, T088 | T023, T030, T031, T055, T066 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T020, T028, T062, T063, T088 | T015, T026, T050, T060, T088 |
| TM2 | T021, T023, T085 | T015, T016, T084 |
| TM3 | T021 | T016 |
| TM4 | T020, T046 | T015, T041, T042 |
| TM5 | T007 | T005 |
| TM6 | T020, T062 | T015, T060 |
| TM7 | T023, T055, T066, T077 | T018, T051, T061, T076, T080 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `docs/design/system.md`, `system.html`, `creative-direction.md`, `anti-cliches.md`, `public/styles/tokens.css` | T001, T002, T012, T071 |
| `public/fonts/` | T004 |
| `public/styles/base.css` | T023, T031, T033, T047, T055, T066 |
| `public/styles/retiro.css` (temporal) | T023, T030, T032, T033, T046, T053, T054, T055, T062, T067 |
| `public/styles/catalogo.css`, `portada.css`, `acceso.css` | T031, T032, T047, T055, T064, T066 |
| `src/shared/config/negocio.ts` | T019, T044 |
| `src/shared/schemas/catalog.ts` | T021 |
| `src/server/pages/layout.tsx` | T013, T023, T067 |
| `parts/encabezado.tsx`, `pie.tsx`, `iconos.tsx`, `cielo.tsx`, `marcas.tsx` | T020, T045 |
| `parts/tarjeta.tsx`, `etiquetas.tsx`, `tipos.tsx` | T028 |
| `parts/filtro-moto.tsx`, `migas.tsx`, `paginacion.tsx` | T029 |
| `catalogo.tsx`, `buscar.tsx`, `ficha.tsx`, `no-encontrado.tsx`, `no-disponible.tsx` | T022, T030, T032, T033 |
| `portada.tsx`, `routes/home.tsx` | T021, T022, T046 |
| `routes/catalog.tsx` | T021, T030 |
| `catalog/repository.ts` | T044 |
| `pages/acceso/`, `pages/panel/`, `panel-layout.tsx` | T052, T053, T054, T062, T063, T064, T065 |
| `public/js/acceso.js` | T052, T065 |
| `public/img/` | T006, T007, T049 |
| `public/favicon.svg` y derivados, `scripts/icons.ts` | T009 |
| `scripts/og-images.ts`, `scripts/assets/` | T011 |
| Archivos que se borran | T022, T048, T049, T056 |
| "Impacto en arquitectura" (`docs/architecture.md`, `seo.md`, `deployment.md`, `roadmap.md`) | T072, T090, T091 |
| `test/`, `test-node/` | T003, T005, T008, T010, T013–T018, T024–T027, T034, T040–T044, T048, T050, T051, T060, T061, T070, T074, T076, T079, T080, T084, T088 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| WCAG 2.2 AA, teclado, foco sobre negro, toque de 44 px y 320 px | T017, T018, T027, T042, T051, T061; `evaluate.mjs` en T073 |
| Ningún estado solo con color | T025, T050, T060 |
| Movimiento reducido | T043 |
| JavaScript, peso y CLS | T027, T042 |
| Lighthouse SEO ≥ 90 | `test-node/lighthouse.test.ts` en T023, T031, T032 y T047 |
| Descubribilidad sin cambios | `test/home-seo.test.ts` (T013), `test/catalog-seo.test.ts` y `test/account-seo.test.ts` (T014), en verde al cerrar cada bloque |
| Costo cero | T003, T015, T040 |
