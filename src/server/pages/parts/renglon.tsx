import { formatMxn } from '../../../shared/domain/money'
import type { Compat, ProductListItem } from '../../../shared/schemas/catalog'
import { Sello } from './sello'

/** Rango de años con raya: "2019–2024", o un solo año. */
export const years = (from: number, to: number) => (from === to ? String(from) : `${from}–${to}`)

/** Imagen del producto o, si no tiene, el dibujo de su categoría (CA6). */
export function imageOf(item: Pick<ProductListItem, 'image' | 'imageAlt' | 'categoryDrawing' | 'categoryName'>) {
  const drawingAlt = `Dibujo de ${item.categoryName.toLowerCase()}`
  if (item.image !== null) return { src: item.image, alt: item.imageAlt ?? drawingAlt }
  return { src: `/img/categorias/${item.categoryDrawing}.svg`, alt: drawingAlt }
}

/** Sello de compatibilidad del renglón: el rango de la moto elegida que incluye su año, si no el primero. */
function compatText(compat: Compat[], prefer?: RenglonProps['moto']): string {
  const first = compat.find((c) => prefer !== undefined && c.brand === prefer.brand && c.model === prefer.model && prefer.year >= c.yearFrom && prefer.year <= c.yearTo) ?? compat[0]
  if (first === undefined) return 'Pregunta en qué moto entra'
  const more = compat.length > 1 ? ` y ${compat.length - 1} más` : ''
  return `Le queda a ${first.brand} ${first.model} ${years(first.yearFrom, first.yearTo)}${more}`
}

export type RenglonProps = {
  item: ProductListItem
  /** Moto elegida en el filtro, para mostrar su compatibilidad. */
  moto?: { brand: string; model: string; year: number }
  /** Búsqueda: el nº de parte coincide exacto. */
  exact?: boolean
  /** "Lo que más se pide" (002): nombre en `h3` y datos en columnas. */
  portada?: boolean
}

/** Renglón del listado (system.md → Renglón de remisión): sin existencias ni costos (CA1, TM3). */
export function Renglon({ item, moto, exact = false, portada = false }: RenglonProps) {
  const img = imageOf(item)
  const href = `/producto/${item.slug}`
  const Titulo = portada ? 'h3' : 'h2'
  const nombre = (
    <>
      <Titulo>
        <a href={href}>{item.name}</a>
      </Titulo>
      <p class="parte mono">
        {item.partNumber}
        {exact && <span class="exacto">Nº de parte exacto</span>}
      </p>
    </>
  )
  return (
    <li class={item.available ? 'renglon' : 'renglon agotado'}>
      <figure class="foto">
        <img src={img.src} alt={img.alt} width="80" height="80" loading="lazy" decoding="async" data-origen="dibujada" />
      </figure>
      <div class={portada ? 'pieza' : undefined}>
        {portada ? <div>{nombre}</div> : nombre}
        {item.universal ? <Sello tipo="universal">Universal: revisa la medida</Sello> : <Sello>{compatText(item.compat, moto)}</Sello>}
        {!item.available && (
          <>
            {' '}
            <Sello tipo="agotado">Agotado</Sello>
          </>
        )}
      </div>
      <div class="renglon-importe">
        <span class="importe mono">{formatMxn(item.priceCents)}</span>
        <a class="ver" href={href} aria-label={`Ver pieza: ${item.name}`}>
          Ver pieza <span aria-hidden="true">→</span>
        </a>
      </div>
    </li>
  )
}
