import type { Context } from 'hono'
import type { AppEnv } from '../../env'
import { Layout } from '../layout'
import { ESTILOS, seoPrivada } from './campos'

function mensaje(c: Context<AppEnv>, status: 413 | 503, titulo: string, texto: string): Response | Promise<Response> {
  return c.html(
    <Layout seo={seoPrivada(c.env, c.req.url, titulo, texto)} demo={false} styles={ESTILOS}>
      <div class="wrap">
        <div class="page-head">
          <h1>{titulo}</h1>
          <p class="lede">{texto}</p>
        </div>
        <p>
          <a class="btn btn-secondary" href="/">
            Ir a la tienda
          </a>
        </p>
      </div>
    </Layout>,
    status,
  )
}

/** Sin base no se puede comprobar quién es: 503, nunca acceso (CA8). */
export const accountUnavailablePage = (c: Context<AppEnv>) =>
  mensaje(c, 503, 'No pudimos abrir las cuentas', 'Es un problema de nuestro lado y no cambió nada. Intenta de nuevo en unos minutos.')

/** Formulario de más de 16 KB (TM12). */
export const tooLargePage = (c: Context<AppEnv>) => mensaje(c, 413, 'El formulario es demasiado grande', 'No se guardó nada. Vuelve atrás y escribe menos texto.')
