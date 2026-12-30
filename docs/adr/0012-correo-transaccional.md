---
id: 0012
status: accepted
date: 2026-12-29
---

# ADR 0012 · Correo: Resend detrás de una interfaz, simulado en local

## Contexto
La spec 005 envía tres correos: recuperar, confirmar y aviso de cambio. No hay dominio todavía, así que en esta etapa
se simulan (decisión del usuario, 2026-12-28), pero el proveedor exige ADR (P5) y no puede costar (P17).

Consultado en las páginas de cada servicio el 2026-12-29:

| Servicio | Plan gratuito | Encaja |
|---|---|---|
| Resend | 100 al día, 3,000 al mes, 3 dominios; guarda los datos 30 días | sí |
| Brevo | 300 al día, con su sello en cada correo | sí, con marca ajena |
| Cloudflare Email Service | solo a direcciones verificadas de la propia cuenta; a clientes, desde 5 USD al mes | no (P17) |

## Decisión
- **Proveedor:** Resend, por su API con `fetch`, sin su paquete. Se activa con `MAIL_API_KEY` y `MAIL_FROM`; mientras no
  exista dominio, no se usa.
- **Interfaz única** `Mailer` (`src/server/ports.ts`), con una salida según el entorno en `src/server/mail/`:
  - local: bandeja en la memoria del proceso, que se lee en `/correos-locales`;
  - otro entorno con las dos variables: Resend;
  - otro entorno sin ellas: no envía y deja `mail.failed` de nivel `error`.
- **La bandeja no llega a la build:** su ruta y su código dependen de `import.meta.env.DEV`, que la build de producción
  elimina (comprobado el 2026-12-29), y además de `ENVIRONMENT === 'local'`.
- **Envío después de responder** (`waitUntil`): el proveedor no retrasa la página ni delata con su duración si una
  cuenta existe. No se reintenta: la persona puede pedir otro.
- Los correos no llevan imágenes ni seguimiento de aperturas o clics, que en Resend se deja apagado: reescribiría los
  enlaces de recuperación.

## Alternativas consideradas
- **Brevo** — más envíos al día, pero su sello aparece en un correo de seguridad.
- **Guardar los correos simulados en D1** — sobreviven a un reinicio, pero dejan una tabla con enlaces legibles en
  todas las bases.
- **Escribirlos en la consola** — los enlaces acabarían en los registros, contra CA16.
- **Cola de Cloudflare con reintentos** — más piezas de las que pide este volumen.

## Consecuencias
- Positivas: sin costo ni paquetes; cambiar de proveedor toca un archivo.
- Negativas: el proveedor verá correo, nombre y enlace: el aviso de privacidad debe mencionarlo. Al pasar de 100 al día
  los envíos fallan, y se ve en `mail.failed`.
- El envío real se prueba con respuestas simuladas; con un dominio, antes de publicar.
- Los correos locales se pierden al reiniciar `pnpm dev`.
