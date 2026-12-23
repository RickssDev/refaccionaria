import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { Local } from '../parts/local'
import { Aviso, AvisoErrores, AvisoEspera, Campo, ESTILOS, type Errores, SCRIPTS, Toldo, seoPrivada } from './campos'

export type EntrarEstado =
  | { tipo: 'reposo' }
  /** La sesión existió y ya no sirve, o faltó para una operación. */
  | { tipo: 'terminada' }
  | { tipo: 'incorrectos' }
  | { tipo: 'espera'; segundos: number }
  | { tipo: 'errores'; errores: Errores }

export type EntrarProps = {
  env: Bindings
  url: string
  estado: EntrarEstado
  correo?: string
  /** Página a la que volver, ya comprobada (TM8). */
  volver: string | null
}

function AvisoEntrar({ estado, volver }: Pick<EntrarProps, 'estado' | 'volver'>) {
  if (estado.tipo === 'terminada') return <Aviso titulo="Tu sesión terminó.">{volver === null ? 'Entra otra vez.' : 'Entra otra vez y te llevamos a donde estabas.'}</Aviso>
  if (estado.tipo === 'espera') return <AvisoEspera segundos={estado.segundos} accion="entrar" />
  if (estado.tipo === 'errores') return <AvisoErrores errores={estado.errores} />
  if (estado.tipo === 'reposo') return null
  return (
    <Aviso tono="mal" titulo="Correo o contraseña incorrectos.">
      Revísalos y vuelve a intentar.
    </Aviso>
  )
}

/** Entrar (CA3, CA4, CA10, CA11): la misma página para clientes y personal. */
export function EntrarPage({ env, url, estado, correo, volver }: EntrarProps) {
  const errores = estado.tipo === 'errores' ? estado.errores : {}
  const seo = seoPrivada(env, url, 'Entra a tu cuenta', 'Entra con tu correo y tu contraseña a tu cuenta de la refaccionaria.')
  return (
    <Layout seo={seo} demo={false} current="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap">
        <div class="page-head">
          <h1>Entra a tu cuenta</h1>
          <p class="lede">Clientes y personal entran por aquí.</p>
        </div>
        <AvisoEntrar estado={estado} volver={volver} />
        <div class="acceso">
          <div class="con-toldo">
            <Toldo />
            <form class="sheet lisa pila" method="post" action="/login">
              <Campo name="correo" label="Correo" type="email" autocomplete="username" value={correo} errores={errores} />
              <Campo name="clave" label="Contraseña" type="password" autocomplete="current-password" errores={errores} />
              {volver !== null && <input type="hidden" name="volver" value={volver} />}
              <button class="btn btn-primary btn-block" type="submit" data-enviando="Entrando…">
                Entrar
              </button>
            </form>
          </div>
          <section class="otra">
            <Local />
            <h2>¿Primera vez aquí?</h2>
            <p>Crea tu cuenta con tu correo y entra de inmediato.</p>
            <a class="btn btn-secondary" href="/registro">
              Crear cuenta
            </a>
          </section>
        </div>
      </div>
    </Layout>
  )
}
