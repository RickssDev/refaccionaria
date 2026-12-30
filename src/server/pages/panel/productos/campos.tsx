import type { Child } from 'hono/jsx'
import { formatMxn } from '../../../../shared/domain/money'
import type { PanelProduct } from '../../../../shared/schemas/products'
import { ErrorCampo, type Errores } from '../../acceso/campos'
import { Icono } from '../../parts/iconos'
import { NombrePieza } from '../../parts/tarjeta'

// Piezas que comparten la lista, la pieza y su formulario (spec 007, candidato c4).

export const ESTILOS_PRODUCTOS = ['/styles/productos.css']

const numero = (n: number) => n.toLocaleString('en-US')
export const piezas = (n: number) => (n === 1 ? '1 pieza' : `${numero(n)} piezas`)
export const costo = (cents: number | null) => (cents === null ? 'Sin costo' : formatMxn(cents))

/** Nombre de la pieza: ni las medidas ("500 ml", "20W-50") ni un modelo con su número ("GN 125") se parten. */
export function Nombre({ children }: { children: string }) {
  const junto = children.replace(/(\d) (?=(?:ml|l|cc|mm|cm|kg|g|t|w|v)\b)/gi, '$1\u00a0').replace(/\b([A-Z]{2,4}) (?=\d)/g, '$1\u00a0')
  return <NombrePieza>{junto}</NombrePieza>
}

/** Dibujo de la pieza o, si no tiene, el de su tipo. Es adorno: el nombre va al lado. */
export const Dibujo = ({ pieza }: { pieza: Pick<PanelProduct, 'image' | 'drawing'> }) => (
  <span class="pieza-dibujo">
    <img src={pieza.image ?? `/img/categorias/${pieza.drawing}.svg`} alt="" width="200" height="200" data-origen="dibujada" />
  </span>
)

/** Cuántas hay; nunca un número menor a cero. */
export const Existencia = ({ stock }: { stock: number }) =>
  stock > 0 ? (
    <span class="pieza-hay">{piezas(stock)}</span>
  ) : (
    <span class="estado estado-mal">
      <Icono nombre="cruz" />
      Agotado
    </span>
  )

export type CampoProps = {
  name: string
  label: string
  value?: string
  errores?: Errores
  opcional?: boolean
  /** Hay un aviso (`Ojo`) de este campo: lo nombra y, salvo que `foco` diga otra cosa, lo recibe. */
  aviso?: boolean
  foco?: boolean
  ayuda?: string
}

/** Lo que todo campo dice de sí: su error, su aviso, su ayuda y si recibe el foco. */
export const estadoCampo = ({ name, errores = {}, aviso = false, foco = aviso, ayuda }: Pick<CampoProps, 'name' | 'errores' | 'aviso' | 'foco' | 'ayuda'>) => ({
  'aria-invalid': errores[name] === undefined ? undefined : 'true',
  'aria-describedby': [ayuda !== undefined && `${name}-ayuda`, errores[name] !== undefined && `${name}-error`, aviso && `${name}-aviso`].filter(Boolean).join(' ') || undefined,
  autofocus: foco || undefined,
})

const Ayuda = ({ name, children }: { name: string; children?: Child }) => (
  <p class="ayuda" id={`${name}-ayuda`}>
    {children}
  </p>
)

/** Campo de texto con su etiqueta y su error. `numero`: teclado de números, para los años. */
export function Texto({ name, label, value, opcional = false, numero = false, placeholder, ...rest }: CampoProps & { numero?: boolean; placeholder?: string }) {
  const { errores = {} } = rest
  return (
    <div class="field">
      <label for={name}>{label}</label>
      <input id={name} name={name} inputmode={numero ? 'numeric' : undefined} autocomplete="off" value={value} placeholder={placeholder} required={!opcional} {...estadoCampo({ name, ...rest })} />
      {errores[name] !== undefined && <ErrorCampo name={name}>{errores[name]}</ErrorCampo>}
    </div>
  )
}

/** Importe en pesos: el signo va fuera del campo, así no hay que escribirlo. */
export function Pesos({ name, label, value, opcional = false, ...rest }: CampoProps) {
  const { errores = {}, ayuda } = rest
  return (
    <div class="field">
      <label for={name}>{label}</label>
      <div class="pesos">
        <span aria-hidden="true">$</span>
        <input id={name} name={name} inputmode="decimal" autocomplete="off" value={value} required={!opcional} {...estadoCampo({ name, ...rest })} />
      </div>
      {ayuda !== undefined && <Ayuda name={name}>{ayuda}</Ayuda>}
      {errores[name] !== undefined && <ErrorCampo name={name}>{errores[name]}</ErrorCampo>}
    </div>
  )
}

/** Aviso que deja guardar: dice qué revisar de un campo (CA6, CA7). */
export const Ojo = ({ name, children }: { name: string; children?: Child }) => (
  <p class="ojo" id={`${name}-aviso`} role="alert">
    <Icono nombre="mal" />
    <span>{children}</span>
  </p>
)
