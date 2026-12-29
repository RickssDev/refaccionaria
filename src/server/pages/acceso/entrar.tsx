import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { Aviso, AvisoErrores, AvisoEspera, Campo, ESTILOS, type Errores, Olvido, OtraOpcion, SCRIPTS, seoPrivada } from './campos'

export type EntrarEstado =
  | { tipo: 'reposo' }
  /** La sesión existió y ya no sirve, o faltó para una operación. */
  | { tipo: 'terminada' }
  | { tipo: 'incorrectos' }
  /** Viene de poner su contraseña con el enlace del correo (005 CA5). */
  | { tipo: 'recuperada' }
  /** Abrió el enlace de confirmar con la sesión de otra cuenta (005 CA8). */
  | { tipo: 'otra-cuenta' }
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
  if (estado.tipo === 'otra-cuenta') return <Aviso tono="ojo" titulo="Entra con la cuenta de ese correo">para confirmarlo.</Aviso>
  if (estado.tipo === 'recuperada') {
    return (
      <Aviso tono="bien" titulo="Contraseña guardada.">
        Entra con la nueva.
      </Aviso>
    )
  }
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
    <Layout seo={seo} demo={false} actual="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap acceso">
        <div>
          <h1>Entra a tu cuenta</h1>
          <p class="suave">Clientes y personal entran por aquí.</p>
          {/* En el celular, la otra opción queda más abajo: el registro se ve sin desplazarse (004 K2, 006 K8). */}
          <p class="a-registro">
            ¿Primera vez aquí?{' '}
            <a class="enlace" href="/registro">
              Crear cuenta
            </a>
          </p>
          <AvisoEntrar estado={estado} volver={volver} />
          <form class="pila" method="post" action="/login">
            <Campo name="correo" label="Correo" type="email" autocomplete="username" value={correo} errores={errores} />
            <Campo name="clave" label="Contraseña" type="password" autocomplete="current-password" errores={errores} />
            <Olvido />
            {volver !== null && <input type="hidden" name="volver" value={volver} />}
            <button class="btn btn-primary btn-block" type="submit" data-enviando="Entrando…">
              Entrar
            </button>
          </form>
        </div>
        <OtraOpcion titulo="¿Primera vez aquí?" texto="Crea tu cuenta con tu correo y entra de inmediato." href="/registro" accion="Crear cuenta" />
      </div>
    </Layout>
  )
}
