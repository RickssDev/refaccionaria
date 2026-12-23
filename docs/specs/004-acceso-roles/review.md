---
spec: 004-acceso-roles
verdict: approved
round: 2
date: 2026-12-23
base: b1f4420
head: 33e30c9
human_signoff: RickssDev 2026-12-23
---

# Review · 004 Acceso y roles

## Resumen
Aprobada, sin bloqueantes ni importantes abiertos. Los 15 hallazgos de la ronda 1 que el usuario pidió corregir (R1 a R15) están corregidos y comprobados. La ronda 2 encontró un importante y cuatro menores (R21 a R25), restos de esas correcciones, que se corrigieron en el momento. R16 a R20 quedan como pendientes, aceptados por el usuario.

Rango de esta ronda: `8e958a6..33e30c9`. El diff de `8e958a6..b0b1260` (60 KB) lo leyó un revisor independiente. El último tramo, `b0b1260..33e30c9` (R21 a R25), lo comprobó la sesión principal, que también lo escribió: no pasó por un revisor independiente. La ronda 1 revisó `b1f4420..8e958a6` ([history/review.r1.md](history/review.r1.md)).

Conteo: bloqueante 0 · importante 1 · menor 4 (los cinco corregidos)

## Verificación automática
| Comando | Resultado |
|---|---|
| Pruebas del Worker | ✅ 792/792 (486 + 306) |
| Pruebas de Node y navegador | ✅ 513, 4 omitidas; `node-cuentas` 20/20 en dos corridas |
| `pnpm lint` · `pnpm typecheck` · `pnpm build` | ✅ |
| `aidd.py validate` | ✅ 0 errores |
| `evaluate.mjs`, pantallas que cambiaron | ✅ salvo "Copiar contraseña" sin JavaScript (aceptado) |
| CI del PR 15 (`33e30c9`) | ✅ `validate`, `quality`, `security` |

La suite se ejecutó por partes, que juntas equivalen a `pnpm test`.

## Criterios de aceptación
| CA | Test | Estado | Nota |
|---|---|---|---|
| CA1 | `test/auth-signup.test.ts` | ✅ | |
| CA2 | `test/auth-password.test.ts`, `test/auth-temporary.test.ts`, `test-node/account-pages.test.ts` | ✅ | Que Chrome rellene la contraseña guardada: sin comprobar, aceptado por el usuario |
| CA3 | `test/auth-login.test.ts`, `test/auth-unavailable.test.ts` | ✅ | |
| CA4 | `test/auth-session.test.ts` | ✅ | |
| CA5 | `test/staff.test.ts`, `test/auth-temporary.test.ts`, `test/auth-revoked.test.ts` | ✅ | |
| CA6 | `test/staff.test.ts`, `test/auth-revoked.test.ts` | ✅ | |
| CA7 | `test/auth-session.test.ts`, `test/auth-revoked.test.ts`, `test/account-pages.test.ts` | ✅ | |
| CA8 | `test/access-matrix.test.ts`, `test/access-guard.test.ts`, `test/routes-registry.test.ts`, `test/account-pages.test.ts` | ✅ | |
| CA9 | `test/account-seo.test.ts` | ✅ | |
| CA10 | `test/auth-throttle.test.ts` | ✅ | |
| CA11 | `test/auth-login.test.ts`, `test/auth-throttle.test.ts` | ✅ | |
| CA12 | `test/auth-abuse.test.ts`, `test/auth-session.test.ts` | ✅ | |
| CA13 | `test/audit.test.ts`, `test/migrations.test.ts`, `test/auth-revoked.test.ts` | ✅ | |
| CA14 | `test/auth-logs.test.ts` | ✅ | |
| CA15 | `test-node/create-admin.test.ts`, `test-node/seed-accounts.test.ts`, `test-node/local-db.test.ts` | ✅ | |

## Conformidad con el plan
- Cambios fuera del plan: la cookie de un uso `__Host-aviso` y el log `auth.cleanup_failed`, por R12 y R7.
- Partes del plan sin implementar: ninguna.

## Constitution Check (sobre el código)
| Principio | Resultado | Evidencia |
|---|---|---|
| P1–P5, P7–P10, P13, P14, P17–P19, P21, P22 | ✅ | Como en la ronda 1; el código nuevo enlaza todo el SQL y no añade dependencias |
| P20 | ✅ | R1, R2 y R22 corregidos; 11 pantallas medidas a 320 px |
| P6, P11, P12, P15, P16 | ➖ | Sin despliegue, importes, inventario, pagos ni chatbot |

## Seguridad
| Herramienta (CI) | Resultado |
|---|---|
| gitleaks | ✅ 0, con la excepción EX1 |
| semgrep | ✅ 0 |
| `pnpm audit` y osv-scanner | ✅ 0; lockfile sin cambios |
| Contenedores | ➖ no aplica |

| Tema OWASP Top 10:2025 | Resultado | Evidencia |
|---|---|---|
| A01 Control de acceso · A07 Autenticación | ✅ | R3 y R4: la transacción exige la sesión que envió la petición (`auth/users.ts`, `audit/events.ts`) |
| A06 Diseño inseguro | ✅ | R14: límite también al reemplazar la temporal |
| A10 Condiciones excepcionales | ✅ | R7 y R24 |
| A02–A05, A08, A09 | ✅ | Como en la ronda 1; R15 corregido |

Amenazas: TM1 a TM15 con control y prueba.

## Observabilidad
- Eventos de auditoría de la spec emitidos y probados: sí, también con la auditoría caída en el alta.
- Datos sensibles en logs del código tocado: ninguno.
- `request_id` presente en los logs nuevos: sí.

## SEO
| Tema | Resultado | Evidencia |
|---|---|---|
| 1–6, 8, 10 y 12 | ✅ | Sin cambios desde la ronda 1; R16 queda como pendiente menor |
| 11. Entornos | no determinado | Sin staging ni producción |
- Sección "Descubribilidad" del plan aplicada: sí.

## Hallazgos
| ID | Severidad | Archivo:línea | Hallazgo | Estado |
|---|---|---|---|---|
| R21 | importante | `test-node/account-pages.test.ts` | La prueba a 320 px comparaba con un ancho que puede crecer con la página | Corregido (T075), con un control que mete un bloque de 340 px |
| R22 | menor | `public/styles/acceso.css` | Un nombre largo todavía cortaba el rol | Corregido (T076) |
| R23 | menor | `routes/account.tsx` | Dos cambios de contraseña a la vez: el segundo no decía que no se guardó | Corregido (T076) |
| R24 | menor | `routes/account.tsx` | Al reemplazar la temporal, el registro se escribía después de abrir la sesión y podía perderse | Corregido (T076) |
| R25 | menor | `test/auth-revoked.test.ts` | Dos condiciones del cambio de contraseña sin prueba | Corregido (T075) |

## Preparación para release
- Rollback factible: sí. Las tablas nuevas se quedan y la versión anterior las ignora.
- Migraciones compatibles con la versión anterior: sí, solo se crean tablas.
- Docs actualizadas (architecture, deployment): sí; también `security.md` y `observability.md`.

## Tareas añadidas
- T075 ← R21, R22, R23, R24, R25 · T076 ← R22, R23, R24. T057 a T074 ← ronda 1.

## Aceptados sin tarea
Aceptados por el usuario el 2026-12-23.
- **R16** → roadmap: quitar de las páginas privadas las etiquetas para compartir
- **R17** → roadmap: asociar la consecuencia a la pregunta de confirmación, llevar el foco a los avisos de resultado y usar `h3` en las personas del inicio de admin
- **R18** → roadmap: incluir en axe los avisos moderados y comprobar qué página ve un empleado en `/admin`
- **R19** → roadmap: calcular con tokens el círculo de la opción de rol
- **R20** → roadmap: una sola definición de las 72 horas, los roles y la conversión a hexadecimal
