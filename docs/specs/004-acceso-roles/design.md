---
spec: 004-acceso-roles
status: approved         # aprobado por el usuario el 2026-12-23
exploration: loop
threshold: 80
floor: 3
budget: 5
accepted: c5
score: 85
system_version: 1.0.0
created: 2026-12-23
updated: 2026-12-23
---

# Diseño · 004 Acceso y roles

Hecho con `/design-spec 004` sobre `docs/design/system.md`. Los criterios están en la spec ("Criterios de
diseño") y en `design/criterios-*.json`, uno por página. Los candidatos están en `design/candidatos/`;
los descartados se conservan. Medición con `evaluate.mjs` y Playwright 1.66.0 a 390, 900 y 1440 px. La
rúbrica la puntuaron dos evaluadores independientes (perfil `critical`), uno por candidato, que solo
vieron capturas.

## Candidatos

| Candidato | Puertas | KPIs | Rúbrica | Resultado | Informe |
|---|---|---|---|---|---|
| `c1` | 191/192 en 16 páginas | 113/113 | — | descartado: `G-toque`, "Salir sin cambiarla" mide 22 px de alto | `.ai/inspect/004-c1-<página>/report.md` |
| `c2` | 192/192 en 16 páginas | 113/113 | — | descartado al revisar las capturas, sin puntuarlo: el aviso de error toca el dibujo del local y los correos se parten a 900 px | `.ai/inspect/004-c2-<página>/report.md` |
| `c3` | 192/192 en 16 páginas | 113/113 | 77 | descartado, bajo el umbral: paneles genéricos (plantilla 3), "Personal" no cabe de un vistazo a 390 px y tres secciones compiten en el inicio de admin | `.ai/inspect/004-c3-<página>/report.md` |
| `c4` | 204/204 en 17 páginas | 114/116 | — | descartado: "Administrar personal" fuera de la primera pantalla; un correo se parte letra por letra en el inicio de admin | `.ai/inspect/004-c4-<página>/report.md` |
| `c5` | 204/204 en 17 páginas | 116/116 | 85 | aceptado | `.ai/inspect/004-c5-<página>/report.md` |

Desde c4, los criterios de las páginas son más estrictos: nombre, rol y "Salir" a la vista también a 390 px
(K5) y toda la lista en la primera pantalla (K6). La página `personal-abierto` se separó de `personal`. En
c5, K8a pasó de medir el orden a medir la presencia, porque a 900 y 1440 px la consecuencia va al lado del
botón y no encima; ese cambio quitó uno de los dos fallos de c4.

## Resultado

**c5**, aceptado con 85/100 (umbral 80, ningún punto bajo 4). Páginas: `design/candidatos/c5-*.html`.

| Puerta o KPI | Objetivo | Medido | |
|---|---|---|---|
| Puertas `G-*` | contraste, toque 44 px, foco, tokens, un `h1`, sin desborde ni solapamiento, sin JS, reducido, sin red | 12/12 aplicables en cada página | ✅ |
| K1 · Entrar sin desplazarse (CA3) | correo, contraseña y "Entrar" | a la vista a 390 y 1440 px, también con avisos | ✅ |
| K2 · Camino al registro (CA1) | "Crear cuenta" | a la vista a 390 y 1440 px | ✅ |
| K3 · Errores junto al campo (CA1, CA2, CA5) | mensaje tras su campo | en orden en registro; presente en el alta | ✅ |
| K4 · Datos incorrectos, bloqueo y sesión terminada (CA4, CA10, CA11) | su texto | a la vista en su estado | ✅ |
| K5 · Quién está dentro (CA3, CA4) | nombre, rol y "Salir" | a la vista a 390 y 1440 px | ✅ |
| K6 · "Personal" de un vistazo (CA5, CA6) | todas las cuentas y sus estados | en la primera pantalla a 390 y 1440 px | ✅ |
| K7 · Contraseña temporal (CA5) | una sola vez, copiar y vigencia | presentes; lo primero, a la vista | ✅ |
| K8 · Acciones delicadas (CA6) | la consecuencia antes de confirmar | en orden | ✅ |
| K9 · Enlace a la cuenta (CA9) | "Mi cuenta" y "Catálogo" | a la vista a 390 y 1440 px | ✅ |
| X1–X5 | JS ≤ 100 KB, CLS ≤ 0.1, titulares ≤ 2 líneas, fuentes de marca, 0 muestras | menos de 1 KB, 0, cumple, cargadas, 0 | ✅ |

El JavaScript medido es el del candidato; el de los paneles reales se mide en `/implement`.

| Rúbrica | Peso | Nota | Evidencia |
|---|---|---|---|
| Jerarquía | 25 | 4 | `004-c5-admin/film-1440-00.png`: "Quién puede entrar" domina con el único botón azul. Resta: en "Mi cuenta" y en el inicio de empleado, "Cambiar contraseña" pesa más que los datos |
| Primera pantalla | 25 | 5 | `004-c5-entrar/film-390-00.png`: entrar y crear cuenta caben sin desplazarse. `004-c5-personal/film-390-00.png`: nombre, rol, "Salir", los cuatro estados y "Pueden entrar 3 de 4" |
| Coherencia con el sistema y la marca | 20 | 4 | `004-c5-personal/film-1440-00.png`: hoja, doble filete, total al pie y sellos. Resta: filetes dobles y sencillos en el mismo tipo de bloque |
| Lectura y ritmo | 15 | 4 | `004-c5-personal/390-sin-js.png`: renglones parejos. Resta: la vigencia de la contraseña temporal se parte en dos o tres líneas |
| Diferencia frente a una plantilla | 15 | 4 | Toldo sobre el formulario, dibujo del local, talón dentado y relación con total. Resta: "Pon tu propia contraseña" es genérica |

**Observaciones que aplica `/implement`** (no bloquean):
1. En "Mi cuenta" y en el inicio de empleado, los datos de la persona van en la hoja y "Cambiar
   contraseña" baja de peso, con el título menor del inicio de admin.
2. En "Personal", el texto de vigencia es "Vence el 26 dic, 10:15 a. m." y no se parte.
3. "Pon tu propia contraseña" continúa el talón que recibió la persona, y el mismo tipo de bloque lleva
   siempre el mismo filete.

## Imágenes de muestra
Ninguna. El dibujo del local es el de la portada y el toldo sale de él (`dibujada`).

## Pantallas

| Pantalla y estado | Página (`candidatos/`) | Criterios |
|---|---|---|
| Entrar: reposo, sesión terminada, datos incorrectos y bloqueo | `c5-entrar.html`, `c5-entrar-sesion.html`, `c5-entrar-error.html`, `c5-entrar-bloqueado.html` | CA3, CA4, CA9, CA10, CA11 |
| Crear cuenta: reposo y errores | `c5-registro.html`, `c5-registro-error.html` | CA1, CA2 |
| Pon tu propia contraseña | `c5-contrasena.html` | CA2, CA5 |
| Mi cuenta (cliente) | `c5-cuenta.html` | CA1, CA4, CA7 |
| Inicio de empleado y de admin | `c5-empleado.html`, `c5-admin.html` | CA3, CA4, CA7 |
| Personal: lista, acciones, confirmar y sin empleados | `c5-personal.html`, `c5-personal-abierto.html`, `c5-personal-confirmar.html`, `c5-personal-vacio.html` | CA5, CA6 |
| Alta y contraseña temporal | `c5-personal-alta.html`, `c5-personal-temporal.html` | CA5 |
| Sin permiso | `c5-sin-permiso.html` | CA8 |
| Correo ya registrado al crear cuenta, guardando, menú abierto a 390 px y confirmaciones de cambio de rol y de contraseña temporal | misma composición, con su texto; se verifican en `/implement` | CA1, CA5, CA6 |

Todas valen de 390 a 1440 px. Cortes: 900 px (menú lateral, dibujo del local y columnas de "Personal") y
1200 px (dos columnas en las páginas de cuenta e inicio).

## Componentes

- **Del sistema:** barra, hoja de remisión, sello y sus variantes, campo de formulario, botones primario,
  secundario y peligro, avisos y pie.
- **Nuevos, que usarán otras pantallas** (van al sistema): estructura del panel, relación con total, hoja
  lisa, campo de contraseña con "Ver", aviso con filete y sello "Pendiente".
- **Exclusivos:** toldo sobre el formulario de acceso y talón de contraseña temporal.

## Cambios a incorporar al sistema

| Token, componente o regla | Modo | Valor (menor) | Valor (mayor) | Motivo |
|---|---|---|---|---|
| `--acceso-form` | fijo | 440px | — | Ancho del formulario de acceso y de su aviso desde 900 px |
| `--panel-nav` | fijo | 200px | — | Menú lateral del panel |
| `--panel-lateral` | fijo | 320px | — | Columna de la cuenta propia en el inicio de admin |
| `--panel-min` | fijo | 70svh | — | Alto mínimo del panel desde 900 px |
| `--nav-activa` | fijo | 4px | — | Filete de la página actual y del aviso |
| `--col-rol`, `--col-accion` | fijo | 96px | — | Columnas de rol y de acción de la relación |
| `--datos-dt` | fijo | 6em | — | Etiqueta de los renglones de datos |
| `--lema-barra` | corte 600 px | 8.5em | sin límite | Lema en dos líneas a 390 px, para que quepa "Mi cuenta" |
| `--toldo-alto` | corte 900 px | 32px | oculto | Toldo sobre el formulario; en ancho se ve el local completo |
| `--text-clave` | fluido | 24px | 40px | Contraseña temporal, en Mono (`clamp(24px, 1.6vw + 18px, 40px)`) |
| `--clave-espacio` | fijo | 0.04em | — | Espaciado de la contraseña temporal |
| `--opcion-marca` | fijo | 11px | — | Radio del círculo de la opción de rol; el área de toque es `--touch-min` |
| Barra pública | corte 600 px | enlaces con `--space-2` a los lados | `--space-3` | "Mi cuenta" cabe junto a "Catálogo" (CA9). Cambia la barra de 002 y 003 |
| Estructura del panel | corte 900 px | nombre y rol bajo la marca, "Menú" y "Salir" | menú a la izquierda; nombre, rol y "Salir" en la barra | Base de todos los paneles |
| Relación con total | corte 900 px | renglón en bloque, con la acción en la línea del nombre | columnas con encabezado sobre doble filete | Lista de "Personal"; el conteo va al pie, como el total de una nota |
| Hoja lisa | fijo | hoja sin remate dentado | — | El remate queda solo para lo que es una nota |
| Campo de contraseña | fijo | botón "Ver" u "Ocultar" pegado al campo | — | CA2 |
| Aviso con filete | fijo | filete de `--nav-activa` a la izquierda: tinta, `--color-danger` o `--color-warning` | — | Sesión terminada, errores y bloqueo |
| Sello · pendiente | fijo | borde discontinuo en `--color-warning` | — | Contraseña temporal sin usar |
| Talón | fijo | hoja con remate dentado y la contraseña en `--text-clave` | — | Se entrega a la persona, como una nota |

## Movimiento
Ninguno nuevo: solo el del sistema en controles.

## Accesibilidad

- **Contraste, toque y foco:** medidos por `evaluate.mjs`, en verde a 390, 900 y 1440 px.
- **Errores:** resumen con `role="alert"`, y cada campo con `aria-invalid` y `aria-describedby`. El rol, el
  estado y los errores siempre llevan texto.
- **Contraseñas:** `autocomplete` correcto para gestores (`username`, `current-password`, `new-password`).
  El botón cambia de "Ver contraseña" a "Ocultar contraseña", sin `aria-pressed` (refinado, R1); sin JavaScript no debe mostrarse, porque no haría nada.
- **Confirmaciones:** aparecen en el renglón de la persona, no en un diálogo. El foco pasa al título de la
  pregunta y vuelve a "Administrar" al cancelar.
- **Lista:** cada "Administrar" incluye el nombre de la persona en su nombre accesible. El menú a 390 px se
  abre con teclado.

## Decisiones

| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-23 | diseño | Ciclo | `c5` aceptado con 85/100 al quinto candidato; `c1` a `c4` descartados y conservados | /design-spec |
| 2026-12-23 | supuesto | El sistema prevé un diálogo modal para confirmar | Confirmación dentro del renglón: no tapa la lista y deja claro a quién afecta | /design-spec |
| 2026-12-23 | supuesto | El dibujo del local era exclusivo de la portada | Se reutiliza en entrar y crear cuenta, y su toldo a 390 px | /design-spec |
| 2026-12-23 | implícita | Paleta | Provisional hasta que el negocio entregue la suya; se cambia en los tokens | `docs/specs/003-catalogo-productos/design.md` |
| 2026-12-23 | diseño | Aprobación | Aprobado `c5`, con las tres observaciones para `/implement` | usuario |
| 2026-12-23 | refinado | La vigencia de la contraseña temporal no decía si era de mañana o de tarde, y la sesión sí | Las dos horas llevan "a. m." o "p. m." | usuario |
| 2026-12-23 | refinado | Con la hora completa, a 900 px la vigencia chocaba con "Administrar" | "Personal" usa los renglones de celular hasta 1199 px y las columnas desde 1200 px | /implement |
