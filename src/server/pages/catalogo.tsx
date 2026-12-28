import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import type { MotoOption, ProductListItem } from '../../shared/schemas/catalog'
import type { CategoryCount } from '../catalog/repository'
import { Layout, type Seo } from './layout'
import type { EncabezadoProps } from './parts/encabezado'
import type { Moto } from './parts/etiquetas'
import { FiltroMoto, type MotoSeleccion, completa } from './parts/filtro-moto'
import { Icono } from './parts/iconos'
import { type Miga, Migas } from './parts/migas'
import { Paginacion } from './parts/paginacion'
import { Tarjeta } from './parts/tarjeta'
import { ListaTipos } from './parts/tipos'

export type Listado = {
  items: ProductListItem[]
  total: number
  page: number
  pageCount: number
  hrefFor: (page: number) => string
}

export type CatalogoPageProps = {
  seo: Seo
  demo: boolean
  migas: Miga[]
  h1: string
  /** Moto completa elegida en el filtro: encabezado, etiqueta y "Quitar filtro" (CA2). */
  moto?: Moto
  /** El año entra en el rango del modelo: solo así viaja en el buscador del encabezado (TM2). */
  enRango?: boolean
  /** La moto no tiene piezas específicas: el aviso y, en el listado, solo los universales (/review R5). */
  sinPiezas?: boolean
  listado: Listado
  brands: MotoOption[]
  selected: MotoSeleccion
  /** Falta terminar de elegir la moto: el filtro llega abierto. */
  aMedias?: boolean
  categories: CategoryCount[]
  /** Qué marca el encabezado como página actual. */
  actual?: EncabezadoProps['actual']
}

const piezas = (n: number) => (n === 1 ? '1 pieza' : `${n} piezas`)

/** Catálogo, categoría y marca (003 CA1, CA2, CA4; 006 CA5): tarjetas, con "Tu moto" y los tipos a un lado. */
export function CatalogoPage(props: CatalogoPageProps) {
  const { seo, demo, migas, h1, moto, enRango = false, sinPiezas = false, listado, brands, selected, aMedias = false, categories, actual } = props
  return (
    <Layout
      seo={seo}
      demo={demo}
      actual={actual}
      busca={{ moto: enRango ? completa(selected) : undefined }}
      styles={['/styles/catalogo.css']}
      scripts={['/js/filtro-moto.js']}
    >
      <div class="wrap">
        <div class="cat-cabeza">
          <Migas items={migas} />
          <h1>{h1}</h1>
          <p class="suave">{sinPiezas ? 'Sin piezas registradas' : `${piezas(listado.total)}${moto === undefined ? '' : ' le quedan'}`}</p>
        </div>
        <div class="cat">
          <FiltroMoto brands={brands} selected={selected} abierto={aMedias}>
            <ListaTipos categories={categories} />
          </FiltroMoto>
          <div>
            {moto !== undefined && (
              <div class="tu-moto">
                <p>{sinPiezas ? `Tu moto: ${moto.brand} ${moto.model} ${moto.year}` : `Le queda a tu ${moto.brand} ${moto.model} ${moto.year}`}</p>
                <a class="enlace" href="/catalogo">
                  Quitar filtro
                </a>
              </div>
            )}
            {sinPiezas && (
              <div class="aviso">
                <Icono nombre="duda" />
                <div>
                  <p>
                    <strong>Aún no tenemos piezas registradas para esta moto.</strong> Escríbenos con el modelo y el año: revisamos si
                    tenemos la pieza o la conseguimos.
                  </p>
                  <a class="btn" href={whatsappUrl(MENSAJE_GENERAL)}>
                    <Icono nombre="whatsapp" />
                    Pregunta por WhatsApp
                  </a>
                </div>
              </div>
            )}
            {sinPiezas && listado.items.length > 0 && <h2 class="cat-subtitulo">Piezas universales: revisa la medida</h2>}
            {listado.items.length > 0 ? (
              <ul class="piezas">
                {listado.items.map((item) => (
                  <Tarjeta item={item} moto={moto} titulo={sinPiezas ? 'h3' : 'h2'} />
                ))}
              </ul>
            ) : (
              !sinPiezas && <p>Todavía no hay piezas en esta sección.</p>
            )}
            <Paginacion page={listado.page} pageCount={listado.pageCount} total={listado.total} hrefFor={listado.hrefFor} />
          </div>
        </div>
      </div>
    </Layout>
  )
}
