---
updated: 2026-12-30
---

# Roadmap

**Etapa actual:** mvp. Propuesta web para el cliente (la offline vive en `refaccionaria-escritorio`).

## Objetivos
| # | Objetivo | Criterio de éxito | Spec | Estado |
|---|---|---|---|---|
| 1 | Proyecto base | `pnpm install`, `dev`, `test`, `lint`, `typecheck` y `build` funcionan; Worker con D1 local; dependencias verificadas en un ADR; gitleaks, semgrep y SCA instalados; CI de GitHub en verde; auditoría de la plantilla hecha | [001](specs/001-proyecto-base/spec.md) | cumplido (v0.1.0) |
| 2 | Landing, catálogo y panel | Landing y catálogo con buscador por moto y nº de parte, indexables; login con correo o Google y recuperación por correo; paneles admin, empleado y cliente con inventario, precios, gastos, ganancias y nómina semanal. Riesgos: RS2.a, RS2.b, RS2.c; RS4.a, RS4.b, RS4.c; OB1.a, OB1.b; SE1.a, SE1.b, SE2.a, SE3.a, SE3.b | [002](specs/002-portada-tienda/spec.md), [003](specs/003-catalogo-productos/spec.md), [004](specs/004-acceso-roles/spec.md), [005](specs/005-google-recuperar-contrasena/spec.md), [006](specs/006-rediseno-visual/spec.md), [007](specs/007-productos-precios/spec.md) | pendiente |
| 3 | Carrito, promociones, envíos y pagos | Carrito ("nota"), cupones y promociones; envío por CP (centro gratis); pago con Checkout Pro en sandbox y "efectivo en tienda" con ticket; pedido pagado solo por webhook verificado. Riesgos: RS1.a, RS1.b, RS1.c; RD1.a, RD1.b | — | pendiente |
| 4 | Chatbot de la tienda | Asistente que busca productos, consulta precio, existencias, promociones y carrito, y solicita asesor humano, sin inventar datos. Riesgos: RS3.a, RS3.b, RS3.c; RD2.a, RD2.b (RD2.c: fuera, antes de publicar; ver Pendientes) | — | pendiente |

## Próxima etapa
Pasar a **producción** cuando el cliente elija esta propuesta y tenga: todos los objetivos
liberados, staging probado con pago sandbox, aviso de privacidad publicado, retención de
registros acordada y dominio definido.

## Pendientes y deuda
- Proveedor de correo con plan gratuito: resuelto, Resend ([ADR 0012](adr/0012-correo-transaccional.md)); falta el dominio para enviar de verdad.
- Retención de registros contables y de auditoría (con el cliente).
- Dominio y URL canónica.
- Diseño visual: resuelto en la [spec 006](specs/006-rediseno-visual/spec.md) (v0.5.0).
- **004/T047** → sin comprobar: que Chrome rellene la contraseña guardada (sí se comprobó que ofrece guardarla); aceptado por el usuario el 2026-12-23.
- **005** → crear la credencial de Google y probar con una cuenta real; pasos en [deployment.md](deployment.md). No frena el desarrollo, sí la publicación.
- **007** → la segunda parte del inventario: registrar existencias por movimientos (spec 008). Las fotos de las piezas van aparte.
- **007** → la página de una marca de moto agregada desde el panel existe aunque todavía no tenga piezas; decidir si se muestra.
- **007** → una pieza de prueba editada conserva su imagen para compartir con el precio anterior; no pasa en producción, donde no hay piezas de prueba.
- Un segundo admin: resuelto en la [spec 005](specs/005-google-recuperar-contrasena/spec.md); un admin que pierde su contraseña la recupera por correo.
- **RD2.c** → medir el hash de contraseñas en Cloudflare antes de publicar ([deployment.md](deployment.md)).
- Alguien puede bloquear 15 minutos la entrada de otra persona fallando a propósito con su correo; aceptado por el usuario el 2026-12-23 (spec 004).
- Facturación electrónica (CFDI): no se pidió; confirmar con el cliente.
- Observaciones del evaluador de diseño (`docs/design/acta-sistema.md`): resueltas en el diseño de la portada (spec 002).
- **001/R25** → resuelto: fuentes autoalojadas (spec 003) y metadatos e íconos de la raíz (spec 002).
- Sustituir por fotos propias las 8 fotos de tipos de pieza y las 2 siluetas de muestra (spec 006); primero la pinza de freno y la botella de aceite, que dejan ver una marca. Lista y licencias en [LICENCIAS.md](specs/006-rediseno-visual/design/img/LICENCIAS.md).
- Confirmar con el cliente el uso de los logotipos de "Marcas de moto" antes de publicar; el de Vento no tiene licencia publicada (spec 006).
- Datos reales del negocio en `src/shared/config/negocio.ts` y `datosDePrueba: false` antes de publicar (spec 002; lista "Antes de publicar" de [deployment.md](deployment.md)).
- **003/T057** → resuelto en la spec 006: un modelo largo cabe en "Tu moto" de 320 a 1440 px; `test-node/diseno-navegador.ts` (lo corre `lighthouse.test.ts`).

### Deuda aceptada en la review de 001 (v0.1.0)
- **001/R5** → el SQL armado en una variable intermedia lo detecta semgrep (`pnpm security`, job `security`), no `pnpm lint`.
- **001/R8** → resuelto en la spec 002: axe corre en todas las páginas públicas ([ADR 0007](adr/0007-axe-accesibilidad.md)).
- **001/R11** → probar el `request_id` en una petición con varias líneas de log y con id inválido.
- **001/R13** → comprobación de tokens de diseño en las dos direcciones.
- **001/R14** → detectar la clave ficticia con `.gitleaks.toml`, no con la configuración por defecto.
- **001/R16** → resuelto en la spec 002: `construccionPage` se retiró con la página provisional.
- **001/R17** → usar `c.req.path` en lugar de parsear la URL.
- **001/R18** → solo GET y HEAD hacia `ASSETS`; 405 para el resto.
- **001/R19** → huella de migraciones publicadas y caso N-1 real cuando haya dos.
- **001/R20** → `check-deps` contrasta los overrides con el ADR 0004.
- **001/R21** → `vars` seguros por defecto al configurar el despliegue.
- **001/R24** → `packageManager` con hash de integridad.
- **001/R26** → `impl_base` con hash completo, aserciones extra del workflow y ayudas de prueba compartidas.
- **001/R31** → mensaje propio y `taskkill /T` cuando `pnpm audit` excede el límite de `pnpm security`.
- **001/R32** → comprobar dónde busca `wrangler deploy` la redirección `src/client/.wrangler/deploy/config.json` al configurar el despliegue.
- **001/R33** → probar `predev` también en local, con un estado temporal compartido.
- **001/R34** → enmascarar las listas de textos bajo `cliente`/`customer` en los logs.

### Deuda aceptada en las reviews de 003 (v0.2.0)
- **003/R14** → la 404 y la 503 sin canónica ni Open Graph.
- **003/R15** → `og:url` igual a la canónica en `/buscar` y la 404.
- **003/R16** → ayudas compartidas en `test-node` y directorio temporal en `beforeAll`.
- **003/R17** → título "· Página N" en las páginas > 1, o quitarlo del plan.
- **003/R18** → sin objeto desde la spec 006: los tipos son tarjetas en la portada y una lista en el catálogo; `test-node/diseno-navegador.ts` (lo corre `lighthouse.test.ts`).
- **003/R19** → anunciar el cambio de opciones del filtro y deshabilitar Año sin modelo.
- **003/R20** → origen y `alt` de la imagen según sea dibujo o foto propia (con el panel).
- **003/R22** → manejador común de categoría y marca, y log `catalog.unavailable` compartido.
- **003/R23** → casts acotados y `failingD1()` compartido.
- **003/R24** → la prueba de comillas del seed compara el nombre guardado.
- **003/R25** → casos unitarios de `isIndexable` para los patrones del catálogo.
- **003/R26** → ancho y alto intrínsecos de las imágenes desde constantes compartidas.
- **003/R27** → registrar en `security.md` la excepción de P10 del seed.
- **003/R28** → registrar en el ADR 0006 las dependencias transitivas y su verificación.
- **003/R29** → `/buscar` con `q` vacío y otros parámetros inválidos lleva al catálogo.
- **003/R31** → pruebas de `pnpm dev` que detectan otro servidor abierto y no ensucian la D1 local.
- **003/R32** → resuelto en la ficha [2026-12-22-fix-limpieza-lighthouse](changes/2026-12-22-fix-limpieza-lighthouse.md).
- **003/R33** → resuelto en la spec 002 (T050).
- **003/R34** → sin JavaScript, un año fuera del rango del modelo vuelve al paso del modelo.
- **003/R21** → resuelto en T055: `--pulsar` es 0 px con movimiento reducido.

### Deuda aceptada en la review de 002 (v0.3.0)
- **002/R8** → fijar en una prueba que una devolución resta por su fecha en "Lo que más se pide".
- **002/R9** → prueba del aviso de moto a medias sin resultados.
- **002/R10** → ciudad, estado y CP en su campo del JSON-LD.
- **002/R11** → la prueba de recursos pide también `/og/portada.png`.
- **002/R12** → resuelto en la spec 006: peso, JavaScript y saltos de la portada medidos a 390 y 1440 px en `test-node/diseno-navegador.ts` (lo corre `lighthouse.test.ts`).
- **002/R14** → sin objeto desde la spec 006: la portada ya no tiene escenas ni movimiento al desplazarse; `test/home-page.test.ts`.
- **002/R15** → sin objeto desde la spec 006: la búsqueda vacía lleva al catálogo completo, sin error; `test/catalog-search.test.ts` y `test-node/lighthouse.test.ts`.
- **002/R16** → sin objeto desde la spec 006: "Lo que más se pide" son tarjetas; `test-node/diseno-navegador.ts` (lo corre `lighthouse.test.ts`).
- **002/R19** → resuelto en la spec 006: la imagen y su texto alterno dicen lo mismo que el título de la portada; `test-node/og-images.test.ts` y `test/home-seo.test.ts`.
- **002/R20** → probar título, descripción y canónica completos en `/?…` y `/buscar` con moto.
- **002/R21** → límite de visitas o caché antes de publicar, y límite de tiempo en `/buscar`.
- **002/R22** → no lanzar más lecturas en `/` tras el límite de 2 s.
- **002/R23** → resuelto en la spec 006: `raw()` queda limitado a dos archivos; `test-node/html-crudo.test.ts`.
- **002/R24** → una sola función para resolver la moto en `/catalogo` y `/buscar`.
- **002/R25** → sin objeto desde la spec 006: se quitó el dibujo del local; `test-node/paleta.test.ts` comprueba que no vuelva.

### Deuda aceptada en la review de 004 (v0.4.0)
- **004/R16** → quitar de las páginas privadas las etiquetas para compartir.
- **004/R17** → asociar la consecuencia a la pregunta de confirmación y usar `h3` en las personas del inicio de admin; el foco en los avisos de resultado, resuelto en la spec 006.
- **004/R18** → incluir en axe los avisos moderados y comprobar qué página ve un empleado en `/admin`.
- **004/R19** → resuelto en la spec 006: el círculo se calcula con `--opcion-marca`; `public/styles/acceso.css` pasa stylelint, que prohíbe valores sueltos.
- **004/R20** → una sola definición de las 72 horas, los roles y la conversión a hexadecimal.

### Deuda aceptada en la review de 005
- **005/R10** → "Crear cuenta" no conserva la página que pedía entrar; hoy termina en "Mi cuenta".
- **005/R17** → comprobar con gestores de contraseñas que asocian el correo, que va en un campo oculto.
- **005/R20** → en Outlook de escritorio los correos ocupan todo el ancho y el botón pierde su relleno.

### Deuda aceptada en la review de 006 (v0.5.0)
- **006/R27** → en celular el foco va de la marca al buscador y vuelve arriba (así está en `design.md`).
- **006/R28** → VoiceOver en Safari no anuncia como lista las listas sin viñetas.
- **006/R29** → el menú del celular no dice horario ni teléfono, solo "Dónde estamos".
- **006/R30** → textos de años, "le queda a" y "N piezas" repetidos en varios archivos.
- **006/R31** → una pieza sin marca se declara con el nombre del negocio para los buscadores.
- **006/R32** → carga diferida también en la primera fila de tarjetas.
- **006/R33** → los inicios de admin y empleado comparten título.
