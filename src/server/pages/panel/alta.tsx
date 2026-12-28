import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { AvisoErrores, Campo, ErrorCampo, type Errores } from '../acceso/campos'
import { PanelLayout } from '../panel-layout'

const ROLES = [
  { value: 'empleado', titulo: 'Empleado', detalle: 'Entra al panel de empleado. No ve al personal.' },
  { value: 'admin', titulo: 'Admin', detalle: 'Entra a todo y administra al personal.' },
]

export type AltaProps = { env: Bindings; url: string; account: Account; nombre?: string; correo?: string; rol?: string; errores?: Errores }

/** Alta de personal (CA5). */
export function AltaPage({ env, url, account, nombre, correo, rol = 'empleado', errores = {} }: AltaProps) {
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Dar de alta" description="Crea la cuenta de un empleado o de otro admin." current="/admin/personal">
      <div>
        <h1>Dar de alta</h1>
        <p class="suave">Al guardar verás la contraseña temporal para entregarla.</p>
      </div>
      <section class="caja angosta" aria-label="Cuenta nueva">
        <AvisoErrores errores={errores} />
        <form class="pila" method="post" action="/admin/personal/alta">
          <Campo name="nombre" label="Nombre" autocomplete="off" value={nombre} errores={errores} />
          <Campo name="correo" label="Correo" type="email" autocomplete="off" value={correo} errores={errores} />
          <fieldset class="roles">
            <legend>Rol</legend>
            {ROLES.map((r) => (
              <label>
                <input
                  type="radio"
                  name="rol"
                  value={r.value}
                  checked={r.value === rol}
                  required
                  aria-invalid={errores.rol === undefined ? undefined : 'true'}
                  aria-describedby={errores.rol === undefined ? undefined : 'rol-error'}
                />
                <span>
                  <b>{r.titulo}</b> <span class="suave">{r.detalle}</span>
                </span>
              </label>
            ))}
            {errores.rol !== undefined && <ErrorCampo name="rol">{errores.rol}</ErrorCampo>}
          </fieldset>
          <div class="acciones">
            <button class="btn btn-primary" type="submit" data-enviando="Guardando…">
              Crear cuenta
            </button>
            <a class="btn" href="/admin/personal">
              Cancelar
            </a>
          </div>
        </form>
      </section>
    </PanelLayout>
  )
}
