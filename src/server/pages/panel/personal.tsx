import type { Account } from '../../auth/session'
import type { StaffMember } from '../../auth/users'
import type { Bindings } from '../../env'
import { Aviso, type AvisoProps } from '../acceso/campos'
import { PanelLayout } from '../panel-layout'
import { Acciones, type Confirmacion, Confirmar } from './personal-acciones'
import { Relacion } from './relacion'

export type PersonalProps = {
  env: Bindings
  url: string
  account: Account
  staff: StaffMember[]
  /** Cuenta con las acciones desplegadas. */
  abrir?: string
  confirmar?: Confirmacion
  aviso?: { tono: AvisoProps['tono']; titulo: string; texto: string } | null
}

/** "Personal" (CA5, CA6): quién entra a la administración, y sus operaciones. */
export function PersonalPage({ env, url, account, staff, abrir, confirmar, aviso = null }: PersonalProps) {
  const solo = staff.length === 1
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Personal" description="Quién entra a la administración y con qué rol." current="/admin/personal">
      <div class="titulo-pagina">
        <div>
          <h1>Personal</h1>
          <p class="suave">{solo ? 'Todavía solo tú puedes entrar a la administración.' : 'Quién entra a la administración y con qué rol.'}</p>
        </div>
        <a class="btn btn-primary" href="/admin/personal/alta">
          Dar de alta
        </a>
      </div>
      {aviso !== null && (
        <Aviso tono={aviso.tono} titulo={aviso.titulo}>
          {aviso.texto}
        </Aviso>
      )}
      <section class="caja">
        <h2 class="sr-only">Relación de personal</h2>
        <Relacion
          staff={staff}
          detalle
          accion={(m) => {
            if (m.id === account.id) {
              return (
                <p class="hacer">
                  <b>Eres tú</b>
                </p>
              )
            }
            if (m.id === abrir && confirmar !== undefined && m.active) return <Confirmar m={m} accion={confirmar} />
            return <Acciones m={m} abierta={m.id === abrir} />
          }}
        />
      </section>
      {solo && <p class="suave">Da de alta a quien te ayuda en el mostrador. Le entregas una contraseña temporal y la cambia al entrar.</p>}
    </PanelLayout>
  )
}
