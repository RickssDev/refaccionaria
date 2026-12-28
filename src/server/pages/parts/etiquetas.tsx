import type { Child } from 'hono/jsx'
import type { Compat } from '../../../shared/schemas/catalog'
import { Icono, type IconoNombre } from './iconos'

export type Moto = { brand: string; model: string; year: number }

/** Rango de años con raya: "2019–2024", o un solo año. */
export const years = (from: number, to: number) => (from === to ? String(from) : `${from}–${to}`)

/** Los espacios no parten el texto si cabe entero en un renglón; uno larguísimo sí se parte (CA13). */
export const sinPartir = (s: string) => s.replace(/ /g, '\u00a0')

/** Marca y modelo con sus años: los años nunca se parten entre renglones (system.md → Le queda a). */
export function MotoYAnios({ compat: c, mas = 0 }: { compat: Compat; mas?: number }) {
  return (
    <>
      {c.brand} {sinPartir(c.model)} <span class="junto">{years(c.yearFrom, c.yearTo)}</span>
      {mas > 0 && ` ${sinPartir(`y ${mas} más`)}`}
    </>
  )
}

/** El rango de la moto elegida que incluye su año; si no, el primero. */
function paraEsta(compat: Compat[], prefer?: Moto): Compat | undefined {
  return compat.find((c) => prefer !== undefined && c.brand === prefer.brand && c.model === prefer.model && prefer.year >= c.yearFrom && prefer.year <= c.yearTo) ?? compat[0]
}

export type QuedaProps = {
  item: { universal: boolean; compat: Compat[] }
  /** Moto elegida: se dice su rango, y en gris, porque ya no distingue una pieza de otra. */
  moto?: Moto
}

/** "Le queda a": amarilla con la moto y los años; gris si es universal o si ya se eligió la moto. */
export function Queda({ item, moto }: QuedaProps) {
  const compat = paraEsta(item.compat, moto)
  if (item.universal || compat === undefined) {
    return (
      <p class="queda queda-gris">
        {item.universal ? 'Universal: revisa la medida' : 'Pregunta en qué moto entra'}
      </p>
    )
  }
  return (
    <p class={moto === undefined ? 'queda' : 'queda queda-gris'}>
      <span>Le queda a</span>{' '}
      <b>
        <MotoYAnios compat={compat} mas={item.compat.length - 1} />
      </b>
    </p>
  )
}

export type EstadoTipo = 'bien' | 'pendiente' | 'agotado' | 'mal'

const ICONO: Record<EstadoTipo, IconoNombre> = { bien: 'bien', pendiente: 'reloj', agotado: 'reloj', mal: 'cruz' }

/** Etiqueta de estado (system.md): fondo suave, ícono y siempre texto, nunca solo el color. */
export function Estado({ tipo, children }: { tipo: EstadoTipo; children?: Child }) {
  return (
    <span class={`estado estado-${tipo}`}>
      <Icono nombre={ICONO[tipo]} />
      {children}
    </span>
  )
}
