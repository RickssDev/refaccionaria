import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { Pasos } from '../parts/pasos'
import { AYUDA_CLAVE, Campo, ESTILOS, type Errores, SCRIPTS, seoPrivada } from './campos'

/** Poner la contraseña nueva con el enlace del correo (005 CA5). */
export function NuevaPage({ env, url, correo, errores }: { env: Bindings; url: string; correo: string; errores?: Errores }) {
  return (
    <Layout seo={seoPrivada(env, url, 'Pon tu contraseña nueva', 'Escribe la contraseña nueva de tu cuenta.')} demo={false} actual="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap acceso">
        <div>
          <h1>Pon tu contraseña nueva</h1>
          <p class="suave">Al guardarla cerramos tu sesión en todos tus equipos.</p>
          <dl class="datos">
            <div>
              <dt>Correo</dt>
              <dd>{correo}</dd>
            </div>
          </dl>
          <form class="pila" method="post" action="/recuperar/nueva">
            <input type="hidden" name="usuario" value={correo} autocomplete="username" />
            <Campo name="nueva" label="Contraseña nueva" type="password" autocomplete="new-password" ayuda={AYUDA_CLAVE} errores={errores} />
            <button class="btn btn-primary btn-block" type="submit" data-enviando="Guardando…">
              Guardar contraseña
            </button>
          </form>
        </div>
        <Pasos actual={3} />
      </div>
    </Layout>
  )
}
