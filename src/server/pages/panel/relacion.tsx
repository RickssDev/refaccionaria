import type { Child } from 'hono/jsx'
import type { StaffMember, StaffStatus } from '../../auth/users'
import { ROL } from '../panel-layout'
import { Estado, type EstadoTipo } from '../parts/etiquetas'
import { vigencia } from './fecha'

const ESTADO: Record<StaffStatus, { tipo: EstadoTipo; texto: string }> = {
  activa: { tipo: 'bien', texto: 'Activa' },
  pendiente: { tipo: 'pendiente', texto: 'Pendiente' },
  vencida: { tipo: 'pendiente', texto: 'Pendiente' },
  desactivada: { tipo: 'mal', texto: 'Desactivada' },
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

/** Ancla de la fila de una persona: "Cerrar" regresa a ella. */
export const filaId = (m: StaffMember) => `persona-${m.id}`

export type RelacionProps = {
  staff: StaffMember[]
  /** Muestra la vigencia de las temporales. */
  detalle?: boolean
  /** Lo que va al final de cada fila. */
  accion?: (m: StaffMember) => Child
}

/** Relación del personal con su total al pie (system.md → Panel). Los clientes no aparecen. */
export function Relacion({ staff, detalle = false, accion }: RelacionProps) {
  const pueden = staff.filter((m) => m.status === 'activa' || m.status === 'pendiente').length
  return (
    <>
      <ul class={accion === undefined ? 'personal' : 'personal personal-acciones'}>
        {staff.map((m) => (
          <li id={filaId(m)}>
            <div class="persona">
              <b>{m.name}</b>
              <span class="chico suave">{m.email}</span>
            </div>
            <div class="persona-estado">
              <span class="estado">{ROL[m.role]}</span>
              <Estado tipo={ESTADO[m.status].tipo}>{ESTADO[m.status].texto}</Estado>
              {detalle && <Vigencia m={m} />}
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
    </>
  )
}
