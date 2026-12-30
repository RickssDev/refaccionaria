---
status: proposed
updated: 2026-12-30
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
- `0005_google_y_enlaces.sql` (spec 005) añade `users.google_sub` y la tabla `account_links`, y rehace `auth_attempts` conservando
  sus filas. La versión anterior del Worker funciona con ella. Orden: migración → variables → Worker.
- `0006_productos_panel.sql` (spec 007) añade `products.version`, con valor por defecto, y un índice (expand). La versión anterior del
  Worker no los lee. Orden: migración → Worker.

## Primer admin (spec 004)
Solo en la base de este equipo; nunca desde la página web.
1. `pnpm exec wrangler d1 migrations apply DB --local` (o `pnpm dev`, que las aplica al arrancar).
2. `pnpm admin:crear`: pide nombre y correo, y muestra una contraseña temporal **una sola vez**; vence en 72 horas.
3. `pnpm dev`, abre `/login`, entra con ese correo y la temporal, y pon tu propia contraseña.
4. Recomendado: en "Personal", da de alta un segundo admin. Si el único pierde su contraseña, nadie más puede darle otra.

Si la temporal venció sin usarse, repite el paso 2 con el mismo correo. Cuando un admin ya puso su contraseña,
el comando se niega. Para staging y producción aún no existe (ver "Antes de publicar").

Cuentas de prueba, una por rol y estado: `pnpm cuentas:prueba` (solo local; se puede repetir y las deja como nuevas).

## Entrar con Google (spec 005)
Sin credencial, el botón "Continuar con Google" no aparece y lo demás funciona igual. Es gratis y no pide tarjeta. Para
crearla:
1. Entra a `https://console.cloud.google.com` con la cuenta de Google que será dueña del proyecto y crea un proyecto nuevo.
2. Busca **Google Auth Platform** y pulsa **Comenzar**: nombre de la app `Refaccionaria`, tu correo de asistencia, público
   **Externo** y tu correo de contacto.
3. En **Público**, la app queda "En prueba". Agrega en **Usuarios de prueba** el Gmail con el que vas a probar.
4. En **Clientes** → **Crear cliente**, elige **Aplicación web**. En **URIs de redireccionamiento autorizados** agrega
   exactamente esta dirección, sin barra al final:

   ```
   http://localhost:5173/login/google/regreso
   ```

   Deja vacío "Orígenes autorizados de JavaScript".
5. Pulsa **Crear** y copia el ID y el secreto en ese momento: el secreto puede no volver a mostrarse.
6. En la carpeta del proyecto, copia `.dev.vars.example` como `.dev.vars` (si no existe) y pon los dos valores después de
   `GOOGLE_CLIENT_ID=` y `GOOGLE_CLIENT_SECRET=`. Git ignora ese archivo; no pegues el secreto en ningún otro lugar.
7. Reinicia `pnpm dev`, comprueba que use el puerto 5173 y abre `/login`: ya sale el botón.

Si Google dice `redirect_uri_mismatch`, la dirección del paso 4 no es idéntica o la tienda corre en otro puerto. Para
staging y producción se agrega otra dirección con su dominio (`https://<dominio>/login/google/regreso`), se pone `SITE_URL` y
los dos valores van con `wrangler secret`.

## Correos (spec 005, [ADR 0012](adr/0012-correo-transaccional.md))
En local ningún correo sale: se leen en `http://localhost:5173/correos-locales` y se borran al reiniciar. En los demás entornos
salen por Resend con `MAIL_API_KEY` y `MAIL_FROM`; sin ellas, o sin `SITE_URL`, no se envía nada y queda `mail.failed`.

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
- Spec 005: revertir el Worker basta y la migración `0005` se queda. Quien solo entra con Google no podría entrar mientras tanto;
  su cuenta se conserva. Para apagar solo Google, se quitan sus dos variables.
- Spec 006: revertir el Worker basta; solo cambian páginas y estáticos, sin migraciones ni datos.
- Spec 007: revertir el Worker basta y la migración `0006` se queda. Lo capturado se conserva y la tienda lo sigue mostrando. Un precio
  equivocado se corrige desde el panel o con el valor anterior de la auditoría (`product.price_changed`).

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
- [ ] El mismo límite de visitas para `/login`, `/registro` y `/contrasena` (spec 004), y para `/recuperar` y `/login/google`
      (spec 005): desde muchas conexiones aún se podrían agotar los 100 correos del día.
- [ ] Dominio propio verificado en Resend, `MAIL_API_KEY` y `MAIL_FROM`, con el seguimiento de aperturas y clics **apagado**
      (spec 005): si no, Resend cambiaría los enlaces de los correos.
- [ ] Credencial de Google con la dirección de regreso del dominio, app publicada ("En producción") y una entrada real
      comprobada: crear cuenta, volver a entrar y unir (spec 005). Con una cuenta real aún no se ha probado.
- [ ] Aviso de privacidad publicado: el registro ya guarda nombre y correo, y se usan Google y Resend. Google también pide su
      dirección para publicar la app.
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
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | opcional | ✓ | ✓ | `.dev.vars` · `wrangler secret` (en uso, 005): sin ellas no hay botón de Google |
| `ENVIRONMENT` | `local` | `staging` | `production` | `wrangler.jsonc` `vars` (en uso, 001) |
| `LOG_LEVEL` | `debug` | `info` | `info` | `wrangler.jsonc` `vars` (en uso, 001) |
| `SITE_URL` | vacío | vacío | URL canónica del dominio | `wrangler.jsonc` `vars` (en uso, 001): sin ella, todo lleva `noindex` también en producción y `robots.txt` responde `Disallow: /` (003); fuera de local tampoco hay Google ni correos (005) |
| `CLOUDFLARE_ENV` | — | `staging` | — | variable del comando `pnpm build`: con `staging`, la build lleva las imágenes al compartir de los datos de prueba (003) |
| `MAIL_API_KEY` / `MAIL_FROM` | — | ✓ | ✓ | `wrangler secret` (en uso, 005): Resend; en local no se usan |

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
