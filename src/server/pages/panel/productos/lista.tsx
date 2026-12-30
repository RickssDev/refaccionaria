import { can } from '../../../../shared/auth/permissions'
import { formatMxn } from '../../../../shared/domain/money'
import type { PanelProduct, ProductQuery } from '../../../../shared/schemas/products'
import type { Account } from '../../../auth/session'
import type { PanelList, PieceType } from '../../../catalog/products'
import type { Bindings } from '../../../env'
import { PanelLayout } from '../../panel-layout'
import { Icono } from '../../parts/iconos'
import { Paginacion, pageHref } from '../../parts/paginacion'
import { Dibujo, ESTILOS_PRODUCTOS, Existencia, Nombre, costo, piezas } from './campos'

/** Filtros con los que se ve la lista. `tipo` solo si existe. */
export type Filtros = Pick<ProductQuery, 'q' | 'ver'> & { tipo?: PieceType }

export type ListaProps = { env: Bindings; url: string; account: Account; lista: PanelList; tipos: PieceType[]; filtros: Filtros }

/** Dirección de la lista con sus filtros, en orden fijo. */
export const listaHref = ({ q, tipo, ver }: Filtros, page = 1) => pageHref('/productos', { q, tipo: tipo?.slug, ver }, page)

function Buscar({ filtros, tipos }: { filtros: Filtros; tipos: PieceType[] }) {
  return (
    <form class="buscar-pieza" action="/productos" role="search">
      <div class="field buscar-texto">
        <label class="sr-only" for="q">
          Buscar por nombre o nº de parte
        </label>
        <input id="q" name="q" type="search" value={filtros.q} placeholder="Nombre o nº de parte" autocomplete="off" maxlength={100} />
      </div>
      <div class="field">
        <label class="sr-only" for="tipo">
          Tipo de pieza
        </label>
        <select id="tipo" name="tipo">
          <option value="">Todos los tipos</option>
          {tipos.map((t) => (
            <option value={t.slug} selected={t.slug === filtros.tipo?.slug}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      {filtros.ver !== undefined && <input type="hidden" name="ver" value={filtros.ver} />}
      <button class="btn" type="submit">
        <Icono nombre="lupa" />
        Buscar
      </button>
    </form>
  )
}

/** Una pieza de la lista: el nombre lleva a ella. */
function Fila({ pieza }: { pieza: PanelProduct }) {
  return (
    <li class="pieza" id={pieza.slug}>
      <Dibujo pieza={pieza} />
      <div class="pieza-nombre">
        <a href={`/productos/${pieza.slug}`}>
          <b>
            <Nombre>{pieza.name}</Nombre>
          </b>{' '}
          <span class="mono suave">{pieza.partNumber}</span>
        </a>
      </div>
      <p class="pieza-costo">
        <Existencia stock={pieza.stock} /> <span class="suave">{pieza.costCents === null ? costo(null) : `Costo ${costo(pieza.costCents)}`}</span>
      </p>
      <p class="precio pieza-precio">{formatMxn(pieza.priceCents)}</p>
    </li>
  )
}

/** Qué piezas son: "con «ft150» en Cables". */
const cuales = ({ q, tipo }: Filtros) => [q !== '' && ` con «${q}»`, tipo !== undefined && ` en ${tipo.name}`].filter(Boolean).join('')

/** Lista vacía: la primera pieza, una búsqueda sin resultados o ninguna oculta. Siempre con una salida. */
function Vacia({ filtros, admin }: { filtros: Filtros; admin: boolean }) {
  const ocultas = filtros.ver === 'ocultas'
  const verOcultas = admin && !ocultas
  if (filtros.q !== '' || filtros.tipo !== undefined) {
    return (
      <section class="caja libreta-vacia">
        <h2>
          No hay piezas{ocultas && ' ocultas'}
          {cuales(filtros)}
        </h2>
        <p>
          {filtros.q !== '' && 'Revisa cómo está escrito o busca por nº de parte.'} {verOcultas && 'También puede estar entre las ocultas.'}
        </p>
        <a class="btn" href={listaHref({ q: '', ver: filtros.ver })}>
          Quitar la búsqueda
        </a>
      </section>
    )
  }
  if (ocultas) {
    return (
      <section class="caja libreta-vacia">
        <h2>No hay piezas ocultas</h2>
        <p>Todas las piezas están en la tienda.</p>
        <a class="btn" href="/productos">
          Ver las de la tienda
        </a>
      </section>
    )
  }
  return (
    <section class="caja libreta-vacia">
      <h2>{admin ? 'Agrega tu primera pieza' : 'Todavía no hay piezas'}</h2>
      <p>{admin ? 'Con nombre, nº de parte, tipo y precio ya sale en la tienda. Lo demás lo completas después.' : 'Aquí verás el precio, el costo y cuántas hay de cada una.'}</p>
      {admin && (
        <p>
          <a class="enlace" href="/productos?ver=ocultas">
            Ver ocultas
          </a>
        </p>
      )}
    </section>
  )
}

/** "Productos" (CA1, CA2): la libreta de precios del negocio. */
export function ListaPage({ env, url, account, lista, tipos, filtros }: ListaProps) {
  const admin = can(account.role, 'productos:administrar')
  const ocultas = filtros.ver === 'ocultas'
  const filtrada = filtros.q !== '' || filtros.tipo !== undefined
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Productos" description="Precio, costo y existencia de cada pieza." current="/productos" styles={ESTILOS_PRODUCTOS}>
      <div class="titulo-pagina">
        <h1>Productos</h1>
      </div>
      {(lista.total > 0 || filtrada || ocultas) && <Buscar filtros={filtros} tipos={tipos} />}
      {lista.total === 0 ? (
        <Vacia filtros={filtros} admin={admin} />
      ) : (
        <section class="caja libreta-caja" aria-label="Lista de piezas">
          <p class="libreta-cuenta">
            <b>{piezas(lista.total)}</b>{' '}
            <span class="suave">
              {ocultas && (lista.total === 1 ? 'oculta' : 'ocultas')}
              {cuales(filtros)}
              {!ocultas && !filtrada && 'en la tienda'}
            </span>
            {admin && (
              <a class="enlace" href={listaHref({ ...filtros, ver: ocultas ? undefined : 'ocultas' })}>
                {ocultas ? 'Ver las de la tienda' : 'Ver ocultas'}
              </a>
            )}
          </p>
          <ul class="libreta">
            {lista.items.map((pieza) => (
              <Fila pieza={pieza} />
            ))}
          </ul>
        </section>
      )}
      <Paginacion page={lista.page} pageCount={lista.pageCount} total={lista.total} hrefFor={(p) => listaHref(filtros, p)} />
    </PanelLayout>
  )
}
