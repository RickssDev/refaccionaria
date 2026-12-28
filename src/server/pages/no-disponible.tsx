import type { Context } from 'hono'
import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import type { AppEnv } from '../env'
import { Layout, pageSeo, showsDemo } from './layout'
import { Icono } from './parts/iconos'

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
    <Layout seo={seo} demo={showsDemo(c.env)} rediseno>
      <div class="wrap simple">
        <h1>No pudimos cargar el catálogo</h1>
        <p>Es un problema de nuestro lado. Intenta de nuevo en unos minutos; mientras, te atendemos por WhatsApp.</p>
        <div class="acciones">
          <a class="btn btn-primary" href={whatsappUrl(MENSAJE_GENERAL)}>
            <Icono nombre="whatsapp" />
            Pregunta por WhatsApp
          </a>
          <a class="btn" href="/">
            Ir al inicio
          </a>
        </div>
      </div>
    </Layout>,
    503,
  )
}
