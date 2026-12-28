import type { Child } from 'hono/jsx'
import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { Aviso, AvisoErrores, AvisoEspera, Campo, ESTILOS, type Errores, SCRIPTS, Salir, seoPrivada } from '../acceso/campos'
import { Layout } from '../layout'

/** Resultado de cambiar la contraseña, que se muestra en la página del rol. */
export type EstadoClave = { errores?: Errores; espera?: number; cambiada?: boolean }

export function AvisoClave({ errores = {}, espera, cambiada }: EstadoClave) {
  if (espera !== undefined) return <AvisoEspera segundos={espera} accion="intentar" />
  if (cambiada === true) {
    return (
      <Aviso tono="bien" titulo="Contraseña guardada.">
        Cerramos tus demás sesiones.
      </Aviso>
    )
  }
  return <AvisoErrores errores={errores} />
}

/** Datos de la cuenta, en su bloque; apilados, cada valor va bajo su nombre (columna angosta del panel). */
export function DatosCuenta({ titulo, datos, apilados = false, children }: { titulo: string; datos: [string, string][]; apilados?: boolean; children?: Child }) {
  return (
    <section class="caja">
      <h2>{titulo}</h2>
      <dl class={apilados ? 'datos datos-apilados' : 'datos'}>
        {datos.map(([dt, dd]) => (
          <div>
            <dt>{dt}</dt>
            <dd>{dd}</dd>
          </div>
        ))}
      </dl>
      {children}
    </section>
  )
}

/** Cambiar la contraseña desde la cuenta (004 CA7), después de los datos. */
export function CambiarClave({ email, errores }: { email: string; errores?: Errores }) {
  return (
    <section class="caja">
      <h2>Cambiar contraseña</h2>
      <form class="pila" method="post" action="/contrasena">
        <input type="hidden" name="usuario" value={email} autocomplete="username" />
        <Campo name="actual" label="Contraseña actual" type="password" autocomplete="current-password" errores={errores} />
        <Campo
          name="nueva"
          label="Contraseña nueva"
          type="password"
          autocomplete="new-password"
          ayuda="Al menos 8 caracteres. Se cerrará tu sesión en los demás equipos."
          errores={errores}
        />
        <button class="btn" type="submit" data-enviando="Guardando…">
          Cambiar contraseña
        </button>
      </form>
    </section>
  )
}

/** "Mi cuenta" del cliente (CA1, CA4, CA7). */
export function CuentaPage({ env, url, account, clave }: { env: Bindings; url: string; account: Account; clave: EstadoClave }) {
  return (
    <Layout seo={seoPrivada(env, url, 'Mi cuenta', 'Tus datos y tu contraseña en la refaccionaria.')} demo={false} actual="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap cuenta">
        <div class="titulo-pagina">
          <h1>Mi cuenta</h1>
          <Salir />
        </div>
        <AvisoClave {...clave} />
        <div class="cuenta-bloques">
          <DatosCuenta
            titulo="Tus datos"
            datos={[
              ['Nombre', account.name],
              ['Correo', account.email],
            ]}
          >
            <a class="btn btn-primary" href="/catalogo">
              Ir al catálogo
            </a>
          </DatosCuenta>
          <CambiarClave email={account.email} errores={clave.errores} />
        </div>
      </div>
    </Layout>
  )
}
