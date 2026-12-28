import type { StaffMember } from '../../auth/users'
import { Aviso } from '../acceso/campos'
import { PanelLayout } from '../panel-layout'
import { AvisoClave, CambiarClave, DatosCuenta, primerNombre } from './cuenta'
import { finDeSesion, vigencia } from './fecha'
import type { InicioProps } from './inicio-empleado'
import { Relacion } from './relacion'

/** Quien recibió su contraseña temporal y todavía no la cambia. No interrumpe ni mueve el foco. */
function AvisoPendiente({ m }: { m: StaffMember }) {
  if (m.temp_expires_at === null) return null
  return (
    <Aviso titulo={`${m.name} aún no entra.`}>
      {m.status === 'pendiente' ? `Su contraseña temporal vence el ${vigencia(m.temp_expires_at, ' a las ')}` : 'Su contraseña temporal ya venció: genera otra en "Personal".'}
    </Aviso>
  )
}

/** Inicio de admin (CA3, CA6): primero quién puede entrar. */
export function InicioAdminPage({ env, url, session, now, clave, staff }: InicioProps & { staff: StaffMember[] }) {
  const { account } = session
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Inicio" description="Quién puede entrar a la administración y tu cuenta." current="/admin">
      <h1>Hola, {primerNombre(account)}</h1>
      <AvisoClave {...clave} />
      {staff.filter((m) => m.status === 'pendiente' || m.status === 'vencida').map((m) => <AvisoPendiente m={m} />)}
      <div class="panel-columnas">
        <section class="caja">
          <div class="titulo-pagina">
            <h2>Quién puede entrar</h2>
            <a class="btn btn-primary" href="/admin/personal">
              Administrar personal
            </a>
          </div>
          <Relacion staff={staff} />
        </section>
        <div class="panel-lateral">
          <DatosCuenta
            titulo="Tu cuenta"
            apilados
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
