import { formatMxn } from '../../../shared/domain/money'
import type { ProductListItem } from '../../../shared/schemas/catalog'
import { Estado, type Moto, Queda } from './etiquetas'

/** Imagen del producto o, si no tiene, el dibujo de su categoría (003 CA6, 006 CA10). */
export function imageOf(item: Pick<ProductListItem, 'image' | 'imageAlt' | 'categoryDrawing' | 'categoryName'>) {
  const drawingAlt = `Dibujo de ${item.categoryName.toLowerCase()}`
  if (item.image !== null) return { src: item.image, alt: item.imageAlt ?? drawingAlt }
  return { src: `/img/categorias/${item.categoryDrawing}.svg`, alt: drawingAlt }
}

/** Nombre de la pieza: las medidas con guion ("10W-40") no se parten entre líneas. */
export function NombrePieza({ children }: { children: string }) {
  return <>{children.split(/(\s+)/).map((w) => (/^(?=.*\d)[\w./]{1,8}-[\w./]{1,8}[,;:]?$/.test(w) ? <span class="junto">{w}</span> : w))}</>
}

export type TarjetaProps = {
  item: ProductListItem
  /** Moto elegida, para decir el rango que la incluye. */
  moto?: Moto
  /** Búsqueda: el nº de parte coincide exacto. */
  exact?: boolean
  /** Nivel del título según la página. */
  titulo?: 'h2' | 'h3'
}

/**
 * Tarjeta de pieza (system.md): un solo enlace, sin existencias ni costos (003 CA1, TM3). Se lee en voz
 * alta como se ve: nombre, nº de parte, moto, estado y precio. El dibujo va al final y se sube con CSS,
 * para que lo primero que se oiga sea el nombre de la pieza; el del tipo, que se repite, no se lee.
 */
export function Tarjeta({ item, moto, exact = false, titulo: Titulo = 'h2' }: TarjetaProps) {
  const img = imageOf(item)
  return (
    <li>
      <a class={item.available ? 'tarjeta' : 'tarjeta agotada'} href={`/producto/${item.slug}`}>
        <div class="tarjeta-texto">
          <Titulo>
            <NombrePieza>{item.name}</NombrePieza>
          </Titulo>
          <p class="parte mono">{item.partNumber}</p>
          {exact && <p class="chico">Nº de parte exacto</p>}
          <Queda item={item} moto={moto} />
          {!item.available && <Estado tipo="agotado">Agotado</Estado>}
          <p class="precio">{formatMxn(item.priceCents)}</p>
          <span class="ver">Ver pieza</span>
        </div>
        <div class="tarjeta-img">
          <img src={img.src} alt={item.image === null ? '' : img.alt} width="200" height="200" loading="lazy" decoding="async" data-origen="dibujada" />
        </div>
      </a>
    </li>
  )
}
