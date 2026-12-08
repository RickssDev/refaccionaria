# Refaccionaria Web

Tienda en línea y panel administrativo de un taller de motos y cuatrimotos: landing, catálogo
con búsqueda por moto y nº de parte, carrito ("nota"), promociones, envíos por CP, pagos con
Mercado Pago, paneles admin/empleado/cliente y chatbot. Etapa: MVP, todo en local. Es una de dos
propuestas; la app offline está en el repo `refaccionaria-escritorio` y no se sincroniza con esta.

> Antes de cualquier cambio lee [docs/constitution.md](docs/constitution.md). Si algo aquí
> contradice la constitución, prevalece la constitución.

## Stack
TypeScript · Cloudflare Workers + Hono · React/Vite · D1 · pnpm · Vitest · Mercado Pago Checkout
Pro · Google OIDC · Vercel AI SDK + Claude Haiku 5.5 · tipo: `fullstack`

## Comandos
```bash
pnpm install        # instalar (pnpm 12; versiones exactas y ≥ 7 días, ADR 0004)
pnpm dev            # aplica migraciones a D1 local y levanta Vite + Worker
pnpm test           # Vitest: pruebas del Worker (test/) y de Node (test-node/)
pnpm lint           # check-deps (ADR 0004) + ESLint + Stylelint
pnpm typecheck      # wrangler types + tsc -b
pnpm build          # build de producción (dist/)
pnpm security       # gitleaks, semgrep, pnpm audit y osv-scanner en Docker (requiere Docker)
```

## Flujo de trabajo
1. `/specify` → spec en `docs/specs/NNN-<slug>/spec.md`
   - Con pantallas: `/design-spec NNN` → criterios de diseño, ciclo de candidatos y `design.md` aprobado
2. `/plan` → `plan.md` con Constitution Check
3. `/tasks` → `tasks.md`
4. `/analyze` → verificación independiente de consistencia → `analysis.md`
5. `/implement` → solo tareas aprobadas, una a la vez, con tests
6. `/review` → contra spec, plan y constitución → `review.md`
7. `/release` → versión, changelog, staging y, con tu aprobación, producción

Trabajo que no añade comportamiento (carriles ligeros, ficha en `docs/changes/`): `/fix` para un
bug (`--hotfix` en producción), `/refactor` para deuda sin cambio de comportamiento, `/chore` para
dependencias, configuración y docs. Si el cambio crece o toca contratos, datos o seguridad, pasa
al flujo completo. `/sync` concilia lo que se hizo fuera del flujo.

Usa `/clarify` para cerrar ambigüedades de una spec antes de aprobarla. Sistema de diseño:
`/design-spec system`. Sitio público: `/seo audit` para re-auditar el SEO técnico. Estado de todas las specs:
`python .ai/bin/aidd.py status`.

No implementes sin spec aprobada o ficha abierta de un carril. No hagas commit sin que pasen `pnpm test` y `pnpm lint`.
Nunca despliegues a producción sin aprobación explícita; sigue [docs/deployment.md](docs/deployment.md).
Nunca escribas secretos en el código, los logs ni los docs.

## Reglas y estilo
- Dinero siempre en centavos enteros (P11); existencias solo por movimientos (P12).
- Esquemas zod en `src/shared/schemas`; nadie los redefine (P19).
- Archivos y carpetas en `kebab-case`; componentes React en `PascalCase`; identificadores en inglés, textos de UI en español (MX).
- Errores: la API responde `{ error: { code, message } }` con `request_id`; nunca filtra trazas.
- Commits: Conventional Commits (`feat(012): T003 …`); SemVer y `CHANGELOG.md` (Keep a Changelog).
- La revisión de diseño la hace cada skill por su cuenta (plugin `design` de Anthropic no habilitado).

## Mapa del repositorio
| Ruta | Contenido |
|---|---|
| `src/` | Worker, páginas, API, chatbot y SPA (se crea en la spec 001) |
| `migrations/` | Migraciones de D1 (spec 001) |
| `docs/` | Constitución, arquitectura, specs, ADRs, diseño, seguridad, SEO |
| `.ai/` | Configuración del flujo AI-DD y validador `aidd.py` |

## Documentación
- [Constitución](docs/constitution.md) — principios innegociables
- [Arquitectura](docs/architecture.md)
- [Despliegue](docs/deployment.md) — entornos, deploy y rollback
- [Seguridad](docs/security.md) — datos sensibles, auth, herramientas y excepciones
- [Observabilidad](docs/observability.md) — logs, correlación, auditoría, métricas y alertas
- [Sistema de diseño](docs/design/system.md) — tokens y componentes · [vista](docs/design/system.html)
- [SEO técnico](docs/seo.md) — URL canónica, rutas indexables y brechas
- [Roadmap](docs/roadmap.md) — etapa actual y objetivos
- [Specs](docs/specs/README.md)
- [ADRs](docs/adr/)
- [Plantillas](docs/templates/)
