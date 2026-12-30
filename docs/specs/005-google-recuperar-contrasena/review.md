---
spec: 005-google-recuperar-contrasena
verdict: approved
round: 2
date: 2026-12-29
base: 113507d
head: 60b9f81
human_signoff: RickssDev 2026-12-30
---

# Review · 005 Entrar con Google y recuperar la contraseña

## Resumen
Los 17 hallazgos que el usuario decidió corregir están corregidos y probados; los otros 3 van al roadmap. Los revisó un
subagente sin parte en la implementación (`opus`), por lectura; confirmó los 17 y halló dos menores (R21, R22), ya corregidos en
T084 y comprobados por la sesión principal. Las herramientas de seguridad del CI aún no han corrido sobre este commit: deben pasar en el PR #19
antes de `/release`.
Conteo de hallazgos nuevos: bloqueante 0 · importante 0 · menor 2, corregidos. Ronda anterior: [review.r1.md](history/review.r1.md).

## Verificación automática
| Comando | Resultado |
|---|---|
| `pnpm test` | ✅ Worker 1179 · Node 540 (4 omitidas) · navegador 155; las de navegador, dos veces |
| `pnpm lint`, `pnpm typecheck` | ✅ |
| `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs` | ✅ en las 7 páginas que cambiaron; las demás no se tocaron desde la ronda 1 |

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `google-login`, `google-client` | ✅ | con cuenta real, pendiente de la credencial; ver R10 |
| CA2 | `google-link` | ✅ | R6 corregido |
| CA3 | `google-login`, `google-client` | ✅ |  |
| CA4 | `recover` | ✅ |  |
| CA5 | `recover`, `test-node/account-pages` | ✅ | R11 |
| CA6 | `recover-abuse` | ✅ | R12 |
| CA7 | `confirm-email` | ✅ | R4 |
| CA8 | `confirm-email` | ✅ | R15 |
| CA9 | `account-pages`, `recover` | ✅ | R4 |
| CA10 | `mail`, `recover`, `auth-session`, `staff`, `google-link` | ✅ | R1 y R3 corregidos |
| CA11 | `mail`, `local-mail`, `build-audit` | ✅ | R4 |
| CA12 | `recover-abuse` | ✅ |  |
| CA13 | `confirm-email`, `google-link`, `recover` | ✅ | R2 corregido |
| CA14 | `google-abuse` | ✅ |  |
| CA15 | `audit` | ✅ |  |
| CA16 | `recover-logs`, `mail` | ✅ | R7, R8 |

## Conformidad con el plan
- Cambios fuera del plan: uno, decidido por el usuario (2026-12-29): cambiar la contraseña ya no anula el enlace de recuperar
  (nota de T075).
- Partes del plan sin implementar: ninguna.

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
| P18 | ✅ | R1 y R2 corregidos, con su control comprobado rompiéndolo |
| P20 | ✅ | axe, teclado y colores forzados |
| P21, P22 | ✅ | `mail-tokens.test.ts`; `noindex` en toda página nueva |

## Seguridad
| Herramienta | Resultado |
|---|---|
| gitleaks | pendiente en este commit; ✅ en `113507d` (job `security` del PR #19) |
| semgrep | pendiente en este commit; ✅ 0 hallazgos en `113507d` |
| `pnpm audit` y osv-scanner | ✅ `pnpm audit` limpio; osv-scanner, pendiente en este commit (dependencias sin cambios) |
| contenedores | ➖ no aplica |

| Tema OWASP | Resultado | Evidencia |
|---|---|---|
| A01:2025 Control de acceso | ✅ | rutas declaradas; confirmar exige la sesión de esa cuenta |
| A02:2025 Configuración | ✅ | bandeja fuera de la build; `redact_query_string` activo |
| A03:2025 Componentes | ✅ | sin dependencias nuevas |
| A04:2025 Criptografía | ✅ | 32 bytes al azar; en D1 solo el SHA-256 |
| A05:2025 Inyección | ✅ | SQL preparado, JSX escapa y el saludo filtra el nombre |
| A06:2025 Diseño inseguro | ✅ | R1 y R2 corregidos |
| A07:2025 Autenticación | ✅ | `state`, `nonce` y PKCE; recuperar cierra sesiones y desconecta Google |
| A08:2025 Integridad | ✅ | origen comprobado en cada `POST` |
| A09:2025 Registro | ✅ | sin datos personales |
| A10:2025 Errores | ✅ | sin trazas |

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
Nuevos:

| ID | Severidad | Archivo:línea | Hallazgo | Estado |
|---|---|---|---|---|
| R21 | menor | `src/server/mail/templates.tsx:23` | "Ma. Elena" recibía "Hola, Ma.." y la prueba lo daba por bueno | corregido en T084 |
| R22 | menor | `test/auth-throttle.test.ts` | La prueba de los cambios simultáneos aceptaba cero avisos | corregido en T084 |

Seguimiento de la ronda 1:

| ID | Severidad | Hallazgo | Estado |
|---|---|---|---|
| R1 | importante | Los cambios correctos de contraseña no tenían límite y cada uno manda un aviso: con una cuenta abierta se llenaba un buzón o se gastaban los 100 correos del día | corregido en T075 |
| R2 | importante | Quien registra un correo ajeno podía anular, cambiando su contraseña, cada enlace de recuperar que pide el dueño | corregido en T075 |
| R3 | importante | El "nombre" de una cuenta llegaba completo al saludo del correo: podía ser una dirección web | corregido en T077 |
| R4 | importante | Si "Enviar otra vez" o "Enviar enlace" fallan, "Mi cuenta" no decía nada y el recordatorio afirmaba el envío | corregido en T079 |
| R5 | importante | Con colores forzados no se distinguía el paso actual de la recuperación | corregido en T081 |
| R6 | importante | La unión sin contraseña comprueba sus condiciones al escribir, pero ninguna prueba lo exigía (TM18) | corregido en T082 |
| R7 | menor | Al unir, el rechazo por límite no decía de qué cuenta | corregido en T083 |
| R8 | menor | Un alta o unión ya guardada quedaba solo como falla si no se abría la sesión | corregido en T083 |
| R9 | menor | Conversión a base64url repetida | corregido en T083 |
| R10 | menor | "Crear cuenta" no conserva la página que pedía entrar | aceptado → roadmap |
| R11 | menor | Con la contraseña ya guardada, un fallo al cerrar la sesión del navegador daba 503 | corregido en T079 |
| R12 | menor | Las condiciones al escribir de la recuperación no tenían prueba directa | corregido en T074 |
| R13 | menor | Faltaba el caso de `/confirmar` | corregido en T082 |
| R14 | menor | "Enviar otro enlace" devolvía la misma página, sin decir que se pidió otro | corregido en T080 |
| R15 | menor | Confirmar el correo no decía que quedó confirmado | corregido en T079 |
| R16 | menor | VoiceOver no anuncia como lista los pasos sin viñetas | corregido en T080 |
| R17 | menor | Algunos gestores de contraseñas ignoran el correo en un campo oculto | aceptado → roadmap |
| R18 | menor | Al unir, "Lo demás se quedó como lo escribiste" era falso: solo hay un campo | corregido en T080 |
| R19 | menor | El aviso mandaba a "Mi cuenta" por un enlace que solo está en "Entrar" | corregido en T077 |
| R20 | menor | Outlook de escritorio ignora el ancho máximo y el relleno del botón | aceptado → roadmap |

## Preparación para release
- Rollback factible: sí; volver a la versión anterior del Worker y dejar la migración `0005`.
- Migraciones compatibles con la versión anterior: sí, con prueba.
- Docs actualizadas (architecture, deployment): sí.

## Tareas añadidas
- T084 ← R21, R22

## Aceptados sin tarea
- **R10** → roadmap: "Crear cuenta" no conserva la página que pedía entrar.
- **R17** → roadmap: comprobar con gestores de contraseñas el correo que va en un campo oculto.
- **R20** → roadmap: ancho y botón de los correos en Outlook de escritorio.
