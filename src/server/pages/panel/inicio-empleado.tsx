import type { Account, Session } from '../../auth/session'
import type { Bindings } from '../../env'
import { PanelLayout, ROL } from '../panel-layout'
import { AvisoClave, CambiarClave, DatosCuenta, type EstadoClave } from './cuenta'
import { finDeSesion } from './fecha'

export const primerNombre = (a: Pick<Account, 'name'>) => a.name.split(/\s+/)[0] ?? a.name

export type InicioProps = { env: Bindings; url: string; session: Session; now: Date; clave: EstadoClave }

/** Inicio del panel de empleado (CA3, CA4, CA7). Un admin también puede verlo, con su propio menú. */
export function InicioEmpleadoPage({ env, url, session, now, clave }: InicioProps) {
  const { account } = session
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Inicio" description="Tu cuenta y tu sesión en el panel de empleado." current="/empleado">
      <div class="page-head">
        <h1>Hola, {primerNombre(account)}</h1>
      </div>
      <AvisoClave {...clave} />
      <div class="dos">
        <DatosCuenta
          titulo="Tu cuenta"
          datos={[
            ['Correo', account.email],
            ['Rol', ROL[account.role]],
            ['Tu sesión termina', finDeSesion(session.expiresAt, now)],
          ]}
        />
        <CambiarClave email={account.email} errores={clave.errores} />
      </div>
    </PanelLayout>
  )
}
