---
spec: 004-acceso-roles
verdict: changes_requested
round: 1
date: 2026-12-23
base: b1f4420
head: 8e958a6
human_signoff: pending
---

# Review · 004 Acceso y roles

## Resumen
Se piden cambios. Las pruebas pasan y los criterios se cumplen en el uso normal, pero hay dos bloqueantes de accesibilidad (P20 exige WCAG 2.2 AA) y dos importantes de seguridad, reproducidos: una petición empezada antes de cerrar una sesión puede terminar después del cierre.

Conteo: bloqueante 2 · importante 4 · menor 14

Rango: `b1f4420..8e958a6` (`code.diff` de 404 KB). Por su tamaño se separó en código y pruebas; lo leyeron cuatro revisores independientes (spec, seguridad, constitución con calidad, accesibilidad con SEO). La sesión principal comprobó los hallazgos en el código, reprodujo R3 y R4 con una prueba temporal ya borrada y midió R2 en Chromium. R7 a R20 se confirmaron leyendo, sin reproducirlos.

## Verificación automática
| Comando | Resultado |
|---|---|
| Pruebas del Worker | ✅ 737/737 (441 + 296) |
| Pruebas de Node y navegador | ✅ 510, 4 omitidas; `node-cuentas` 19/19 en una segunda corrida |
| `pnpm lint` · `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ (con el mismo código, antes del commit de cierre) |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs`, 17 pantallas | ✅ 16. `personal-temporal` falla solo G-sin-js por "Copiar contraseña", que sin JavaScript no puede funcionar (aceptado en `/implement`). No mide a 320 px (R2) |
| CI del PR 15 (`8e958a6`) | ✅ `validate`, `quality`, `security` |

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `test/auth-signup.test.ts` | ✅ | R7 si la base falla a mitad del registro |
| CA2 | `test/auth-password.test.ts`, `test-node/account-pages.test.ts` | ⚠ | R1, R8, R11. Rellenar con el gestor de Chrome: sin comprobar, aceptado por el usuario |
| CA3 | `test/auth-login.test.ts` | ✅ | |
| CA4 | `test/auth-session.test.ts` | ✅ | |
| CA5 | `test/staff.test.ts`, `test/auth-login.test.ts` | ⚠ | R3, R10 |
| CA6 | `test/staff.test.ts` | ⚠ | R3, R4, R6 |
| CA7 | `test/auth-session.test.ts` | ✅ | R7 |
| CA8 | `test/access-matrix.test.ts`, `test/access-guard.test.ts`, `test/routes-registry.test.ts` | ⚠ | Códigos y redirecciones correctos; el texto del 403 no (R5) |
| CA9 | `test/account-seo.test.ts` | ✅ | |
| CA10 | `test/auth-throttle.test.ts` | ✅ | |
| CA11 | `test/auth-login.test.ts`, `test/auth-throttle.test.ts` | ✅ | |
| CA12 | `test/auth-abuse.test.ts`, `test/auth-session.test.ts` | ✅ | |
| CA13 | `test/audit.test.ts`, `test/migrations.test.ts` | ✅ | Falta probar el alta (R11) |
| CA14 | `test/auth-logs.test.ts` | ✅ | |
| CA15 | `test-node/create-admin.test.ts`, `test-node/seed-accounts.test.ts` | ✅ | |

## Conformidad con el plan
- Cambios fuera del plan: ninguno que añada comportamiento. Sin tarea que los cite: `scripts/local-db.ts` y `test-node/browser.ts` (con nota en `tasks.md`), `test-node/local-db.ts` y `test/id.test.ts` (apoyo de pruebas) y `.gitleaksignore` (aprobado por el usuario, EX1).
- Partes del plan sin implementar: ninguna. T060, T061 y T062 son solo de documentación.

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P1–P5 | ✅ | Sin commits fuera del flujo; sin dependencias nuevas; ADR 0008 y 0009 |
| P6 | ➖ | Sin despliegue |
| P7, P8 | ✅ | `docs/deployment.md`; `0004_cuentas.sql` solo crea tablas |
| P9, P10 | ✅ | `middleware/access.ts`, `routes/private-routes.ts`, `schemas/auth.ts` |
| P11, P12, P15, P16 | ➖ | Sin importes, inventario, pagos ni chatbot |
| P13, P14 | ✅ | Cambio y auditoría en la misma transacción; registros sin datos personales |
| P17–P19 | ✅ | R20 (menor) en P19 |
| P20 | ❌ | R1, R2 |
| P21, P22 | ✅ | R19 y R16 (menores) |

## Seguridad
| Herramienta (CI, `8e958a6`) | Resultado |
|---|---|
| gitleaks | ✅ 0, con la excepción EX1 |
| semgrep | ✅ 0 |
| `pnpm audit` y osv-scanner | ✅ 0; lockfile sin cambios |
| Contenedores | ➖ no aplica |

| Tema OWASP Top 10:2025 | Resultado | Evidencia |
|---|---|---|
| A01 Control de acceso | ❌ | Rutas, origen, IDOR y regreso correctos; R3 y R4 |
| A02 Configuración | ✅ | CSP y `no-store`; R15 (menor) |
| A03 Cadena de suministro | ✅ | Sin dependencias nuevas |
| A04 Criptografía | ✅ | scrypt con sal; en D1 solo el SHA-256 del token |
| A05 Inyección | ✅ | SQL enlazado y JSX escapado |
| A06 Diseño inseguro | ✅ | Límite atómico antes del hash; R14 (menor) |
| A07 Autenticación | ❌ | R3 |
| A08 Integridad | ✅ | Cambio y auditoría en un solo `batch` |
| A09 Registro y alertas | ✅ | Auditoría de solo anexar |
| A10 Condiciones excepcionales | ✅ | Falla cerrado; R7 (menor) |

Amenazas: TM1–TM6, TM8–TM11 y TM15 con control y prueba. TM7 incompleta (R3, R4); TM12, TM13 y TM14 con mejoras menores (R14, R11, R15).

## Observabilidad
- Eventos de auditoría de la spec emitidos y probados: sí (`test/audit.test.ts`); falta el fallo de auditoría en el alta (R11).
- Datos sensibles en logs del código tocado: ninguno (`test/auth-logs.test.ts`).
- `request_id` presente en los logs nuevos: sí, con `actor_id` si hay sesión.

## SEO
| Tema | Resultado | Evidencia |
|---|---|---|
| 1. Rastreo | ✅ | Fuera del mapa del sitio; `robots.txt` no las bloquea (decisión del usuario) |
| 2. Códigos y errores | ✅ | 302, 401 y 403 con página propia |
| 3. Indexación y canónica | ✅ | `noindex` y sin canónica; R16 (menor) |
| 4. Metadatos | ✅ | Título y descripción propios, un `h1` |
| 5. Sin JavaScript | ✅ | Contenido en el HTML del servidor |
| 6. Imágenes · 12. Íconos | ✅ | |
| 8. Datos estructurados | ✅ | Las públicas conservan los suyos |
| 10. Rendimiento | ✅ | `test-node/lighthouse.test.ts` en páginas públicas; en las privadas no se mide |
| 11. Entornos | no determinado | Sin staging ni producción |
- Sección "Descubribilidad" del plan aplicada: sí.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R1 | bloqueante | `public/js/acceso.js:12-15` | Al pulsar "Ver" el botón dice "Ocultar", pero se sigue anunciando "Ver contraseña" (WCAG 2.5.3). La prueba no mira el nombre en ese estado | Que nombre y texto cambien juntos, sin `aria-pressed`; probar el nombre en los dos estados |
| R2 | bloqueante | `public/styles/acceso.css:89-94`, `pages/panel/talon.tsx`, `pages/acceso/contrasena.tsx` | A 320 px (WCAG 1.4.10): en los paneles la marca queda debajo de "Menú" y el rol se corta ("Luis Ortega · E…"); en el talón y en la contraseña propia el aviso se sale de la hoja y hay 2 px de desplazamiento. Las pruebas miden a 390 y 1440 px | Que la barra y el encabezado bajen de renglón; recorrer las pantallas a 320 px midiendo desborde y encimados |
| R3 | importante | `routes/account.tsx:45-65`, `auth/users.ts:49-63` | Con contraseña temporal, una petición empezada antes de cerrar la sesión puede cambiar la contraseña después y pisar la nueva. Reproducido. Requiere haber entrado con la temporal anterior | Exigir en la transacción que la sesión que actúa siga vigente y que el cambio siga pendiente |
| R4 | importante | `audit/events.ts:34-35,48-49`, `routes/staff.tsx` | Lo mismo en "Personal": con la sesión de admin ya cerrada, un alta de admin en curso se completa. Reproducido. Desactivar o quitar el rol sí la detiene | Exigir la sesión vigente en la condición de la auditoría; probar alta, rol, estado y temporal |
| R5 | importante | `pages/acceso/sin-permiso.tsx:29-30` | El 403 siempre dice "solo para admin", también a un admin en `/cuenta` o a un cliente en `/empleado` | Texto que no dependa de un rol fijo; probar esos casos |
| R6 | importante | `test/staff.test.ts:194-199` | La prueba de los dos admin que se desactivan a la vez puede pasar sin la condición de la base; nadie prueba `conflict` | Llamar a `changeStaff` y `createStaff` con quien actúa ya sin permiso y con la cuenta desactualizada |
| R7 | menor | `routes/account.tsx:84-86`, `routes/auth.tsx:126-129,163-174`, `pages/acceso/no-disponible.tsx:27` | Si la base falla después de guardar, el 503 dice "no cambió nada" aunque sí cambió | Que la limpieza no haga fallar la respuesta y quitar esa frase del 503 |
| R8 | menor | `schemas/auth.ts:35` | Una contraseña larga con acentos separados se acepta al registrarse y se rechaza al entrar | Normalizar antes de contar |
| R9 | menor | `routes/auth.tsx:129` | Rehacer el hash de una temporal escrita sin guiones guardaría otro texto. Hoy no ocurre: hay un solo juego de parámetros | No rehacerlo si la contraseña es temporal |
| R10 | menor | `routes/account.tsx:45-64` | Quien entra antes de las 72 h puede poner su contraseña hasta 12 h después de vencida la temporal | Comprobar la vigencia también ahí |
| R11 | menor | `test/audit.test.ts:78`, `test/auth-login.test.ts`, `test/auth-abuse.test.ts:93` | Sin prueba: alta con la auditoría caída, contraseña común al reemplazar la temporal y marcado en un nombre dentro de "Personal". El código es correcto | Añadir los tres casos |
| R12 | menor | `routes/account.tsx:28` | "Contraseña guardada" sale con solo abrir `?aviso=contrasena` | Mostrarlo solo tras un cambio real |
| R13 | menor | `auth/users.ts:106`, `routes/staff.tsx:110` | Si quien da el alta deja de ser admin a la mitad, se le dice que el correo ya tiene cuenta | Distinguir los dos casos |
| R14 | menor | `routes/account.tsx:53-55` | Repetir la temporal como contraseña nueva calcula hashes sin límite | Aplicar el límite `password_user` |
| R15 | menor | `scripts/local-db.ts:30` | Los scripts son locales porque la configuración lo es hoy; no lo fuerzan | Pasar `remoteBindings: false` |
| R16 | menor | `pages/layout.tsx` | Las páginas privadas llevan etiquetas para compartir | Omitirlas |
| R17 | menor | `pages/panel/personal-acciones.tsx:93-97`, `panel/relacion.tsx:46`, `public/js/acceso.js` | Lector de pantalla: la consecuencia no está asociada a la pregunta, los avisos de resultado pueden no anunciarse y las personas del inicio de admin son `h2` | Asociar el texto, llevar el foco al aviso y usar `h3` |
| R18 | menor | `test-node/browser.ts:93`, `test-node/account-pages.test.ts:147` | axe ignora lo moderado y la visita de un empleado a `/admin` no comprueba qué página salió | Incluirlos |
| R19 | menor | `public/styles/acceso.css:289,292` | Medidas del círculo de rol escritas a mano, contra lo que dice `system.md` | Calcularlas con los tokens |
| R20 | menor | `auth/users.ts:9`, `scripts/create-admin.ts:12`, `scripts/seed-accounts.ts:13`, `auth/session.ts:26`, `auth/throttle.ts:49` | Duplicados: las 72 horas, la lista de roles y la conversión a hexadecimal | Una sola definición de cada uno |

## Preparación para release
- Rollback factible: sí. Las tablas nuevas se quedan y la versión anterior las ignora.
- Migraciones compatibles con la versión anterior: sí, solo se crean tablas.
- Docs actualizadas (architecture, deployment): sí. Los pendientes antes de publicar siguen en `docs/deployment.md`.

## Tareas añadidas
Aprobadas por el usuario el 2026-12-23.
- T057 y T058 ← R1 · T057 y T059 ← R2
- T063 y T064 ← R3, R10, R14 · T063 y T065 ← R4, R13 · T063 ← R6
- T066 y T067 ← R5 · T066 y T068 ← R7 · T063 y T068 ← R9 · T066 y T069 ← R12
- T070 ← R11 · T071 y T072 ← R8 · T073 y T074 ← R15

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-23.
- **R16** → roadmap: quitar de las páginas privadas las etiquetas para compartir
- **R17** → roadmap: asociar la consecuencia a la pregunta de confirmación, llevar el foco a los avisos de resultado y usar `h3` en las personas del inicio de admin
- **R18** → roadmap: incluir en axe los avisos moderados y comprobar qué página ve un empleado en `/admin`
- **R19** → roadmap: calcular con tokens el círculo de la opción de rol
- **R20** → roadmap: una sola definición de las 72 horas, los roles y la conversión a hexadecimal
