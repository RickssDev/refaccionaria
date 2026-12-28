---
id: 004
slug: acceso-roles
status: released
released: v0.4.0 (2026-12-24)
created: 2026-12-23
extends: [002, 003]
---

# 004 · Acceso y roles

## Problema
Hoy la tienda no sabe quién la usa: no hay cuentas, así que nadie puede tener pedidos propios ni
administrar el negocio desde la web. Los paneles de admin, empleado y cliente (objetivo 2 del
roadmap) y la compra (objetivo 3) necesitan saber quién entra y qué puede hacer. Sin un control
firme, un empleado podría ver ganancias o salarios, y un cliente, datos de otros. Atiende
**parcialmente** RS2 y RS4, y OB1 completo.

## Historias de usuario
- Como cliente, quiero crear mi cuenta con mi correo y una contraseña, para comprar y tener mis datos
  en un solo lugar.
- Como cliente, empleado o admin, quiero entrar y salir de mi cuenta, para que nadie más la use desde
  mi equipo.
- Como admin, quiero crear y desactivar las cuentas de mis empleados, para decidir quién entra a la
  administración.
- Como admin, quiero que cada rol vea solo lo que le toca, para proteger precios, ganancias y salarios.
- Como persona con cuenta, quiero cambiar mi contraseña, para protegerme si alguien la conoce.

## Criterios de aceptación
- [x] CA1 · Dado un visitante sin cuenta, cuando se registra con nombre, correo y una contraseña
  válida, entonces se crea una cuenta de cliente, queda dentro de inmediato y ve "Mi cuenta" con su
  nombre. Si un dato no es válido, ve junto al campo qué corregir y conserva lo escrito, salvo la
  contraseña. Si el correo ya tiene cuenta, no se crea otra ni cambia la existente, y se le invita a
  entrar.
- [x] CA2 · Dada una contraseña nueva (en el registro o al cambiarla), cuando tiene menos de 8
  caracteres, más de 128 o es de las más usadas y fáciles de adivinar, entonces se rechaza con el
  motivo. Se aceptan espacios y cualquier símbolo, sin exigir combinaciones, y se puede pegar y ver lo escrito.
- [x] CA3 · Dada una cuenta activa, cuando la persona entra con su correo (sin importar mayúsculas ni
  espacios a los lados) y su contraseña, entonces llega a la página de su rol: "Mi cuenta" el cliente,
  el panel de empleado o el de admin. Si venía de una página que pedía entrar y su rol puede verla,
  vuelve a esa página.
- [x] CA4 · Dada una sesión abierta, cuando la persona pulsa "Salir", entonces la sesión deja de
  servir de inmediato, también si alguien conservó una copia, y volver atrás en el navegador no muestra
  datos privados. La sesión también termina sola: tras 30 días sin uso para clientes, y tras 12 horas
  desde que entró para empleados y admin.
- [x] CA5 · Dado un admin en "Personal", cuando crea una cuenta con nombre, correo y rol (empleado o
  admin), entonces ve una sola vez una contraseña temporal para entregarla. Esa contraseña vence a las
  72 horas y, al entrar con ella, la persona no puede hacer nada más hasta poner la suya. El admin puede
  generar otra temporal si la olvidan. Si el correo ya tiene cuenta, se le avisa y nada cambia.
- [x] CA6 · Dado un admin en "Personal", cuando desactiva una cuenta, le cambia el rol entre empleado
  y admin o le genera otra contraseña temporal, entonces las sesiones abiertas de esa persona terminan
  de inmediato. Una cuenta desactivada no puede entrar y se puede reactivar. Nadie puede desactivarse ni
  quitarse el rol a sí mismo, y siempre queda al menos un admin activo.
- [x] CA7 · Dada una persona dentro de su cuenta, cuando cambia su contraseña con la actual correcta,
  entonces la nueva sirve desde ese momento, sus demás sesiones terminan y la que usa sigue abierta. Con
  la actual incorrecta no cambia nada.
- [x] CA8 · Dada la tabla de permisos de "Seguridad y privacidad", cuando se prueba cada página y cada
  operación privada con cada rol y sin sesión, entonces el resultado es el de la tabla. Sin sesión, las
  páginas llevan a entrar y las operaciones se rechazan por falta de identificación; con un rol sin
  permiso, se rechazan por permiso insuficiente. Una operación privada sin permiso declarado no se puede
  publicar: una comprobación automática falla.
- [x] CA9 · Dadas las páginas públicas, cuando un visitante las abre, entonces ve en el menú un enlace
  "Mi cuenta" que lleva a entrar o, con sesión, a la página de su rol. Las páginas de entrar, registro,
  cuenta y paneles no aparecen en buscadores ni en el mapa del sitio: llevan la indicación de no indexarse y
  `robots.txt` no las bloquea, para que los buscadores puedan leerla (reemplaza la parte de 003 CA9 que pedía
  bloquear las rutas privadas).
  → el lugar de "Mi cuenta", reemplazado por 006 CA12: va en la barra
- [x] CA10 · (abuso) Dado un atacante que prueba contraseñas, cuando falla 5 veces en 15 minutos con un
  mismo correo, o 20 veces desde una misma conexión, entonces los intentos se rechazan durante 15
  minutos, aun con la contraseña correcta, con un aviso de cuánto esperar. Registrar más de 5 cuentas
  por hora desde una conexión también se rechaza.
- [x] CA11 · (abuso) Dado alguien que intenta entrar, cuando el correo no existe, la contraseña es
  incorrecta, la temporal venció o la cuenta está desactivada, entonces ve siempre "Correo o contraseña
  incorrectos", con una duración de respuesta que no permite distinguir los casos. El bloqueo de CA10 se
  comporta igual con correos que no existen.
- [x] CA12 · (abuso) Dado un cliente o empleado que manipula lo que envía, cuando intenta registrarse
  con otro rol, cambiar su propio rol, actuar sobre la cuenta de otra persona, lanzar una operación
  desde otro sitio web, conservar una sesión puesta por otra persona antes de entrar o usar el regreso
  de CA3 para salir a un sitio ajeno, entonces no lo consigue y nada cambia.
- [x] CA13 · Dada un alta de personal, un cambio de rol, una desactivación, una reactivación o una
  contraseña temporal nueva, cuando ocurre, entonces queda en el registro de auditoría quién lo hizo,
  sobre qué cuenta, el valor anterior y el nuevo, el resultado y la fecha, sin contraseñas. Ese registro
  no se puede editar ni borrar, y si no se puede escribir, el cambio tampoco se hace.
- [x] CA14 · Dado un inicio de sesión exitoso o fallido, un bloqueo o un acceso denegado, cuando
  ocurre, entonces queda en los registros técnicos con el identificador de la petición, el resultado y,
  si se conoce, el identificador interno de la cuenta, nunca el correo, la contraseña ni la sesión.
- [x] CA15 · Dado un sitio recién instalado sin admin, cuando el dueño sigue el procedimiento
  documentado en su propio equipo, entonces se crea el primer admin con una contraseña temporal. No hay
  forma de crear un admin desde las páginas públicas ni cuentas con contraseña conocida fuera del
  entorno local.

## Fuera de alcance
- Entrar con Google, recuperar la contraseña por correo y confirmar el correo: spec 005, que elige el
  proveedor de correo. Hasta entonces, un cliente que olvida su contraseña no puede recuperarla solo;
  por eso la 004 no se publica sin la 005.
- Contenido de los paneles: inventario, precios, gastos, ganancias y nómina (specs siguientes). Aquí
  solo existen la página de inicio de cada rol y "Personal".
- Salarios y datos laborales de los empleados: spec de nómina.
- Pedidos y direcciones del cliente: objetivo 3.
- Convertir una cuenta de cliente en cuenta de personal, o al revés.
- Permisos a la medida por empleado: hay tres roles fijos.
- Borrar la cuenta y ejercer derechos ARCO desde la web, verificación en dos pasos y lista de
  dispositivos con sesión abierta.
- Consultar el registro de auditoría en pantalla: spec de panel de admin.
- Redactar el aviso de privacidad: requiere el texto legal del cliente antes de publicar.

## Seguridad y privacidad
- Datos sensibles involucrados: contraseñas y sesiones (restringidos); nombre y correo de clientes y de
  personal (confidenciales), según `docs/security.md`.
- Quién puede hacer qué:

| Acción | Sin sesión | Cliente | Empleado | Admin |
|---|---|---|---|---|
| Ver portada, catálogo y fichas | sí | sí | sí | sí |
| Registrarse como cliente y entrar | sí | — | — | — |
| Ver "Mi cuenta" del cliente | no | solo la suya | no | no |
| Cambiar la contraseña | no | solo la suya | solo la suya | solo la suya |
| Ver el inicio del panel de empleado | no | no | sí | sí |
| Ver el inicio del panel de admin | no | no | no | sí |
| Ver y administrar "Personal" | no | no | no | sí |

- Casos de abuso:
  - Como atacante, pruebo muchas contraseñas o creo cuentas en masa → se limita (CA10).
  - Como atacante, intento averiguar qué correos tienen cuenta al entrar → no hay diferencia (CA11).
  - Como cliente o empleado, manipulo datos para subir de rol o tocar cuentas ajenas → se rechaza (CA12).
  - Como empleado despedido, uso una sesión que dejé abierta → ya no sirve (CA6).
  - Como sitio malicioso, hago que alguien con sesión ejecute una operación sin saberlo → se rechaza (CA12).
- Límite conocido: como el cliente entra de inmediato, el registro sí deja ver si un correo ya tiene
  cuenta. Se frena con el límite de registros (CA10).
- Límite conocido: quien sepa el correo de otra persona puede bloquearle la entrada 15 minutos fallando 5
  veces, y repetirlo. No cierra las sesiones abiertas.

## Cobertura de riesgos
| Corrección | Alcance | Criterios / motivo y destino |
|---|---|---|
| RS2.a — Matriz de permisos por rol usada por la API y la SPA | dentro | CA8 |
| RS2.b — Tests 401/403 por ruta | dentro | CA8 |
| RS2.c — Comprobación de propiedad en pedidos y direcciones | fuera | aún no existen → objetivo 3; la cuenta propia queda cubierta aquí (CA12) |
| RS4.a — Límite por IP y por cuenta con bloqueo temporal | dentro | CA10 |
| RS4.b — Mensajes genéricos que no revelan si la cuenta existe | dentro | CA11 al entrar; la recuperación se cubre en la spec 005 |
| RS4.c — Tokens de recuperación de un solo uso | fuera | la recuperación por correo → spec 005 |
| OB1.a — Logins y accesos denegados como log técnico | dentro | CA14 |
| OB1.b — Confirmar si se añaden a la auditoría formal | dentro | CA13; decidido por el usuario el 2026-12-23 |
| RD2.a — Medir el procesador del chatbot y del webhook | fuera | aún no existen → objetivos 3 y 4 |
| RD2.b — Respuesta alterna del chatbot al agotar el límite | fuera | aún no existe → objetivo 4 |
| RD2.c — Medir en Cloudflare el procesador y la memoria al entrar y registrarse (nueva) | fuera | requiere un entorno en Cloudflare → antes de publicar; queda pendiente en `docs/deployment.md` |

## Auditoría
- Alta de personal → actor, cuenta, rol y resultado (CA13).
- Cambio de rol → actor, cuenta, rol anterior y nuevo, y resultado (CA13).
- Desactivación y reactivación → actor, cuenta, estado anterior y nuevo, y resultado (CA13).
- Contraseña temporal nueva → actor, cuenta y resultado, nunca la contraseña (CA13).
- Los inicios de sesión y accesos denegados van a los registros técnicos (CA14), no a la auditoría.

## Diseño
Entrar debe sentirse **rápido y claro**, como identificarse en el mostrador: en cinco segundos se
entiende si hay que entrar o crear cuenta. "Personal" debe dejar ver de un vistazo quién tiene acceso, y
las acciones delicadas deben decir qué va a pasar antes de hacerse. Sistema:
[docs/design/system.md](../../design/system.md).

- **Pantallas** (390 y 1440 px): entrar, crear cuenta, poner contraseña nueva, "Mi cuenta", inicio del
  panel de empleado, inicio del panel de admin y "Personal" con alta, contraseña temporal y
  confirmaciones.
- **Estados:** error en un campo, datos incorrectos, bloqueo con espera, sesión terminada, sin permiso,
  "Personal" sin empleados y guardando.
- **Recursos de marca:** los del sistema; logotipo tipográfico y monograma provisionales.
- **Qué debe diseñarse:** esas pantallas y la estructura común de los paneles (menú, nombre, rol y
  "Salir"), que usarán las specs siguientes sin mostrar secciones que aún no existen.

Diseño aceptado: [design.md](design.md) (candidato c5, 85/100).

## Criterios de diseño
Modo: operar · umbral 80 · mínimo por punto 3 · presupuesto 5 candidatos.

| ID | Qué se mide | Objetivo | Sale de |
|---|---|---|---|
| K1 | Entrar sin desplazarse | correo, contraseña y "Entrar" visibles enteros a 390 y 1440 px | CA3 |
| K2 | Camino al registro | "Crear cuenta" visible en la página de entrar sin desplazarse a 390 px | CA1 |
| K3 | Errores | mensaje junto al campo, anunciado, sin depender del color | CA1, CA2 |
| K4 | Datos incorrectos y bloqueo | "Correo o contraseña incorrectos" y el tiempo de espera presentes en su estado | CA10, CA11 |
| K5 | Quién está dentro | nombre, rol y "Salir" a la vista en los paneles a 1440 px y a un toque a 390 px | CA3, CA4 |
| K6 | "Personal" legible | nombre, correo, rol y estado de cada cuenta sin desplazamiento horizontal a 390 px | CA5, CA6 |
| K7 | Contraseña temporal | se entiende que se ve una sola vez y se puede copiar | CA5 |
| K8 | Acciones delicadas | desactivar y cambiar rol piden confirmar y dicen la consecuencia | CA6 |
| K9 | Enlace a la cuenta | "Mi cuenta" en el menú de las páginas públicas a 390 y 1440 px, sin quitar "Catálogo" | CA9 |

Puertas: las de `design-spec/references/criterios.md` §2, con contraste 4.5:1 y objetivos de toque de
44 px (P20). Rúbrica: pesos por defecto del modo.

## Requisitos no funcionales
- Accesibilidad WCAG 2.2 AA (P20): todo con teclado, foco visible, etiquetas en los campos y errores
  anunciados. Compatible con gestores de contraseñas.
- Entrar y registrarse responden en menos de 2 s en el 95 % de los casos.
- Descubribilidad: ninguna página nueva es indexable (CA9). Las públicas conservan su título,
  descripción y canónica, y siguen funcionando igual sin sesión.
- Costo cero (P17): sin servicios de pago.

## Preguntas abiertas
Ninguna.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-23 | brecha | ¿Cómo se divide "login y roles"? | 004: correo, sesión, roles y personal. 005: Google y recuperación por correo | usuario |
| 2026-12-23 | brecha | ¿Cómo obtiene su cuenta un empleado? | La crea el admin con una contraseña temporal | usuario |
| 2026-12-23 | brecha | ¿El cliente confirma su correo antes de entrar? | Entra de inmediato y lo confirma después (spec 005) | usuario |
| 2026-12-23 | brecha | ¿Los accesos van a la auditoría formal? (OB1.b) | Solo cuentas de personal y roles; inicios de sesión y accesos denegados, en registros técnicos | usuario |
| 2026-12-23 | implícita | Roles y dónde se comprueban | `admin`, `empleado` y `cliente`, siempre en el servidor | `docs/constitution.md` P9 |
| 2026-12-23 | implícita | Páginas privadas sin sesión | Llevan a entrar y no se indexan | `docs/seo.md` |
| 2026-12-23 | supuesto | Tamaño de la spec | 15 criterios: ya se separaron Google y la recuperación, y partir más dejaría roles sin forma de crear personal | /specify |
| 2026-12-23 | supuesto | Reglas de contraseña | De 8 a 128 caracteres, sin las más comunes y sin combinaciones obligatorias | /specify |
| 2026-12-23 | supuesto | Duración de la sesión | Clientes: 30 días sin uso. Personal: 12 horas, una jornada | /specify |
| 2026-12-23 | supuesto | Límites de intentos | 5 fallos por correo o 20 por conexión en 15 minutos → espera de 15 minutos; 5 registros por hora | /specify |
| 2026-12-23 | supuesto | Vigencia de la contraseña temporal | 72 horas | /specify |
| 2026-12-23 | supuesto | ¿Puede haber varios admin? | Sí, con al menos uno activo siempre | /specify |
| 2026-12-23 | supuesto | El registro deja ver si un correo ya tiene cuenta | Se acepta como consecuencia de entrar de inmediato y se limita por volumen | /specify |
| 2026-12-23 | supuesto | ¿Se publica la 004 sola? | Se puede liberar como versión, pero no salir a producción sin la 005 | /specify |
| 2026-12-23 | diseño | ¿Qué diseño siguen las pantallas? | Candidato c5, 85/100 tras 5 candidatos | [design.md](design.md) |
| 2026-12-23 | contradicción | 003 CA9 pide que `robots.txt` bloquee las rutas privadas; así no se podría leer su `noindex` | No se bloquean; llevan `noindex` | usuario (/analyze A3) |
| 2026-12-23 | contradicción | P9 comprobaba 401 en toda ruta; las páginas sin sesión llevan a entrar (CA8) | Se aclara P9 (constitución 1.0.1) | usuario (/analyze A8) |
| 2026-12-23 | brecha | ¿Se acepta que alguien bloquee la entrada de otra persona fallando con su correo? | Sí, por ahora; Google (005) dará otra vía | usuario |

## Notas para /plan
- `docs/security.md` y `docs/architecture.md` ya proponen sesión propia en cookie con revocación en el
  servidor, contraseñas con scrypt o argon2id y tabla `audit_events` solo anexada. Medir el costo de CPU
  del hash en el plan gratuito de Cloudflare antes de fijarlo.
- Preparar las cuentas para que la 005 añada Google y correo confirmado sin migración incompatible. Una
  cuenta con correo sin confirmar no debe enlazarse sola con Google.
- Los límites por conexión no deben guardar la IP en los logs.
- El enlace "Mi cuenta" es igual para todos los visitantes: las páginas públicas no cambian según la sesión.
- Añade a las páginas de 002 y 003 solo ese enlace del menú (CA9).
- Al implementar, actualizar OB1 y la tabla de eventos de `docs/observability.md`, y añadir a "Antes de
  publicar" de `docs/deployment.md` la spec 005 y el aviso de privacidad.

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-23 | Creada en `draft` | /specify |
| 2026-12-23 | Aprobada | usuario |
| 2026-12-23 | CA9, cobertura de RD2 y tres decisiones | /analyze r1 (A3, A8, A19) |
| 2026-12-24 | /review r2 aprobada y liberada en v0.4.0, sin despliegue | /review, /release |
| 2026-12-28 | Comportamiento modificado por 006 en v0.5.0 (CA9 y panel propio del cliente) | /release |
