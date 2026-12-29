---
id: 005
slug: google-recuperar-contrasena
status: implemented
created: 2026-12-28
extends: [004]
---

# 005 · Entrar con Google y recuperar la contraseña

## Problema
Hoy un cliente que olvida su contraseña pierde su cuenta: no hay forma de recuperarla. Tampoco se sabe si el
correo que escribió es suyo, y registrarse exige inventar otra contraseña. En el negocio, si el único admin
olvida la suya, nadie puede darle otra. Por eso la 004 no puede publicarse sin esta spec. Completa el acceso
del objetivo 2 del roadmap y atiende RS4 completo.

## Historias de usuario
- Como cliente, quiero entrar con mi cuenta de Google, para no inventar ni recordar otra contraseña.
- Como persona con cuenta (cliente, empleado o admin), quiero recuperar mi contraseña con mi correo, para volver
  a entrar sin depender de nadie.
- Como cliente, quiero confirmar que mi correo es mío, para poder recuperar mi cuenta y unirla con Google.
- Como persona con cuenta, quiero que me avisen cuando cambie la forma de entrar, para reaccionar si no fui yo.

## Criterios de aceptación
- [x] CA1 · Dado un visitante en "Entrar" o "Crear cuenta", cuando elige "Continuar con Google" y Google confirma su
  correo, entonces, si ese correo no tiene cuenta, se crea una de cliente con su nombre y el correo ya confirmado;
  si ya entraba con Google, entra a la suya. Llega a "Mi cuenta" o a la página que pedía entrar, como en 004 CA3.
  Se le reconoce por su cuenta de Google aunque después cambie el correo de ella.
- [x] CA2 · Dado un cliente con cuenta de correo y contraseña, cuando entra por primera vez con Google con ese mismo
  correo, entonces: si el correo está confirmado y es de Gmail o de Google Workspace, las dos formas de entrar quedan
  unidas y entra; en otro caso, se le pide una vez la contraseña de esa cuenta, y al acertar quedan unidas, el correo
  queda confirmado y entra. Ahí mismo puede ir a recuperarla. Nunca se crean dos cuentas con el mismo correo.
- [x] CA3 · Dado alguien que usa Google, cuando cancela, Google falla o tarda, su correo de Google no está confirmado, la
  cuenta está desactivada o es de un empleado o admin, entonces no entra, vuelve a "Entrar" con un mensaje que dice
  qué hacer y puede usar su correo y contraseña. Si Google no está configurado, el botón no aparece y lo demás
  funciona igual.
- [x] CA4 · Dada una persona en "Entrar", cuando pulsa "¿Olvidaste tu contraseña?" y escribe su correo, entonces ve "Si
  ese correo tiene una cuenta, te enviamos un enlace". Si hay una cuenta activa de cualquier rol, recibe un correo
  con un enlace que vence a los 30 minutos y sirve una sola vez; pedir otro anula el anterior.
- [x] CA5 · Dado un enlace de recuperación vigente, cuando la persona lo abre y guarda una contraseña que cumple 004 CA2,
  entonces la nueva sirve desde ese momento, la anterior o la temporal deja de servir, todas sus sesiones terminan,
  Google deja de estar unido hasta que vuelva a entrar con él como en CA2, su correo queda confirmado, se levanta el bloqueo por intentos de ese correo (cambia 004 CA10) y llega a "Entrar"
  con un aviso. Solo abrir el enlace, o que un programa de correo lo revise, no lo gasta.
- [x] CA6 · Dado un enlace vencido, usado, anulado o alterado, cuando se abre o se envía, entonces nada cambia y la
  persona ve el mismo mensaje en todos los casos, con un botón para pedir otro.
- [x] CA7 · Dado un cliente que se registra con correo y contraseña, cuando se crea su cuenta, entonces entra de inmediato
  y recibe un correo para confirmarlo, con un enlace que vence a las 24 horas. Mientras no confirme, "Mi cuenta" le
  muestra un recordatorio con "Enviar otra vez", sin quitarle ninguna función.
- [x] CA8 · Dado un enlace de confirmación vigente, cuando la persona lo abre, entonces confirma con un botón y el
  recordatorio desaparece. Si no tiene abierta la sesión de esa cuenta, primero se le pide entrar en ella.
- [x] CA9 · Dado un cliente que creó su cuenta con Google y no tiene contraseña, cuando abre "Cambiar contraseña", entonces
  no se le pide la actual: se le ofrece recibir en su correo un enlace como el de CA5 para crear una. Después puede
  seguir entrando con Google, unido otra vez como en CA2.
- [x] CA10 · Dada una cuenta, cuando se recupera o cambia su contraseña, o se une con Google, entonces su dueño recibe un
  correo que dice qué cambió, cuándo y qué hacer si no fue él, sin contraseñas ni enlaces que den acceso.
- [x] CA11 · Dado un correo que no se puede enviar, cuando ocurre, entonces el registro o el cambio ya hecho se conserva,
  la falla queda en los registros técnicos y la persona puede pedir otro envío. En recuperación el mensaje de CA4 no
  cambia. En el entorno local ningún correo sale: se pueden abrir y leer en el mismo equipo, y esa vista no existe
  en ningún otro entorno.
- [x] CA12 · (abuso) Dado alguien que pide recuperaciones, cuando el correo no existe, está desactivado o ya recibió 3
  enlaces en una hora, entonces ve el mismo mensaje, con una duración que no permite distinguir los casos, y no se
  envía nada. Más de 10 solicitudes por hora desde una conexión se rechazan con un aviso de espera. "Enviar otra vez"
  tiene el límite de 3 por hora. Pedir recuperaciones no bloquea la entrada de nadie ni cierra sesiones.
- [x] CA13 · (abuso) Dado un atacante, cuando registra antes que su dueño un correo ajeno, o lo tuvo antes que él y entraba
  con Google, entonces no conserva acceso
  después de que el dueño recupere la contraseña, y el dueño no puede confirmarle la cuenta por error: sin entrar en
  ella el enlace no confirma nada (CA8), y Google no se une sin la contraseña (CA2).
- [x] CA14 · (abuso) Dado alguien que falsifica, repite o inicia en otro navegador una respuesta de Google, cambia el
  correo o el rol que se envía, o usa el regreso para salir a un sitio ajeno, cuando lo intenta, entonces no entra,
  no une cuentas y nada cambia. Crear cuentas con Google cuenta para el límite de registros de 004 CA10, y fallar la
  contraseña al unir cuenta para sus límites de intentos.
- [x] CA15 · Dada la recuperación de la contraseña de un empleado o admin, cuando se completa, entonces queda en el registro
  de auditoría quién, sobre qué cuenta, el resultado y la fecha; si no se puede escribir, la contraseña no cambia.
- [x] CA16 · Dada una entrada, un alta o una unión con Google, una solicitud o uso de recuperación, una confirmación de
  correo o un envío, cuando ocurre, con éxito o no, entonces queda en los registros técnicos con el identificador de
  la petición, el resultado y, si se conoce, el identificador interno de la cuenta; nunca el correo, el nombre, el
  enlace ni los datos que entrega Google.

## Fuera de alcance
- Que empleados y admin entren con Google.
- Envío real de correos en esta etapa: queda preparado y se activa con dominio y proveedor, antes de publicar.
- Exigir el correo confirmado para comprar o para cualquier otra función.
- Separar Google de una cuenta ya unida, o cambiar el correo de la cuenta.
- Otras formas de entrar: Facebook, Apple, WhatsApp, SMS, enlace sin contraseña o verificación en dos pasos.
- Usar datos de Google distintos del nombre y el correo: ni foto, ni contactos, ni calendario.
- Correos de pedidos, promociones o boletín.
- Redactar el aviso de privacidad: debe mencionar a Google y al proveedor de correo antes de publicar.

## Seguridad y privacidad
- Datos sensibles involucrados: contraseñas, sesiones y enlaces de recuperación y confirmación (restringidos); nombre,
  correo e identificador de Google de los clientes (confidenciales), según `docs/security.md`.
- Quién puede hacer qué:

| Acción | Sin sesión | Cliente | Empleado | Admin |
|---|---|---|---|---|
| Entrar o crear cuenta con Google | sí, solo como cliente | — | no | no |
| Pedir recuperación por correo | sí | sí | sí | sí |
| Poner contraseña con un enlace vigente | sí | solo la suya | solo la suya | solo la suya |
| Pedir otra vez el correo de confirmación | no | solo el suyo | no | no |
| Confirmar un correo | no | solo el suyo | no | no |
| Leer los correos simulados | solo en el entorno local | igual | igual | igual |

- Casos de abuso:
  - Como atacante, averiguo qué correos tienen cuenta o lleno de mensajes el buzón de alguien → no hay diferencia y
    se limita (CA12).
  - Como atacante, registro un correo ajeno para quedarme con la cuenta → pierdo el acceso (CA13).
  - Como atacante, manipulo el regreso de Google → se rechaza (CA14).
  - Como atacante, reutilizo o adivino un enlace → no sirve (CA6).
- Límite conocido: quien controle el buzón de una persona puede recuperar su cuenta, también la de un admin. El aviso
  de CA10 y la auditoría de CA15 ayudan a detectarlo; la verificación en dos pasos queda fuera.
- Límite conocido: quien sepa un correo puede gastar sus 3 solicitudes de una hora. El dueño recibe esos enlaces, el
  último le sirve y nadie le quita el acceso, pero no puede pedir otro hasta que pase la hora.
- Límite conocido: el paso de CA2 y el mensaje de CA3 dejan ver que existe una cuenta, pero solo a quien ya demostró
  en Google que ese correo es suyo.

## Cobertura de riesgos
| Corrección | Alcance | Criterios / motivo y destino |
|---|---|---|
| RS4.a — Límite por IP y por cuenta con bloqueo temporal | dentro | CA12, CA14 (al entrar ya lo cumple 004 CA10) |
| RS4.b — Mensajes genéricos que no revelan si la cuenta existe | dentro | CA4, CA6, CA12 |
| RS4.c — Tokens de recuperación de un solo uso, con vencimiento de 30 min y guardados como hash | dentro | CA4, CA5, CA6 |

## Auditoría
- Recuperación de la contraseña de un empleado o admin → actor, cuenta, resultado y fecha, nunca la contraseña ni el
  enlace (CA15).
- Lo demás, incluidas las cuentas de clientes, va a los registros técnicos (CA16), como decidió el usuario en la 004.

## Diseño
Volver a entrar debe sentirse **tranquilo**: quien olvidó su contraseña entiende en cinco segundos qué hacer y qué
esperar. Sistema: [docs/design/system.md](../../design/system.md); se sigue el diseño de la spec 006.

- **Pantallas** (390 y 1440 px): "Entrar" y "Crear cuenta" con Google; pedir recuperación; "Revisa tu correo"; poner
  contraseña nueva; enlace que no sirve; unir con Google; confirmar correo; recordatorio en "Mi cuenta"; "Crear
  contraseña" para quien entra con Google.
- **Correos:** recuperar, confirmar y aviso de cambio, legibles en el celular y también como texto simple.
- **Estados:** error en el campo, espera por límite, Google cancelado o no disponible, cuenta de personal que intenta
  usar Google y correo reenviado.
- **Recursos de marca:** los del sistema. El botón de Google tiene reglas de marca propias que hay que respetar; si
  pide colores fuera del sistema, se añaden primero ahí.
- **Qué debe diseñarse:** esas pantallas, sus estados y los tres correos.

Diseño aceptado: [design.md](design.md) (candidato c2, 89/100).

## Criterios de diseño
Modo: operar · umbral 80 · mínimo por punto 3 · presupuesto 5 candidatos.

| ID | Qué se mide | Objetivo | Sale de |
|---|---|---|---|
| K1 | Entrar sin desplazarse | correo, contraseña, "Entrar" y "Continuar con Google" visibles enteros a 390 × 844 y 1440 × 900 px | CA1 |
| K2 | Camino a recuperar | "¿Olvidaste tu contraseña?" visible en "Entrar" sin desplazarse a 390 px | CA4 |
| K3 | Qué esperar | "Revisa tu correo" dice que vence en 30 minutos y cómo pedir otro | CA4 |
| K4 | Enlace que no sirve | un mensaje y un botón para pedir otro, visibles sin desplazarse a 390 px | CA6 |
| K5 | Unir con Google | dice por qué se pide la contraseña y ofrece recuperarla | CA2 |
| K6 | Google falla | mensaje anunciado, sin depender del color, con el formulario a la vista | CA3 |
| K7 | Recordatorio | visible en "Mi cuenta" con "Enviar otra vez", sin tapar la acción principal a 390 px | CA7 |
| K8 | Confirmar | un solo botón principal y el correo que se confirma a la vista | CA8 |
| K9 | Crear contraseña | explica que entra con Google y ofrece el enlace, sin pedir la actual | CA9 |
| K10 | Correos | qué pasó y qué hacer se leen a 390 px sin desplazarse a los lados | CA5, CA7, CA10 |

Puertas: las de `design-spec/references/criterios.md` §2, con contraste 4.5:1 y objetivos de toque de 44 px (P20).
Rúbrica: pesos por defecto del modo.

## Requisitos no funcionales
- Accesibilidad WCAG 2.2 AA (P20): todo con teclado, foco visible, etiquetas en los campos y errores anunciados.
  Compatible con gestores de contraseñas.
- Todo funciona con JavaScript desactivado, como el resto del acceso.
- Pedir y completar la recuperación responde en menos de 2 s en el 95 % de los casos. Si Google no contesta en 10 s,
  se trata como falla (CA3).
- Descubribilidad: ninguna página nueva es indexable ni aparece en el mapa del sitio. Los enlaces de los correos no se
  comparten con otros sitios al navegar desde ellos.
- Costo cero (P17): Google y el proveedor de correo, en su plan gratuito.

## Preguntas abiertas
Ninguna.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-28 | brecha | ¿Quién usa Google y la recuperación? | Google solo clientes; recuperación por correo para todos, incluido el admin | usuario |
| 2026-12-28 | brecha | ¿Qué pasa si el correo de Google ya tiene cuenta con contraseña? | Se une sola si está confirmado; si no, pide la contraseña una vez o recuperarla | usuario |
| 2026-12-28 | brecha | ¿Qué limita no confirmar el correo? | Nada: solo un recordatorio | usuario |
| 2026-12-28 | brecha | Sin dominio, ¿correos reales en esta etapa? | Simulados en local; el envío real se activa antes de publicar | usuario |
| 2026-12-28 | implícita | Alcance de la 005 | Google, recuperación y confirmación del correo | `docs/specs/004-acceso-roles/spec.md` |
| 2026-12-28 | implícita | Vigencia y uso del enlace de recuperación | 30 minutos, un solo uso | `docs/security.md` RS4.c |
| 2026-12-28 | implícita | ¿Se indexan las páginas nuevas? | No | `docs/seo.md` |
| 2026-12-28 | supuesto | Tamaño: 16 criterios y dos capacidades separables | Una sola spec: el usuario pidió ambas juntas, comparten pantallas y la unión con Google depende del correo confirmado | /specify |
| 2026-12-28 | supuesto | ¿Confirmar exige entrar en la cuenta? | Sí: evita que el dueño de un correo confirme por error la cuenta que abrió otro | /specify |
| 2026-12-28 | supuesto | ¿Recuperar deja a la persona dentro? | No: llega a "Entrar" y usa la nueva | /specify |
| 2026-12-28 | contradicción | 004 CA10 mantiene el bloqueo por intentos; ¿recuperar lo levanta? | Sí, el del correo; ya demostró que es suyo. CA5 lo declara | usuario, al aprobar la spec |
| 2026-12-28 | supuesto | Límites | 3 enlaces por correo y 10 solicitudes por conexión cada hora | /specify |
| 2026-12-28 | supuesto | Vigencia de la confirmación | 24 horas, con reenvío | /specify |
| 2026-12-28 | supuesto | ¿Se audita la recuperación del personal? | Sí: la 004 ya audita sus contraseñas temporales | /specify |
| 2026-12-29 | brecha | Un correo puede cambiar de dueño y el anterior seguir entrando con Google (/analyze A1, A11) | Recuperar desconecta Google; con un correo que no sea de Gmail ni de Google Workspace, unir siempre pide la contraseña | usuario |
| 2026-12-29 | brecha | Otra persona puede gastar las 3 solicitudes de un correo (/analyze A7) | Se acepta como límite conocido | usuario |
| 2026-12-28 | diseño | ¿Qué diseño siguen las pantallas? | Candidato c2, 89/100 tras 2 candidatos | [design.md](design.md) |

## Notas para /plan
- `docs/security.md` y `docs/architecture.md` ya fijan OIDC con `state`, `nonce` y PKCE, y los enlaces guardados solo
  como hash. Lo que se da por hecho de Google se prueba antes de fijar el diseño.
- Probar con Google de verdad exige que el usuario cree una credencial gratuita en Google Cloud. Las pruebas
  automáticas usan un Google simulado.
- El proveedor de correo necesita un ADR (P5, P17). El envío va detrás de una interfaz con dos salidas: simulada en
  local y real. Fuera de local, sin proveedor configurado, debe fallar de forma visible en los registros.
- La vista de correos simulados no debe poder activarse en staging ni producción; probarlo.
- Los enlaces no deben quedar en los registros ni construirse con el host que envía el visitante.
- Las cuentas de personal que recuperan su contraseña dejan de estar obligadas a cambiar la temporal.
- Al implementar, actualizar RS4, la superficie de ataque, los eventos de `docs/observability.md`, el inventario de
  `docs/seo.md` y "Antes de publicar" de `docs/deployment.md` (proveedor de correo, dominio, credencial de Google).
  Cierra en el roadmap "Un segundo admin".

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-28 | Creada en `draft` | /specify |
| 2026-12-28 | Aprobada | usuario |
| 2026-12-29 | CA2, CA5, CA9, CA13 y un límite conocido | /analyze A1, A7, A11, A19; decidido por el usuario |
