---
spec: 006-rediseno-visual
plan: plan.md
status: draft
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
- **Bloques y commits:** un commit por bloque o por parte de él que deje todas las pruebas en verde. Una prueba que se
  escribe antes que su código va en el mismo commit que él. Los nombres de clase comunes que ya existen (`btn`,
  `field`, `error`, `ayuda`, `wrap`, `mono`, `migas`, `acciones`) se conservan: así una pantalla que aún no se rediseña
  sigue funcionando mientras llega su bloque.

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
| P20 Accesibilidad | ✅ | axe, teclado y 320 px en cada bloque | test: T017, T018, T027, T042, T051, T061 |
| P21 Sistema de diseño | ✅ | T001 y T002 van antes que cualquier estilo; T071 retira lo viejo | lint: stylelint; test: `test-node/tokens.test.ts`, T005, T070 |
| P22 SEO técnico | ✅ | `home-seo`, `catalog-seo` y `account-seo` no se relajan | test: esas tres y T042 |

## Bloque 1 · Sistema y recursos
- [ ] T001 Llevar el sistema a la versión 2.0.0: cada fila de "Cambios a incorporar al sistema", los componentes, el movimiento, el ícono y las dos tarjetas para compartir del acta; las medidas de componentes de c3 con nombre de token; y una tabla "En retiro (006)" con los tokens viejos que aún usa algún estilo — `docs/design/system.md`, `docs/design/system.html` — hecho cuando: cada fila del acta está en `system.md`, cada medida literal de c3 tiene token o una razón anotada, y `test-node/tokens.test.ts` falla solo por los tokens que faltan en `tokens.css` — cubre: CA9
- [ ] T002 Poner los tokens 2.0.0 y declarar la letra Saira — `public/styles/tokens.css` — hecho cuando: `test-node/tokens.test.ts` pasa — cubre: CA9 — depende: T001
- [ ] T003 [P] Escribir la prueba de la letra: SHA-256 de los dos archivos del ADR 0010, su aviso en `OFL.txt`, `font-display: swap` y que ninguna letra venga de otro sitio — `test-node/fuentes.test.ts` — hecho cuando: falla porque los archivos no existen — cubre: CA9
- [ ] T004 Copiar Saira 800 y su licencia — `public/fonts/saira-latin-800-normal.woff2`, `public/fonts/saira-latin-800-normal.woff`, `public/fonts/OFL.txt` — hecho cuando: T003 pasa — cubre: CA9 — depende: T002, T003
- [ ] T005 [P] Adaptar la prueba de recursos dibujados: colores del sistema incluidos `--sol-*` y `--color-pieza-*`; cada foto, silueta y logotipo tiene su fila en `LICENCIAS.md` y al revés; SVG solo con trazos, sin `script`, `style`, eventos ni direcciones externas; fotos sin metadatos EXIF ni XMP; el logotipo de Italika lleva dentro su crédito y licencia; los logotipos son el único recurso con colores ajenos al sistema — `test-node/design-assets.test.ts` — hecho cuando: falla porque faltan `public/img/tipos`, `cielo` y `marcas`, y cada regla se comprobó rompiéndola — cubre: CA9, CA10
- [ ] T006 Redibujar piezas y categorías con los dibujos del acta, con los mismos nombres de archivo y `role="img"` — `public/img/productos/`, `public/img/categorias/` — hecho cuando: pasan los casos de dibujos de T005 — cubre: CA9, CA10 — depende: T002, T005
- [ ] T007 Copiar las 8 fotos de tipo (`tipos/<slug>.webp`), las 2 siluetas y los 6 logotipos — `public/img/tipos/`, `public/img/cielo/`, `public/img/marcas/` — hecho cuando: pasan los casos de fotos, siluetas y logotipos de T005 — cubre: CA10 — depende: T005
- [ ] T008 [P] Adaptar la prueba de íconos: "R" en trazos sobre las cuatro franjas, y el ícono de iOS lleno hasta el borde, sin esquinas transparentes — `test-node/icons.test.ts` — hecho cuando: falla porque el ícono es el anterior — cubre: CA9
- [ ] T009 Poner el ícono nuevo y admitir en el script un fondo de franjas — `public/favicon.svg`, `scripts/icons.ts`, `public/` (generado por node scripts/icons.ts: favicon-32.png + favicon.ico + apple-touch-icon.png) — hecho cuando: T008 pasa · verificación manual: se lee a 16 px en pestaña clara y oscura, contra `design/favicon.svg` — cubre: CA9 — depende: T002, T008
- [ ] T010 [P] Adaptar la prueba de imágenes al compartir: título de la general igual al `h1` de la portada, márgenes de 72 px, sin texto cortado con el nombre más largo de los datos, pieza universal en gris, 1200×630 y ≤ 300 KB — `test-node/og-images.test.ts` — hecho cuando: falla por el título y la composición anteriores — cubre: CA9
- [ ] T011 Dibujar las tarjetas general y de pieza, con las siluetas en PNG — `scripts/og-images.ts`, `scripts/assets/` — hecho cuando: T010 y los casos de tarjetas de T005 pasan · verificación manual: contra `design/compartir-general.html` y `design/compartir-producto.png` — cubre: CA9 — depende: T004, T006, T007, T009, T010
- [ ] T012 [P] Actualizar la dirección creativa ("Atardecer") y los tres clichés que dejan de aplicar — `docs/design/creative-direction.md`, `docs/design/anti-cliches.md` — hecho cuando: dicen lo mismo que "Dirección creativa" y "Clichés" del acta, con fecha y fuente — depende: T001

## Bloque 2 · Encabezado, buscador y base
- [ ] T015 [P] Escribir la prueba del encabezado y el pie en cada página pública (portada, catálogo, tipo, marca, resultados, sin resultados, ficha, entrar, crear cuenta, 404 y 503): nombre, un solo campo `q` con etiqueta, WhatsApp, "Mi cuenta", horario, dirección y teléfono de la configuración, los 8 tipos y "Todo el catálogo" con enlaces que responden 200, página actual marcada, campos ocultos solo con una moto completa, texto buscado escapado, ningún enlace a paneles, ningún recurso de otro origen, ningún texto de la lista de CA11, y que armarlo no consulta la base — `test/encabezado.test.ts` — hecho cuando: falla porque no hay buscador en el encabezado — cubre: CA1, CA2, CA11, CA13
- [ ] T016 [P] Adaptar las pruebas de la búsqueda a la tabla de "Contratos y datos": `q` vacío con y sin moto → `/catalogo`; moto sin `q` → catálogo de esa moto; `origen` y `busqueda` se ignoran; moto inventada → 404; ningún destino fuera del sitio — `test/catalog-query.test.ts`, `test/catalog-search.test.ts` — hecho cuando: falla por los destinos y parámetros anteriores — cubre: CA2, CA12
- [ ] T017 [P] Adaptar la prueba de contraste: pares de `base.css` y de cada hoja, los textos sobre la barra contra `--color-bar`, los de las franjas contra cada `--sol-*`, el foco sobre blanco y sobre negro (≥ 3:1) y los contrastes que declara `system.md` 2.0.0 — `test-node/contrast.test.ts` — hecho cuando: falla porque `base.css` no existe — cubre: CA9
- [ ] T018 [P] Escribir las comprobaciones del encabezado en el navegador: qué se ve a 390, 900 y 1440 px, menú que se abre con teclado y con JavaScript apagado y contiene lo que no cabe, foco visible sobre negro, un texto de 100 letras sin espacios en el buscador y nada fuera de la pantalla a 320 px — `test-node/diseno-navegador.ts`, `test-node/lighthouse.test.ts` — hecho cuando: falla porque el encabezado es el anterior — cubre: CA1, CA13
- [ ] T019 Añadir los 8 tipos en el orden del menú — `src/shared/config/negocio.ts` — hecho cuando: `pnpm typecheck` pasa y los slugs son los de los datos de prueba (caso de enlaces de T015) — cubre: CA1 — depende: T015
- [ ] T020 Crear íconos, encabezado y pie — `src/server/pages/parts/iconos.tsx`, `src/server/pages/parts/encabezado.tsx`, `src/server/pages/parts/pie.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan — cubre: CA1, CA2 — depende: T019
- [ ] T021 Retirar `origen`, `HomeQuery` y `parseHomeQuery`, y mandar la búsqueda vacía al catálogo — `src/shared/schemas/catalog.ts`, `src/server/routes/catalog.tsx`, `src/server/routes/home.tsx` — hecho cuando: T016 pasa — cubre: CA2, CA12 — depende: T016
- [ ] T022 Quitar los buscadores repetidos: la portada queda con "Elige tu moto" (`GET /catalogo`) y los resultados sin su campo — `src/server/pages/portada.tsx`, `src/server/pages/buscar.tsx`, `src/server/pages/parts/busca-portada.tsx` — hecho cuando: ninguna página tiene dos campos `q` (T015) y el archivo `busca-portada.tsx` no existe — cubre: CA2 — depende: T021
- [ ] T023 Crear la hoja común y usarla con el encabezado y el pie en todas las páginas de la tienda: precarga de Saira, color de tema `--color-bar`, y la moto y el texto buscado en el buscador — `src/server/pages/layout.tsx`, `public/styles/base.css`, `public/styles/catalogo.css` — hecho cuando: T015, T017 y T018 pasan, y siguen en verde `home-seo`, `catalog-seo`, `account-seo` y axe · verificación manual: encabezado y pie contra c3 en portada, catálogo y entrar — cubre: CA1, CA2, CA9, CA13 — depende: T004, T018, T020, T022

## Bloque 3 · Catálogo, resultados, ficha y páginas de error
- [ ] T025 [P] Adaptar las pruebas del catálogo y la ficha: tarjeta que es un solo enlace con el nombre de la pieza, dibujo con medidas, nº de parte, "Le queda a", importe exacto, "Ver pieza" y "Agotado" con texto; tipos con su conteo; "Tu moto" con el paso intermedio abierto; ficha con tabla de datos, motos, descripción y el mensaje de agotada; la ayuda `tarjetas()` sustituye a `renglones()` en estas páginas — `test/catalog-pages.test.ts`, `test/helpers/catalog-fixture.ts` — hecho cuando: falla porque el listado son renglones — cubre: CA5, CA6, CA10, CA12
- [ ] T026 Adaptar las pruebas de resultados y de abuso: moto elegida con enlace a todas las motos, filtro que conserva el texto, moto a medias, sin resultados con WhatsApp y tipos, y marcado o comillas en el texto y en el nombre de una pieza — `test/catalog-search.test.ts`, `test/catalog-abuse.test.ts`, `test/catalog-demo.test.ts` — hecho cuando: falla por la estructura nueva, y los casos de escape se comprobaron rompiéndolos — cubre: CA2, CA5, CA13 — depende: T021, T025
- [ ] T027 Escribir las comprobaciones en el navegador: tarjetas por fila a 1440, 390 y 320 px; primera fila completa con precio a 1440 × 900; ficha con nombre, imagen, precio, disponibilidad y WhatsApp sin desplazarse a 390 y 1440 px; filtro alcanzable con teclado a 390, 900 y 1440 px, con y sin JavaScript; modelo largo sin cortar en el filtro (003/T057); nombre, moto y título de 250 letras sin nada fuera de la pantalla a 320, 390 y 1440 px; peso ≤ 450 KB, JavaScript ≤ 100 KB y CLS ≤ 0.1 — `test-node/diseno-navegador.ts`, `test-node/lighthouse.test.ts` — hecho cuando: falla por las columnas y la primera pantalla — cubre: CA5, CA6, CA13 — depende: T018
- [ ] T028 Crear las etiquetas, la tarjeta de pieza y la lista de tipos, con el dibujo de la categoría como respaldo — `src/server/pages/parts/etiquetas.tsx`, `src/server/pages/parts/tarjeta.tsx`, `src/server/pages/parts/tipos.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan — cubre: CA5, CA10 — depende: T025
- [ ] T029 Adaptar el filtro (destino, texto conservado y paso intermedio abierto), las migas y la paginación — `src/server/pages/parts/filtro-moto.tsx`, `src/server/pages/parts/migas.tsx`, `src/server/pages/parts/paginacion.tsx` — hecho cuando: pasan los casos del filtro y de paginación de T025 y T026 — cubre: CA2, CA5 — depende: T025, T026
- [ ] T030 Componer el catálogo y los resultados con tarjetas y el filtro a un lado — `src/server/pages/catalogo.tsx`, `src/server/pages/buscar.tsx`, `src/server/routes/catalog.tsx` — hecho cuando: T025 (menos la ficha) y T026 pasan — cubre: CA2, CA5, CA12, CA13 — depende: T028, T029
- [ ] T031 Dar estilo a la tarjeta, el listado y el filtro — `public/styles/base.css`, `public/styles/catalogo.css` — hecho cuando: pasan los casos de listado de T027 y T017 · verificación manual: `evaluate.mjs` y contra c3 en `catalogo`, `resultados` y `sin-resultados` — cubre: CA5, CA13 — depende: T027, T030
- [ ] T032 Componer la ficha y su estilo — `src/server/pages/ficha.tsx`, `public/styles/catalogo.css` — hecho cuando: los casos de ficha de T025 y T027 pasan · verificación manual: `evaluate.mjs` y contra c3 en `ficha` y `ficha-agotada` — cubre: CA6 — depende: T031
- [ ] T033 Componer la 404 y la 503 — `src/server/pages/no-encontrado.tsx`, `src/server/pages/no-disponible.tsx`, `public/styles/base.css` — hecho cuando: pasan `test/errors.test.ts`, `test/catalog-unavailable.test.ts` y axe en ambas · verificación manual: `evaluate.mjs` y contra c3 en `no-encontrada` — cubre: CA7 — depende: T031

## Bloque 4 · Portada
- [ ] T040 [P] Reescribir la prueba de la portada: orden de CA4, un `h1` "Refacciones para tu moto y cuatrimoto", "Elige tu moto" con `GET /catalogo`, promesas y datos de la configuración, tipos con foto y conteo, "Fotos de muestra", marcas con logotipo y nombre o solo con nombre si no hay archivo, aviso de los logotipos, y secciones que se ocultan enteras (sin marcas, sin productos, sin servicios) — `test/home-page.test.ts` — hecho cuando: falla por el orden y las secciones nuevas — cubre: CA3, CA4, CA10, CA12 — depende: T022
- [ ] T041 [P] Adaptar las pruebas de datos de la portada: conteo por tipo, tipo que no existe en la base fuera, base caída o lenta con los 8 tipos sin conteo y sin marcas, número fijo de consultas y datos internos fuera — `test/home-top.test.ts`, `test/home-abuse.test.ts`, `test/home-unavailable.test.ts` — hecho cuando: falla porque los tipos no traen conteo — cubre: CA4, CA12 — depende: T022
- [ ] T042 Sustituir en el navegador las comprobaciones de la portada anterior: primera pantalla de CA3 a 390 × 844 y 1440 × 900, ninguna escena, la moto se acota en cadena y llega a su catálogo, peso ≤ 600 KB, JavaScript ≤ 100 KB y CLS ≤ 0.1; y en rendimiento, la portada con conteo y 2,000 productos (p95 < 500 ms, sin recorrer la tabla) — `test-node/diseno-navegador.ts`, `test-node/lighthouse.test.ts`, `test/catalog-performance.test.ts` — hecho cuando: falla por la primera pantalla, y el resto se comprobó rompiéndolo — cubre: CA3, CA4 — depende: T032
- [ ] T043 Cambiar los casos de movimiento: ninguna hoja tiene `@keyframes` ni animaciones, y las transiciones solo existen sin movimiento reducido y con duraciones del sistema — `test-node/design-assets.test.ts` — hecho cuando: falla por las escenas de `portada.css` — cubre: CA4 — depende: T007
- [ ] T044 Leer los tipos con su conteo en la portada y retirar `homeCategories` y `anaquel` — `src/server/routes/home.tsx`, `src/server/catalog/repository.ts`, `src/shared/config/negocio.ts` — hecho cuando: T041 pasa con T046 — cubre: CA4, CA12 — depende: T041
- [ ] T045 Crear el cielo y las marcas de moto — `src/server/pages/parts/cielo.tsx`, `src/server/pages/parts/marcas.tsx` — hecho cuando: `pnpm typecheck` y `pnpm lint` pasan — cubre: CA4, CA10 — depende: T007, T040
- [ ] T046 Componer la portada — `src/server/pages/portada.tsx` — hecho cuando: T040, T041 y el caso de rendimiento de T042 pasan — cubre: CA3, CA4, CA10, CA11 — depende: T028, T044, T045
- [ ] T047 Dar estilo a la portada — `public/styles/portada.css`, `public/styles/base.css` — hecho cuando: T042 y T043 pasan · verificación manual: `evaluate.mjs` y contra c3 en `portada` — cubre: CA3, CA4 — depende: T042, T043, T046
- [ ] T048 Borrar las piezas del listado anterior — `src/server/pages/parts/renglon.tsx`, `src/server/pages/parts/sello.tsx`, `src/server/pages/parts/indice.tsx` — hecho cuando: no existen, nadie las importa y las pruebas del Worker pasan — depende: T032, T046
- [ ] T049 Borrar el script y las fotos de la portada anterior — `public/js/portada.js`, `public/img/portada/` — hecho cuando: no existen y ninguna página los pide (`test/home-page.test.ts`) — cubre: CA4 — depende: T046

## Bloque 5 · Acceso y "Mi cuenta"
- [ ] T050 [P] Adaptar las pruebas de acceso y cuenta: mismo encabezado, avisos y errores con ícono, texto y `aria-describedby`, enlace a la otra opción, "Mi cuenta" con datos, salir y cambiar contraseña, y nombre con marcado como texto — `test/account-pages.test.ts` — hecho cuando: falla por la estructura nueva; los casos de autocompletado, foco, avisos únicos y horas no cambian — cubre: CA7, CA12, CA13
- [ ] T051 [P] Adaptar las comprobaciones de acceso y cuenta en el navegador: "Entrar" y "Crear cuenta" sin desplazarse a 390 y 1440 px también con error, "Ver" y un solo envío, y nombre y correo de 250 letras a 320, 390 y 1440 px — `test-node/account-pages.test.ts` — hecho cuando: falla por la estructura nueva — cubre: CA7, CA13
- [ ] T052 Adaptar los campos, avisos y "Salir", quitar el toldo y ajustar los selectores del script — `src/server/pages/acceso/campos.tsx`, `public/js/acceso.js` — hecho cuando: pasan los casos de formularios de T050 y T051 — cubre: CA7 — depende: T050, T051
- [ ] T053 Componer entrar y crear cuenta con el cielo, y poner contraseña — `src/server/pages/acceso/entrar.tsx`, `src/server/pages/acceso/registro.tsx`, `src/server/pages/acceso/contrasena.tsx` — hecho cuando: pasan sus casos de T050 — cubre: CA7 — depende: T045, T052
- [ ] T054 Componer "Mi cuenta", sin permiso y acceso no disponible — `src/server/pages/panel/cuenta.tsx`, `src/server/pages/acceso/sin-permiso.tsx`, `src/server/pages/acceso/no-disponible.tsx` — hecho cuando: pasan sus casos de T050 y `test/auth-unavailable.test.ts` — cubre: CA7, CA12 — depende: T052
- [ ] T055 Dar estilo al acceso y la cuenta — `public/styles/acceso.css`, `public/styles/base.css` — hecho cuando: T050, T051 y axe pasan · verificación manual: `evaluate.mjs` y contra c3 en `entrar`, `entrar-error`, `registro-error`, `contrasena` y `cuenta` — cubre: CA7, CA13 — depende: T053, T054
- [ ] T056 Borrar el dibujo del local — `src/server/pages/parts/local.tsx` — hecho cuando: no existe y `pnpm typecheck` pasa — depende: T046, T053

## Bloque 6 · Panel
- [ ] T060 Adaptar las pruebas del panel: quién está dentro y su rol, menú según el rol con la sección actual, "Administrar personal" y "Dar de alta" como acción principal, acciones que quitan acceso con su clase, ícono y texto, estados con texto, contraseña temporal con su vigencia, y nombre con marcado en la lista y en la pregunta — `test/account-pages.test.ts` — hecho cuando: falla por la estructura nueva; los casos de permisos, conteo, vigencia y confirmación no cambian — cubre: CA8, CA12, CA13 — depende: T055
- [ ] T061 Adaptar las comprobaciones del panel en el navegador: acción principal sin desplazarse a 390 y 1440 px, menú y relación sin desplazamiento horizontal a 390 y 320 px, teclado y foco en la pregunta, copiar la temporal, y nombre de 250 letras que no tapa "Salir", "Cancelar" ni de quién es la cuenta — `test-node/account-pages.test.ts` — hecho cuando: falla por la estructura nueva — cubre: CA8, CA13 — depende: T055
- [ ] T062 Componer la estructura del panel y los dos inicios — `src/server/pages/panel-layout.tsx`, `src/server/pages/panel/inicio-admin.tsx`, `src/server/pages/panel/inicio-empleado.tsx` — hecho cuando: pasan sus casos de T060 — cubre: CA8 — depende: T055, T060
- [ ] T063 Componer la relación de personal — `src/server/pages/panel/personal.tsx`, `src/server/pages/panel/relacion.tsx`, `src/server/pages/panel/personal-acciones.tsx` — hecho cuando: pasan sus casos de T060 y `test/staff.test.ts` — cubre: CA8, CA12 — depende: T062
- [ ] T064 Componer el alta, con el círculo de la opción de rol calculado con tokens (004/R19) — `src/server/pages/panel/alta.tsx`, `public/styles/acceso.css` — hecho cuando: pasan sus casos de T060 y stylelint — cubre: CA8 — depende: T062
- [ ] T065 Convertir el talón en "Contraseña temporal" — `src/server/pages/panel/talon.tsx` (pasa a `temporal.tsx`), `src/server/routes/staff.tsx`, `public/js/acceso.js` — hecho cuando: pasan sus casos de T060, el de copiar de T061 y `test/staff.test.ts` — cubre: CA8 — depende: T061, T062
- [ ] T066 Dar estilo al panel — `public/styles/acceso.css`, `public/styles/base.css` — hecho cuando: T060, T061 y axe pasan · verificación manual: `evaluate.mjs` y contra c3 en `admin`, `empleado`, `personal`, `personal-confirmar`, `personal-alta`, `personal-temporal` y `sin-permiso` — cubre: CA8, CA13 — depende: T063, T064, T065

## Bloque 7 · Cierre
- [ ] T070 [P] Escribir la prueba de que no queda nada del diseño anterior: ningún color, archivo ni nombre de componente retirado en `public/`, `src/` y `scripts/`; la tabla "En retiro (006)" no existe; todo token de `tokens.css` se usa en algún estilo o script, y todo token usado existe — `test-node/paleta.test.ts` — hecho cuando: falla por los tokens en retiro — cubre: CA9 — depende: T066
- [ ] T071 Quitar los tokens en retiro y los que nadie usa — `docs/design/system.md`, `public/styles/tokens.css` — hecho cuando: T070 y `test-node/tokens.test.ts` pasan — cubre: CA9 — depende: T047, T048, T049, T056, T066, T070
- [ ] T072 Actualizar SEO (`h1` de la portada, íconos, color de tema, imagen al compartir) y el roadmap (002/R12, 002/R19, 003/T057 y 004/R19 resueltas; 002/R14, 002/R15, 002/R16 y 003/R18 sin objeto) — `docs/seo.md`, `docs/roadmap.md` — hecho cuando: cada fila citada dice su estado y la prueba que lo demuestra — depende: T066
- [ ] T073 Medir las 19 pantallas de la build y dejar que el usuario las recorra — `docs/specs/006-rediseno-visual/design/criterios.json` — hecho cuando: `evaluate.mjs` pasa en las 19 con las puertas y KPIs del acta · verificación manual: el usuario ve la tienda y el panel en su navegador, en computadora y celular, y da su visto bueno — cubre: CA1, CA3, CA4, CA5, CA6, CA7, CA8 — depende: T071

## Integración y documentación
- [ ] T090 Actualizar la arquitectura con lo que lista "Impacto en arquitectura" del plan — `docs/architecture.md` — hecho cuando: rutas, páginas, configuración, estilos, recursos y herramientas describen el código — depende: T071
- [ ] T091 Actualizar "Rollback" y "Antes de publicar" (fotos y siluetas de muestra, uso de los logotipos, tipos del menú contra las categorías reales) y el changelog — `docs/deployment.md`, `CHANGELOG.md` — hecho cuando: no queda ninguna mención a las dos fotos de la 002 — depende: T071
- [ ] T092 Marcar la spec como `implemented` — `docs/specs/006-rediseno-visual/spec.md`, `docs/specs/README.md` — hecho cuando: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` y `pnpm security` (o su job de CI) pasan, y los criterios están marcados — depende: T072, T073, T090, T091

## Despliegue (lo ejecuta `/release`)
Sin despliegue configurado (`deploy.strategy: none`): `/release` marca T095–T097 como no aplicables.
- [ ] T095 Desplegar a staging y verificar criterios de aceptación
- [ ] T096 Aprobación humana para producción
- [ ] T097 Desplegar a producción y vigilar métricas del plan (Rollout)
- [ ] T098 Marcar spec como `released`

## Cobertura
| Criterio | Tarea(s) de test | Tarea(s) de implementación |
|---|---|---|
| CA1 | T015, T018, T073 | T019, T020, T023 |
| CA2 | T015, T016, T026 | T020, T021, T022, T023, T029, T030 |
| CA3 | T040, T042, T073 | T046, T047 |
| CA4 | T040, T041, T042, T043, T073 | T044, T045, T046, T047, T049 |
| CA5 | T025, T026, T027, T073 | T028, T029, T030, T031 |
| CA6 | T025, T027, T073 | T032 |
| CA7 | T050, T051, T073 | T033, T052, T053, T054, T055 |
| CA8 | T060, T061, T073 | T062, T063, T064, T065, T066 |
| CA9 | T003, T005, T008, T010, T017, T070 | T001, T002, T004, T006, T009, T011, T023, T071 |
| CA10 | T005, T025, T040 | T006, T007, T028, T045, T046 |
| CA11 | T015 | T046 |
| CA12 | T016, T025, T040, T041, T050, T060 y las pruebas que no se tocan | T021, T030, T044, T054, T063 |
| CA13 | T015, T018, T026, T027, T050, T051, T060, T061 | T023, T030, T031, T055, T066 |

| Amenaza (TM#) | Tarea(s) de control | Tarea(s) de test |
|---|---|---|
| TM1 | T020, T028, T062, T063 | T015, T026, T050, T060 |
| TM2 | T021, T023 | T015, T016 |
| TM3 | T021 | T016 |
| TM4 | T020, T044 | T015, T041, T042 |
| TM5 | T007 | T005 |
| TM6 | T020, T062 | T015, T060 |
| TM7 | T023, T055, T066 | T018, T051, T061 |

| Cambio del plan (módulo) | Tarea(s) |
|---|---|
| `docs/design/system.md`, `system.html`, `creative-direction.md`, `anti-cliches.md`, `public/styles/tokens.css` | T001, T002, T012, T071 |
| `public/fonts/` | T004 |
| `public/styles/base.css` | T023, T031, T033, T047, T055, T066 |
| `public/styles/catalogo.css`, `portada.css`, `acceso.css` | T023, T031, T032, T047, T055, T064, T066 |
| `src/shared/config/negocio.ts` | T019, T044 |
| `src/shared/schemas/catalog.ts` | T021 |
| `src/server/pages/layout.tsx` | T023 |
| `parts/encabezado.tsx`, `pie.tsx`, `iconos.tsx`, `cielo.tsx`, `marcas.tsx` | T020, T045 |
| `parts/tarjeta.tsx`, `etiquetas.tsx`, `tipos.tsx` | T028 |
| `parts/filtro-moto.tsx`, `migas.tsx`, `paginacion.tsx` | T029 |
| `catalogo.tsx`, `buscar.tsx`, `ficha.tsx`, `no-encontrado.tsx`, `no-disponible.tsx` | T022, T030, T032, T033 |
| `portada.tsx`, `routes/home.tsx` | T021, T022, T044, T046 |
| `routes/catalog.tsx` | T021, T030 |
| `catalog/repository.ts` | T044 |
| `pages/acceso/`, `pages/panel/`, `panel-layout.tsx` | T052, T053, T054, T062, T063, T064, T065 |
| `public/js/acceso.js` | T052, T065 |
| `public/img/` | T006, T007, T049 |
| `public/favicon.svg` y derivados, `scripts/icons.ts` | T009 |
| `scripts/og-images.ts`, `scripts/assets/` | T011 |
| Archivos que se borran | T022, T048, T049, T056 |
| "Impacto en arquitectura" (`docs/architecture.md`, `seo.md`, `deployment.md`, `roadmap.md`) | T072, T090, T091 |
| `test/`, `test-node/` | T003, T005, T008, T010, T015–T018, T025–T027, T040–T043, T050, T051, T060, T061, T070 |

| Requisito no funcional | Tarea(s) de test o verificación manual (T095) |
|---|---|
| WCAG 2.2 AA, teclado, foco sobre negro, toque de 44 px y 320 px | T017, T018, T027, T051, T061; `evaluate.mjs` en T073 |
| Ningún estado solo con color | T025, T050, T060 |
| Movimiento reducido | T043 |
| JavaScript, peso y CLS | T027, T042 |
| Lighthouse SEO ≥ 90 | `test-node/lighthouse.test.ts` en T023, T031, T032 y T047 |
| Descubribilidad sin cambios | `test/home-seo.test.ts`, `test/catalog-seo.test.ts` y `test/account-seo.test.ts` en T023 |
| Costo cero | T003, T015, T040 |
