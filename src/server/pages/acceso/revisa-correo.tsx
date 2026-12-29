import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { Pasos } from '../parts/pasos'
import { Aviso, ESTILOS, SCRIPTS, seoPrivada } from './campos'

/** Respuesta a toda solicitud, exista o no la cuenta (005 CA4 y CA12): no dice si el correo tiene una. */
export function RevisaCorreoPage({ env, url, correo, otra }: { env: Bindings; url: string; correo: string; otra: boolean }) {
  return (
    <Layout seo={seoPrivada(env, url, 'Revisa tu correo', 'Si el correo tiene una cuenta, le enviamos un enlace para poner otra contraseña.')} demo={false} actual="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap acceso">
        <div>
          <h1>Revisa tu correo</h1>
          {otra && (
            <Aviso tono="bien" titulo="Pedimos otro enlace.">
              Si ese correo tiene una cuenta, llegará en unos minutos.
            </Aviso>
          )}
          <p>Si ese correo tiene una cuenta, te enviamos un enlace. Vence en 30 minutos y sirve una sola vez.</p>
          <dl class="datos">
            <div>
              <dt>Correo</dt>
              <dd>{correo}</dd>
            </div>
          </dl>
          <p class="nota">
            <b>¿No llega?</b> Busca en correo no deseado o pide otro. El anterior dejará de servir.
          </p>
          <div class="acciones">
            <form method="post" action="/recuperar">
              <input type="hidden" name="correo" value={correo} />
              <input type="hidden" name="otra" value="1" />
              <button class="btn" type="submit" data-enviando="Enviando…">
                Enviar otro enlace
              </button>
            </form>
            <a class="enlace" href="/recuperar">
              Usar otro correo
            </a>
          </div>
        </div>
        <Pasos actual={2} />
      </div>
    </Layout>
  )
}
