---
spec: 005-google-recuperar-contrasena
verdict: changes_requested
round: 1
date: 2026-12-29
base: ea96b12
head: 113507d
human_signoff: pending
---

# Review · 005 Entrar con Google y recuperar la contraseña

## Resumen
Cumple la spec y el plan, sin bloqueantes. Dos abusos que el modelo de amenazas no recogía (R1, R2), un nombre que podía
llevar una dirección a un correo ajeno (R3) y tres puntos de accesibilidad y pruebas (R4 a R6) se corrigen antes de liberar,
por decisión del usuario (2026-12-29).
Conteo: bloqueante 0 · importante 6 · menor 14

Tres revisores sin parte en la implementación: Google (`opus`), correo y recuperación (`opus`) y accesibilidad (`sonnet`). El
diff pasa de 150 KB, así que se repartió por módulo, con los encargos de spec, seguridad, constitución y calidad juntos. Alcance,
SEO y preparación los revisó la sesión principal.

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` | ✅ Worker 1155 · Node 540 (4 omitidas) · navegador 154; segunda corrida en el PR #19, en verde |
| `pnpm lint`, `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs`, 18 páginas servidas por `pnpm dev` | ✅ 17 · `confirmar-correo` difiere solo en el correo de ejemplo que pide K8. No se midió sobre la build: no lleva la bandeja de correos |

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `google-login`, `google-client` | ✅ | con cuenta real, pendiente de la credencial; ver R10 |
| CA2 | `google-link` | ⚠ | faltaba probar la carrera de la unión sola: R6 |
| CA3 | `google-login`, `google-client` | ✅ |  |
| CA4 | `recover` | ✅ |  |
| CA5 | `recover`, `test-node/account-pages` | ✅ | R11 |
| CA6 | `recover-abuse` | ✅ | R12 |
| CA7 | `confirm-email` | ✅ | R4 |
| CA8 | `confirm-email` | ✅ | R15 |
| CA9 | `account-pages`, `recover` | ✅ | R4 |
| CA10 | `mail`, `recover`, `auth-session`, `staff`, `google-link` | ⚠ | avisos sin límite y nombre con dirección: R1, R3 |
| CA11 | `mail`, `local-mail`, `build-audit` | ✅ | R4 |
| CA12 | `recover-abuse` | ✅ |  |
| CA13 | `confirm-email`, `google-link`, `recover` | ⚠ | un atacante activo impedía recuperar: R2 |
| CA14 | `google-abuse` | ✅ |  |
| CA15 | `audit` | ✅ |  |
| CA16 | `recover-logs`, `mail` | ✅ | R7, R8 |

## Conformidad con el plan
- Cambios fuera del plan: ninguno. `fecha.ts`, `tsconfig.node.json`, `vite.config.ts` y `test/auth-temporary.test.ts` tienen su
  nota en `tasks.md`.
- Partes del plan sin implementar: ninguna. T072 y T073 son solo documentos.

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P1, P3, P4, P5 | ✅ | spec y ADR 0011 a 0013 aprobados; sin paquetes nuevos; secretos solo por variables |
| P2 Test primero | ✅ | pruebas por criterio; R6 y R12 completan las que faltaban |
| P6 | ➖ | sin despliegue en este cambio |
| P7, P8 | ✅ | `docs/deployment.md`, `test/migrations.test.ts` |
| P9, P10, P19 | ✅ | `test/access-matrix.test.ts`; zod en cada frontera, en `src/shared/schemas/auth.ts` |
| P11, P12, P15, P16 | ➖ | sin dinero, inventario, pagos ni chatbot |
| P13, P14 | ✅ | `test/audit.test.ts`, `test/recover-logs.test.ts` |
| P17 | ✅ | planes gratuitos; ver R1 |
| P18 | ⚠ | el modelo no recogía R1 y R2 |
| P20 | ⚠ | axe y teclado pasan; R4 y R5 |
| P21, P22 | ✅ | `mail-tokens.test.ts`; `noindex` en toda página nueva |

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks | ✅ sin fugas (job `security` del PR #19) |
| semgrep | ✅ 0 hallazgos, 5 reglas en 141 archivos |
| `pnpm audit` y osv-scanner | ✅ sin vulnerabilidades conocidas |
| contenedores | ➖ no aplica |

| Tema OWASP | Resultado | Evidencia |
|---|---|---|
| A01:2025 Control de acceso | ✅ | rutas declaradas; confirmar exige la sesión de esa cuenta |
| A02:2025 Configuración | ✅ | bandeja fuera de la build; `redact_query_string` activo |
| A03:2025 Componentes | ✅ | sin dependencias nuevas |
| A04:2025 Criptografía | ✅ | 32 bytes al azar; en D1 solo el SHA-256 |
| A05:2025 Inyección | ⚠ | SQL preparado y JSX escapa; R3 |
| A06:2025 Diseño inseguro | ⚠ | R1 y R2 |
| A07:2025 Autenticación | ✅ | `state`, `nonce` y PKCE; recuperar cierra sesiones y desconecta Google |
| A08:2025 Integridad | ✅ | origen comprobado en cada `POST` |
| A09:2025 Registro | ✅ | sin datos personales; R7 y R8 |
| A10:2025 Errores | ✅ | sin trazas; R11 |

## Observabilidad
- Eventos de auditoría de la spec emitidos y probados: sí, `staff.password_recovered` en `test/audit.test.ts`.
- Datos sensibles en logs del código tocado: ninguno.
- `request_id` presente en los logs nuevos: sí, `test/recover-logs.test.ts`.

## SEO
| Tema | Resultado | Evidencia |
|---|---|---|
| Indexación y canónica | ✅ | respuestas de `pnpm dev`: `/recuperar`, `/recuperar/nueva` y `/login/google/unir` con `noindex` en meta y cabecera, `no-store` y sin canónica |
| Títulos y descripciones | ✅ | propios en cada página |
| Mapa del sitio y rutas privadas | ✅ | ninguna ruta nueva en `sitemap.xml`; sin sesión, 302 a `/login`; URL inexistente, 404 |
- Sección "Descubribilidad" del plan aplicada: sí. La revisó la sesión principal, sin subagente: ninguna ruta indexable cambia.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Sugerencia |
|---|---|---|---|---|
| R1 | importante | `src/server/routes/account.tsx:115` | Los cambios correctos de contraseña no tenían límite y cada uno manda un aviso: con una cuenta abierta se llenaba un buzón o se gastaban los 100 correos del día | Limitarlos por cuenta (T075) |
| R2 | importante | `src/server/auth/users.ts:116` | Quien registra un correo ajeno podía anular, cambiando su contraseña, cada enlace de recuperar que pide el dueño | Cambiar la contraseña no anula el enlace de recuperar (T075) |
| R3 | importante | `src/server/mail/templates.tsx:17` | El "nombre" de una cuenta llegaba completo al saludo del correo: podía ser una dirección web | Saludar sin nombre si no es una palabra normal (T077) |
| R4 | importante | `src/server/routes/account.tsx:161` | Si "Enviar otra vez" o "Enviar enlace" fallan, "Mi cuenta" no decía nada y el recordatorio afirmaba el envío | Aviso de falla y texto que no lo afirme (T079) |
| R5 | importante | `public/styles/acceso.css:30` | Con colores forzados no se distinguía el paso actual de la recuperación | Marcarlo con el color de resalte (T081) |
| R6 | importante | `src/server/auth/google-accounts.ts:65` | La unión sin contraseña comprueba sus condiciones al escribir, pero ninguna prueba lo exigía (TM18) | Prueba condición por condición (T082) |
| R7 | menor | `src/server/routes/google.tsx:145` | Al unir, el rechazo por límite no decía de qué cuenta | T083 |
| R8 | menor | `src/server/routes/google.tsx:91` | Un alta o unión ya guardada quedaba solo como falla si no se abría la sesión | T083 |
| R9 | menor | `src/server/auth/google.ts:44` | Conversión a base64url repetida | T083 |
| R10 | menor | `src/server/pages/acceso/registro.tsx:36` | "Crear cuenta" no conserva la página que pedía entrar | roadmap |
| R11 | menor | `src/server/routes/recover.tsx:96` | Con la contraseña ya guardada, un fallo al cerrar la sesión del navegador daba 503 | T079 |
| R12 | menor | `src/server/auth/recovery.ts:20` | Las condiciones al escribir de la recuperación no tenían prueba directa | T074 |
| R13 | menor | `test/account-seo.test.ts:46` | Faltaba el caso de `/confirmar` | T082 |
| R14 | menor | `src/server/routes/recover.tsx:60` | "Enviar otro enlace" devolvía la misma página, sin decir que se pidió otro | T080 |
| R15 | menor | `src/server/routes/account.tsx:151` | Confirmar el correo no decía que quedó confirmado | T079 |
| R16 | menor | `src/server/pages/parts/pasos.tsx:13` | VoiceOver no anuncia como lista los pasos sin viñetas | T080 |
| R17 | menor | `src/server/pages/acceso/nueva.tsx:21` | Algunos gestores de contraseñas ignoran el correo en un campo oculto | roadmap |
| R18 | menor | `src/server/pages/acceso/campos.tsx:94` | Al unir, "Lo demás se quedó como lo escribiste" era falso: solo hay un campo | T080 |
| R19 | menor | `src/server/mail/templates.tsx:164` | El aviso mandaba a "Mi cuenta" por un enlace que solo está en "Entrar" | T077 |
| R20 | menor | `src/server/mail/templates.tsx:55` | Outlook de escritorio ignora el ancho máximo y el relleno del botón | roadmap |

## Preparación para release
- Rollback factible: sí; volver a la versión anterior del Worker y dejar la migración `0005`.
- Migraciones compatibles con la versión anterior: sí, con prueba.
- Docs actualizadas (architecture, deployment): sí.

## Tareas añadidas
- T074, T075 ← R1, R2, R12
- T076, T077 ← R3, R19
- T078, T079 ← R4, R11, R15
- T080 ← R14, R16, R18
- T081 ← R5
- T082 ← R6, R13
- T083 ← R7, R8, R9

## Aceptados sin tarea
- **R10** → roadmap: "Crear cuenta" no conserva la página que pedía entrar.
- **R17** → roadmap: comprobar con gestores de contraseñas el correo que va en un campo oculto.
- **R20** → roadmap: ancho y botón de los correos en Outlook de escritorio.
