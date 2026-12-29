import type { Context, Hono } from 'hono'
import type { AppEnv } from '../env'
import { outboxMails } from '../mail/outbox'
import { ESTILOS, seoPrivada } from '../pages/acceso/campos'
import { Layout } from '../pages/layout'

// Correos simulados (spec 005, CA11; TM13). La app los registra solo en desarrollo; fuera de local, además, 404.

const onlyLocal = (page: (c: Context<AppEnv>) => Response | Promise<Response>) => (c: Context<AppEnv>) => {
  c.header('Cache-Control', 'no-store')
  return c.env.ENVIRONMENT === 'local' ? page(c) : c.notFound()
}

function list(c: Context<AppEnv>) {
  const mails = outboxMails()
  return c.html(
    <Layout seo={seoPrivada(c.env, c.req.url, 'Correos simulados', 'Correos que la tienda habría enviado, solo en este equipo.')} demo={false} styles={ESTILOS}>
      <div class="wrap simple">
        <h1>Correos simulados</h1>
        <p>Solo existen en este equipo y se borran al reiniciar el servidor.</p>
        {mails.length === 0 && <p>Todavía no hay correos.</p>}
        <ul>
          {mails.map((m) => (
            <li>
              <a href={`/correos-locales/${m.id}`}>{m.subject}</a> · {m.to}
            </li>
          ))}
        </ul>
      </div>
    </Layout>,
  )
}

function show(c: Context<AppEnv>) {
  const mail = outboxMails().find((m) => String(m.id) === c.req.param('id'))
  return mail === undefined ? c.notFound() : c.html(mail.html)
}

export function localMailRoutes(app: Hono<AppEnv>): void {
  app.get('/correos-locales', onlyLocal(list))
  app.get('/correos-locales/:id', onlyLocal(show))
}
