import type { Child } from 'hono/jsx'
import type { AccessRow } from '../../../shared/schemas/auth'
import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { Aviso, AvisoErrores, AvisoEspera, Campo, type Errores } from '../acceso/campos'
import { PanelLayout } from '../panel-layout'
import { Icono } from '../parts/iconos'

export const primerNombre = (a: Pick<Account, 'name'>) => a.name.split(/\s+/)[0] ?? a.name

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

/** Recordatorio (005 CA7): no es un error, así que no interrumpe ni quita ninguna función. */
function Recordatorio() {
  return (
    <section class="aviso" aria-label="Confirma tu correo">
      <Icono nombre="reloj" />
      <div>
        <p>
          <b>Confirma tu correo.</b> Te enviamos un enlace. Así podrás recuperar tu cuenta si olvidas la contraseña.
        </p>
        <form method="post" action="/cuenta/confirmacion">
          <button class="btn" type="submit" data-enviando="Enviando…">
            Enviar otra vez
          </button>
        </form>
      </div>
    </section>
  )
}

/** Quien entra solo con Google no tiene contraseña que cambiar: se le ofrece crearla por correo (005 CA9). */
function CrearClave() {
  return (
    <section class="caja">
      <h2>Crear contraseña</h2>
      <p>
        Entras con Google, así que tu cuenta no tiene contraseña. Si quieres una, te enviamos un enlace a tu correo para crearla. Después podrás entrar con Google otra vez; quizá te
        pidamos esa contraseña para volver a unirlo.
      </p>
      <form method="post" action="/cuenta/crear-contrasena">
        <button class="btn" type="submit" data-enviando="Enviando…">
          Enviar enlace
        </button>
      </form>
    </section>
  )
}

const entraCon = ({ con_clave, con_google }: AccessRow) => (con_google ? (con_clave ? 'Google, o correo y contraseña' : 'Google') : 'Correo y contraseña')

/** Correo recién enviado, que se dice una sola vez. */
export type Enviado = 'confirmacion-enviada' | 'enlace-enviado' | null
const ENVIADO: Record<NonNullable<Enviado>, { titulo: string; texto: string }> = {
  'confirmacion-enviada': { titulo: 'Te enviamos otro enlace.', texto: 'Vence en 24 horas. Si no llega, busca en correo no deseado.' },
  'enlace-enviado': { titulo: 'Te enviamos un enlace.', texto: 'Vence en 30 minutos. Si no llega, busca en correo no deseado.' },
}

export type CuentaProps = { env: Bindings; url: string; account: Account; clave: EstadoClave; acceso: AccessRow; enviado?: Enviado }

/** Panel del cliente (004 CA1, CA4, CA7; 005 CA7, CA9; 006 CA8). */
export function CuentaPage({ env, url, account, clave, acceso, enviado = null }: CuentaProps) {
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Mi cuenta" description="Tus datos y tu contraseña en la refaccionaria." current="/cuenta">
      <h1>Hola, {primerNombre(account)}</h1>
      <AvisoClave {...clave} />
      {enviado !== null && (
        <Aviso tono="bien" titulo={ENVIADO[enviado].titulo}>
          {ENVIADO[enviado].texto}
        </Aviso>
      )}
      {!acceso.confirmado && enviado === null && <Recordatorio />}
      <div class="panel-columnas">
        <section class="caja">
          <h2>Tus datos</h2>
          <dl class="datos datos-cuenta">
            <div>
              <dt>Nombre</dt>
              <dd>{account.name}</dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>
                {account.email}
                <br />
                <span class={acceso.confirmado ? 'estado estado-bien' : 'estado estado-pendiente'}>
                  <Icono nombre={acceso.confirmado ? 'bien' : 'reloj'} />
                  {acceso.confirmado ? 'Confirmado' : 'Sin confirmar'}
                </span>
              </dd>
            </div>
            <div>
              <dt>Entras con</dt>
              <dd>{entraCon(acceso)}</dd>
            </div>
          </dl>
          <a class="btn btn-primary" href="/catalogo">
            Ir al catálogo
          </a>
        </section>
        {acceso.con_clave ? <CambiarClave email={account.email} errores={clave.errores} /> : <CrearClave />}
      </div>
    </PanelLayout>
  )
}
