import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { CieloBajo } from '../parts/cielo'
import { Aviso, AvisoErrores, AvisoEspera, Campo, ESTILOS, type Errores, Olvido, SCRIPTS, seoPrivada } from './campos'

export type UnirEstado = { tipo: 'reposo' } | { tipo: 'incorrecta' } | { tipo: 'espera'; segundos: number } | { tipo: 'errores'; errores: Errores }
export type UnirProps = { env: Bindings; url: string; correo: string; confirmado: boolean; estado: UnirEstado; volver: string | null }

function AvisoUnir({ estado }: Pick<UnirProps, 'estado'>) {
  if (estado.tipo === 'reposo') return null
  if (estado.tipo === 'espera') return <AvisoEspera segundos={estado.segundos} accion="intentar" />
  if (estado.tipo === 'errores') return <AvisoErrores errores={estado.errores} solo />
  return (
    <Aviso tono="mal" titulo="Contraseña incorrecta.">
      Revísala y vuelve a intentar.
    </Aviso>
  )
}

/** Pide una vez la contraseña de la cuenta que ya existe, para unirla con Google (005 CA2). */
export function UnirGooglePage({ env, url, correo, confirmado, estado, volver }: UnirProps) {
  const seo = seoPrivada(env, url, 'Une tu cuenta con Google', 'Escribe la contraseña de tu cuenta para entrar también con Google.')
  return (
    <Layout seo={seo} demo={false} actual="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap acceso">
        <div>
          <h1>Une tu cuenta con Google</h1>
          <p>Ya tienes una cuenta con este correo{confirmado ? '' : ', pero aún no lo confirmas'}. Escribe su contraseña para saber que es tuya.</p>
          <AvisoUnir estado={estado} />
          <dl class="datos">
            <div>
              <dt>Correo</dt>
              <dd>{correo}</dd>
            </div>
          </dl>
          <form class="pila" method="post" action="/login/google/unir">
            <input type="hidden" name="usuario" value={correo} autocomplete="username" />
            <Campo name="clave" label="Contraseña de tu cuenta" type="password" autocomplete="current-password" errores={estado.tipo === 'errores' ? estado.errores : {}} />
            <Olvido />
            {volver !== null && <input type="hidden" name="volver" value={volver} />}
            <button class="btn btn-primary btn-block" type="submit" data-enviando="Entrando…">
              Unir y entrar
            </button>
          </form>
        </div>
        <CieloBajo titulo="Solo esta vez">
          <p>Después entrarás con Google o con tu contraseña, como prefieras. Tus datos siguen igual.</p>
        </CieloBajo>
      </div>
    </Layout>
  )
}
