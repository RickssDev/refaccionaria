---
status: proposed
updated: 2026-12-03
---

# Despliegue de Refaccionaria Web

> Regla innegociable: ningún deploy a producción sin aprobación humana explícita.

Hoy no hay despliegue (`deploy.strategy: none`): todo corre en local. Este documento fija cómo
será (decisión del usuario, 2026-12-03).

## Entornos
| Entorno | URL | Rama / disparador | Aprobación | Datos |
|---|---|---|---|---|
| local | `http://localhost:8787` (`wrangler dev`) + túnel `cloudflared` para webhooks | cualquier rama | ninguna | ficticios; Mercado Pago sandbox |
| staging | TODO(init): `*.workers.dev` de staging | tag `vX.Y.Z-rc.N`, manual | el usuario | ficticios; Mercado Pago sandbox |
| prod | TODO(init): dominio del cliente | tag `vX.Y.Z`, manual | **humana** | reales |

## Plataforma e infraestructura
Cloudflare Workers + D1 + assets estáticos del Worker, plan gratuito. Configuración en
`wrangler.toml` (ruta protegida), un entorno de Wrangler por staging y producción.

## Pipeline
```mermaid
flowchart LR
  PR --> CI[validate + lint + test + build + seguridad] --> Staging --> Aprob{Aprobación humana} --> Prod
```
CI en GitHub Actions (`.github/workflows/ai-dd.yml`): se crea en la spec 001, cuando existan los
comandos reales. El despliegue es manual desde la máquina del usuario con `/release`.

## Cómo desplegar
```bash
# TODO(init): comandos reales en la spec 001. Propuesta:
pnpm exec wrangler deploy --env staging      # staging
pnpm exec wrangler deploy --env production   # producción, solo con aprobación
```

## Migraciones de base de datos
- `wrangler d1 migrations apply <db> --env <entorno>` **antes** de desplegar el código nuevo.
- Patrón: expand → migrate → contract (compatibles con la versión anterior, P8).

## Rollback
1. `wrangler rollback` a la versión anterior del Worker (o `wrangler deploy` del tag anterior).
2. Las migraciones son compatibles hacia atrás, así que no se revierten; si una no lo fuera, se
   restaura con D1 Time Travel (`wrangler d1 time-travel restore`) al momento previo.
- Tiempo estimado: < 5 minutos.


## Hotfix
- Rama: `hotfix/<slug>` desde el tag de producción `vX.Y.Z`.
- Staging: sí, smoke mínimo en staging.
- Vuelta a la rama principal: merge de la rama hotfix tras producción.

## Variables de entorno
| Nombre | dev | staging | prod | Dónde se configura |
|---|---|---|---|---|
| `ANTHROPIC_API_KEY` | ✓ | ✓ | ✓ | `.dev.vars` local · `wrangler secret` |
| `MP_ACCESS_TOKEN` | ✓ (sandbox) | ✓ (sandbox) | ✓ | `.dev.vars` · `wrangler secret` |
| `MP_WEBHOOK_SECRET` | ✓ | ✓ | ✓ | `.dev.vars` · `wrangler secret` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | ✓ | ✓ | ✓ | `.dev.vars` · `wrangler secret` |
| `SESSION_SECRET` | ✓ | ✓ | ✓ | `.dev.vars` · `wrangler secret` |
| `PUBLIC_BASE_URL` | ✓ | ✓ | ✓ | `wrangler.toml` `[vars]` |
| `MAIL_API_KEY` | ✓ | ✓ | ✓ | TODO(init): según el proveedor elegido |

(Solo nombres. Nunca valores.)

## Verificación post-deploy
- Health check: `GET /api/health` → 200 con versión.
- Smoke tests: landing y catálogo responden con HTML; login; carrito; pago sandbox (solo staging).
- Logs: Workers Logs / `wrangler tail` · Métricas: panel de Cloudflare · Alertas: TODO (ver [observability.md](observability.md)).
- Trazabilidad: busca por `request_id` una petición de los smoke tests y confirma que sus logs
  y eventos de auditoría llegan al destino esperado.

## Riesgos conocidos
### RD1 · Alta — No existen staging ni producción todavía
Los entornos remotos no se han creado; los webhooks solo se prueban vía túnel.
Correcciones:
- RD1.a Crear los entornos `staging` y `production` en `wrangler.toml` y sus bases D1 — estado: pendiente
- RD1.b Probar el flujo de pago sandbox completo en staging antes de la primera salida a producción — estado: pendiente

### RD2 · Media — Límites del plan gratuito de Cloudflare
CPU por petición y operaciones diarias de D1 pueden agotarse con el chatbot o picos de tráfico.
Correcciones:
- RD2.a Medir CPU del chatbot y del webhook en staging y documentar el margen — estado: pendiente
- RD2.b Degradación controlada: si se agota el límite, el chatbot responde con contacto humano — estado: pendiente
