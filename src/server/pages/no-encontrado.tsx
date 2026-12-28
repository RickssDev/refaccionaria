import type { Context } from 'hono'
import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import type { AppEnv } from '../env'
import { Layout, pageSeo, showsDemo } from './layout'
import { Icono } from './parts/iconos'

/** Página 404 propia (CA4, CA5, CA12): HTML con `noindex`, sin detalles de la petición. */
export function notFoundPage(c: Context<AppEnv>): Response | Promise<Response> {
  const seo = pageSeo(c.env, c.req.url, {
    title: 'Página no encontrada · Refaccionaria',
    description: 'La página que buscas no existe o ya no está disponible. Revisa el catálogo de refacciones para moto.',
    basePath: '/catalogo',
    noindex: true,
  })
  return c.html(
    <Layout seo={seo} demo={showsDemo(c.env)} rediseno>
      <div class="wrap simple">
        <h1>No encontramos esta página</h1>
        <p>Puede que la pieza ya no esté en el catálogo o que la dirección tenga un error.</p>
        <div class="acciones">
          <a class="btn btn-primary" href="/catalogo">Ver el catálogo</a>
          <a class="btn" href={whatsappUrl(MENSAJE_GENERAL)}>
            <Icono nombre="whatsapp" />
            Pregunta por WhatsApp
          </a>
        </div>
      </div>
    </Layout>,
    404,
  )
}
