import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { Pasos } from '../parts/pasos'
import { AvisoEspera, Campo, ESTILOS, type Errores, SCRIPTS, seoPrivada } from './campos'

/** Pedir el enlace para poner otra contraseña (005 CA4): la misma página para clientes y personal. */
export function RecuperarPage({ env, url, correo, errores, espera }: { env: Bindings; url: string; correo?: string; errores?: Errores; espera?: number }) {
  return (
    <Layout seo={seoPrivada(env, url, 'Recupera tu contraseña', 'Pide un enlace a tu correo para poner otra contraseña.')} demo={false} actual="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap acceso">
        <div>
          <h1>Recupera tu contraseña</h1>
          <p class="suave">Te enviamos un enlace para poner otra.</p>
          {espera !== undefined && <AvisoEspera segundos={espera} accion="pedir el enlace" />}
          <form class="pila" method="post" action="/recuperar">
            <Campo name="correo" label="Correo" type="email" autocomplete="username" value={correo} errores={errores} />
            <button class="btn btn-primary btn-block" type="submit" data-enviando="Enviando…">
              Enviar enlace
            </button>
          </form>
          <a class="enlace" href="/login">
            Volver a entrar
          </a>
        </div>
        <Pasos actual={1} />
      </div>
    </Layout>
  )
}
