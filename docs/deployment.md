---
status: proposed
updated: 2026-12-23
---

# Despliegue de Refaccionaria Web

> Regla innegociable: ningún deploy a producción sin aprobación humana explícita.

Hoy no hay despliegue (`deploy.strategy: none`): todo corre en local. Este documento fija cómo
será (decisión del usuario, 2026-12-03).

## Entornos
| Entorno | URL | Rama / disparador | Aprobación | Datos |
|---|---|---|---|---|
| local | `http://localhost:5173` (`pnpm dev`: Vite + Worker, D1 local) + túnel `cloudflared` para webhooks | cualquier rama | ninguna | ficticios; Mercado Pago sandbox |
| staging | TODO(init): `*.workers.dev` de staging | tag `vX.Y.Z-rc.N`, manual | el usuario | ficticios; Mercado Pago sandbox |
| prod | TODO(init): dominio del cliente | tag `vX.Y.Z`, manual | **humana** | reales |

## Plataforma e infraestructura
Cloudflare Workers + D1 + assets estáticos del Worker, plan gratuito. Configuración en
`wrangler.jsonc` (ruta protegida), un entorno de Wrangler por staging y producción (se añaden al
configurar el despliegue, RD1.a).

- `run_worker_first: true`: todas las peticiones, incluidos los archivos estáticos, pasan por el
  Worker para llevar cabeceras de seguridad, `request_id` y `noindex`. Cada archivo estático
  cuenta como una invocación del Worker en el consumo del plan gratuito (RD2; /analyze A21).
- Sin telemetría de Wrangler (`send_metrics: false`) ni mapas de código subidos
  (`upload_source_maps: false`; Vite con `build.sourcemap: false`).
- Fuera de la spec 001: el túnel y los webhooks de Mercado Pago (objetivo 3 del
  [roadmap](roadmap.md)) y los eventos de login (objetivo 2).

## Pipeline
```mermaid
flowchart LR
  PR --> CI[validate + lint + test + build + seguridad] --> Staging --> Aprob{Aprobación humana} --> Prod
```
CI en GitHub Actions (`.github/workflows/ai-dd.yml`) en cada `push` y `pull_request` a `main`, con
tres jobs en paralelo (`timeout-minutes: 10`, `permissions: contents: read`, acciones fijadas por
SHA):

| Job | Qué corre |
|---|---|
| `validate` | `aidd.py validate` y `aidd.py drift` |
| `quality` | `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` |
| `security` | `pnpm security`: gitleaks, semgrep, `pnpm audit` y osv-scanner en Docker (imágenes por digest) |

`main` está protegida: exige PR con los tres checks en verde y la rama al día, también para
administradores; sin force-push ni borrado. El despliegue es manual desde la máquina del usuario
con `/release`.

En local, los mismos comandos: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, y
`pnpm security` con Docker encendido.

## Cómo desplegar
```bash
# Aún sin entornos remotos (RD1.a). Cuando existan:
pnpm build
pnpm exec wrangler deploy --env staging      # staging
pnpm exec wrangler deploy --env production   # producción, solo con aprobación
```

## Migraciones de base de datos
- `wrangler d1 migrations apply <db> --env <entorno>` **antes** de desplegar el código nuevo.
- Patrón: expand → migrate → contract (compatibles con la versión anterior, P8).
- `0002_catalogo.sql` (spec 003) solo crea tablas, índices y disparadores (expand): la versión
  anterior del Worker no las usa.
- `0003_ventas_por_fecha.sql` (spec 002) solo crea un índice sobre los movimientos (expand).
- `0004_cuentas.sql` (spec 004) solo crea tablas, índices y disparadores (expand). Orden: migración → Worker → primer admin.

## Primer admin (spec 004)
Solo en la base de este equipo; nunca desde la página web.
1. `pnpm exec wrangler d1 migrations apply DB --local` (o `pnpm dev`, que las aplica al arrancar).
2. `pnpm admin:crear`: pide nombre y correo, y muestra una contraseña temporal **una sola vez**; vence en 72 horas.
3. `pnpm dev`, abre `/login`, entra con ese correo y la temporal, y pon tu propia contraseña.
4. Recomendado: en "Personal", da de alta un segundo admin. Si el único pierde su contraseña, nadie más puede darle otra.

Si la temporal venció sin usarse, repite el paso 2 con el mismo correo. Cuando un admin ya puso su contraseña,
el comando se niega. Para staging y producción aún no existe (ver "Antes de publicar").

Cuentas de prueba, una por rol y estado: `pnpm cuentas:prueba` (solo local; se puede repetir y las deja como nuevas).

## Datos de prueba del catálogo (spec 003)
- Local: `pnpm dev` los carga solo (`predev`: migraciones → `scripts/seed-catalog.ts` →
  `scripts/og-images.ts --demo`). La carga no hace nada si la base ya tiene productos.
- Staging: `node scripts/seed-catalog.ts --remote --env staging` tras las migraciones, y la build
  con `CLOUDFLARE_ENV=staging` para que lleve las imágenes al compartir de esos productos.
- Producción: **nunca**. El script se niega con `--env production` y con `--remote` sin
  `--env staging`; la build de producción solo deja `og/portada.png` y `og/catalogo.png`, y el Worker excluye las
  filas `is_demo` aunque existieran.

## Rollback
1. `wrangler rollback` a la versión anterior del Worker (o `wrangler deploy` del tag anterior).
2. Las migraciones son compatibles hacia atrás, así que no se revierten; si una no lo fuera, se
   restaura con D1 Time Travel (`wrangler d1 time-travel restore`) al momento previo.
- Tiempo estimado: < 5 minutos.
- Spec 003: revertir el Worker basta (las tablas del catálogo quedan sin uso y no estorban); los
  datos de prueba de staging se quedan, porque los movimientos de inventario no se borran.
- Spec 002: revertir el Worker basta; vuelve la página "en construcción" y la búsqueda solo por texto.
  El índice de `0003` puede quedarse.
- Spec 004: revertir el Worker basta; las páginas públicas no dependen de las cuentas. Las tablas de `0004` y sus datos se quedan.
- Spec 006: revertir el Worker basta; solo cambian páginas y estáticos, sin migraciones ni datos.

## Antes de publicar (primera salida a producción)
- [ ] Datos reales del negocio en `src/shared/config/negocio.ts` (dirección, horario, teléfono, WhatsApp,
      servicios y destacados) y `datosDePrueba: false`: también los leen los buscadores.
- [ ] Las funciones que la portada promete ya existen: envío por código postal, pago en línea y apartado
      (objetivo 3 del [roadmap](roadmap.md)).
- [ ] Fotos propias en lugar de las 8 de tipos de pieza y las 2 siluetas de muestra, o volver a leer su licencia
      (`docs/specs/006-rediseno-visual/design/img/LICENCIAS.md`).
- [ ] El cliente confirma el uso de los logotipos de "Marcas de moto"; el de Vento no tiene licencia publicada. Para
      quitar uno se borra su archivo de `public/img/marcas/` y queda el nombre escrito.
- [ ] Los tipos del menú (`tipos` en `src/shared/config/negocio.ts`) existen como categorías en la base real: uno que
      falte daría 404.
- [ ] Límite de visitas en Cloudflare o caché corta de `/`: un abuso podría gastar la cuota diaria de D1 (002/R21).
- [ ] El mismo límite de visitas para `/login`, `/registro` y `/contrasena` (spec 004).
- [ ] Spec 005: entrar con Google y recuperar la contraseña por correo.
- [ ] Aviso de privacidad publicado: el registro ya guarda nombre y correo.
- [ ] RD2.c: procesador y memoria del hash de contraseñas medidos en Cloudflare.
- [ ] `admin:crear` para producción: hoy solo trabaja con la base de este equipo.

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
| `ENVIRONMENT` | `local` | `staging` | `production` | `wrangler.jsonc` `vars` (en uso, 001) |
| `LOG_LEVEL` | `debug` | `info` | `info` | `wrangler.jsonc` `vars` (en uso, 001) |
| `SITE_URL` | vacío | vacío | URL canónica del dominio | `wrangler.jsonc` `vars` (en uso, 001): sin ella, todo lleva `noindex` también en producción y `robots.txt` responde `Disallow: /` (003) |
| `CLOUDFLARE_ENV` | — | `staging` | — | variable del comando `pnpm build`: con `staging`, la build lleva las imágenes al compartir de los datos de prueba (003) |
| `MAIL_API_KEY` | ✓ | ✓ | ✓ | TODO(init): según el proveedor elegido |

(Solo nombres. Nunca valores.)

## Verificación post-deploy
- Health check: `GET /api/health` → 200 con versión.
- Smoke tests: portada (con "Lo que más se pide") y catálogo responden con HTML; `GET /sitemap.xml` con URL absolutas
  (producción con `SITE_URL`) y `GET` del `og:image` de una ficha → 200 (staging); login; carrito;
  pago sandbox (solo staging).
- Logs: Workers Logs / `wrangler tail` · Métricas: panel de Cloudflare · Alertas: TODO (ver [observability.md](observability.md)).
- Trazabilidad: busca por `request_id` una petición de los smoke tests y confirma que sus logs
  y eventos de auditoría llegan al destino esperado.

## Riesgos conocidos
### RD1 · Alta — No existen staging ni producción todavía
Los entornos remotos no se han creado; los webhooks solo se prueban vía túnel.
Correcciones:
- RD1.a Crear los entornos `staging` y `production` en `wrangler.jsonc` y sus bases D1 — estado: pendiente
- RD1.b Probar el flujo de pago sandbox completo en staging antes de la primera salida a producción — estado: pendiente

### RD2 · Media — Límites del plan gratuito de Cloudflare
CPU por petición y operaciones diarias de D1 pueden agotarse con el chatbot o picos de tráfico.
Correcciones:
- RD2.a Medir CPU del chatbot y del webhook en staging y documentar el margen — estado: pendiente
- RD2.b Degradación controlada: si se agota el límite, el chatbot responde con contacto humano — estado: pendiente
- RD2.c Medir en Cloudflare el procesador y la memoria de scrypt al entrar y registrarse (16 MiB por hash) antes de publicar — estado: pendiente
