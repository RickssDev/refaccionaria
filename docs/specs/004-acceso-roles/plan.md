---
spec: 004-acceso-roles
status: approved
constitution_version: 1.0.1
created: 2026-12-23
---

# Plan · 004 Acceso y roles

## Enfoque técnico
Las pantallas son páginas del Worker con JSX de Hono y formularios `POST`, como la tienda
([ADR 0008](../../adr/0008-paginas-de-cuenta-en-el-servidor.md)): funcionan sin JavaScript y el servidor decide
qué ve cada rol. La sesión es un token aleatorio en una cookie; en D1 solo se guarda su hash, y en cada
petición se leen de la cuenta el rol y el estado, así que un cambio vale al instante. Toda ruta privada se
registra con un permiso de una sola tabla compartida, y una prueba falla si una ruta no lo declara. Los
cambios de personal, su auditoría y el cierre de sesiones van en una misma transacción. El hash, las
sesiones y los límites están en [ADR 0009](../../adr/0009-autenticacion-propia.md).

## Constitution Check
| Principio | Resultado | Justificación / ajuste | Cómo se verifica |
|---|---|---|---|
| P1 Spec aprobada | ✅ | Spec y diseño aprobados el 2026-12-23 | manual: `python .ai/bin/aidd.py drift` |
| P2 Test primero | ✅ | Cada cambio tiene su test en Trazabilidad, que se escribe antes | manual: orden de `tasks.md` y `/review` |
| P3 Dependencias | ✅ | Ningún paquete nuevo. La lista de contraseñas comunes es un dato con licencia MIT (ADR 0009) | lint: `check-deps.mjs`; test: `test-node/deps.test.ts` |
| P4 Secretos | ✅ | No hay secretos nuevos: el token es aleatorio y la sal vive en D1. La contraseña del primer admin solo sale en la terminal | lint: gitleaks en `pnpm security`; test: `test-node/create-admin.test.ts` |
| P5 Arquitectura con ADR | ✅ | ADR 0008 (cambia "cuenta y paneles en SPA") y ADR 0009 | manual: `/analyze` |
| P6 Producción con aprobación | ✅ | Sin despliegue configurado; `/release` sigue exigiendo la aprobación | manual: `/release` |
| P7 Rollback | ✅ | Ver Rollout | manual: `/review` |
| P8 Migraciones | ✅ | `0004` solo crea tablas, índices y triggers, y añade una fila en `app_meta` | test: `test/migrations.test.ts` |
| P9 Autorización | ✅ | Permiso por ruta en un registro único. Las operaciones sin sesión responden 401 y con otro rol, 403; las páginas `GET` sin sesión redirigen a entrar (CA8, P9 1.0.1) | test: `test/access-guard.test.ts`, `test/access-matrix.test.ts`, `test/routes-registry.test.ts` |
| P10 Entrada validada | ✅ | Formularios, parámetros, identificadores y respuestas de los scripts con zod; SQL preparado con valores enlazados, también en `admin:crear` y `cuentas:prueba` | test: `test/auth-abuse.test.ts`, `test-node/create-admin.test.ts`; lint: regla de SQL existente en `src/` y semgrep en `scripts/` (`pnpm security`) |
| P11 Centavos | ➖ | Sin importes | — |
| P12 Existencias por movimientos | ➖ | Sin inventario | — |
| P13 Auditoría | ✅ | Crea `audit_events`, solo anexada, para cuentas de personal; las specs de dinero e inventario la reutilizan | test: `test/audit.test.ts` |
| P14 Logs | ✅ | Eventos con `request_id` e identificador interno, sin correo, nombre, IP ni token | test: `test/auth-logs.test.ts` |
| P15 Pagos | ➖ | Sin pagos | — |
| P16 Chatbot | ➖ | Sin chatbot | — |
| P17 Costo cero | ✅ | Todo en el Worker y D1. Riesgo abierto: el hash supera los 10 ms del plan gratuito; se mide antes de publicar y no se paga nada sin decisión del usuario | manual: medición en staging, lista "Antes de publicar" |
| P18 Vulnerabilidades y amenazas | ✅ | Modelo de amenazas abajo; `pnpm audit` sin vulnerabilidades (2026-12-23) | test: TM1–TM15; SCA en CI |
| P19 Contrato | ✅ | `src/shared/schemas/auth.ts` y `src/shared/auth/permissions.ts` son la única definición | test: `pnpm typecheck` |
| P20 Accesibilidad | ✅ | Etiquetas, errores anunciados, foco y teclado | test: axe en `test-node/account-pages.test.ts`; manual: recorrido con teclado a 390 y 1440 px |
| P21 Solo el sistema de diseño | ✅ | La primera tarea lleva al sistema los valores del acta | lint: stylelint; test: `test-node/tokens.test.ts`, `test-node/design-assets.test.ts` |
| P22 SEO técnico | ✅ | Páginas nuevas con `noindex` y fuera del mapa del sitio; las públicas no cambian de metadatos | test: `test/account-seo.test.ts` |

## Cambios por módulo
| Módulo | Cambio | Riesgo |
|---|---|---|
| `docs/design/system.md`, `docs/design/system.html`, `public/styles/tokens.css` | Primera tarea: tabla "Cambios a incorporar al sistema" de [design.md](design.md) | bajo |
| `migrations/0004_cuentas.sql` (nuevo) | Tablas `users`, `sessions`, `auth_attempts`, `auth_blocks` y `audit_events` | medio |
| `src/shared/schemas/auth.ts` (nuevo) | Rol, correo, nombre, contraseña nueva, formularios y filas de D1 | medio |
| `src/shared/auth/permissions.ts` (nuevo) | Tabla de permisos por rol (RS2.a) | alto: es el control de acceso |
| `src/server/auth/password.ts` (nuevo) | Hash, verificación y contraseña temporal. Solo importa `node:crypto`: así lo usan el Worker y los scripts de Node | alto |
| `src/server/auth/password-policy.ts`, `common-passwords.ts` (nuevos) | Reglas de la contraseña nueva y lista de comunes | medio |
| `src/server/auth/session.ts` (nuevo) | Crear, leer, renovar y cerrar sesiones; cookie | alto |
| `src/server/auth/throttle.ts` (nuevo) | Límites de intentos y de registros | alto |
| `src/server/auth/users.ts` (nuevo) | Consultas de cuentas, lista del personal y operaciones de personal con su auditoría | alto |
| `src/server/audit/events.ts` (nuevo) | Sentencia que anexa un evento, para usar en la misma transacción | medio |
| `src/server/middleware/access.ts` (nuevo) | `sameOrigin` para todo `POST` y `guard(permiso)`: sesión, contraseña pendiente y rol | alto |
| `src/server/routes/private-routes.ts` (nuevo) | Registro de rutas privadas con su permiso; única forma de darlas de alta | alto |
| `src/server/routes/auth.tsx`, `account.tsx`, `staff.tsx` (nuevos) | Entrar, registro y salir; cuenta, inicios y contraseña; "Personal" | medio |
| `src/server/routes/public-routes.ts` | Declara entrar y registro (`GET` y `POST`) y `POST /salir` | bajo |
| `src/server/pages/acceso/`, `pages/panel/`, `pages/panel-layout.tsx` (nuevos) | Pantallas del candidato c5 | medio |
| `src/server/pages/layout.tsx` | Enlace "Mi cuenta" y lema en dos líneas a 390 px; opción sin canónica | medio: lo usan todas las páginas |
| `src/shared/config/negocio.ts` | Zona horaria del negocio | bajo |
| `src/server/app.ts`, `src/server/env.ts` | Registro de rutas nuevas; actor de la sesión en el contexto; hash sustituible en pruebas | medio |
| `src/server/errors.ts`, `src/shared/schemas/error.ts` | Códigos `unauthorized`, `forbidden` y `too_many_requests` | bajo |
| `src/server/middleware/request-log.ts` | La línea final usa el logger vigente, con `actor_id` si hay sesión | bajo |
| `public/styles/acceso.css`, `public/js/acceso.js` (nuevos) | Estilos de c5; ver y copiar contraseña, evitar doble envío, foco en el error | bajo |
| `public/styles/catalogo.css` | Barra pública con "Mi cuenta" a 390 px | medio: cambia 002 y 003 |
| `scripts/create-admin.ts` (nuevo) | Primer admin (CA15) | alto |
| `scripts/seed-accounts.ts` (nuevo) | Cuentas de prueba, solo en la D1 local | medio |
| `package.json` | Comandos `admin:crear` y `cuentas:prueba` | bajo |
| `test/`, `test-node/` | Pruebas nuevas; ajuste de `migrations`, `routes-registry`, `catalog-pages`, `home-page` y `design-assets` | bajo |

No se toca `wrangler.jsonc`: la fecha de compatibilidad actual ya incluye `node:crypto`.

## Contratos y datos

### Migración `0004_cuentas.sql`
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,                      -- UUID v7
  email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'empleado', 'cliente')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  password_hash TEXT,                       -- NULL: cuenta solo de Google (005)
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
  temp_expires_at TEXT,                     -- solo con contraseña temporal
  email_verified_at TEXT,                   -- NULL: sin confirmar (005)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,              -- SHA-256 del token
  user_id TEXT NOT NULL REFERENCES users (id),
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE auth_attempts (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('login_email', 'login_ip', 'signup_ip', 'password_user')),
  key_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE auth_blocks (
  scope TEXT NOT NULL, key_hash TEXT NOT NULL, blocked_until TEXT NOT NULL,
  PRIMARY KEY (scope, key_hash)
);
CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  request_id TEXT,                          -- NULL: script de instalación
  actor_id TEXT,                            -- NULL: script de instalación
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  before_json TEXT, after_json TEXT,
  result TEXT NOT NULL CHECK (result IN ('hecho', 'rechazado'))
);
```
- Índices: `sessions(user_id)`, `sessions(expires_at)`, `auth_attempts(scope, key_hash, created_at)`,
  `auth_attempts(created_at)`, `audit_events(resource_type, resource_id, created_at)`.
- Triggers de `audit_events`: rechazan `UPDATE`, `DELETE` y un `INSERT` con un `id` que ya existe, porque
  `INSERT OR REPLACE` borraría la fila sin pasar por el de `DELETE`.
- `app_meta.throttle_salt`: 32 bytes aleatorios que crea la propia migración.

### Permisos (`src/shared/auth/permissions.ts`)
| Permiso | Cliente | Empleado | Admin |
|---|---|---|---|
| `cuenta:ver` | sí | no | no |
| `contrasena:cambiar` | sí | sí | sí |
| `panel_empleado:ver` | no | sí | sí |
| `panel_admin:ver` | no | no | sí |
| `personal:administrar` | no | no | sí |

### Rutas
| Ruta | Acceso | Respuesta |
|---|---|---|
| `GET /login` | pública | 200; con sesión, 302 a la página de su rol |
| `POST /login` | pública | 303 a su página; 401 "Correo o contraseña incorrectos"; 429 con la espera |
| `GET /registro` · `POST /registro` | pública | 200, o 302 a la página de su rol con sesión · 303 a `/cuenta`; 422 con errores por campo; 409 si el correo ya tiene cuenta; 429 |
| `POST /salir` | pública (cierra la sesión que llegue) | 303 a `/login`; sin sesión, lo mismo |
| `GET /cuenta` | `cuenta:ver` | 200 |
| `GET /contrasena` | `contrasena:cambiar` | 200 con contraseña temporal; si no, 302 a su página |
| `POST /contrasena` | `contrasena:cambiar` | 303 a su página con aviso; 422 con errores; 429 |
| `GET /empleado` | `panel_empleado:ver` | 200 |
| `GET /admin` | `panel_admin:ver` | 200 |
| `GET /admin/personal` | `personal:administrar` | 200; `?abrir=<id>` despliega acciones y `&confirmar=<acción>`, la pregunta |
| `GET /admin/personal/alta` · `POST /admin/personal/alta` | `personal:administrar` | 200 · 200 con la contraseña temporal; 422; 409 |
| `POST /admin/personal/:id/temporal` | `personal:administrar` | 200 con la contraseña temporal; 409 si es uno mismo o la cuenta está desactivada ("Reactívala primero") |
| `POST /admin/personal/:id/rol` · `POST /admin/personal/:id/estado` | `personal:administrar` | 303 a "Personal" con aviso; 409 si es uno mismo o quedaría sin admin |

Reglas comunes, en este orden. La 1 y la 5 valen también para las rutas públicas de acceso, que usan el mismo
`sameOrigin`; de la 2 a la 4 las aplica `guard(permiso)`:
1. **Origen** (todo `POST`): se acepta si `Sec-Fetch-Site` es `same-origin`;
   si falta esa cabecera, si el host de `Origin` es el de la petición. Si no, 403.
2. **Sesión:** sin sesión válida, `GET` → 302 a `/login?volver=<ruta>`; `POST` → 401 con la página de entrar
   y "Tu sesión terminó". Si llegó una cookie que ya no sirve, la página de entrar lo dice y la borra.
3. **Contraseña temporal:** `GET` → 302 a `/contrasena`; otro `POST` que no sea cambiarla o salir → 403.
4. **Rol:** sin permiso, 403 con la página "Sin permiso".
5. Respuesta con `Cache-Control: no-store`, también en `/login` y `/registro`.

- **Registro de rutas privadas:** `registerPrivate(app, tabla, manejadores)` recorre una tabla de método, ruta y
  permiso; la app usa `PRIVATE_ROUTES`. Un manejador sin fila en la tabla lanza un error al arrancar. Las pruebas
  del control de acceso le pasan su propia tabla.
- **Regreso (`volver`):** solo se usa si es exactamente una ruta `GET` del registro privado y el rol puede
  verla; en otro caso, la página del rol.
- **Cuenta inexistente o de cliente en `/admin/personal/:id/…`:** 404.
- **Entrar con datos mal formados** (vacíos, correo inválido o contraseña de más de 128 caracteres): 422 con el error
  junto al campo, sin consultar cuentas, calcular hash ni anotar intentos.
- **`POST /registro` con sesión abierta:** 303 a la página del rol, sin crear nada.
- **Dos altas o registros a la vez con el mismo correo:** se crea una cuenta y la otra petición recibe 409.
- **Regreso tras un 401 en un `POST`:** a la página `GET` del registro privado de la que salió (en "Personal",
  `/admin/personal`), no a la operación.
- **Cuerpo:** formularios de hasta 16 KB; más grande, 413. Los campos que el esquema no conoce (`role`, `id`)
  se ignoran en el registro y al cambiar la contraseña.
- **Base caída:** 503 con página propia; nunca se da acceso sin poder comprobarlo.
- **Bajo `/api` no hay rutas nuevas.** Los códigos de error nuevos quedan listos para los paneles en React.

### Contraseñas
- Se normalizan a NFKC y se cuentan caracteres: de 8 a 128. Se comparan sin mayúsculas con la lista de
  comunes, más el nombre del negocio y sus variantes: `refaccionaria`, `refaccionaria1`, `refaccionaria123`, `refacciones`, `refacciones123` y
  `motosycuatrimotos`. No se recortan espacios.
- Formato guardado: `scrypt$14$8$5$<sal>$<hash>`. Si los parámetros cambian, se rehace al entrar:
  después de crear la sesión y solo si la cuenta conserva el hash verificado, para no pisar una contraseña nueva.
- Temporal: 12 caracteres al azar en tres grupos (`K7TM-9QXR-4HVP`), de un alfabeto de 32 sin letras
  confusas (60 bits). Se aceptan minúsculas y sin guiones. Al poner la propia no se puede repetir la temporal, en
  ninguna de esas formas: 422 y sigue pendiente. Se muestra solo en la respuesta que la crea;
  recargar esa página vuelve a pedir la operación y el navegador avisa antes.

### Entrar, sin pistas
Siempre se calcula exactamente un hash: si la cuenta no existe o no tiene contraseña, contra uno de relleno.
Después se revisan estado y vigencia. Todos los fallos dan el mismo cuerpo y el mismo 401. El motivo real solo
va al log. El hash es síncrono: cada copia del Worker calcula uno a la vez y ocupa 16 MiB, no 16 por petición.

La sesión se crea con una condición: la cuenta sigue activa, con el mismo rol y con **el mismo hash que se
verificó**. Si cambió mientras tanto, responde como un fallo. Cambiar la contraseña usa la misma condición y, si no se
cumple, no cambia nada.

### Sesión
- Cookie `__Host-sesion`: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, con `Max-Age` de 30 días para clientes
  (se reenvía al renovar) y de 12 horas para el personal. Cerrar el navegador no cierra la sesión.
- Al entrar siempre se crea un token nuevo y se borra la sesión de la cookie que llegó.
- Clientes: vence a los 30 días del último uso; se renueva como mucho una vez por hora, para no escribir en
  cada visita. Personal: 12 horas desde que entró, sin renovarse.
- La consulta une la sesión con la cuenta y exige que esté activa.
- Poner la contraseña propia cierra todas las sesiones y abre una nueva. Cambiarla desde la cuenta cierra las
  demás y conserva la actual.

### Límites
| Caso | Clave | Límite | Espera |
|---|---|---|---|
| Entrar | correo | 5 fallos en 15 min | 15 min |
| Entrar | conexión | 20 fallos en 15 min | 15 min |
| Crear cuenta | conexión | 5 envíos válidos en 1 h | hasta que salga el más antiguo |
| Contraseña actual al cambiarla | cuenta | 5 fallos en 15 min | 15 min |

El intento se anota **antes** de calcular el hash y se retira solo si la entrada termina con una sesión creada: así, muchos
intentos a la vez no pasan el límite. Detalles:
- El bloqueo se escribe en la misma transacción que la anotación que llega al límite. Los que lleguen mientras
  los primeros siguen en proceso reciben 429.
- La contraseña correcta de una cuenta desactivada o con la temporal vencida cuenta como fallo, igual que los otros
  casos: si no, el bloqueo delataría el acierto. Al cambiar la contraseña se retira si el cambio se hizo.
- Al retirar una anotación, si con eso el conteo baja del límite, también el
  bloqueo. Cuatro fallos y un acierto no bloquean.

Un intento durante el bloqueo no se anota ni lo alarga, y no calcula
hash. En el registro también cuentan los envíos con un correo que ya existe, porque es la forma de averiguar
cuentas. La conexión es `CF-Connecting-IP` (en IPv6, los primeros 64 bits); si falta la cabecera, como en
local, una clave fija. Al
entrar se borran las anotaciones, los bloqueos y las sesiones ya vencidos.

### Cambios de personal
Una sola transacción (`batch` de D1) por operación, con la misma condición en cada sentencia: quien actúa es un
admin activo, la cuenta es de personal, no es la propia y el valor cambia de verdad. Cambiar la cuenta va al final,
porque después de hacerlo la condición ya no se cumpliría:
1. Anexar el evento a `audit_events`.
2. Borrar sus sesiones.
3. Cambiar la cuenta.

Como quien actúa debe ser un admin activo distinto del afectado, siempre queda al menos uno, incluso si dos
admin se desactivan a la vez. Si la auditoría falla, no cambia nada. Un intento sobre uno mismo queda como
`rechazado`. Si el valor ya era ese, se avisa y no se audita. Reactivar una cuenta con la temporal vencida la deja
pendiente, con el aviso de generar otra.

### Primer admin (`pnpm admin:crear`)
Pide nombre y correo, los valida con los esquemas compartidos y crea la cuenta con una contraseña temporal que se
muestra una vez en la terminal. A la base solo llega el hash. Escribe con consultas preparadas a través de
`getPlatformProxy` de Wrangler, sobre la misma D1 local que usa `pnpm dev`. Se niega si ya hay un admin, salvo el caso de abajo, y la propia
sentencia lo vuelve a comprobar. Queda en auditoría sin actor. No hay ruta web para esto.

Si ningún admin activo ha puesto su propia contraseña (por ejemplo, la temporal venció sin usarse), el mismo comando,
con el correo de esa cuenta, le genera otra temporal y lo audita. Con un admin en uso, siempre se niega.

Hoy solo existe el entorno local, así que rechaza `--remote` y `--env` con un mensaje. Al configurar el despliegue se
habilitará para producción con confirmación escrita; queda en "Antes de publicar".

### Pantallas
Sigue el candidato [c5](design/candidatos/) y las tres observaciones del acta. Estados y textos, los de la
tabla "Pantallas" de [design.md](design.md).

**Qué ve cada rol**
| Pantalla | Cliente | Empleado | Admin |
|---|---|---|---|
| Barra | tienda, con "Mi cuenta" | nombre, "Empleado", "Salir" | nombre, "Admin", "Salir" |
| Menú del panel | no tiene | Inicio, Ver la tienda | Inicio, Personal, Ver la tienda |
| Página de inicio | sus datos y cambiar contraseña | sus datos, fin de sesión y cambiar contraseña | quién puede entrar, sus datos y cambiar contraseña |
| `/empleado` | sin permiso | su inicio | la misma página, con su menú de admin |
| Sin permiso | "Volver a mi cuenta" | "Volver al inicio" | — |

- El enlace "Mi cuenta" del menú público apunta a `/login`, igual para todos: con sesión, redirige a la página
  del rol. Las páginas públicas no leen la sesión.
- Las horas se muestran en la zona del negocio (`America/Mexico_City`, en la configuración).
- Sin JavaScript no aparecen "Ver" ni "Copiar": los añade el script. El resto funciona igual.
- "Salir" es un formulario `POST`. Al volver atrás, `no-store` y el script obligan a pedir la página otra vez.

## Estrategia de pruebas
- **Worker (Vitest):** `test/auth-login.test.ts`, `auth-signup.test.ts`, `auth-password.test.ts`,
  `auth-session.test.ts`, `auth-throttle.test.ts`, `auth-abuse.test.ts`, `auth-logs.test.ts`,
  `auth-unavailable.test.ts`, `auth-performance.test.ts`, `access-guard.test.ts`, `access-matrix.test.ts`, `staff.test.ts`,
  `audit.test.ts`, `account-pages.test.ts` y `account-seo.test.ts`. La hora se inyecta para probar vencimientos
  sin esperar.
- **Hash en pruebas:** `createApp()` acepta un hash rápido que además cuenta sus llamadas. El real se prueba en
  `auth-password.test.ts` y `auth-performance.test.ts`.
- **Matriz de acceso:** recorre el registro de rutas privadas por cada rol y sin sesión, y compara con una
  copia de la tabla de la spec escrita en la prueba, no con la del código.
- **Control de acceso:** `access-guard.test.ts` prueba cada regla con una tabla propia, sin depender de las páginas.
- **Rendimiento:** 20 entradas y 20 registros, uno tras otro y cada uno desde otra conexión, y 10 entradas a la vez
  de cuentas y conexiones distintas sin error, con el hash real.
- **Node:** `test-node/create-admin.test.ts`, `test-node/seed-accounts.test.ts` y la lista de comunes en
  `test-node/common-passwords.test.ts` (10,000 entradas más las variantes, de 8 o más caracteres,
  sin repetidas). Los scripts también se ejecutan con su comando real sobre una D1 temporal.
- **Navegador:** `test-node/account-pages.test.ts`, en su propio grupo después de `lighthouse` para no
  compartir la D1 local: axe a 390 y 1440 px en cada pantalla, primera pantalla (K1, K2, K5, K6), foco del
  error, "Ver", "Copiar" y volver atrás tras salir.
- **Diseño:** `evaluate.mjs` con cada `design/criterios-<página>.json` sobre una copia servida del HTML real
  (con la sesión de prueba ya abierta), y comparación con c5. Las páginas públicas de 002 y 003 se vuelven a
  medir por el cambio de barra.

## Modelo de amenazas
Entradas externas: los formularios, la cookie, `volver`, los parámetros de "Personal", las cabeceras de origen
y de conexión, y los argumentos del script. Edición del OWASP Top 10: 2025.

| ID | Amenaza (STRIDE) | Categoría OWASP | Componente | Control | Test |
|---|---|---|---|---|---|
| TM1 | Spoofing: fuerza bruta o contraseñas filtradas, también con muchos intentos a la vez | A07:2025 Authentication Failures | `throttle.ts` | Límite por correo y conexión, anotado antes del hash; contraseñas comunes rechazadas | `test/auth-throttle.test.ts` |
| TM2 | Information disclosure: averiguar qué correos tienen cuenta al entrar, por texto, código, duración o bloqueo | A07:2025 Authentication Failures | `auth.tsx` | Misma respuesta y un hash en todos los casos; el bloqueo también cuenta correos inexistentes | `test/auth-login.test.ts` |
| TM3 | Elevation: registrarse o cambiarse a otro rol añadiendo campos | A01:2025 Broken Access Control | `schemas/auth.ts`, `users.ts` | El rol del registro es fijo; el esquema descarta campos ajenos | `test/auth-abuse.test.ts` |
| TM4 | Elevation: cliente o empleado abre u opera una ruta de otro rol, o una ruta nueva sale sin permiso | A01:2025 Broken Access Control | `access.ts`, `private-routes.ts` | Permiso obligatorio por ruta, comprobado en el servidor | `test/access-matrix.test.ts`, `test/routes-registry.test.ts` |
| TM5 | Elevation: actuar sobre la cuenta de otra persona cambiando el identificador | A01:2025 Broken Access Control | `account.tsx`, `staff.tsx` | La cuenta propia sale siempre de la sesión; "Personal" solo alcanza cuentas de personal | `test/auth-abuse.test.ts`, `test/staff.test.ts` |
| TM6 | Tampering: otro sitio lanza una operación con la sesión abierta, o hace entrar con una cuenta ajena | A01:2025 Broken Access Control | `access.ts` | Comprobación de origen en todo `POST` y `SameSite=Lax` | `test/auth-abuse.test.ts` |
| TM7 | Spoofing: fijar una sesión antes de entrar, o usar una copia después de salir | A07:2025 Authentication Failures | `session.ts` | Token nuevo al entrar, prefijo `__Host-`, borrado en el servidor; la sesión solo nace si la contraseña verificada sigue vigente | `test/auth-session.test.ts` |
| TM8 | Spoofing: `volver` manda a un sitio ajeno | A01:2025 Broken Access Control | `auth.tsx` | Solo rutas exactas del registro privado | `test/auth-abuse.test.ts` |
| TM9 | Information disclosure: robo de la base con contraseñas y sesiones | A04:2025 Cryptographic Failures | `password.ts`, `session.ts` | scrypt con sal; sesiones solo como hash | `test/auth-password.test.ts`, `test/auth-session.test.ts` |
| TM10 | Repudiation: un cambio de personal sin rastro, o rastro alterado | A09:2025 Security Logging and Alerting Failures | `users.ts`, `events.ts` | Misma transacción y triggers de solo anexar | `test/audit.test.ts` |
| TM11 | Information disclosure: correo, contraseña, IP o token en logs, direcciones o caché del navegador | A09:2025 Security Logging and Alerting Failures | logger, rutas | Lista cerrada de campos; datos solo por `POST`; `no-store` | `test/auth-logs.test.ts`, `test/account-seo.test.ts` |
| TM12 | DoS: agotar procesador o escrituras de D1 con intentos y registros, o con cuerpos enormes | A06:2025 Insecure Design | `throttle.ts`, rutas | Durante el bloqueo no hay hash ni escrituras; contraseña de hasta 128 caracteres; un hash a la vez por copia del Worker; cuerpo de hasta 16 KB; limpieza de vencidos | `test/auth-throttle.test.ts`, `test/auth-abuse.test.ts`, `test/auth-performance.test.ts` |
| TM13 | Tampering: marcado en el nombre o el correo que se ejecuta en "Personal" | A05:2025 Injection | páginas `.tsx` | JSX escapa el texto; CSP sin scripts en línea | `test/auth-abuse.test.ts` |
| TM15 | Tampering: nombre o correo con SQL en los scripts de instalación | A05:2025 Injection | `create-admin.ts`, `seed-accounts.ts` | zod y valores enlazados | `test-node/create-admin.test.ts` |
| TM14 | Elevation: crear un admin o cuentas con contraseña conocida en una base real | A02:2025 Security Misconfiguration | `create-admin.ts`, `seed-accounts.ts` | Solo desde la terminal y si no hay admin; las cuentas de prueba se niegan fuera de local | `test-node/create-admin.test.ts`, `test-node/seed-accounts.test.ts` |

## Trazabilidad
| Criterio de aceptación | Cambio(s) | Test(s) |
|---|---|---|
| CA1: registro de cliente, errores junto al campo y correo repetido | `auth.tsx`, `users.ts`, `pages/acceso/` | `test/auth-signup.test.ts` · verificación manual: `evaluate.mjs` con `criterios-registro.json` y `criterios-registro-error.json` contra c5 |
| CA2: reglas de contraseña, pegar y ver lo escrito | `schemas/auth.ts`, `common-passwords.ts`, `acceso.js` | `test/auth-password.test.ts`, `test-node/common-passwords.test.ts`, `test-node/account-pages.test.ts` |
| CA3: entrar, página del rol y regreso | `auth.tsx`, `session.ts` | `test/auth-login.test.ts` |
| CA4: salir, copia inservible, volver atrás y vencimientos | `session.ts`, `access.ts` | `test/auth-session.test.ts`, `test-node/account-pages.test.ts` (volver atrás) |
| CA5: alta de personal con contraseña temporal de 72 h | `staff.tsx`, `users.ts` | `test/staff.test.ts`, `test-node/account-pages.test.ts` (copiar) · verificación manual: `evaluate.mjs` con `criterios-personal-alta.json` y `criterios-personal-temporal.json` |
| CA6: desactivar, cambiar rol o generar temporal cierra sesiones; nunca sin admin | `users.ts` | `test/staff.test.ts` (incluye dos admin a la vez) |
| CA7: cambiar la contraseña propia | `account.tsx` | `test/auth-password.test.ts`, `test/auth-session.test.ts` |
| CA8: tabla de permisos y ruta sin permiso declarado | `permissions.ts`, `access.ts`, `private-routes.ts` | `test/access-guard.test.ts`, `test/access-matrix.test.ts`, `test/routes-registry.test.ts` |
| CA9: enlace "Mi cuenta" y páginas fuera de buscadores | `layout.tsx`, `catalogo.css` | `test/account-seo.test.ts`, `test/home-page.test.ts`, `test/catalog-pages.test.ts` · verificación manual: portada, catálogo y ficha a 390 y 1440 px contra c5 |
| CA10 (abuso): límites de intentos y de registros | `throttle.ts` | `test/auth-throttle.test.ts` |
| CA11 (abuso): misma respuesta en todos los fallos | `auth.tsx`, `password.ts` | `test/auth-login.test.ts` (cuerpo, código y número de hashes) |
| CA12 (abuso): rol, cuenta ajena, otro sitio, sesión fijada y regreso ajeno | `access.ts`, `session.ts`, `auth.tsx` | `test/auth-abuse.test.ts`, `test/auth-session.test.ts` |
| CA13: auditoría de cuentas de personal | `events.ts`, `users.ts`, `0004_cuentas.sql` | `test/audit.test.ts` |
| CA14: accesos en los registros técnicos | `auth.tsx`, `access.ts` | `test/auth-logs.test.ts` |
| CA15: primer admin | `create-admin.ts` | `test-node/create-admin.test.ts` · verificación manual: seguir el procedimiento de `docs/deployment.md` en local |
| TM1 | `throttle.ts` | `test/auth-throttle.test.ts` |
| TM2 | `auth.tsx` | `test/auth-login.test.ts` |
| TM3 | `schemas/auth.ts`, `users.ts` | `test/auth-abuse.test.ts` |
| TM4 | `access.ts`, `private-routes.ts` | `test/access-guard.test.ts`, `test/access-matrix.test.ts`, `test/routes-registry.test.ts` |
| TM5 | `account.tsx`, `staff.tsx` | `test/auth-abuse.test.ts`, `test/staff.test.ts` |
| TM6 | `access.ts` | `test/auth-abuse.test.ts` |
| TM7 | `session.ts` | `test/auth-session.test.ts` |
| TM8 | `auth.tsx` | `test/auth-abuse.test.ts` |
| TM9 | `password.ts`, `session.ts` | `test/auth-password.test.ts`, `test/auth-session.test.ts` |
| TM10 | `users.ts`, `events.ts` | `test/audit.test.ts` |
| TM11 | logger, rutas | `test/auth-logs.test.ts`, `test/account-seo.test.ts` |
| TM12 | `throttle.ts`, rutas | `test/auth-throttle.test.ts`, `test/auth-abuse.test.ts` |
| TM13 | páginas `.tsx` | `test/auth-abuse.test.ts` |
| TM15 | `create-admin.ts`, `seed-accounts.ts` | `test-node/create-admin.test.ts` |
| TM14 | `create-admin.ts`, `seed-accounts.ts` | `test-node/create-admin.test.ts`, `test-node/seed-accounts.test.ts` |
| Base caída: 503 y sin acceso | `access.ts`, rutas | `test/auth-unavailable.test.ts` |
| Qué ve cada rol: barra, menú y textos | `panel-layout.tsx`, `pages/panel/` | `test/account-pages.test.ts` |
| Sesión terminada, sin permiso, "Personal" sin empleados y confirmaciones | `pages/` | `test/account-pages.test.ts` · verificación manual: `evaluate.mjs` con los demás `criterios-<página>.json` contra c5 |
| Observaciones del acta (datos en la hoja, vigencia sin partir, talón en la contraseña propia) | `pages/`, `acceso.css` | `test/account-pages.test.ts` · verificación manual: capturas a 390, 900 y 1440 px |
| RNF: WCAG 2.2 AA con teclado | páginas | `test-node/account-pages.test.ts` (axe y foco) · verificación manual: recorrido con teclado a 390 y 1440 px |
| RNF: gestores de contraseñas | formularios | `test/account-pages.test.ts` (`autocomplete`) · verificación manual: guardar y rellenar con el gestor de Chrome |
| RNF: entrar y registrarse en menos de 2 s (p95) | `password.ts`, `throttle.ts` | `test/auth-performance.test.ts`, con el hash real |
| RNF: ninguna página nueva indexable; las públicas conservan sus metadatos | `layout.tsx` | `test/account-seo.test.ts`, `test/home-seo.test.ts`, `test/catalog-seo.test.ts` |
| RNF: costo cero | ADR 0009 | verificación manual: medir procesador en staging antes de publicar |

## Observabilidad
- **Logs nuevos** (con `request_id`; `actor_id` si hay sesión; nunca correo, nombre, IP ni token):

| Evento | Nivel | Contexto |
|---|---|---|
| `auth.login` | info | `result` (`ok`, `failed`), `reason` si falló, `account_id` si se conoce |
| `auth.blocked` | warn | `scope` (correo, conexión, registro o contraseña) |
| `auth.signup` | info | `result`, `account_id` si se creó |
| `auth.password_changed` | info | `account_id` |
| `access.denied` | warn | ruta registrada (sin identificadores) y `reason`: `no_login`, `role`, `origin` o `must_change` |
| `auth.unavailable` | error | ruta registrada y `error_name` |

- **Eventos de auditoría** (emitidos en `users.ts`, dentro de la transacción; prueba `test/audit.test.ts`):
  `staff.created`, `staff.role_changed`, `staff.deactivated`, `staff.reactivated` y
  `staff.temp_password_issued`. Llevan actor, cuenta, antes y después de rol o estado, resultado y fecha; nunca
  la contraseña, el correo ni el nombre.
- **Métricas y alertas:** `auth.blocked` y `auth.unavailable` quedan listos para alertar cuando haya canal.
- **Cómo se verifica tras el deploy:** sin despliegue configurado; en staging, entrar y fallar una vez, y ver
  `auth.login` con sus dos resultados y la fila de auditoría de un alta.

## Descubribilidad
| Ruta | Indexable | Título | Descripción | Canónica | Sitemap | Datos estructurados | Test |
|---|---|---|---|---|---|---|---|
| `/login` | no (acceso) | "Entra a tu cuenta · Refaccionaria" | propia | — | no | — | `test/account-seo.test.ts` |
| `/registro` | no (acceso) | "Crea tu cuenta · Refaccionaria" | propia | — | no | — | `test/account-seo.test.ts` |
| `/cuenta`, `/contrasena`, `/empleado`, `/admin`, `/admin/personal`, `/admin/personal/alta` | no (privadas) | el de cada pantalla | — | — | no | — | `test/account-seo.test.ts` |
| Portada, catálogo, fichas y búsqueda | sin cambios | sin cambios | sin cambios | sin cambios | sin cambios | sin cambios | `test/home-seo.test.ts`, `test/catalog-seo.test.ts` |

- `robots.txt` no cambia y no bloquea estas rutas, para que los buscadores lean su `noindex` (decisión del usuario,
  2026-12-23; reemplaza parte de 003 CA9). `test/account-seo.test.ts` lo fija.
- Renderizado: HTML del servidor también para cuenta y paneles de esta spec (ADR 0008).
- Imagen para compartir: no aplica en páginas privadas; entrar y registro usan la general.
- Brechas `SE` que atiende: ninguna.

## Rollout
- Feature flag: no aplica. Sin despliegue configurado (`deploy.strategy: none`) y nada depende todavía de las
  cuentas.
- Orden de despliegue, al configurarlo: migración `0004` → Worker → `pnpm admin:crear`.
- Compatibilidad: la versión anterior ignora las tablas nuevas.
- Rollback: `wrangler rollback`. Las tablas y sus datos se quedan; las páginas públicas no dependen de ellas.
- Antes de publicar (se añade a `docs/deployment.md`): spec 005, aviso de privacidad, medición del hash en
  Cloudflare (RD2.c), `admin:crear` para producción y límite de visitas para las rutas de acceso.
- Métricas a vigilar: peticiones terminadas por exceso de procesador en `/login` y `/registro`, 5xx,
  `auth.blocked` y escrituras diarias de D1.

## Decisiones (→ ADR si son arquitectónicas)
- **Hash seguro y medir antes de publicar** (decisión del usuario, 2026-12-23) →
  [ADR 0009](../../adr/0009-autenticacion-propia.md).
- **HTML del servidor para estas pantallas** (decisión del usuario, 2026-12-23) →
  [ADR 0008](../../adr/0008-paginas-de-cuenta-en-el-servidor.md). Cambia, solo para ellas, lo decidido el
  2026-12-03.
- **Una sola spec con 15 criterios** (decisión del usuario, 2026-12-23). Las tareas van en tres bloques:
  cuentas y sesión, permisos, y "Personal".
- **`/login` y no `/entrar`:** `docs/seo.md` ya reservaba `/login`, `/cuenta`, `/empleado` y `/admin`.
- **Límites en D1 y no en memoria:** cada copia del Worker tiene su memoria, y el conteo se perdería.
- **La sal de los límites vive en D1**, no como secreto: evita guardar IP y correos legibles en esas tablas.
  Quien robe la base podría probar IP contra ella; las filas duran como mucho una hora más un bloqueo desde la
  siguiente limpieza.
- **La contraseña actual también tiene límite** (no lo pide la spec): sin él, una sesión robada serviría para
  adivinarla.
- **Comprobado con una prueba de concepto el 2026-12-23:** en D1, si la auditoría falla se deshace la
  transacción, y dos admin que se desactivan a la vez dejan uno activo; scrypt corre en Vitest; Chrome acepta
  `__Host-sesion` en `http://localhost`, manda `Sec-Fetch-Site` en los formularios y, tras salir, volver atrás
  no muestra la página privada.
- **SQL de los scripts con valores enlazados**, en lugar del texto que arma `seed-catalog.ts` (/analyze A1). Comprobado
  el 2026-12-23: un nombre con comillas y SQL se guarda literal, y `wrangler d1` ve la fila en la misma base.
- **`password.ts` sin importaciones propias** (/analyze A7): Node exige la extensión y `tsc` la rechaza en el Worker.
- **Línea base de dependencias:** `pnpm audit` sin vulnerabilidades (2026-12-23).
- **Riesgos que atiende:** RS2.a, RS2.b, RS4.a, OB1.a y OB1.b, dentro; RS4.b, solo al entrar. RS2.c, RS4.c y la
  parte de RS4.b sobre recuperación quedan pendientes en sus destinos. RD2.a, RD2.b y RD2.c, fuera: la última se
  añade como pendiente a `docs/deployment.md`.

## Impacto en arquitectura
- `docs/architecture.md`: resumen y diagrama (cuenta y paneles), módulos de autenticación, auditoría, permisos,
  páginas y scripts, Datos, Autenticación y Migraciones.
- `docs/security.md`: RS2, RS4, superficie de ataque (`/login`, `/registro` y formularios en lugar de
  `/api/auth/*`) y scrypt como hash elegido.
- `docs/observability.md`: OB1, eventos de auditoría y logs nuevos; `.ai/project.yaml` → `audit.events`.
- `docs/deployment.md`: migración `0004`, primer admin, medición del hash y "Antes de publicar".
- `docs/seo.md`: renderizado de cuenta y paneles e inventario de rutas.

## Riesgos y mitigaciones
- **El hash no cabe en el plan gratuito** (medido: unos 130 ms en local; el plan garantiza 10 ms). Abierto
  hasta medirlo en Cloudflare. El módulo está aislado y los parámetros van con cada hash, así que moverlo a un
  Durable Object no obliga a cambiar contraseñas.
- **El único admin olvida su contraseña:** hasta la 005 no hay recuperación. Se recomienda crear un segundo
  admin; el procedimiento lo dice.
- **Bloquear a otra persona a propósito** con cinco fallos en su correo: es la contracara de CA10. Dura 15
  minutos y no cierra las sesiones abiertas. Aceptado por ahora (decisión del usuario, 2026-12-23).
- **Varias personas en una misma conexión** (red del taller) comparten el límite de 20 fallos y el de 5
  registros por hora. Se acepta; los aciertos no cuentan.
- **Un ataque desde muchas conexiones** puede gastar las 100,000 escrituras diarias de D1. Se frena con el
  límite de visitas de Cloudflare, antes de publicar.
- **El cambio de barra toca todas las páginas públicas:** las pruebas de 002 y 003 deben seguir en verde, y
  se vuelven a medir sus pantallas.
- **La temporal se entrega en mano:** quien la vea antes puede usarla. Vence a las 72 horas, y si otro la usa
  primero, la persona no podrá entrar y lo sabrá.
