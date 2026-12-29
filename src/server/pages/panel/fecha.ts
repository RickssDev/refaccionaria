import { NEGOCIO } from '../../../shared/config/negocio'

// Fechas de los paneles, en la zona del negocio (spec 004, CA5).

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const formato = new Intl.DateTimeFormat('en-US', { timeZone: NEGOCIO.zonaHoraria, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })

function partes(fecha: Date) {
  const p = Object.fromEntries(formato.formatToParts(fecha).map(({ type, value }) => [type, Number(value)])) as Record<'year' | 'month' | 'day' | 'hour' | 'minute', number>
  return { ...p, dia: Date.UTC(p.year, p.month - 1, p.day) / 86_400_000, min: String(p.minute).padStart(2, '0') }
}
const hora = (p: ReturnType<typeof partes>) => `${p.hour % 12 || 12}:${p.min} ${p.hour < 12 ? 'a. m.' : 'p. m.'}`
const diaMes = (p: ReturnType<typeof partes>) => `${p.day} ${MESES[p.month - 1] ?? ''}`

/** "Hoy a las 9:00 p. m.", "Mañana a las 9:00 a. m." o "26 dic a las 9:00 a. m." */
export function finDeSesion(iso: string, now: Date): string {
  const p = partes(new Date(iso))
  const faltan = p.dia - partes(now).dia
  const cuando = faltan === 0 ? 'Hoy' : faltan === 1 ? 'Mañana' : diaMes(p)
  return `${cuando} a las ${hora(p)}`
}

/** Vigencia de la contraseña temporal: "26 dic, 10:15 a. m." en la lista y "26 dic a las 10:15 a. m." en una frase. */
export function vigencia(iso: string, union: ', ' | ' a las ' = ', '): string {
  const p = partes(new Date(iso))
  return `${diaMes(p)}${union}${hora(p)}`
}

const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** "28 de diciembre de 2026 a las 18:42", para los correos (spec 005). */
export function fechaLarga(fecha: Date): string {
  const p = partes(fecha)
  return `${p.day} de ${MESES_LARGOS[p.month - 1] ?? ''} de ${p.year} a las ${p.hour}:${p.min}`
}
