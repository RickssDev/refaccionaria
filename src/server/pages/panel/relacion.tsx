import type { Child } from 'hono/jsx'
import type { StaffMember, StaffStatus } from '../../auth/users'
import { ROL } from '../panel-layout'
import { vigencia } from './fecha'

const ESTADO: Record<StaffStatus, { clase: string; texto: string }> = {
  activa: { clase: 'sello sello-disponible', texto: 'Activa' },
  pendiente: { clase: 'sello sello-pendiente', texto: 'Pendiente' },
  vencida: { clase: 'sello sello-pendiente', texto: 'Pendiente' },
  desactivada: { clase: 'sello sello-agotado', texto: 'Desactivada' },
}

/** Vigencia de la contraseña temporal, corta para que no se parta (observación 2 del acta). */
function Vigencia({ m }: { m: StaffMember }) {
  if ((m.status !== 'pendiente' && m.status !== 'vencida') || m.temp_expires_at === null) return null
  return (
    <span class="vigencia">
      {m.status === 'pendiente' ? 'Vence' : 'Venció'} el {vigencia(m.temp_expires_at)}
    </span>
  )
}

export type RelacionProps = {
  staff: StaffMember[]
  /** Muestra la vigencia de las temporales. */
  detalle?: boolean
  /** Lo que va al final de cada renglón. */
  accion?: (m: StaffMember) => Child
}

/** Relación del personal con su total al pie, como una nota (system.md). Los clientes no aparecen. */
export function Relacion({ staff, detalle = false, accion }: RelacionProps) {
  const pueden = staff.filter((m) => m.status === 'activa' || m.status === 'pendiente').length
  return (
    <div class="relacion">
      <p class="raya-head" aria-hidden="true">
        <span>Persona</span>
        <span>Rol</span>
        <span>Estado</span>
        <span></span>
      </p>
      <ul class="raya">
        {staff.map((m) => (
          <li class={m.active ? undefined : 'off'}>
            <div>
              <h2>{m.name}</h2>
              <p class="correo">{m.email}</p>
            </div>
            <div class="rol-fila">
              <span class={m.role === 'admin' ? 'sello' : 'sello sello-empleado'}>{ROL[m.role]}</span>
              <div class="estado-celda">
                <span class={ESTADO[m.status].clase}>{ESTADO[m.status].texto}</span>
                {detalle && <Vigencia m={m} />}
              </div>
            </div>
            {accion?.(m)}
          </li>
        ))}
      </ul>
      <p class="total">
        <span>Pueden entrar</span>{' '}
        <span>
          {pueden} de {staff.length}
        </span>
      </p>
    </div>
  )
}
