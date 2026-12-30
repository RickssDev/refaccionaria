import { ROLE_HOME } from '../../../shared/auth/permissions'
import type { Session } from '../../auth/session'
import type { Bindings } from '../../env'
import { PanelLayout, ROL } from '../panel-layout'
import { AvisoClave, CambiarClave, DatosCuenta, type EstadoClave, primerNombre } from './cuenta'
import { finDeSesion } from './fecha'

export type InicioProps = { env: Bindings; url: string; session: Session; now: Date; clave: EstadoClave }

/** Inicio del panel de empleado (CA3, CA4, CA7). Un admin también puede verlo, con su propio menú. */
export function InicioEmpleadoPage({ env, url, session, now, clave }: InicioProps) {
  const { account } = session
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Inicio" description="Tu cuenta y tu sesión en el panel de empleado." current={ROLE_HOME[account.role]}>
      <h1>Hola, {primerNombre(account)}</h1>
      <AvisoClave {...clave} />
      <section class="caja" aria-labelledby="productos">
        <h2 id="productos">Productos</h2>
        <p>Consulta el precio, el costo y cuántas piezas hay.</p>
        <p>
          <a class="btn btn-primary" href="/productos">
            Ver productos
          </a>
        </p>
      </section>
      <div class="panel-columnas">
        <CambiarClave email={account.email} errores={clave.errores} />
        <DatosCuenta
          titulo="Tu cuenta"
          apilados
          datos={[
            ['Correo', account.email],
            ['Rol', ROL[account.role]],
            ['Tu sesión termina', finDeSesion(session.expiresAt, now)],
          ]}
        />
      </div>
    </PanelLayout>
  )
}
