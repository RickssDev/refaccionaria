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

/** Datos de la cuenta, en la hoja principal (observación 1 del acta). */
export function DatosCuenta({ titulo, datos, children }: { titulo: string; datos: [string, string][]; children?: Child }) {
  return (
    <section class="sheet lisa">
      <h2 class="index-title">{titulo}</h2>
      <dl class="ficha-datos">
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

/** Cambiar la contraseña desde la cuenta (CA7): secundario, sin hoja. */
export function CambiarClave({ email, errores }: { email: string; errores?: Errores }) {
  return (
    <section class="secundaria">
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
        <div>
          <button class="btn btn-secondary" type="submit" data-enviando="Guardando…">
            Cambiar contraseña
          </button>
        </div>
      </form>
    </section>
  )
}

/** "Mi cuenta" del cliente (CA1, CA4, CA7). */
export function CuentaPage({ env, url, account, clave }: { env: Bindings; url: string; account: Account; clave: EstadoClave }) {
  return (
    <Layout seo={seoPrivada(env, url, 'Mi cuenta', 'Tus datos y tu contraseña en la refaccionaria.')} demo={false} current="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap">
        <div class="page-head cab">
          <h1>Mi cuenta</h1>
          <Salir />
        </div>
        <AvisoClave {...clave} />
        <div class="dos">
          <DatosCuenta
            titulo="Tus datos"
            datos={[
              ['Nombre', account.name],
              ['Correo', account.email],
            ]}
          >
            <p>
              <a class="ver" href="/catalogo">
                Ir al catálogo
              </a>
            </p>
          </DatosCuenta>
          <CambiarClave email={account.email} errores={clave.errores} />
        </div>
      </div>
    </Layout>
  )
}
