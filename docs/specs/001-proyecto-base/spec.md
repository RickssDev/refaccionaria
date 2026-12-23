---
id: 001
slug: proyecto-base
status: released
released: v0.1.0 (2026-12-09)
created: 2026-12-04
extends: []
---

# 001 · Proyecto base

## Problema
El repositorio solo tiene documentación: no se puede instalar, levantar, probar ni revisar nada,
y `/plan` e `/implement` no tienen comandos reales con qué verificar. Además, todas las specs
siguientes (catálogo, carrito, pagos, chatbot) necesitan los mismos cimientos: identificar cada
petición, responder errores sin filtrar detalles internos, escribir logs sin datos personales y
no aparecer en buscadores fuera de producción. Si no se resuelven una sola vez aquí, cada spec los
reinventaría de forma distinta. Al ser un repositorio público, sin escaneo de secretos ni
verificación de dependencias una clave filtrada o un paquete malicioso llegarían sin aviso.

## Historias de usuario
- Como desarrollador, quiero instalar y levantar el proyecto con comandos fijos y una base de datos
  local creada por migraciones, para empezar a trabajar en cualquier spec sin pasos manuales.
- Como desarrollador, quiero que pruebas, lint, revisión de tipos y build fallen ante cualquier
  violación de las reglas comprobables de la constitución, para no depender de revisarlas a mano.
- Como responsable del proyecto, quiero que cada cambio enviado al repositorio pase por una
  integración continua con validación, pruebas y escaneos de seguridad, para que nada roto ni
  inseguro llegue a la rama principal.
- Como responsable del proyecto, quiero que cada dependencia esté verificada y registrada, y que la
  plantilla inicial esté auditada contra la constitución, para saber qué entra al proyecto y por qué.
- Como desarrollador de las specs siguientes, quiero que toda respuesta del servidor lleve un
  identificador de petición, use un formato de error común y que los logs oculten datos sensibles,
  para investigar fallos sin exponer información.
- Como dueño del negocio, quiero que nada del sitio aparezca en buscadores mientras no esté en
  producción, para que los clientes no encuentren páginas a medio construir.

## Criterios de aceptación
- [x] CA1 · Dado un clon limpio del repositorio con la versión de runtime acordada, cuando se ejecuta el comando de instalación, entonces termina sin errores y solo ejecuta los scripts de instalación aprobados en el ADR; con una versión de runtime distinta, la instalación se detiene con un mensaje que indica la versión requerida.
- [x] CA2 · (abuso) Dado un paquete cuya versión se publicó hace menos de 7 días, cuando se intenta añadir o instalar, entonces la instalación lo rechaza indicando el motivo.
- [x] CA3 · Dado el proyecto instalado, cuando se ejecuta el comando de desarrollo, entonces la base de datos local se crea aplicando las migraciones versionadas y la comprobación de salud responde éxito indicando que la base está accesible; si la base no está accesible responde fallo con estado 503; en ningún caso revela versiones, rutas internas ni configuración.
- [x] CA4 · Dada una base vacía y una base con el esquema de la migración anterior, cuando la suite de pruebas aplica todas las migraciones, entonces ambas terminan con el mismo esquema y sin errores.
- [x] CA5 · Dado el proyecto recién instalado, cuando se ejecutan pruebas, lint, revisión de tipos y build, entonces cada uno termina con éxito; dado un error introducido a propósito en cada categoría (prueba que falla, regla de lint violada, tipo incompatible), el comando correspondiente termina con fallo.
- [x] CA6 · Dado código que construye una consulta a la base concatenando o interpolando texto, que convierte un importe de dinero a decimal o lo redondea con conversión a texto, o un estilo con un color, tamaño o espaciado literal fuera del sistema de diseño, cuando se ejecuta el lint, entonces falla señalando archivo y línea.
- [x] CA7 · (abuso) Dado un cambio que contiene algo con forma de secreto (una clave de API ficticia o un archivo de variables locales), cuando se ejecuta el escaneo de secretos en local o en la integración continua, entonces falla señalando el archivo y el cambio no puede integrarse en la rama principal.
- [x] CA8 · Dado un envío o una solicitud de integración hacia la rama principal, cuando corre la integración continua, entonces ejecuta validación del flujo, lint, revisión de tipos, pruebas, build, escaneo de secretos, análisis estático y análisis de dependencias; cualquier fallo la marca en rojo y el estado del primer envío del proyecto base es verde.
- [x] CA9 · Dada cualquier dependencia directa del proyecto, cuando se revisa el ADR del stack base, entonces figura con versión exacta, fecha de publicación de esa versión, licencia, repositorio y scripts de instalación; una comprobación automática falla si existe una dependencia directa sin su fila en el ADR.
- [x] CA10 · Dada la plantilla inicial del stack, cuando se audita contra la constitución, `docs/security.md` y `docs/seo.md`, entonces `docs/architecture.md` tiene la tabla de auditoría llena y el build de producción no contiene páginas, íconos ni textos de ejemplo de la plantilla, mapas de código fuente ni telemetría activada; cada valor marcado "corregir" tiene su prueba.
- [x] CA11 · (abuso) Dada cualquier petición, cuando el servidor responde, entonces la respuesta lleva un identificador de petición que aparece también en todos los logs de esa petición; si el cliente envía un identificador con formato válido se conserva, y si envía uno inválido (texto arbitrario, demasiado largo, con caracteres de control) se descarta y se genera uno nuevo.
- [x] CA12 · (abuso) Dado un error inesperado en el servidor o una ruta inexistente, cuando se responde, entonces el estado es 500 o 404 respectivamente y el cuerpo tiene solo código, mensaje genérico en español e identificador de petición, sin traza, rutas internas, consultas ni el mensaje original del error. → reemplazado por 003 CA12 en las rutas inexistentes fuera de `/api`
- [x] CA13 · (abuso) Dado un log que incluye contraseñas, tokens, cookies, secretos, cabeceras de firma, correos, teléfonos, direcciones, nombres de clientes, salarios o cuerpos completos de petición, cuando se escribe, entonces esos valores aparecen enmascarados, también si van anidados dentro de otros objetos; cada línea de log es estructurada y lleva marca de tiempo, nivel e identificador de petición.
- [x] CA14 · Dada cualquier respuesta fuera de producción, cuando la recibe un buscador, entonces indica que no se debe indexar; en producción, la raíz es indexable solo si la URL del sitio está configurada, y entonces lleva título, descripción y una canónica absoluta construida desde esa URL, mientras que sin URL configurada también indica no indexar; cualquier otra ruta en producción (API, archivos, errores) indica no indexar; toda respuesta lleva las cabeceras de seguridad base (política de contenido restrictiva, prohibición de incrustar el sitio en otros, sin detección de tipo de contenido) y la raíz muestra en español un aviso breve de "sitio en construcción". → reemplazado por 003 CA8 y CA9 en las rutas del catálogo, `robots.txt` y `sitemap.xml`; el aviso de "sitio en construcción" → reemplazado por 002 CA1

## Fuera de alcance
- Portada, catálogo, ficha de producto y cualquier pantalla con diseño (spec 002 con `/design-spec`).
- Inicio de sesión, sesiones, roles y su control de acceso (P9); límites de peticiones por IP.
- Registro de auditoría formal (P13): lo crea la primera spec que mueve dinero o inventario.
- Despliegue a staging y producción, dominio y URL canónica, `robots.txt` y `sitemap.xml`.
- DAST (OWASP ZAP): necesita staging.
- Proveedor de correo, alertas y su canal, retención de registros.
- Eventos de autenticación en logs: van con la spec de inicio de sesión (objetivo 2 del roadmap).
- Facturación electrónica (CFDI).

## Seguridad y privacidad
- Datos sensibles involucrados: secretos de API (restringida) que nunca deben entrar al
  repositorio público; datos personales y de clientes (confidencial) que nunca deben aparecer en
  logs. Esta spec no guarda datos de usuarios.
- Quién puede hacer qué: no hay usuarios ni roles todavía; la única ruta del servidor con
  información es la comprobación de salud, pública y sin datos.
- Casos de abuso:
  - Como atacante de la cadena de suministro, publico una versión maliciosa de un paquete y espero
    que se instale el mismo día → se rechaza por antigüedad (CA2) y toda dependencia nueva exige
    su fila en el ADR (CA9).
  - Como colaborador descuidado, subo una clave o el archivo de variables locales al repositorio
    público → el escaneo de secretos falla y el cambio no se integra (CA7).
  - Como atacante, envío un identificador de petición manipulado para ensuciar o falsear los logs
    → se descarta y se genera uno nuevo (CA11).
  - Como atacante, provoco errores para leer trazas, rutas o consultas internas → la respuesta
    solo trae un mensaje genérico (CA12).
  - Como atacante con acceso a los logs, busco datos personales o tokens → aparecen
    enmascarados (CA13).
  - Como atacante, intento incrustar el sitio en otra página o inyectar contenido → las
    cabeceras de seguridad lo impiden (CA14).

## Auditoría
No aplica: esta spec no modifica precios, inventario, productos, ventas, gastos ni nómina, ni
tiene autenticación o permisos (`docs/observability.md`, eventos obligatorios). El registro de
auditoría lo crea la primera spec que emite esos eventos.

## Requisitos no funcionales
- La suite completa de pruebas corre en local en menos de 2 minutos; la integración continua
  completa en menos de 10 minutos.
- Costo cero: integración continua y herramientas sin costo para un repositorio público (P17).
- Ninguna herramienta envía código ni metadatos a servicios no aprobados en `docs/security.md`
  (análisis estático sin métricas).
- Descubribilidad: la única ruta indexable es la raíz, y solo en producción con la URL del sitio
  configurada (título y descripción propios, canónica absoluta). Todo lo demás, y todo fuera de
  producción, indica "no indexar" (P22, `docs/seo.md`). El resto de las rutas indexables llega
  con la spec de la portada y el catálogo.
- La página de "en construcción" cumple WCAG 2.2 AA (idioma `es-MX`, contraste, título del
  documento) (P20).

## Preguntas abiertas
- Ninguna.

## Decisiones
| Fecha | Tipo | Pregunta / conflicto | Decisión | Fuente |
|---|---|---|---|---|
| 2026-12-04 | brecha | ¿Solo andamiaje o también cimientos transversales? | Andamiaje + cimientos: identificador de petición, formato de error, logs enmascarados, noindex fuera de producción, cabeceras de seguridad y comprobación de salud | usuario |
| 2026-12-04 | brecha | El repo no tiene remoto para la integración continua | El usuario crea un repositorio **público** en GitHub, vacío; el agente añade el remoto, sube y crea el workflow en `/implement`, confirmando antes de cada envío | usuario |
| 2026-12-04 | brecha | ¿La 001 tiene pantalla? | Sin pantalla diseñada: la raíz muestra un aviso de "en construcción" con noindex; no hay ciclo de `/design-spec` | usuario |
| 2026-12-04 | supuesto | La spec queda con 14 criterios, por encima de los ~10 recomendados | Se mantiene junta porque el usuario eligió el alcance "andamiaje + cimientos"; si `/plan` la ve grande, propone dividirla | usuario (alcance) |
| 2026-12-04 | supuesto | Rama principal: hoy `master` sin commits; git está configurado con `main` | La rama principal es `main` | AGENTS.md / estado de git |
| 2026-12-04 | contradicción | `docs/seo.md` marca `/` como indexable; el supuesto inicial de la spec la dejaba con noindex en producción (/analyze A22) | La raíz es indexable en producción; para cumplir P22 (canónica absoluta), solo cuando la URL del sitio esté configurada, y si no, noindex | usuario |
| 2026-12-04 | supuesto | ¿Qué expone la comprobación de salud? | Solo éxito o fallo y si la base responde; nada de versiones ni configuración | supuesto del agente (/analyze A22: `docs/security.md` no trata la salud) |
| 2026-12-04 | implícita | Repositorio público | Todo lo versionado es visible; ningún secreto ni dato real del cliente en el repo | docs/constitution.md P4 |
| 2026-12-04 | implícita | Antigüedad mínima de paquetes | 7 días | docs/constitution.md P3, docs/security.md |
| 2026-12-04 | implícita | Herramientas de seguridad | Secretos, SAST con reglas fijadas y sin métricas, SCA; DAST fuera (sin staging) | docs/security.md → Herramientas |
| 2026-12-04 | implícita | Identificador de petición | Se acepta el del cliente solo si es un UUID válido; si no, se genera | docs/observability.md → Correlación |
| 2026-12-04 | implícita | Qué no se registra en logs | Lista de `docs/observability.md` → Logs | docs/observability.md, docs/constitution.md P14 |
| 2026-12-04 | implícita | Formato de errores | `{ error: { code, message } }` con `request_id`, sin trazas | AGENTS.md |
| 2026-12-04 | implícita | Lint de patrones prohibidos | SQL con plantillas o concatenación, `toFixed`/`parseFloat` sobre importes, valores visuales literales | docs/constitution.md P10, P11, P21 |
| 2026-12-04 | implícita | Migraciones | Versionadas, probadas sobre base vacía y sobre la anterior | docs/constitution.md P8 |
| 2026-12-04 | implícita | Auditoría de la plantilla | Tabla en `docs/architecture.md`; cada "corregir" con prueba | docs/architecture.md, guía greenfield |

## Notas para /plan
- Stack de ADR 0002: Cloudflare Workers + Hono + React/Vite + D1, pnpm, Node 24 LTS, Vitest con el
  pool de Workers. Decidir con ADR el acceso a datos (Drizzle u otro) y la librería de queries.
- `minimumReleaseAge` de pnpm para CA2; `engines`/`packageManager` para CA1.
- gitleaks, semgrep y osv-scanner son binarios, no paquetes npm: definir cómo se instalan en local
  (Windows) y en CI (acciones oficiales fijadas por SHA).
- Workflow en `.github/workflows/ai-dd.yml` (`docs/deployment.md`); incluye
  `python .ai/bin/aidd.py validate`.
- Archivo `.dev.vars.example` sin valores reales; `.dev.vars` ya está en `.gitignore`.
- `wrangler.toml` es ruta protegida (`docs/security.md`).
- Lint de estilos para P21 (p. ej. stylelint) y reglas de ESLint para SQL y dinero (P10, P11).
- noindex por `X-Robots-Tag` en respuestas; en la raíz, `<meta name="robots">` salvo en producción con `seo.site_url` configurada.
- Inconsistencia a resolver en el plan: `docs/observability.md` ubica la lista negra de logs en
  `packages/shared`, pero `docs/architecture.md` usa `src/shared` y ADR 0003 descarta el monorepo.

## Historial
| Fecha | Cambio | Motivo |
|---|---|---|
| 2026-12-04 | Creación | /specify |
| 2026-12-04 | Aprobada (status: approved) | decisión del usuario |
| 2026-12-04 | CA14 y RNF de descubribilidad: la raíz es indexable en producción con URL del sitio configurada; vuelve a `draft` (invalida el plan aprobado) | /analyze A22, decisión del usuario |
| 2026-12-04 | Aprobada de nuevo (status: approved) | decisión del usuario |
| 2026-12-21 | Comportamiento modificado por 003 en v0.2.0 (CA12, CA14) | /release |
| 2026-12-23 | Comportamiento modificado por 002 en v0.3.0 (CA14) | /release |
