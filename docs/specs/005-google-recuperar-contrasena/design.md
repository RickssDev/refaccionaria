---
spec: 005-google-recuperar-contrasena
status: approved         # aprobado por el usuario el 2026-12-29
exploration: loop
threshold: 80
floor: 3
budget: 5
accepted: c2
score: 89
system_version: 2.0.0
created: 2026-12-28
updated: 2026-12-29
---

# Diseño · 005 Entrar con Google y recuperar la contraseña

Hecho con `/design-spec 005` sobre `docs/design/system.md` y las piezas reales del sitio (v0.5.0). Los criterios están
en la spec ("Criterios de diseño") y en `design/criterios-*.json`, uno por página. Los candidatos están en
`design/candidatos/`; los descartados se conservan. Medición con `evaluate.mjs` y Playwright 1.65.1 a 390, 900 y 1440 px.

**Idea:** recuperar la cuenta es un camino de tres pasos. Bajo el cielo del atardecer, el mismo panel dice siempre
cuáles son y en cuál vas, para que nadie se quede esperando sin saber qué sigue.

## Candidatos

| Candidato | Puertas | KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|---|
| `c1` | 216/216 en 18 páginas | 107/107 | — | descartado al revisar las capturas: a 390 px el correo se parte en los paneles ("co / m"), "Confirma tu correo" apretada y un texto confuso en el correo de confirmación | `.ai/inspect/005-c1-<página>/report.md` |
| `c2` | 216/216 en 18 páginas | 107/107 | 89 | aceptado | `.ai/inspect/005-c2-<página>/report.md` |

## Resultado

**c2**, aceptado con 89/100 (umbral 80, ningún punto bajo 4). Páginas: `design/candidatos/c2-*.html`.

| Puerta o KPI | Objetivo | Medido | |
|---|---|---|---|
| Puertas `G-*` | contraste 4.5:1, toque 44 px, foco, tokens, un `h1`, sin desborde ni solapamiento, sin JS, reducido, sin red | 216/216 a 390, 900 y 1440 px | ✅ |
| K1 · Entrar sin desplazarse (CA1) | correo, contraseña, "Entrar" y "Continuar con Google" | a la vista a 390 y 1440 px, también en "Crear cuenta" | ✅ |
| K2 · Camino a recuperar (CA4) | "¿Olvidaste tu contraseña?" en "Entrar" | a la vista | ✅ |
| K3 · Qué esperar (CA4, CA5) | 30 minutos y cómo pedir otro; guardar la nueva, también con error | a la vista | ✅ |
| K4 · Enlace que no sirve (CA6) | mensaje y "Pedir otro enlace" | a la vista | ✅ |
| K5 · Unir con Google (CA2) | por qué se pide la contraseña y cómo recuperarla | a la vista, antes del campo | ✅ |
| K6 · Google falla (CA3) | aviso con el formulario a la vista | a la vista, también con una cuenta de personal | ✅ |
| K7 · Recordatorio (CA7) | "Enviar otra vez" sin tapar "Ir al catálogo" | los dos a la vista a 390 px | ✅ |
| K8 · Confirmar (CA8) | el correo y un solo botón principal | a la vista | ✅ |
| K9 · Crear contraseña (CA9) | explica que entra con Google y ofrece el enlace | presente a 390 px y a la vista a 1440 px | ✅ |
| K10 · Correos (CA5, CA7, CA10) | qué pasó y qué hacer, sin desplazarse a los lados | en la primera pantalla de los tres | ✅ |
| K11 a K15 | JavaScript ≤ 100 KB, peso ≤ 450 KB, CLS ≤ 0.1, titulares ≤ 2 líneas, fuentes cargadas | cumplen | ✅ |

| Rúbrica | Peso | Nota | Evidencia |
|---|---|---|---|
| Jerarquía | 25 | 4 | `005-c2-entrar/900-claro.png`: un solo botón rojo y Google en contorno. Resta: la ilustración pesaba más que la tarea en pantallas cortas |
| Primera pantalla | 25 | 5 | `005-c2-entrar/film-390-00.png`: los campos, el camino a recuperar y las dos formas de entrar sin desplazarse |
| Coherencia con el sistema y la marca | 20 | 5 | `005-c2-nueva-error/film-1440-00.png` y los tres correos: barra negra, franjas y botón rojo en todo |
| Lectura y ritmo | 15 | 4 | `005-c2-cuenta/390-claro.png`: textos cortos y ritmo claro. Resta: hueco bajo la acción en pantallas cortas |
| Diferencia frente a una plantilla | 15 | 4 | `005-c2-enlace-no-sirve/900-claro.png`: el suelo del cielo se vuelve el panel de los pasos. Resta: formulario más panel es una composición común |

Puntuó un evaluador independiente (perfil `critical`) que solo vio capturas. Después de la nota, `c2` recibió los
ajustes que él mismo señaló y se volvió a medir completo; la nota no se repitió (ver Decisiones).

## Imágenes de muestra

| Imagen | Dónde | Fuente y licencia | Qué la sustituye |
|---|---|---|---|
| `salto.webp`, `cerro.webp` | cielo del acceso, ya en el sitio | Pexels, Erik Mclean, Pexels License ([LICENCIAS.md](../006-rediseno-visual/design/img/LICENCIAS.md)) | silueta de una moto del taller |

El logotipo de Google (`design/img/google-g.png`) no es de muestra: es el oficial, recortado sin cambios de los botones que
Google entrega para este uso.

## Pantallas

Cada una es `design/candidatos/c2-<página>.html`, a 390, 900 y 1440 px.

| Pantalla y estado | Página | Criterios |
|---|---|---|
| Entrar · reposo | `entrar` | CA1, CA4 |
| Entrar · Google falla · cuenta de personal | `entrar-google-falla`, `entrar-google-personal` | CA3 |
| Entrar · tras recuperar | `entrar-recuperada` | CA5 |
| Crear cuenta | `registro` | CA1 |
| Pedir recuperación · Revisa tu correo | `recuperar`, `revisa-correo` | CA4, CA9 |
| Contraseña nueva · con error | `nueva`, `nueva-error` | CA5 |
| Enlace que no sirve | `enlace-no-sirve` | CA6 |
| Unir con Google | `unir-google` | CA2 |
| Confirmar correo | `confirmar-correo` | CA8 |
| Mi cuenta · recordatorio · reenviado | `cuenta`, `cuenta-reenviado` | CA7 |
| Mi cuenta · entra con Google | `cuenta-google` | CA9 |
| Correos: recuperar, confirmar y aviso | `mail-recuperar`, `mail-confirmar`, `mail-aviso` | CA5, CA7, CA10 |

Los estados sin página propia usan las mismas piezas:
- **Espera por límite** (CA12, CA14): el aviso "Demasiados intentos" que ya existe, sobre el formulario.
- **Google cancelado:** `entrar-google-falla` con "No entraste con Google." y **cuenta desactivada**, el mismo mensaje de
  falla.
- **Unir con el correo ya confirmado** (no es de Gmail ni de Google Workspace): `unir-google` con "Ya tienes una cuenta con
  este correo. Escribe su contraseña para saber que es tuya."
- **"Crear contraseña"** (`cuenta-google`): en lugar de "Google seguirá sirviendo.", "Después podrás entrar con Google otra
  vez; quizá te pidamos esa contraseña para volver a unirlo."
- **Aviso de recuperación con Google desconectado:** `mail-aviso` añade "También desconectamos Google de tu cuenta. Para volver a
  usarlo, elige "Continuar con Google" al entrar." Solo si la cuenta entraba con Google.
- **Confirmar con otra cuenta abierta:** "Entrar" con el aviso "Entra con la cuenta de ese correo para confirmarlo."
- **Google sin configurar:** "Entrar" y "Crear cuenta" sin el separador "o", el botón ni su nota.
- **Confirmación vencida:** `enlace-no-sirve` dentro del panel, con "Enviar otra vez" y sin los pasos.
- **Aviso de unión con Google:** `mail-aviso` con "Tu cuenta ya entra con Google".
- **Correos simulados** (CA11): una lista sencilla con las piezas del panel; solo existe en el equipo local.

## Componentes

- **Del sistema:** encabezado de la tienda, cielo, campo y contraseña con "Ver", botones, avisos, caja, datos, etiquetas de
  estado y panel.
- **Botón de Google:** blanco, borde de 1 px, logotipo a 24 px y "Continuar con Google" en Google Sans, a `--control` de
  alto. Va debajo del formulario, tras un separador "o". No usa rojo: la acción principal sigue siendo una.
- **Pasos:** lista numerada bajo el cielo; el actual, en amarillo y con `aria-current="step"`.
- **Cielo bajo:** en recuperar y unir, el cielo mide lo mismo que en celular.
- **Recordatorio:** aviso amarillo con "Enviar otra vez" en contorno. Es contenido, no una alerta: no interrumpe.
- **Correo:** una columna de 560 px como máximo, barra negra con el nombre, franjas, título, botón rojo y datos del
  negocio al pie. Sin imágenes, con letra de reemplazo y siempre con versión de solo texto.

## Cambios a incorporar al sistema

`docs/design/system.md` pasa a la versión 2.1.0.

| Token, componente o regla | Modo | Valor (menor) | Valor (mayor) | Motivo |
|---|---|---|---|---|
| `--google-borde` | fijo | `#747775` | — | reglas de marca de Google |
| `--google-texto` | fijo | `#1F1F1F` | — | reglas de marca de Google |
| `--font-google` | fijo | 'Google Sans' 500 | — | la única letra que Google permite en su botón; solo se usa ahí. OFL-1.1, servida desde el sitio (23 KB) |
| `--paso-numero` | fijo | 32px | — | cuadro del número de cada paso |
| `--acceso-cielo-bajo` | fijo | 150px | — | cielo de recuperar y unir |
| `--acceso-moto-baja` | fijo | 102px | — | moto en ese cielo |
| `--acceso-cerro-bajo` | fijo | 44px | — | cerro en ese cielo |
| Botón de Google, Pasos y Correo | — | — | — | componentes nuevos |
| Datos de la cuenta | corte 900 px | uno bajo otro | en dos columnas | un correo no se parte en celular |
| Contraseña con "Ver" | — | — | — | el contorno de foco pasa por encima del botón; se cortaba |
| Logotipos de terceros | — | — | — | se añade el de Google a los de "Marcas de moto" |

## Movimiento

Ninguno.

## Accesibilidad

- **Contraste, toque y foco:** medidos por `evaluate.mjs` (`G-contraste`, `G-toque`, `G-foco`).
- **Encabezados y estructura:** un `h1` por página; el panel lateral es `aside` con `h2`; los pasos, una lista ordenada.
- **Teclado:** correo, contraseña, "Ver", "¿Olvidaste tu contraseña?", "Entrar" y Google, en el orden en que se ven.
- **Decorativos ocultos:** cielo y logotipo de Google, con texto alternativo vacío: el botón ya lo dice.
- **Avisos:** los errores interrumpen (`alert`); las confirmaciones, no (`status`).

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-28 | implícita | ¿Cómo es el botón de Google? | Con su letra, borde, texto y logotipo, sin cambios de color | developers.google.com/identity/branding-guidelines |
| 2026-12-28 | supuesto | ¿Google arriba o abajo del formulario? | Abajo: la página también es del personal, que no usa Google | /design-spec |
| 2026-12-28 | supuesto | Mensaje cuando alguien del personal usa Google | "Esa cuenta es del personal": solo lo ve quien ya demostró en Google que el correo es suyo | /design-spec |
| 2026-12-28 | refinado | Observaciones del evaluador después de la nota | Razón de la contraseña antes del campo, sin aviso repetido en "Contraseña nueva", cielo más bajo, foco completo y teléfono en su renglón. Se midió otra vez todo; no se volvió a puntuar | /design-spec |
| 2026-12-29 | refinado | Estados y textos que faltaban, tras /analyze | Mismas piezas con otro texto; sin página nueva. El criterio K10 del aviso ya no depende de una fecha fija | /analyze A2, A11, A21, A23 |
| 2026-12-29 | refinado | A 390 px, "Crear cuenta" salía de la primera pantalla de "Entrar" (004 K2, 006 K8) | Enlace "¿Primera vez aquí? Crear cuenta" bajo el título, solo en pantallas angostas; el bloque del cielo sigue igual | usuario |
| 2026-12-29 | refinado | Avisos y textos que faltaban, tras la revisión | Aviso rojo si un correo no sale; "Correo confirmado." y "Pedimos otro enlace."; el recordatorio dice "Busca el enlace que llega a tu correo o pide otro"; el aviso por correo explica que primero hay que salir; paso actual con el color de resalte en alto contraste. Mismas piezas | /review R4, R5, R14, R15, R19 |

## Notas para /plan

- Google Sans: `@fontsource/google-sans` 5.3.5 (OFL-1.1) para copiar solo `latin-500`; las 6.0.x tienen menos de 7 días
  (P3). Va en un ADR junto con el logotipo.
- Los archivos ya están en `design/img/`.
