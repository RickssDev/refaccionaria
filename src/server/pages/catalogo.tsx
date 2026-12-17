import type { Child } from 'hono/jsx'
import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import type { MotoOption, ProductListItem } from '../../shared/schemas/catalog'
import type { CategoryCount } from '../catalog/repository'
import { Layout, type Seo } from './layout'
import { FiltroMoto, type MotoSeleccion } from './parts/filtro-moto'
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
  /** Listado, o `null` si la moto no tiene piezas registradas. */
  listado: Listado | null
  brands: MotoOption[]
  selected: MotoSeleccion
  categories: CategoryCount[]
}

const piezas = (n: number) => (n === 1 ? '1 pieza' : `${n} piezas`)

function Resumen({ moto, listado }: Pick<CatalogoPageProps, 'moto' | 'listado'>): Child {
  if (moto !== undefined) {
    return (
      <>
        <p class="resumen">
          <span>{listado === null ? 'Sin piezas registradas' : `${piezas(listado.total)} le quedan`}</span>
          <a href="/catalogo">Quitar filtro</a>
          <a class="cambiar-moto" href="#tu-moto">
            Cambiar moto
          </a>
        </p>
        {listado !== null && (
          <p class="sello-moto">
            <Sello>{`Le queda a tu ${moto.brand} ${moto.model} ${moto.year}`}</Sello>
          </p>
        )}
      </>
    )
  }
  return (
    <p class="resumen">
      <span>{piezas(listado?.total ?? 0)}</span>
      <a class="cambiar-moto" href="#tu-moto">
        Elegir mi moto
      </a>
    </p>
  )
}

/** Catálogo, categoría y marca (CA1, CA2, CA4): lista de remisión con la hoja "Tu moto". */
export function CatalogoPage(props: CatalogoPageProps) {
  const { seo, demo, migas, h1, moto, listado, brands, selected, categories } = props
  return (
    <Layout seo={seo} demo={demo} current="catalogo" scripts={['/js/filtro-moto.js']}>
      <div class="wrap">
        <Migas items={migas} />
        <div class="cat-grid">
          <div>
            <div class="page-head">
              <h1>{h1}</h1>
              <Resumen moto={moto} listado={listado} />
            </div>
            {listado === null ? (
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
            ) : (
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
