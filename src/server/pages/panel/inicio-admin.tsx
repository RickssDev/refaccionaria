import type { StaffMember } from '../../auth/users'
import { PanelLayout } from '../panel-layout'
import { AvisoClave, CambiarClave, DatosCuenta } from './cuenta'
import { finDeSesion, vigencia } from './fecha'
import { type InicioProps, primerNombre } from './inicio-empleado'
import { Relacion } from './relacion'

/** Quien recibió su contraseña temporal y todavía no la cambia. */
function AvisoPendiente({ m }: { m: StaffMember }) {
  if (m.temp_expires_at === null) return null
  return (
    <div class="nota-aviso ojo" role="status">
      <p>
        <strong>{m.name} aún no entra.</strong>{' '}
        {m.status === 'pendiente' ? `Su contraseña temporal vence el ${vigencia(m.temp_expires_at, ' a las ')}.` : 'Su contraseña temporal ya venció: genera otra en "Personal".'}
      </p>
    </div>
  )
}

/** Inicio de admin (CA3, CA6): primero quién puede entrar. */
export function InicioAdminPage({ env, url, session, now, clave, staff }: InicioProps & { staff: StaffMember[] }) {
  const { account } = session
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Inicio" description="Quién puede entrar a la administración y tu cuenta." current="/admin">
      <div class="page-head">
        <h1>Hola, {primerNombre(account)}</h1>
      </div>
      <AvisoClave {...clave} />
      {staff.filter((m) => m.status === 'pendiente' || m.status === 'vencida').map((m) => <AvisoPendiente m={m} />)}
      <div class="principal">
        <section>
          <div class="relacion-cab">
            <h2>Quién puede entrar</h2>
            <a class="btn btn-primary" href="/admin/personal">
              Administrar personal
            </a>
          </div>
          <Relacion staff={staff} />
        </section>
        <div class="lateral">
          <DatosCuenta
            titulo="Tu cuenta"
            datos={[
              ['Correo', account.email],
              ['Tu sesión termina', finDeSesion(session.expiresAt, now)],
            ]}
          />
          <CambiarClave email={account.email} errores={clave.errores} />
        </div>
      </div>
    </PanelLayout>
  )
}
