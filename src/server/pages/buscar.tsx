import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import { searchKey } from '../../shared/domain/normalize'
import type { MotoOption } from '../../shared/schemas/catalog'
import type { CategoryCount } from '../catalog/repository'
import type { Listado } from './catalogo'
import { Layout, type Seo } from './layout'
import { FiltroMoto, type MotoSeleccion } from './parts/filtro-moto'
import { IndiceTipos } from './parts/indice'
import { Migas } from './parts/migas'
import { Paginacion, pageHref } from './parts/paginacion'
import { Renglon } from './parts/renglon'

const MIGAS = [{ label: 'Inicio', href: '/' }, { label: 'Búsqueda' }]

/** Campo de búsqueda en una línea; conserva el texto buscado y la moto elegida. */
function Busca({ q, selected, block = false }: { q: string; selected: MotoSeleccion; block?: boolean }) {
  return (
    <form class={block ? undefined : 'busca'} action="/buscar" method="get" role="search" aria-label="Buscar por pieza o nº de parte">
      {Object.entries(selected).map(([name, value]) => value !== undefined && <input type="hidden" name={name} value={String(value)} />)}
      <div class="field">
        <label for="q">Pieza o nº de parte</label>
        <input id="q" name="q" class="mono" type="search" value={q} maxlength={100} autocomplete="off" />
      </div>
      <button class={block ? 'btn btn-primary btn-block' : 'btn btn-primary'} type="submit">
        Buscar refacción
      </button>
    </form>
  )
}

export type BuscarPageProps = {
  seo: Seo
  demo: boolean
  q: string
  listado: Listado
  brands: MotoOption[]
  categories: CategoryCount[]
  /** Lo que se eligió de la moto, aunque esté incompleto. */
  selected: MotoSeleccion
  /** Moto completa: los resultados son solo los que le quedan (002 CA3). */
  moto?: { brand: string; model: string; year: number }
  /** Se eligió moto pero falta algún dato: los resultados son de todas. */
  aMedias: boolean
}

/** Enlace que deja solo el texto, o aviso y enlace para terminar de elegir la moto (002 CA3). */
function OtrasMotos({ q, selected, moto, aMedias }: Pick<BuscarPageProps, 'q' | 'selected' | 'moto' | 'aMedias'>) {
  if (moto !== undefined) return <a href={pageHref('/buscar', { q }, 1)}>Ver para todas las motos</a>
  if (aMedias) return <a href={`${pageHref('/catalogo', selected, 1)}#tu-moto`}>Termina de elegir tu moto</a>
  return null
}

/** Resultados y sin resultados (CA3): el texto buscado siempre se muestra escapado (TM2). */
export function BuscarPage({ seo, demo, q, listado, brands, categories, selected, moto, aMedias }: BuscarPageProps) {
  const key = searchKey(q)
  const paraMoto = moto && `${moto.brand} ${moto.model} ${moto.year}`
  const otras = <OtrasMotos q={q} selected={selected} moto={moto} aMedias={aMedias} />
  if (listado.total === 0) {
    return (
      <Layout seo={seo} demo={demo}>
        <div class="wrap">
          <Migas items={MIGAS} />
          <div class="page-head">
            <h1>
              No encontramos «{q}»{paraMoto && ` para tu ${paraMoto}`}
            </h1>
            <p class="lede">
              Revisa cómo está escrito o elige tu moto y te mostramos solo lo que le queda. ¿Tienes la pieza a la mano?{' '}
              <a href={whatsappUrl(MENSAJE_GENERAL)}>Escríbenos por WhatsApp</a> con una foto.
            </p>
            {(paraMoto || aMedias) && (
              <p class="resumen">
                {aMedias && <span>Buscamos en piezas de todas las motos.</span>}
                {otras}
              </p>
            )}
          </div>
          <div class="vacio">
            <div>
              <FiltroMoto brands={brands} selected={selected} title="Elige tu moto" folio="Búsqueda" />
              <p class="or">o escribe otra vez</p>
              <Busca q={q} selected={selected} block />
            </div>
            <div>
              <IndiceTipos categories={categories} title="Busca por tipo de pieza" />
              <div class="dudas section">
                <div class="section-head">
                  <h2>¿No sabes cómo se llama?</h2>
                </div>
                <p>Mándanos foto de la pieza y los datos de tu moto, y te decimos cuál es.</p>
                <div class="acciones">
                  <a class="btn btn-secondary" href={whatsappUrl(MENSAJE_GENERAL)}>
                    Mandar foto por WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Layout>
    )
  }
  return (
    <Layout seo={seo} demo={demo}>
      <div class="wrap">
        <Migas items={MIGAS} />
        <div class="page-head">
          <h1>Resultados para «{q}»</h1>
          <p class="resumen">
            <span>
              {paraMoto && `Para tu ${paraMoto} · `}
              {listado.total === 1 ? '1 pieza' : `${listado.total} piezas`}
              {aMedias && '. Mostramos piezas de todas las motos.'}
            </span>
            {otras}
          </p>
        </div>
        <Busca q={q} selected={selected} />
        <div class="lista-head" aria-hidden="true">
          <span>Pieza y compatibilidad</span>
          <span>Importe</span>
        </div>
        <ul class="renglones catalogo">
          {listado.items.map((item) => (
            <Renglon item={item} moto={moto} exact={searchKey(item.partNumber) === key} />
          ))}
        </ul>
        <Paginacion page={listado.page} pageCount={listado.pageCount} hrefFor={listado.hrefFor} />
        <p class="conteo">
          ¿No es lo que buscas? <a href="/catalogo#tu-moto">Busca por tu moto</a>.
        </p>
      </div>
    </Layout>
  )
}
