import type { Context } from 'hono'
import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import type { AppEnv } from '../env'
import { Layout, pageSeo, showsDemo } from './layout'

/** Catálogo no disponible (CA13, TM5): 503 con WhatsApp y `noindex`, sin detalles del error. */
export function unavailablePage(c: Context<AppEnv>): Response | Promise<Response> {
  const seo = pageSeo(c.env, c.req.url, {
    title: 'Catálogo no disponible · Refaccionaria',
    description: 'No pudimos cargar el catálogo de refacciones en este momento. Intenta de nuevo en unos minutos o pregúntanos por WhatsApp.',
    basePath: '/catalogo',
    noindex: true,
  })
  c.header('Retry-After', '60')
  return c.html(
    <Layout seo={seo} demo={showsDemo(c.env)}>
      <div class="wrap aviso">
        <div class="page-head">
          <h1>No pudimos cargar el catálogo</h1>
        </div>
        <p>Es un problema de nuestro lado. Intenta de nuevo en unos minutos; mientras, te atendemos por WhatsApp.</p>
        <div class="acciones">
          <a class="btn btn-primary" href={whatsappUrl(MENSAJE_GENERAL)}>
            Pregunta por WhatsApp
          </a>
          <a class="btn btn-secondary" href="/">
            Ir al inicio
          </a>
        </div>
      </div>
    </Layout>,
    503,
  )
}
