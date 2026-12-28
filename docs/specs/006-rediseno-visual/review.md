---
spec: 006-rediseno-visual
verdict: changes_requested
round: 1
date: 2026-12-28
base: 3bef505
head: 6d9a22b
human_signoff: pending
---

# Review · 006 Rediseño visual

## Resumen
Hay un bloqueante de accesibilidad: en celular, el menú abierto tapa el buscador a quien navega con teclado. Ningún
problema de seguridad y ningún comportamiento perdido de las specs 002, 003 y 004. Cinco revisores independientes; los
hallazgos se verificaron en el código y R1, R2 y R22, en el navegador.
Conteo: bloqueante 1 · importante 3 · menor 29

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` | ✅ Worker 906, Node 511 (4 omitidas, como antes), navegador 136 |
| `pnpm lint` · `pnpm typecheck` · `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs` en las 19 pantallas de la build | ✅ |

## Criterios de aceptación
| CA | Estado | Nota |
|---|---|---|
| CA2, CA3, CA4, CA5, CA6, CA9, CA10, CA12 | ✅ | con prueba que falla al romperlos |
| CA1 | ⚠ | R1, R29 |
| CA7 | ⚠ | cumple; faltan pruebas: R4 |
| CA8 | ⚠ | R8, R15, R20, R21 |
| CA11 | ⚠ | R23 |
| CA13 | ⚠ | cumple; la prueba cubre menos: R6, R24 |

## Conformidad con el plan
- Cambios fuera del plan: `test/auth-signup.test.ts` (texto del error tras el ícono) y `test-node/pixeles.ts` (ayuda de
  las pruebas de imágenes); ambos justificados.
- Partes del plan sin implementar: ninguna.

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P20 Accesibilidad | ❌ | R1 |
| P21 Sistema de diseño | ⚠ | R3, R18 |
| Los demás aplicables | ✅ | sin dependencias nuevas; permisos, sesiones y consultas sin cambios |

## Seguridad
| Herramienta | Resultado |
|---|---|
| SCA (`pnpm audit`) | ✅ sin vulnerabilidades conocidas |
| Secretos, SAST y osv-scanner (`pnpm security`) | pendientes: corren en el CI al subir la rama |

| Tema OWASP 2025 | Resultado | Evidencia |
|---|---|---|
| A01 Control de acceso | ✅ | `access.ts`, `permissions.ts` y rutas privadas sin cambios; menú por rol en el servidor |
| A02 Configuración | ✅ | CSP y cabeceras sin cambios |
| A03 y A08 Suministro e integridad | ✅ | sin cambios de dependencias; logotipos solo con trazos y fotos sin metadatos |
| A05 Inyección | ✅ | JSX escapa; `raw()` solo con texto fijo o JSON-LD escapado (R7) |
| A06 Diseño | ✅ | TM1 a TM7 con control y prueba (R5, R6) |
| A04, A07, A09, A10 | ✅ | sin cambios |

## Observabilidad
- Eventos de auditoría de la spec: no añade ninguno; los de la 004 siguen con sus pruebas.
- Datos sensibles en logs del código tocado: ninguno.
- `request_id` en los logs nuevos: no hay logs nuevos.

## SEO
| Tema | Resultado | Evidencia |
|---|---|---|
| 1 a 8 y 12 | ✅ | respuestas de la build y `test/*-seo.test.ts` |
| 10. Rendimiento | ✅ | Lighthouse en la suite de navegador |
| 9 y 11 | ➖ | un solo idioma; sin staging |
- Sección "Descubribilidad" del plan aplicada: sí.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R1 | bloqueante | `public/styles/base.css:249`, `encabezado.tsx:86` | En celular, el menú abierto tapa el buscador aunque tenga el foco: medido a 390 px, 0 de 5 puntos visibles del campo y de "Buscar" (WCAG 2.4.11) | Que el foco nunca quede bajo el menú; prueba con teclado que recorre la barra con el menú abierto |
| R2 | importante | `public/styles/portada.css:46` | Con colores forzados oscuros la caja de cada marca es negra: Vento no se ve e Italika casi (visto en captura) | Conservar la caja blanca; prueba con colores forzados |
| R3 | importante | `test-node/design-assets.test.ts:159`, `iconos.tsx:4` | La prueba de colores no ve los trazos de los íconos: un color literal en `TRAZOS` pasaría | Revisar `TRAZOS`, comprobado rompiéndolo |
| R4 | importante | `test/account-pages.test.ts:264`, `sin-permiso.tsx:16` | Sin prueba de aspecto: "No pudimos hacer esto", "Primero pon tu propia contraseña" y "No pudimos abrir las cuentas" (CA7) | Añadirlas al recorrido de pantallas |
| R5 | menor | `catalogo.tsx:51` | Un año fuera del rango del modelo viaja en el buscador del catálogo; en `/buscar` no (TM2) | Pasar la moto solo si el año entra en el rango |
| R6 | menor | `test-node/account-pages.test.ts` | La prueba de 250 letras no cubre la contraseña temporal ni los inicios (TM7) | Añadirlos |
| R7 | menor | `.semgrep/rules.yml`, `iconos.tsx:28` | Nada impide un `raw()` nuevo fuera de los usos revisados (TM1; 002/R23) | Prueba o regla con los archivos permitidos |
| R8 | menor | `public/styles/acceso.css:41` | Con colores forzados, todos los enlaces del menú muestran filete y no se distingue la sección actual (CA8) | Distinguirla también ahí |
| R9 | menor | `public/js/acceso.js:66` | Tras cambiar un rol o una contraseña, el aviso de éxito no recibe el foco ni se anuncia (004/R17) | Llevar el foco al aviso |
| R10 | menor | `personal-acciones.tsx:98` | "Cerrar" en la pregunta no devuelve el foco a la persona; sin JavaScript la pregunta abre arriba de la página | Volver a la persona y enlazar a la pregunta |
| R11 | menor | `panel/alta.tsx:26` | El error de "Rol" no marca las opciones | `aria-invalid` y descripción en las opciones |
| R12 | menor | `tarjeta.tsx:49`, `base.css:318` | El nombre de la tarjeta repite el del dibujo, y al enfocarla no cambia como al señalarla | Dibujo repetido sin texto y misma respuesta al foco |
| R13 | menor | `parts/tipos.tsx:6` | Dos menús con el mismo nombre en el catálogo | Nombrar distinto el lateral |
| R14 | menor | `filtro-moto.tsx:37` | Modelo y año sin elegir dicen solo "—" | Decir qué elegir primero |
| R15 | menor | `inicio-empleado.tsx:13` | Un admin en `/empleado` no ve en qué sección está (CA8) | Marcar una sección |
| R16 | menor | `panel/temporal.tsx:29`, `personal-acciones.tsx:108` | "Se muestra una sola vez" y "Desactivar cuenta" sin ícono, contra `system.md` | Añadir el ícono |
| R17 | menor | `buscar.tsx:36` | Amarillo en resultados sin moto elegida, contra `system.md` | Gris |
| R18 | menor | `acceso.css:16`, `base.css:409` | `right: 12%` e `inset: -1px` no son tokens ni están entre las excepciones (P21) | Token o excepción escrita |
| R19 | menor | `base.css:278` | La "R" también se oculta en el panel por debajo de 380 px; `system.md` lo limita a la tienda | Excluir el panel |
| R20 | menor | `test/account-pages.test.ts:374` | El recorrido del panel deduce de la página quién debe estar dentro y no niega las piezas de la tienda (CA8) | Escribir el valor esperado y negar buscador, tipos y pie |
| R21 | menor | `personal-acciones.tsx:37` | "Hacer empleado" quita acceso y se ve como una acción normal (CA8) | Estilo de peligro |
| R22 | menor | `base.css:174` | El teléfono de la barra mide 20 px de alto desde 1200 px (RNF de 44 px) | Alto mínimo y prueba a 1440 px |
| R23 | menor | `acceso/registro.tsx:23` | "Para comprar y tener tus datos…" promete una compra que aún no existe (CA11) | "Para tener tus datos en un solo lugar." |
| R24 | menor | `test-node/diseno-navegador.ts:134` | La prueba del texto largo en el buscador no mira controles tapados ni con moto elegida (CA13) | Añadir ambos |
| R25 | menor | `test/helpers/catalog-fixture.ts:281` y otros 3 | Comentarios y nombres de prueba del diseño anterior | Actualizarlos |
| R26 | menor | `docs/seo.md:59`, `:63` | La tabla no dice que la 404 y los paneles sí llevan descripción y Open Graph | Corregir |
| R27 | menor | `base.css:220` | En celular el foco va de la marca al buscador y vuelve arriba | Aceptado en `design.md`; sin cambio |
| R28 | menor | `base.css:29` | VoiceOver en Safari no anuncia como lista las listas sin viñetas | `role="list"` |
| R29 | menor | `encabezado.tsx:91` | El menú del celular no dice horario ni teléfono, solo "Dónde estamos" (CA1; así está en c3) | Precisar CA1 |
| R30 | menor | `scripts/og-images.ts:53` | Textos de años, "le queda a" y "N piezas" repetidos en varios archivos | Compartirlos |
| R31 | menor | `src/server/pages/ficha.tsx:22` | Una pieza sin marca se declara con el nombre del negocio para los buscadores (previo, 003) | Omitir la marca |
| R32 | menor | `tarjeta.tsx:49` | Carga diferida también en la primera fila (dibujos ligeros) | Quitarla en las primeras |
| R33 | menor | `panel/inicio-admin.tsx:23` | Los inicios de admin y empleado comparten título (previo, 004) | Distinguirlos |

## Preparación para release
- Rollback factible: sí, basta revertir el Worker; no hay migraciones ni datos.
- Docs actualizadas (architecture, deployment): sí; `docs/seo.md` con R26.

## Tareas añadidas
El usuario decidió el 2026-12-28 corregir R1 a R26:
- T076, T077 ← R1
- T076, T078 ← R2
- T088 ← R3
- T079 ← R4
- T084, T085 ← R5
- T080 ← R6
- T088 ← R7
- T076, T078 ← R8
- T080, T081 ← R9
- T080, T081 ← R10
- T079, T082 ← R11
- T077, T084, T086 ← R12
- T084, T086 ← R13
- T084, T086, T087 ← R14
- T079, T082 ← R15
- T079, T081, T082 ← R16
- T084, T087 ← R17
- T089 ← R18
- T076, T077 ← R19
- T079 ← R20
- T079, T081 ← R21
- T076, T077 ← R22
- T079, T083 ← R23
- T076 ← R24
- T084, T088 ← R25
- T089 ← R26

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-28:
- **R27** → roadmap: en celular el foco va de la marca al buscador y vuelve arriba (así está en `design.md`)
- **R28** → roadmap: VoiceOver en Safari no anuncia como lista las listas sin viñetas
- **R29** → roadmap: el menú del celular no dice horario ni teléfono, solo "Dónde estamos"
- **R30** → roadmap: textos de años, "le queda a" y "N piezas" repetidos en varios archivos
- **R31** → roadmap: una pieza sin marca se declara con el nombre del negocio para los buscadores
- **R32** → roadmap: carga diferida también en la primera fila de tarjetas
- **R33** → roadmap: los inicios de admin y empleado comparten título
