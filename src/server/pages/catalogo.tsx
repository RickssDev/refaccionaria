import type { Child } from 'hono/jsx'
import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import type { MotoOption, ProductListItem } from '../../shared/schemas/catalog'
import type { CategoryCount } from '../catalog/repository'
import { Layout, type Seo } from './layout'
import type { EncabezadoProps } from './parts/encabezado'
import { FiltroMoto, type MotoSeleccion, completa } from './parts/filtro-moto'
import { IndiceTipos } from './parts/indice'
import { type Miga, Migas } from './parts/migas'
import { Paginacion } from './parts/paginacion'
import { Renglon } from './parts/renglon'
import { Sello } from './parts/sello'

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
  /** Moto completa elegida en el filtro: encabezado, sello y "Quitar filtro" (CA2). */
  moto?: { brand: string; model: string; year: number }
  /** La moto no tiene piezas específicas: el aviso y, en el listado, solo los universales (/review R5). */
  sinPiezas?: boolean
  listado: Listado
  brands: MotoOption[]
  selected: MotoSeleccion
  categories: CategoryCount[]
  /** Qué marca el encabezado como página actual. */
  actual?: EncabezadoProps['actual']
}

const piezas = (n: number) => (n === 1 ? '1 pieza' : `${n} piezas`)

function Resumen({ moto, listado, sinPiezas = false }: Pick<CatalogoPageProps, 'moto' | 'listado' | 'sinPiezas'>): Child {
  if (moto !== undefined) {
    return (
      <>
        <p class="resumen">
          <span>{sinPiezas ? 'Sin piezas registradas' : `${piezas(listado.total)} le quedan`}</span>
          <a href="/catalogo">Quitar filtro</a>
          <a class="cambiar-moto" href="#tu-moto">
            Cambiar moto
          </a>
        </p>
        {!sinPiezas && (
          <p class="sello-moto">
            <Sello>{`Le queda a tu ${moto.brand} ${moto.model} ${moto.year}`}</Sello>
          </p>
        )}
      </>
    )
  }
  return (
    <p class="resumen">
      <span>{piezas(listado.total)}</span>
      <a class="cambiar-moto" href="#tu-moto">
        Elegir mi moto
      </a>
    </p>
  )
}

/** Catálogo, categoría y marca (CA1, CA2, CA4): lista de remisión con la hoja "Tu moto". */
export function CatalogoPage(props: CatalogoPageProps) {
  const { seo, demo, migas, h1, moto, sinPiezas = false, listado, brands, selected, categories, actual } = props
  return (
    <Layout
      seo={seo}
      demo={demo}
      actual={actual}
      busca={{ moto: moto && completa(selected) }}
      scripts={['/js/filtro-moto.js']}
    >
      <div class="wrap">
        <Migas items={migas} />
        <div class="cat-grid">
          <div>
            <div class="page-head">
              <h1>{h1}</h1>
              <Resumen moto={moto} listado={listado} sinPiezas={sinPiezas} />
            </div>
            {sinPiezas && (
              <div class="aviso">
                <p>
                  <strong>Aún no tenemos piezas registradas para esta moto.</strong> Escríbenos con el modelo y el año: revisamos si
                  tenemos la pieza o la conseguimos.
                </p>
                <div class="acciones">
                  <a class="btn btn-primary" href={whatsappUrl(MENSAJE_GENERAL)}>
                    Pregunta por WhatsApp
                  </a>
                  <a class="btn btn-secondary" href="/catalogo">
                    Ver todo el catálogo
                  </a>
                </div>
              </div>
            )}
            {sinPiezas && listado.items.length > 0 && <h2 class="lista-titulo">Piezas universales: revisa la medida</h2>}
            {(!sinPiezas || listado.items.length > 0) && (
              <>
                <div class="lista-head" aria-hidden="true">
                  <span>Pieza y compatibilidad</span>
                  <span>Importe</span>
                </div>
                {listado.items.length === 0 ? (
                  <p class="conteo">Todavía no hay piezas en esta sección.</p>
                ) : (
                  <ul class="renglones catalogo">
                    {listado.items.map((item) => (
                      <Renglon item={item} moto={moto} />
                    ))}
                  </ul>
                )}
                <Paginacion page={listado.page} pageCount={listado.pageCount} hrefFor={listado.hrefFor} />
                <p class="conteo">
                  Mostrando {listado.items.length} de {piezas(listado.total)}. Los agotados van al final.
                </p>
              </>
            )}
          </div>
          <aside class="filtro" id="tu-moto" aria-label="Filtrar por moto y tipo de pieza">
            <FiltroMoto brands={brands} selected={selected} />
            <IndiceTipos categories={categories} />
          </aside>
        </div>
      </div>
    </Layout>
  )
}
