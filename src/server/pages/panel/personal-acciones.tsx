import type { StaffMember } from '../../auth/users'

/** Operaciones que piden confirmar antes; reactivar no cierra nada y se hace directo. */
export type Confirmacion = 'temporal' | 'rol' | 'desactivar'
export const esConfirmacion = (v: string | undefined): v is Confirmacion => v === 'temporal' || v === 'rol' || v === 'desactivar'

const ruta = (m: StaffMember, accion: 'temporal' | 'rol' | 'estado') => `/admin/personal/${m.id}/${accion}`
const otroRol = (m: StaffMember) => (m.role === 'admin' ? 'empleado' : 'admin')

function Opcion({ m, titulo, efecto, confirmar, boton, peligro }: { m: StaffMember; titulo: string; efecto: string; confirmar: Confirmacion; boton: string; peligro?: boolean }) {
  return (
    <li>
      <p>
        <strong>{titulo}</strong> {efecto}
      </p>
      <a class={peligro ? 'btn btn-danger' : 'btn btn-secondary'} href={`/admin/personal?abrir=${m.id}&confirmar=${confirmar}`}>
        {boton}
      </a>
    </li>
  )
}

/** Acciones de un renglón de "Personal" (CA5, CA6). */
export function Acciones({ m, abierta }: { m: StaffMember; abierta: boolean }) {
  return (
    <details class="admin" open={abierta}>
      <summary aria-label={`Administrar a ${m.name}`}>Administrar</summary>
      <ul class="opciones">
        {m.active ? (
          <>
            <Opcion m={m} titulo="Contraseña temporal nueva." efecto="Cierra sus sesiones; la actual deja de servir." confirmar="temporal" boton="Generar contraseña" />
            {m.role === 'admin' ? (
              <Opcion m={m} titulo="Cambiar a empleado." efecto="Ya no podrá administrar al personal. Cierra sus sesiones." confirmar="rol" boton="Hacer empleado" />
            ) : (
              <Opcion m={m} titulo="Cambiar a admin." efecto="Podrá administrar al personal. Cierra sus sesiones." confirmar="rol" boton="Hacer admin" />
            )}
            <Opcion m={m} titulo="Desactivar." efecto="Ya no podrá entrar. Puedes reactivarla después." confirmar="desactivar" boton="Desactivar" peligro />
          </>
        ) : (
          <li>
            <p>
              <strong>Reactivar.</strong> {m.must_change_password ? 'Podrá volver a entrar cuando tenga una contraseña temporal vigente.' : 'Podrá volver a entrar con su contraseña.'}
            </p>
            <form method="post" action={ruta(m, 'estado')}>
              <input type="hidden" name="activa" value="1" />
              <button class="btn btn-secondary" type="submit" data-enviando="Reactivando…">
                Reactivar
              </button>
            </form>
          </li>
        )}
      </ul>
    </details>
  )
}

function pregunta(m: StaffMember, accion: Confirmacion) {
  if (accion === 'temporal') {
    return {
      titulo: `¿Generar otra contraseña para ${m.name}?`,
      efecto: 'Su sesión se cierra ahora mismo y su contraseña actual deja de servir. Verás la nueva una sola vez para entregarla.',
      ruta: ruta(m, 'temporal'),
      campo: null,
      boton: 'Generar contraseña',
      peligro: false,
    }
  }
  if (accion === 'rol') {
    const rol = otroRol(m)
    return {
      titulo: `¿Hacer ${rol} a ${m.name}?`,
      efecto: `${rol === 'admin' ? 'Entrará a todo y podrá administrar al personal.' : 'Ya no podrá administrar al personal.'} Su sesión se cierra y tendrá que entrar otra vez.`,
      ruta: ruta(m, 'rol'),
      campo: { name: 'rol', value: rol },
      boton: `Hacer ${rol}`,
      peligro: false,
    }
  }
  return {
    titulo: `¿Desactivar la cuenta de ${m.name}?`,
    efecto: 'Su sesión se cierra ahora mismo y no podrá volver a entrar. Lo que ya registró se conserva y puedes reactivar la cuenta después.',
    ruta: ruta(m, 'estado'),
    campo: { name: 'activa', value: '0' },
    boton: 'Desactivar cuenta',
    peligro: true,
  }
}

/** Pregunta en el renglón de la persona, con su consecuencia. */
export function Confirmar({ m, accion }: { m: StaffMember; accion: Confirmacion }) {
  const p = pregunta(m, accion)
  return (
    <div class="confirmar" role="group" aria-labelledby="confirmar">
      <h3 id="confirmar" tabindex={-1}>
        {p.titulo}
      </h3>
      <p>{p.efecto}</p>
      <form class="acciones" method="post" action={p.ruta}>
        {p.campo !== null && <input type="hidden" name={p.campo.name} value={p.campo.value} />}
        <button class={p.peligro ? 'btn btn-danger' : 'btn btn-primary'} type="submit" data-enviando="Guardando…">
          {p.boton}
        </button>
        <a class="btn btn-secondary" href={`/admin/personal?abrir=${m.id}`}>
          Cancelar
        </a>
      </form>
    </div>
  )
}
