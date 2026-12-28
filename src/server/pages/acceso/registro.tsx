import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { AYUDA_CLAVE, AvisoErrores, AvisoEspera, Campo, ESTILOS, type Errores, OtraOpcion, SCRIPTS, seoPrivada } from './campos'

export type RegistroProps = {
  env: Bindings
  url: string
  nombre?: string
  correo?: string
  errores?: Errores
  /** Segundos de espera si se pasó el límite de registros. */
  espera?: number
}

/** Crear cuenta de cliente (CA1, CA2). Conserva lo escrito, menos la contraseña. */
export function RegistroPage({ env, url, nombre, correo, errores = {}, espera }: RegistroProps) {
  const seo = seoPrivada(env, url, 'Crea tu cuenta', 'Crea tu cuenta de la refaccionaria con tu nombre, tu correo y una contraseña.')
  return (
    <Layout seo={seo} demo={false} actual="cuenta" rediseno styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap acceso">
        <div>
          <h1>Crea tu cuenta</h1>
          <p class="suave">Para comprar y tener tus datos en un solo lugar.</p>
          {espera === undefined ? <AvisoErrores errores={errores} /> : <AvisoEspera segundos={espera} accion="intentar" />}
          <form class="pila" method="post" action="/registro">
            <Campo name="nombre" label="Nombre" autocomplete="name" value={nombre} errores={errores} />
            <Campo name="correo" label="Correo" type="email" autocomplete="username" value={correo} errores={errores} />
            <Campo name="clave" label="Contraseña" type="password" autocomplete="new-password" ayuda={AYUDA_CLAVE} errores={errores} />
            <button class="btn btn-primary btn-block" type="submit" data-enviando="Guardando…">
              Crear cuenta
            </button>
          </form>
        </div>
        <OtraOpcion titulo="¿Ya tienes cuenta?" texto="Entra con tu correo y tu contraseña." href="/login" accion="Entrar" />
      </div>
    </Layout>
  )
}
