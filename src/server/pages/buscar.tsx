import { MENSAJE_GENERAL, whatsappUrl } from '../../shared/config/negocio'
import { searchKey } from '../../shared/domain/normalize'
import type { MotoOption } from '../../shared/schemas/catalog'
import type { CategoryCount } from '../catalog/repository'
import type { Listado } from './catalogo'
import { Layout, type Seo } from './layout'
import type { Moto } from './parts/etiquetas'
import { FiltroMoto, type MotoSeleccion, completa } from './parts/filtro-moto'
import { Icono } from './parts/iconos'
import { Migas } from './parts/migas'
import { Paginacion, pageHref } from './parts/paginacion'
import { Tarjeta } from './parts/tarjeta'
import { ListaTipos } from './parts/tipos'

const MIGAS = [{ label: 'Inicio', href: '/' }, { label: 'Búsqueda' }]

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
  moto?: Moto
  /** Se eligió moto pero falta algún dato: los resultados son de todas. */
  aMedias: boolean
}

/** La moto elegida, con el enlace a todas; o el aviso de que falta terminarla (002 CA3). */
function TuMoto({ q, moto, aMedias, aviso }: Pick<BuscarPageProps, 'q' | 'moto' | 'aMedias'> & { aviso: string }) {
  if (moto === undefined && !aMedias) return null
  return (
    <div class={moto === undefined ? 'tu-moto tu-moto-gris' : 'tu-moto'}>
      <p>{moto === undefined ? aviso : `Tu moto: ${moto.brand} ${moto.model} ${moto.year}`}</p>
      {moto === undefined ? (
        <a class="enlace" href="#tu-moto">
          Termina de elegir tu moto
        </a>
      ) : (
        <a class="enlace" href={pageHref('/buscar', { q }, 1)}>
          Ver «{q}» para todas las motos
        </a>
      )}
    </div>
  )
}

/** Resultados y sin resultados (003 CA3, 006 CA5): el texto buscado siempre se muestra escapado (TM1). */
export function BuscarPage({ seo, demo, q, listado, brands, categories, selected, moto, aMedias }: BuscarPageProps) {
  const key = searchKey(q)
  const hay = listado.total > 0
  const paraMoto = moto && `${moto.brand} ${moto.model} ${moto.year}`
  return (
    <Layout
      seo={seo}
      demo={demo}
      busca={{ q, moto: moto && completa(selected) }}
      styles={['/styles/catalogo.css']}
      scripts={['/js/filtro-moto.js']}
    >
      <div class="wrap">
        <div class="cat-cabeza">
          <Migas items={MIGAS} />
          {hay ? (
            <h1>Resultados para «{q}»</h1>
          ) : (
            <h1>
              No encontramos «{q}»{paraMoto && ` para tu ${paraMoto}`}
            </h1>
          )}
          {hay && (
            <p class="suave">
              {listado.total === 1 ? '1 pieza' : `${listado.total} piezas`}
              {moto !== undefined && ' para tu moto'}
            </p>
          )}
        </div>
        <div class="cat">
          {hay ? (
            <FiltroMoto brands={brands} selected={selected} q={q} abierto={aMedias}>
              <ListaTipos categories={categories} />
            </FiltroMoto>
          ) : (
            <FiltroMoto brands={brands} selected={selected} abierto={aMedias} boton="Elegir mi moto" />
          )}
          {hay ? (
            <div>
              <TuMoto q={q} moto={moto} aMedias={aMedias} aviso="Mostramos piezas de todas las motos." />
              <ul class="piezas">
                {listado.items.map((item) => (
                  <Tarjeta item={item} moto={moto} exact={searchKey(item.partNumber) === key} />
                ))}
              </ul>
              <Paginacion page={listado.page} pageCount={listado.pageCount} total={listado.total} hrefFor={listado.hrefFor} />
            </div>
          ) : (
            <div class="vacio">
              <TuMoto q={q} moto={moto} aMedias={aMedias} aviso="Buscamos en piezas de todas las motos." />
              <p class="vacio-texto">Revisa cómo está escrito o elige tu moto y te mostramos solo lo que le queda.</p>
              <div class="foto-whatsapp">
                <h2>¿Tienes la pieza a la mano?</h2>
                <p>Mándanos foto de la pieza y los datos de tu moto, y te decimos cuál es.</p>
                <a class="btn btn-block" href={whatsappUrl(MENSAJE_GENERAL)}>
                  <Icono nombre="whatsapp" />
                  Escríbenos por WhatsApp
                </a>
              </div>
              <ListaTipos categories={categories} title="Busca por tipo de pieza" columnas />
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
