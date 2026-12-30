---
status: proposed
updated: 2026-12-30
---

# Observabilidad y auditoría de Refaccionaria Web

Estado de cada capacidad: **presente** (instalada o declarada) · **configurada** (configurada para
este proyecto) · **en uso** (el código o la operación la ejercitan). Solo "en uso" cuenta como
cubierta. Logs y correlación están **en uso** desde la spec 001; el resto sigue propuesto.

## Resumen
| Capacidad | Herramienta | Estado | Evidencia |
|---|---|---|---|
| Logs de aplicación | logger JSON (`src/server/observability/logger.ts`) → `console` → Workers Logs | en uso | `test/logger.test.ts`, `test/request-id.test.ts` (001) |
| Agregación de logs | Workers Logs (plan gratuito; `observability.logs.enabled` en `wrangler.jsonc`) | configurada | sin entorno remoto todavía (RD1) |
| Correlación por petición | middleware `src/server/middleware/request-id.ts` (`X-Request-Id`) | en uso | `test/request-id.test.ts` (001) |
| Registro de auditoría | tabla `audit_events` solo anexada, con disparadores que rechazan cambios | en uso (cuentas, roles y productos) | `test/audit.test.ts` (004), `test/products-audit.test.ts` (007) |
| Métricas | panel de Cloudflare (peticiones, errores, CPU) | propuesta | — |
| Trazas distribuidas | — | no aplica (un solo Worker) | — |
| Alertas | TODO(init) | — | — |

## Logs
- Formato: JSON estructurado; campos obligatorios: `timestamp`, `level`, `request_id`,
  `actor_id` (si hay sesión), `message`, `context`.
- Nivel por entorno: local `debug` · staging `info` · producción `info`.
- Destino y retención: Workers Logs (retención del plan gratuito).
- Qué **nunca** se registra: nombres, correos, teléfonos y direcciones de clientes; salarios;
  contraseñas, tokens, cookies, secretos, cuerpos completos de petición, contenido de los
  mensajes del chatbot, cabeceras de firma de Mercado Pago. Cómo se enmascara: el logger recibe
  objetos y `redact()` (`src/shared/observability/redact.ts`) sustituye por `[redacted]` las
  claves sensibles (contraseña, token, secreto, cookie, autorización, firma, CP…) y los correos
  dentro de los textos.
- Implementado (001): `createLogger()` escribe una línea JSON con `timestamp`, `level`,
  `request_id`, `actor_id` (si se conoce), `message` y `context` enmascarado; el nivel sale de
  `LOG_LEVEL` (`info` si falta o no es válido). Es el único punto con `console` permitido por lint.
- Log por petición (`request-log.ts`): `request.completed` con método, ruta **sin query string**
  (puede llevar datos personales), estado y duración. Los errores no controlados dejan un log
  `error` saneado y la respuesta `{ error: { code, message } }` con `request_id`, sin trazas.
- Catálogo no disponible (spec 003): si D1 falla en una página del catálogo o en `/sitemap.xml`,
  `catalog.unavailable` de nivel `error` con `request_id` y `context: { route, error_name }` (la
  ruta registrada, p. ej. `/buscar`), nunca el mensaje del error, la consulta ni el texto buscado.
  La página responde 503 con WhatsApp. Prueba: `test/catalog-unavailable.test.ts`. La portada (`/`,
  spec 002) deja el mismo log, también si la base tarda más de 2 s (`TimeoutError`), pero responde 200
  sin productos: una alerta por 5xx no la detecta. Prueba: `test/home-unavailable.test.ts`.
- Acceso (spec 004), con `request_id` y sin correo, nombre, IP ni token. Prueba: `test/auth-logs.test.ts`.

| Evento | Nivel | Contexto |
|---|---|---|
| `auth.login` | info | `result` (`ok`, `failed`), `reason` si falló, `account_id` si se conoce |
| `auth.blocked` | warn | `scope`: correo, conexión, registro o contraseña |
| `auth.signup` | info | `result`, `account_id` si se creó |
| `auth.password_changed` | info | `account_id` |
| `access.denied` | warn | ruta registrada y `reason`: `no_login`, `role`, `origin` o `must_change` |
| `auth.unavailable` | error | ruta registrada y `error_name` |
| `auth.cleanup_failed` | warn | `error_name`: falló la limpieza posterior a una operación que sí se guardó |
| `auth.google` | info | `result` (`ok`, `created`, `linked`, `password_required`, `failed`), `reason` si falló, `account_id` si se conoce |
| `auth.recover_requested` | info | `result` (`sent`, `skipped`, `failed`), `reason` (`unknown_account`, `inactive`, `limit`), `account_id` si se conoce |
| `auth.recovered` | info | `result`, `reason` si el enlace no sirvió, `account_id` si se conoce |
| `auth.email_confirmed` | info | `result`, `reason` si falló (`invalid_link`, `other_account`), `account_id` |
| `mail.sent` | info | `kind` (`recuperar`, `confirmar`, `aviso`), `account_id` |
| `mail.failed` | error | `kind`, `account_id`, `error_name` y estado HTTP, sin la respuesta del proveedor |

- Los seis últimos son de la spec 005, sin datos de Google ni enlaces. `auth.blocked` admite también sus cuatro límites:
  `google_ip`, `recover_ip`, `recover_email` y `confirm_user` (también cambiar la contraseña más de 3 veces por hora). Los registros de Cloudflare guardan la dirección sin parámetros
  (`observability.redact_query_string`). Prueba: `test/recover-logs.test.ts`.

## Correlación
- Identificador por petición: cabecera `X-Request-Id`; se acepta del cliente si es un UUID válido
  o se genera; se devuelve en la respuesta y se añade al contexto de todos los logs de la petición
  y de los procesos que dispare (webhook, chatbot).
- En uso (001): `request-id.ts` valida con el esquema `RequestId` de `src/shared/schemas`, guarda
  el id en el contexto de Hono y lo devuelve en toda respuesta, incluidos estáticos, 404 y errores
  (`run_worker_first`).

## Registro de auditoría
Separado de los logs técnicos: responde **quién hizo qué, sobre qué, cuándo y con qué resultado**.
Eventos elegidos (decisión del usuario, 2026-12-03).

| Evento | Obligatorio | Campos |
|---|---|---|
| Cambio de precio o costo (`product.price_changed`; en uso, 007) | sí | actor, producto, antes → después en centavos, resultado, fecha |
| Movimiento de inventario (entrada, ajuste, devolución) | sí | actor, producto, cantidad, motivo, existencia antes → después, fecha |
| Alta, edición, ocultar o volver a mostrar un producto (`product.created`, `product.updated`, `product.hidden`, `product.shown`; en uso, 007) | sí | actor, producto, campos cambiados antes → después, resultado, fecha |
| Alta de una moto desde el panel (`moto.created`; en uso, 007) | sí | actor, marca, modelo y años, resultado, fecha |
| Venta / pedido pagado | sí | actor (o cliente), folio, total, método de pago, nº de operación, fecha |
| Cancelación o devolución | sí | actor, folio, motivo, importe, fecha |
| Pago de nómina semanal | sí | actor, empleado, periodo, importe, fecha |
| Registro o edición de gasto | sí | actor, concepto, importe antes → después, fecha |
| Alta, rol, desactivación, reactivación y contraseña temporal del personal (en uso, 004) | sí (decisión del usuario, 2026-12-23) | actor, cuenta, rol o estado antes → después, resultado, fecha |
| Recuperación de la contraseña de un empleado o admin (`staff.password_recovered`; en uso, 005) | sí | la propia cuenta como actor y afectada, resultado, fecha |
| Login exitoso y fallido | no: log técnico | `auth.login` |
| Acceso denegado (401/403) | no: log técnico | `access.denied` |

- Almacenamiento: tabla `audit_events` en la misma base; **solo anexado** (sin `UPDATE`/`DELETE`
  desde la aplicación; en D1 con triggers que lo rechazan) (P13).
- Retención: TODO(init) — por definir con el cliente (referencia: el SAT pide conservar la
  contabilidad 5 años).
- Quién puede leerlo: solo admin; cada consulta del registro también se audita.

## Métricas y alertas
| Métrica / alerta | Umbral | Canal |
|---|---|---|
| Tasa de errores 5xx | TODO | TODO |
| Webhooks de Mercado Pago rechazados | > 0 en 1 h | TODO |
| Gasto diario del chatbot | 80 % del tope | TODO |
| Correos que no salen (`mail.failed`) | > 0 en 1 h | TODO |
| Entradas con Google fallidas (`auth.google` con `failed`) | TODO | TODO |
| Latencia p95 de páginas públicas | < 500 ms | panel de Cloudflare |

## Brechas
### OB1 · Media — Logins, accesos denegados y cambios de rol no se auditaban
El usuario eligió al principio auditar solo dinero e inventario. ASVS 2 (V7/V16) espera registrar eventos de
autenticación; sin ellos no se puede investigar un acceso indebido.
Correcciones:
- OB1.a Registrar logins exitosos y fallidos y accesos denegados como log técnico estructurado (sin datos personales) — estado: mitigada (v0.4.0)
- OB1.b Confirmar con el usuario si se añaden a la auditoría formal — estado: mitigada (v0.4.0): el usuario eligió auditar solo cuentas y roles (2026-12-23)

## Brechas por confirmar
- Retención de auditoría y registros contables — depende de: acuerdo con el cliente — cómo confirmarla: preguntar al cliente y actualizar `.ai/project.yaml → observability.audit.retention`.
- Canal de alertas — depende de: qué usa el usuario (correo, Telegram, WhatsApp) — cómo confirmarla: preguntar antes de la primera salida a producción.

## No determinado
- Retención real de Workers Logs en el plan gratuito al momento de producción.
