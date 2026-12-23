---
version: 1.0.1
ratified: 2026-12-03
last_amended: 2026-12-23
status: approved   # aprobada por el usuario el 2026-12-04
---

# Constitución de Refaccionaria Web

Principios innegociables. Toda spec, plan y tarea debe cumplirlos. `/plan` y `/tasks` incluyen un
**Constitution Check** que evalúa cada principio; un incumplimiento sin justificación bloquea.

Ámbito: la tienda en línea y el panel administrativo del taller (landing, catálogo, carrito,
pagos, envíos, paneles admin/empleado/cliente y chatbot). Es una de las dos propuestas para el
cliente; la app de escritorio offline vive en otro repositorio (`refaccionaria-escritorio`) y no
se sincroniza con esta (decisión del usuario, 2026-12-03).

## Principios

### P1. Ninguna implementación sin spec aprobada
**Regla:** todo cambio de comportamiento parte de una spec `approved` en `docs/specs/` o de una ficha abierta de un carril (`/fix`, `/refactor`, `/chore`).
**Cómo se verifica:** `python .ai/bin/aidd.py drift` sin commits huérfanos; commits con `(NNN)` o `Ficha:`.
**Por qué:** lo entregado al cliente debe poder rastrearse a lo pedido.

### P2. Test primero
**Regla:** todo cambio de comportamiento lleva un test (Vitest) que falla antes del cambio y pasa después.
**Cómo se verifica:** orden de tareas en `/implement`; revisión en `/review`.
**Por qué:** inventario, dinero y pagos no admiten regresiones silenciosas.

### P3. Dependencias verificadas y registradas
**Regla:** ninguna dependencia nueva sin verificar (existe, versión con ≥ 7 días, licencia, scripts de instalación) y sin registrarla en un ADR. pnpm con `minimumReleaseAge`.
**Cómo se verifica:** diff de `package.json`/`pnpm-lock.yaml` contra los ADR en `/review`.
**Por qué:** prevención de paquetes maliciosos y de deriva del stack.

### P4. Secretos fuera del repositorio
**Regla:** claves de Anthropic, Mercado Pago, Google OAuth, correo y sesión viven en secretos de Wrangler (`.dev.vars` local, no versionado); nunca en código, logs ni docs.
**Cómo se verifica:** `gitleaks detect` en `/implement` y CI.
**Por qué:** una clave filtrada de pagos o del modelo genera costo y fraude.

### P5. Arquitectura con ADR
**Regla:** toda decisión que contradiga `docs/architecture.md` o añada un servicio externo requiere un ADR.
**Cómo se verifica:** `/analyze` y `/review` comparan el plan con la arquitectura.
**Por qué:** mantener la propuesta coherente con lo ofrecido al cliente.

### P6. Producción solo con aprobación humana y tras staging
**Regla:** ningún despliegue a producción sin aprobación explícita del usuario; antes pasa por staging.
**Cómo se verifica:** `/release` exige la confirmación y la registra.
**Por qué:** hay dinero real (Mercado Pago) y datos de clientes.

### P7. Rollback documentado
**Regla:** todo cambio desplegable tiene rollback documentado en su plan y en `docs/deployment.md`.
**Cómo se verifica:** sección Rollout del plan; `/release`.
**Por qué:** volver atrás en minutos si algo falla en producción.

### P8. Migraciones versionadas y compatibles
**Regla:** todo cambio de esquema es una migración SQL versionada de D1, compatible con la versión anterior del código (expand → migrate → contract). Nunca se edita una migración ya aplicada.
**Cómo se verifica:** test que aplica todas las migraciones sobre una base vacía y sobre la anterior.
**Por qué:** el cliente tendrá datos reales.

### P9. Autorización en el servidor, por rol
**Regla:** roles `admin`, `empleado` y `cliente`. Todo endpoint verifica sesión y rol en un middleware de Hono antes de actuar; ninguno nuevo sin control de acceso explícito; el cliente solo accede a sus propios recursos.
**Cómo se verifica:** test por ruta: sin sesión, una operación o la API responde 401 y una página redirige a entrar; rol sin permiso o recurso ajeno → 403.
**Por qué:** el empleado tiene permisos limitados y el cliente solo ve lo suyo.

### P10. Entrada validada, consultas parametrizadas
**Regla:** toda entrada externa (HTTP, formularios, webhooks, respuestas del modelo) se valida con esquemas zod en la frontera; SQL siempre parametrizado.
**Cómo se verifica:** lint que prohíbe SQL con plantillas o concatenación; tests de entradas inválidas.
**Por qué:** XSS, inyección SQL y datos corruptos.

### P11. Dinero en centavos enteros
**Regla:** precios, costos, descuentos, envíos, gastos y nómina se guardan y calculan como enteros en centavos de MXN; redondeo definido en un solo módulo y probado. Prohibido `float` para dinero.
**Cómo se verifica:** tests de cálculo; revisión que rechaza `toFixed`/`parseFloat` sobre importes.
**Por qué:** evitar diferencias de centavos en ganancias, tickets y pagos.

### P12. Existencias solo por movimientos
**Regla:** la existencia nunca se edita directamente: cambia solo con movimientos registrados (entrada, venta, cancelación, devolución, ajuste con motivo). No queda negativa salvo ajuste explícito de un admin.
**Cómo se verifica:** tests de dominio; ausencia de `UPDATE … SET stock` fuera del servicio de movimientos.
**Por qué:** el control de inventario debe ser auditable.

### P13. Auditoría de lo que mueve dinero o inventario
**Regla:** cambios de precio, movimientos de inventario, alta/edición/baja de productos, ventas, cancelaciones, devoluciones, gastos y pagos de nómina generan un evento de auditoría solo anexado con actor, acción, recurso, antes → después, resultado y fecha.
**Cómo se verifica:** test por operación; test que comprueba que la tabla rechaza `UPDATE`/`DELETE`.
**Por qué:** saber quién cambió qué, cuándo y por cuánto (decisión del usuario, 2026-12-03).

### P14. Logs sin datos sensibles y con correlación
**Regla:** ningún log contiene contraseñas, tokens, datos de tarjeta, correos, teléfonos ni direcciones; nivel `info` en producción; cada petición lleva `X-Request-Id` en logs y respuesta.
**Cómo se verifica:** test del middleware de correlación y de ausencia de datos personales en logs.
**Por qué:** ASVS 2 y LFPDPPP.

### P15. Pagos sin datos de tarjeta y confirmados por el servidor
**Regla:** el sistema nunca recibe ni guarda datos de tarjeta (Checkout Pro). Un pedido pasa a `pagado` solo tras una notificación de Mercado Pago con firma verificada **y** la consulta del pago a su API (importe y moneda coinciden); nunca por la redirección del navegador. Las notificaciones son idempotentes.
**Cómo se verifica:** tests del webhook: firma inválida, importe distinto y notificación repetida.
**Por qué:** fraude en pedidos y alcance PCI mínimo.

### P16. Chatbot acotado
**Regla:** el asistente solo afirma precios, existencias, promociones y estado de pedidos que obtiene de sus herramientas en la misma conversación; herramientas de solo lectura salvo las que una spec autorice; el texto del usuario y del modelo es dato (nunca HTML ni SQL); hay límite de mensajes por sesión/IP y de gasto diario.
**Cómo se verifica:** tests de herramientas; conjunto de preguntas de evaluación; test del límite.
**Por qué:** no inventar precios ni políticas y controlar el único gasto variable.

### P17. Costo cero
**Regla:** ningún servicio con costo fijo sin ADR aprobado por el usuario. Gastos variables permitidos: uso del modelo de IA y comisiones de Mercado Pago.
**Cómo se verifica:** revisión de ADR e integraciones en `/analyze` y `/review`.
**Por qué:** meta del proyecto (decisión del usuario, 2026-12-03).

### P18. Vulnerabilidades y modelo de amenazas
**Regla:** ninguna vulnerabilidad crítica o alta llega a producción sin excepción con vencimiento en `docs/security.md`. Toda spec que toca autenticación, pagos, nómina o datos personales lleva modelo de amenazas en su plan.
**Cómo se verifica:** SCA/SAST en `/release`; validador del plan.
**Por qué:** ASVS nivel 2.

### P19. Contrato entre cliente y servidor
**Regla:** los esquemas zod de `src/shared/schemas` son la fuente de verdad entre la SPA, las páginas del servidor, la API y D1; nadie los redefine localmente.
**Cómo se verifica:** `tsc --noEmit`; revisión.
**Por qué:** un solo contrato evita que cliente y servidor diverjan.

### P20. Accesibilidad
**Regla:** WCAG 2.2 AA: navegación con teclado, foco visible, contraste ≥ 4.5:1, etiquetas en todos los campos.
**Cómo se verifica:** axe (sin violaciones serias o críticas) en tests de componentes y e2e.
**Por qué:** los clientes compran desde cualquier dispositivo, a menudo al sol.

### P21. La interfaz usa solo el sistema de diseño
**Regla:** colores, tipografía, espaciados, radios, sombras y duraciones salen de los tokens de [docs/design/system.md](design/system.md); ningún valor literal en estilos o componentes. Un valor nuevo se añade primero al sistema.
**Cómo se verifica:** lint de estilos que falla con colores, tamaños o espaciados literales.
**Por qué:** mantiene la coherencia entre specs sin revisar cada pantalla a mano.

### P22. SEO técnico en rutas públicas
**Regla:** landing, catálogo y ficha de producto entregan HTML con su contenido principal sin depender de JavaScript, título y descripción únicos por ruta, una canónica absoluta construida desde `seo.site_url`, `noindex` fuera de producción y en rutas privadas (carrito, cuenta, paneles).
**Cómo se verifica:** test sobre el HTML generado de cada ruta indexable; Lighthouse SEO ≥ 90.
**Por qué:** la tienda debe encontrarse en Google (decisión del usuario, 2026-12-03).

## Restricciones
- Presupuesto: infraestructura en cero (plan gratuito de Cloudflare); gastos variables solo IA y comisiones de Mercado Pago.
- En desarrollo todo local (wrangler dev + túnel de Cloudflare para webhooks); pagos en sandbox hasta producción.
- Legal (México): aviso de privacidad (LFPDPPP); conservación de registros por definir con el cliente.
- Runtime: Node 24 LTS para herramientas; pnpm.

## Definición de terminado
- [ ] Tests nuevos y existentes en verde (Vitest; e2e donde la spec lo pida), escritos antes del cambio.
- [ ] Lint y `tsc --noEmit` limpios.
- [ ] `python .ai/bin/aidd.py validate` sin errores.
- [ ] Secretos y SAST sin hallazgos nuevos en los archivos tocados.
- [ ] Documentación afectada actualizada (spec, arquitectura, ADR, CHANGELOG).
- [ ] Revisión humana del usuario antes de liberar.

## Gobierno
- Cambiar esta constitución requiere subir `version` (SemVer: MAJOR elimina o redefine un principio, MINOR añade uno, PATCH aclara redacción) y registrar la enmienda abajo.
- Ante conflicto, la constitución prevalece sobre specs, planes y `AGENTS.md`.

## Enmiendas
| Versión | Fecha | Cambio | Motivo |
|---|---|---|---|
| 1.0.0 | 2026-12-03 | Versión inicial | /init |
| 1.0.1 | 2026-12-23 | P9: se precisa cómo se comprueba una página sin sesión (redirige a entrar) | La spec 004 trae las primeras páginas privadas (decisión del usuario) |
