import { formatMxn } from '../../../../shared/domain/money'
import type { PanelProduct } from '../../../../shared/schemas/products'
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
