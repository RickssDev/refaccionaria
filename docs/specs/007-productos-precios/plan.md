---
spec: 007-productos-precios
status: approved
constitution_version: 1.0.1
created: 2026-12-30
---

# Plan · 007 Productos y precios en el panel

## Enfoque técnico
"Productos" es una sección más de los paneles que ya existen: HTML del servidor, formularios `POST` que redirigen y nada que
dependa de JavaScript. Las mismas direcciones sirven a admin y empleado; el permiso decide qué puede hacer cada uno. Toda
escritura va en una sola transacción que empieza por el evento de auditoría, como en "Personal" (004): si quien actúa ya no
puede, o la pieza cambió, el evento no se anexa y nada más se guarda. Una columna `version` detecta los cambios de otra persona.
La tienda no cambia: ya lee estas tablas en cada visita y ya oculta lo inactivo.

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec y diseño aprobados el 2026-12-30 | manual: `python .ai/bin/aidd.py drift` |
| P2 Test primero | ✅ | Cada cambio tiene su test en Trazabilidad, que se escribe antes | manual: orden de `tasks.md` y `/review` |
| P3 Dependencias | ✅ | Ningún paquete nuevo | lint: `check-deps.mjs`; test: `test-node/deps.test.ts` |
| P4 Secretos | ✅ | Ningún secreto nuevo | lint: gitleaks en `pnpm security` |
| P5 Arquitectura con ADR | ✅ | Sigue el ADR 0008, que deja elegir en cada spec; sin servicios nuevos | manual: `/analyze` |
| P6 Producción con aprobación | ✅ | Sin despliegue configurado; `/release` la sigue exigiendo | manual: `/release` |
| P7 Rollback | ✅ | Ver Rollout | manual: `/review` |
| P8 Migraciones | ✅ | `0006` solo añade una columna con valor por defecto y un índice | test: `test/migrations.test.ts` |
| P9 Autorización por rol | ✅ | Todas las rutas van en `PRIVATE_ROUTES`; las ocultas se niegan al empleado en el servidor | test: `test/access-matrix.test.ts`, `test/products-abuse.test.ts` |
| P10 Entrada validada | ✅ | Formularios, filtros y direcciones con zod; SQL con valores enlazados | lint: regla de SQL; test: `test/products-abuse.test.ts` |
| P11 Centavos enteros | ✅ | `parseMxn` lee el importe con aritmética entera, en el módulo de dinero | lint: regla de `toFixed`/`parseFloat`; test: `test/money.test.ts` |
| P12 Existencias por movimientos | ✅ | Solo se lee la suma; el formulario no tiene ese campo | test: `test/products-abuse.test.ts` |
| P13 Auditoría | ✅ | En la misma transacción que el cambio | test: `test/products-audit.test.ts` |
| P14 Logs sin datos sensibles | ✅ | Sin nombre, costo ni texto buscado | test: `test/products-abuse.test.ts` |
| P15 Pagos | ➖ | No toca pagos | — |
| P16 Chatbot | ➖ | No toca el chatbot | — |
| P17 Costo cero | ✅ | Sin servicios | manual: `/review` |
| P18 Modelo de amenazas | ✅ | Abajo. El aviso GHSA-p9q2-3w37-w9wr de `minimatch` es de severidad media y solo está en herramientas: se actualiza desde el 2027-01-01, antes de cerrar la spec | lint: `pnpm security`; `aidd.py validate` |
| P19 Contrato compartido | ✅ | `src/shared/schemas/products.ts` | lint: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | Etiquetas, errores anunciados, foco y teclado | test: axe en `test-node/product-pages.test.ts` |
| P21 Sistema de diseño | ✅ | Los tokens del acta entran primero a `system.md` y `tokens.css` | lint: Stylelint; test: `test-node/tokens.test.ts` |
| P22 SEO | ✅ | Panel con `noindex`; la tienda conserva sus reglas | test: `test/products-store.test.ts` |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `migrations/0006_productos_panel.sql` (nuevo) | `products.version` e índice para la lista por nombre | bajo |
| `src/shared/schemas/products.ts` (nuevo) | Formularios, filtros, aviso y filas del panel | medio |
| `src/shared/domain/money.ts` | `parseMxn`: de texto a centavos | alto: dinero |
| `src/shared/domain/slug.ts` (nuevo) | Dirección a partir del nombre | bajo |
| `src/shared/auth/permissions.ts` | `productos:ver` (empleado, admin) y `productos:administrar` (admin) | medio |
| `src/server/routes/private-routes.ts` | Las ocho rutas de abajo | medio |
| `src/server/middleware/access.ts` | `readForm` admite otro tamaño; rechazar por rol desde un manejador, con su registro | medio |
| `src/server/audit/events.ts` | Acciones de piezas y motos, y su sentencia condicionada | medio |
| `src/server/auth/notice.ts` | Aviso de un solo uso con los datos de la pieza guardada; se valida al leerlo y, si no sirve, se ignora | bajo |
| `src/server/catalog/repository.ts` | Comparte con el panel la búsqueda por palabras y la existencia; sin cambio para la tienda | medio |
| `src/server/catalog/products.ts` (nuevo) | Lista, pieza, alta, edición, precio, ocultar y mostrar | alto |
| `src/server/catalog/motos.ts` (nuevo) | Marcas y modelos para el formulario, y agregar uno | medio |
| `src/server/routes/products.tsx`, `product-form.tsx` (nuevos) | Manejadores de la lista y de la pieza, y del formulario | alto |
| `src/server/app.ts` | Registra los manejadores | bajo |
| `src/server/pages/panel/productos/` (nuevo) | `lista.tsx`, `pieza.tsx`, `formulario.tsx`, `campos.tsx`, `motos.tsx` y `avisos.tsx` | medio |
| `src/server/pages/panel-layout.tsx`, `parts/iconos.tsx` | "Productos" en el menú, hoja de estilos por página e ícono de caja | bajo |
| `src/server/pages/panel/inicio-empleado.tsx` | Enlace a "Productos": es lo que el empleado viene a hacer | bajo |
| `public/styles/` | `tokens.css`, `productos.css` (nueva) y menú del panel en celular en `acceso.css` | medio: cambia el menú de todos los paneles |
| `public/js/acceso.js` | El aviso de "enviando" va en el botón que se usó, no en el primero; el foco va al campo que lo pide (`autofocus`) o a lo que cambió en las motos | bajo |
| `vitest.node.config.ts` | Proyecto `node-productos`, después de los demás que levantan el servidor | bajo |
| `docs/` | `system.md` y `system.html` 2.2.0, arquitectura, seguridad, observabilidad, SEO, despliegue y roadmap | bajo |

## Contratos y datos

### Rutas
Todas son privadas, con `no-store` y `noindex`; todo `POST` comprueba el origen (004).

| Ruta | Permiso | Qué hace | Respuestas |
|---|---|---|---|
| `GET /productos` | `productos:ver` | Lista. Filtros `q`, `tipo`, `pagina`, `ver=ocultas` y `precio=<pieza>` (abre su precio) | 200; 403 si un empleado pide las ocultas o abrir un precio |
| `GET /productos/nueva` | `productos:administrar` | Formulario vacío | 200 |
| `POST /productos/nueva` | `productos:administrar` | Guarda, o cambia la lista de motos | 303 a la pieza; 200 si falta confirmar un aviso o solo cambió la lista de motos; 422 |
| `GET /productos/:slug` | `productos:ver` | La pieza; `?ocultar=1` pregunta antes | 200; 404; 403 si está oculta y es empleado |
| `GET /productos/:slug/editar` | `productos:administrar` | Formulario lleno | 200; 404 |
| `POST /productos/:slug/editar` | `productos:administrar` | Igual que el alta | 303; 200; 404; 409 si cambió; 422 |
| `POST /productos/:slug/precio` | `productos:administrar` | Cambia solo el precio | 303 a la lista con sus filtros; 200 si queda bajo el costo; 404; 409; 422 |
| `POST /productos/:slug/estado` | `productos:administrar` | Oculta o vuelve a mostrar | 303; 404; 409; 422 |

- `nueva` queda reservada: ninguna pieza recibe esa dirección.
- Un filtro no válido se ignora; una página de más lleva a la última.
- En producción, el panel tampoco muestra las piezas de prueba (003 CA10).
- Los formularios de la pieza y del precio responden 413 si pasan de su tamaño. Lo escrito se conserva mientras el
  envío no pase de 32 KB y la sesión siga abierta: ahí un texto que excede su campo vuelve con su error (CA7).
- Los enlaces y los nombres de campo de las maquetas son de muestra; mandan esta tabla y las de "Los formularios". También se
  escribe "Sin costo", como la spec, y al empleado sin resultados no se le habla de las ocultas.

### Qué ve cada rol
| Pantalla | Admin | Empleado | Cliente o sin sesión | Test |
|---|---|---|---|---|
| Lista y pieza | todo, con acciones y "Ver ocultas" | piezas activas, con costo y existencia, sin acciones | 403 · a entrar | `test/products-list.test.ts`, `test/access-matrix.test.ts` |
| Agregar, editar, precio, ocultar | sí | 403 | 403 · a entrar | `test/access-matrix.test.ts` |
| Tienda | sin costo ni existencia exacta | igual | igual | `test/products-store.test.ts` |

### Datos (`0006_productos_panel.sql`)
```sql
ALTER TABLE products ADD COLUMN version INTEGER NOT NULL DEFAULT 1;   -- sube con cada cambio desde el panel
CREATE INDEX products_active_name ON products (active, name_key, id); -- la lista, ya ordenada
```

### Los formularios
Agregar y editar una pieza:

| Campo | Regla |
|---|---|
| `nombre`, `parte` | Obligatorios, 120 y 60 caracteres, con al menos una letra o un número |
| `tipo` | Una categoría que existe |
| `precio` | Mayor a cero y hasta $999,999.99 |
| `costo` | Opcional, desde cero, con el mismo máximo |
| `marca`, `descripcion` | Opcionales, 60 y 1,000 caracteres |
| `universal` | `1` o `0` |
| `elegidas` (oculto) | Motos ya elegidas, como `modelo:desde-hasta` separadas por comas; hasta 60 |
| `moto`, `desde`, `hasta` | Moto por agregar: un modelo que existe y sus años, vacíos o dentro de los del modelo |
| `marca_nueva`, `modelo_nuevo` | Moto que no está en la lista: 40 y 60 caracteres, con al menos una letra de la A a la Z o un número |
| `desde_nueva`, `hasta_nueva` | Años de ese modelo, obligatorios: de 1950 al año próximo, en orden |
| `accion` | `guardar`, `agregar`, `agregar-nueva` o `quitar:<n>` |
| `version`, `clave`, `vistos` (ocultos) | Versión que se editó; identificador del alta; avisos ya mostrados |

| Otro formulario | Campos |
|---|---|
| `…/precio` | `precio`, `version`, `vistos`, y los filtros de la lista para volver a ella: `q`, `tipo`, `pagina`, `ver` |
| `…/estado` | `activa` (`1` o `0`) y `version` |

- **Importes:** admite `185`, `185.5`, `1,234.50` y el signo `$`. `185,50` se rechaza y dice que los centavos van con punto.
- **Motos sin JavaScript:** agregar o quitar envía el formulario, que vuelve con todo lo escrito; la pieza no se guarda hasta
  "Guardar pieza". Al guardar con una moto elegida pero sin agregar, también se agrega. Con una moto nueva a medio escribir, se
  marca su campo.
- **Años:** vacíos son todos los del modelo. Se guardan como rango. La misma moto con años que se enciman se rechaza.
- **Dónde queda la vista:** agregar o quitar una moto regresa a la sección de motos (`#motos`), que dice qué cambió. Ese texto recibe
  el foco con `acceso.js`, y así lo lee un lector de pantalla; sin JavaScript, el ancla lleva a la sección.
- **Avisos y foco:** el aviso que deja guardar lleva `role="alert"` y su campo lo nombra en `aria-describedby`. Ese campo, y el del
  precio al abrirlo, llevan `autofocus`; `acceso.js` pone el foco ahí cuando la dirección tiene ancla.
- **Descripción:** los saltos de línea se guardan de una sola forma, así que cada uno cuenta una vez y guardar sin tocar nada no es
  un cambio.
- **Universal:** guarda la pieza sin motos.
- **Enter en un campo guarda.** Comprobado el 2026-12-30: sin cuidado, el navegador usaría el primer botón, que es "Quitar". Un
  botón de guardar oculto va primero.
- **Avisos que dejan guardar** (nº de parte repetido, precio bajo el costo): la primera vez vuelve el formulario con el aviso;
  `vistos` lleva el dato exacto que se avisó, así que otro nº u otro precio avisa de nuevo. Cuentan también las ocultas.
- **Alta repetida:** `clave` es el identificador de la pieza y se crea al abrir el formulario. Un segundo envío encuentra la pieza
  y lleva a ella; si llegó con datos distintos, dice que ya estaba guardada y que el cambio va en "Editar".
- **Dirección:** sale del nombre, con `-2`, `-3`… si está ocupada, y nunca cambia al editar.
- **Tamaño:** estos formularios admiten 32 KB; los demás siguen en 16 KB.

### Escrituras
Un solo `batch` por operación. La primera sentencia anexa la auditoría si se cumple todo; las demás dependen de ella:
- quien actúa sigue siendo admin activo, sin contraseña pendiente y con esa sesión abierta;
- la pieza conserva la `version` que se editó o, en un alta, `clave` y dirección siguen libres.

Si no se anexó, se vuelve a leer la pieza: con otra versión, 409 con los datos actuales y lo que se escribió; con la sesión
cerrada, a entrar; en un alta, con `clave` ya usada, a la pieza guardada, y con la dirección recién ocupada se intenta con la
siguiente, hasta cinco veces. Guardar sin cambios no escribe ni audita.

**Agregar una moto** crea la marca si falta y el modelo en otra transacción, antes de guardar la pieza (CA9). La dirección de una
marca o de un modelo nuevo es su nombre solo con letras y números: `FT150`, `FT 150` y `ft-150` dan `ft150`. Dos nombres que dan lo
mismo son la misma moto, y así se comparan también con los que ya existen, aunque su dirección lleve guiones (`ybr-125`). "No existe todavía" es parte de la condición de la
transacción: de dos altas a la vez, la segunda recibe el mismo error en su campo que una repetida, nunca un 503.

**Límites de D1** en el plan gratuito (100 valores por consulta, 50 consultas por petición): las motos de la pieza van en una sola
sentencia, como una lista JSON, así que 60 cuestan lo mismo que una.

| Acción de auditoría | Antes → después |
|---|---|
| `product.created` | — → todos los datos |
| `product.updated` | solo los campos que cambiaron, sin precio ni costo |
| `product.price_changed` | precio y costo que cambiaron, en centavos |
| `product.hidden`, `product.shown` | estado |
| `moto.created` | — → marca, modelo y años |

Una edición que cambia nombre y precio deja dos eventos en la misma transacción.

## Estrategia de pruebas
- **Worker (`test/`, D1 real en memoria):** importes, direcciones, permisos, lista, formulario, escrituras, choques entre dos
  personas y efecto en la tienda, con reloj fijo.
- **Node (`test-node/`):** axe, teclado y páginas con JavaScript apagado, en un proyecto propio de Vitest para poder correrlo por
  separado.
- **Controles de seguridad:** se comprueban rompiéndolos.
- **Diseño:** `evaluate.mjs` con `design/criterios-<página>.json` sobre las 17 pantallas servidas por la app, por partes y con
  pocos navegadores a la vez.

## Modelo de amenazas
| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Elevación: un empleado o cliente cambia una pieza o un precio enviando la petición a mano | A01:2025 | rutas | Permiso por ruta antes del manejador, comprobado otra vez al escribir | `test/access-matrix.test.ts`, `test/products-abuse.test.ts` |
| TM2 | Divulgación: un empleado ve piezas ocultas por filtro o por dirección | A01:2025 | lista y pieza | 403 y `access.denied` | `test/products-abuse.test.ts` |
| TM3 | Divulgación: costo o existencia exacta en la tienda | A01:2025 | consultas | Las consultas y esquemas de la tienda siguen aparte y sin esas columnas | `test/products-store.test.ts` |
| TM4 | Manipulación: marcado guardado que se ejecuta en el panel, la tienda o sus datos estructurados | A05:2025 | páginas | JSX escapa; los datos estructurados escapan `<`; política de contenido | `test/products-abuse.test.ts` |
| TM5 | Manipulación: inyección o comodines en la búsqueda, los filtros o las motos | A05:2025 | consultas | zod, valores enlazados y comodines escapados | `test/products-abuse.test.ts` |
| TM6 | Manipulación: enviar campos que no se ofrecen (existencia, dirección, estado, de prueba) | A06:2025 | formulario | zod toma solo los conocidos; las sentencias nombran sus columnas | `test/products-abuse.test.ts` |
| TM7 | Manipulación: otro sitio envía el formulario por el admin | A01:2025 | `POST` | Comprobación de origen (004) | `test/products-abuse.test.ts` |
| TM8 | Manipulación: dos personas guardan a la vez, o el alta se envía dos veces | A06:2025 | escrituras | `version` y `clave` comprobadas dentro de la transacción | `test/products-write.test.ts` |
| TM9 | Repudio: un precio cambia sin que quede quién | A09:2025 | auditoría | Mismo `batch`, solo anexar | `test/products-audit.test.ts` |
| TM10 | Manipulación: un importe mal leído (coma por punto, decimales de más) | A06:2025 | `parseMxn` | Formato cerrado; lo dudoso se rechaza | `test/money.test.ts` |
| TM11 | Denegación: formularios enormes o listas de motos sin fin | A06:2025 | `readForm` | 32 KB, 60 motos y límites por campo | `test/products-abuse.test.ts` |
| TM12 | Divulgación: nombres, costos o búsquedas en los registros | A09:2025 | logs | Solo la ruta registrada y el motivo | `test/products-abuse.test.ts` |
| TM13 | Denegación: una moto nueva con años absurdos llena de opciones el buscador de la tienda, y no se puede borrar | A06:2025 | `motos.ts` | Años de 1950 al próximo y largo limitado, antes de crear nada | `test/products-motos.test.ts` |
| TM14 | Manipulación: aviso alterado en la cookie | A05:2025 | `notice.ts` | Esquema con importes enteros; lo que no cumple se ignora; JSX escapa | `test/products-price.test.ts` |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: lista | `products.ts`, `lista.tsx`, menú | `test/products-list.test.ts` |
| CA2: búsqueda y filtros | `products.ts`, `repository.ts` | `test/products-list.test.ts` |
| CA3: ver una pieza | `pieza.tsx` | `test/products-list.test.ts` |
| CA4: agregar | `product-form.tsx`, `products.ts`, `slug.ts` | `test/products-write.test.ts`, `test/products-store.test.ts`, `test/slug.test.ts` |
| CA5: editar sin cambiar la dirección | `products.ts` | `test/products-write.test.ts`, `test/products-store.test.ts` |
| CA6: cambiar el precio, desde la lista o desde la pieza | `routes/products.tsx`, `product-form.tsx`, `notice.ts`, `lista.tsx` | `test/products-price.test.ts`, `test/products-write.test.ts` |
| CA7: datos inválidos y nº repetido | `schemas/products.ts`, `money.ts`, `campos.tsx` | `test/products-form.test.ts`, `test/money.test.ts` |
| CA8: a qué motos le queda | `motos.tsx`, `products.ts` | `test/products-motos.test.ts` |
| CA9: agregar una moto | `motos.ts` | `test/products-motos.test.ts` |
| CA10: ocultar y volver a mostrar | `products.ts`, `pieza.tsx` | `test/products-store.test.ts`, `test/products-write.test.ts` |
| CA11: dos personas a la vez y alta repetida | `products.ts` | `test/products-write.test.ts` |
| CA12 (abuso): sin permiso | permisos, rutas | `test/access-matrix.test.ts`, `test/products-abuse.test.ts` |
| CA13 (abuso): texto literal y campos de más | esquemas, páginas | `test/products-abuse.test.ts` |
| CA14: auditoría | `events.ts`, `products.ts` | `test/products-audit.test.ts` (también si la auditoría falla) |
| TM1, TM2, TM4, TM5, TM6, TM7, TM11, TM12 | rutas, esquemas y páginas | `test/products-abuse.test.ts` |
| TM3 | consultas de la tienda | `test/products-store.test.ts` |
| TM8 | escrituras | `test/products-write.test.ts` |
| TM9 | auditoría | `test/products-audit.test.ts` |
| TM10 | `parseMxn` | `test/money.test.ts` |
| TM13 | `motos.ts` | `test/products-motos.test.ts` |
| TM14 | `notice.ts` | `test/products-price.test.ts` |
| RNF: accesibilidad WCAG 2.2 AA | páginas nuevas | axe y teclado (Enter guarda) en `test-node/product-pages.test.ts` · verificación manual: teclado a 390 y 1440 px |
| RNF: menos de 500 ms con 2,000 piezas | `0006`, `products.ts` | `test/products-performance.test.ts` (reloj y plan de consulta) |
| RNF: sin JavaScript | formularios | `test-node/product-pages.test.ts` |
| RNF: no indexable; mapa del sitio al día | páginas, `sitemap.xml` | `test/products-store.test.ts` |
| RNF: costo cero | sin servicios | verificación manual: `/review` |
| Diseño: K1 a K8 y puertas | páginas y estilos | `evaluate.mjs` con `design/criterios-*.json` · verificación manual: comparar con `c4-*.html` a 390 y 1440 px, y los otros paneles con el menú nuevo |

## Observabilidad
- **Logs nuevos:** ningún evento nuevo. `access.denied` (warn; ruta registrada y `reason: role`) cubre también las ocultas pedidas por
  un empleado. Los fallos de la base siguen en `auth.unavailable`.
- **Eventos de auditoría:** los de "Escrituras" → `catalog/products.ts` y `catalog/motos.ts` → `test/products-audit.test.ts`.
- **Métricas y alertas:** ninguna nueva.
- **Cómo se verifica tras el deploy:** sin despliegue configurado; en staging, cambiar un precio y ver su evento con el mismo
  `request_id`.

## Descubribilidad
| Ruta | Indexable | Título | Descripción | Canónica | Sitemap | Datos estructurados | Test |
|---|---|---|---|---|---|---|---|
| `/productos` y las que cuelgan de ella | no (panel) | "Productos", el nombre de la pieza, "Agregar pieza" o "Editar pieza" | propia | — | no | — | `test/products-store.test.ts` |
| `/producto/<pieza>` de una pieza creada en el panel | sí | reglas de la 003 | reglas de la 003 | reglas de la 003 | sí, mientras esté activa | `Product`, como hoy | `test/products-store.test.ts` |

- Renderizado: HTML del servidor, sin cambio. `robots.txt` no cambia: `noindex` basta y no anuncia el panel.
- Imagen para compartir: la general del catálogo, hasta que la pieza tenga foto.
- Brechas `SE` que atiende: ninguna.

## Rollout
Sin despliegue configurado (`deploy.strategy: none`). Para cuando exista:
- **Feature flag:** no aplica: sección nueva, solo para el personal, que no cambia ningún flujo de la tienda.
- **Orden de despliegue:** migración `0006` → Worker.
- **Compatibilidad:** la versión anterior funciona con `0006`: no lee `version`, que tiene valor por defecto.
- **Rollback:** volver a la versión anterior del Worker; la migración se queda. Lo capturado se conserva y la tienda lo sigue
  mostrando. Un precio equivocado se corrige desde el panel o con el valor anterior de la auditoría.
- **Métricas a vigilar:** 5xx, `auth.unavailable` y `access.denied`.

## Decisiones (→ ADR si son arquitectónicas)
- **Páginas del servidor y no React:** el ADR 0008 reservaba React para inventario, pero deja que cada spec elija; estas pantallas
  son una lista y un formulario, y la spec pide que funcionen sin JavaScript. Sin ADR nuevo.
- **`/productos` para los dos roles**, en lugar de una copia en `/admin` y otra en `/empleado`.
- **Columna `version` y no la fecha de edición:** dos cambios en el mismo milisegundo tendrían la misma fecha.
- **403 y no 404 para la pieza oculta que abre un empleado:** ya sabe que existió, y así entiende por qué no la ve.
- **Agregar una moto se audita** aunque CA14 no la pida: su escritura usa la misma condición.
- **Aviso guardado en una cookie de un solo uso** con la pieza y sus dos precios: no se puede fabricar con un enlace.
- **Tamaño:** 14 criterios y más de 25 archivos. Se mantiene junta, como en la spec; `/tasks` la divide en consulta, precio y
  estado, y captura con motos.
- **RS2:** RS2.a y RS2.b quedan cubiertas para "Productos"; RS2.c sigue pendiente (objetivo 3).

## Impacto en arquitectura
- `docs/architecture.md`: módulos de Catálogo, Páginas y Rutas, Migraciones y el diagrama de los paneles.
- `docs/security.md`: clasificación (costo y existencia), matriz de permisos, superficie de ataque y RS2.
- `docs/seo.md`: rutas del panel, sin indexar.
- `docs/observability.md`: eventos de auditoría de productos, en uso.
- `docs/roadmap.md`: objetivo 2, primera parte.

## Riesgos y mitigaciones
- **Un precio equivocado llega a la tienda al instante:** se muestran el anterior y el nuevo, y se avisa si queda bajo el costo.
- **El menú nuevo en celular cambia todos los paneles:** las páginas de la 004 y la 006 se vuelven a medir.
- **La rama parte de la 005**, que sigue en el PR #19: se integra después de ella.
- **Una marca nueva sin piezas activas** tiene página en la tienda y en el mapa del sitio, como ya pasa hoy; se anota en el roadmap.
- **Una pieza de prueba editada** conserva su imagen para compartir con el precio de antes: límite conocido, nunca pasa en
  producción, y se anota en el roadmap.
- **Las pruebas de navegador comparten la base local:** las nuevas crean su propia pieza y su propia cuenta y no editan las de
  prueba; y las que ya existen se revisan para que no dependan de precios que se pudieron cambiar a mano.
