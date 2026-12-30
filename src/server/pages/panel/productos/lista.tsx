import type { Child } from 'hono/jsx'
import { can } from '../../../../shared/auth/permissions'
import { formatMxn } from '../../../../shared/domain/money'
import type { PanelProduct, ProductQuery } from '../../../../shared/schemas/products'
import type { Account } from '../../../auth/session'
import type { PanelList, PieceType } from '../../../catalog/products'
import type { Bindings } from '../../../env'
import { AvisoErrores, type Errores } from '../../acceso/campos'
import { PanelLayout } from '../../panel-layout'
import { Icono } from '../../parts/iconos'
import { Paginacion, pageHref } from '../../parts/paginacion'
import { Dibujo, ESTILOS_PRODUCTOS, Existencia, Nombre, Ojo, Pesos, costo, piezas } from './campos'

/** Filtros con los que se ve la lista. `tipo` solo si existe. */
export type Filtros = Pick<ProductQuery, 'q' | 'ver'> & { tipo?: PieceType }

/** Pieza con su precio abierto: lo escrito y, si no se guardó, por qué. */
export type PrecioAbierto = {
  pieza: PanelProduct
  valor: string
  /** Versión que se estaba viendo, si no es la actual: así el siguiente intento todavía avisa del cambio ajeno (CA11). */
  version?: number
  errores?: Errores
  /** Quedó por debajo del costo: qué se avisó, para no avisar dos veces de lo mismo (CA6). */
  vistos?: string
}

export type ListaProps = {
  env: Bindings
  url: string
  account: Account
  lista: PanelList
  tipos: PieceType[]
  filtros: Filtros
  abierto?: PrecioAbierto
  aviso?: Child
}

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

/** Campo oculto de cada filtro, para volver a la misma lista. */
const Volver = ({ filtros: { q, tipo, ver }, page }: { filtros: Filtros; page: number }) =>
  Object.entries({ q, tipo: tipo?.slug, ver, pagina: String(page) }).map(([name, value]) => value !== undefined && value !== '' && <input type="hidden" name={name} value={value} />)

/** Precio nuevo, en el mismo lugar de la pieza (CA6). */
function CambiarPrecio({ abierto: { pieza, valor, version = pieza.version, errores, vistos }, filtros, page }: { abierto: PrecioAbierto; filtros: Filtros; page: number }) {
  const bajo = vistos !== undefined && pieza.costCents !== null
  return (
    <form class="precio-form" method="post" action={`/productos/${pieza.slug}/precio`} novalidate>
      <input type="hidden" name="version" value={String(version)} />
      {vistos !== undefined && <input type="hidden" name="vistos" value={vistos} />}
      <Volver filtros={filtros} page={page} />
      <Pesos name="precio" label="Precio nuevo" value={valor} errores={errores} aviso={bajo} foco />
      {bajo && <Ojo name="precio">Queda por debajo del costo, {costo(pieza.costCents)}.</Ojo>}
      <div class="acciones">
        <button class="btn btn-primary" type="submit" data-enviando="Guardando…">
          {bajo ? 'Guardar de todos modos' : 'Guardar precio'}
        </button>
        <a class="btn" href={listaHref(filtros, page)}>
          Cancelar
        </a>
      </div>
    </form>
  )
}

/** Una pieza de la lista: el nombre lleva a ella. `precio`: dirección para cambiarlo, si se puede. */
function Fila({ pieza, precio, children }: { pieza: PanelProduct; precio?: string; children?: Child }) {
  return (
    <li class={children ? 'pieza pieza-abierta' : 'pieza'} id={pieza.slug}>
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
      {!children && precio !== undefined && (
        <a class="enlace pieza-accion" href={precio}>
          Cambiar precio<span class="sr-only"> de {pieza.name}</span>
        </a>
      )}
      {children}
    </li>
  )
}

/** Qué piezas son: "con «ft150» en Cables". */
const cuales = ({ q, tipo }: Filtros) => [q !== '' && ` con «${q}»`, tipo !== undefined && ` en ${tipo.name}`].filter(Boolean).join('')

/** Lista vacía: la primera pieza, una búsqueda sin resultados o ninguna oculta. Siempre con una salida. */
const AgregarPieza = () => (
  <a class="btn btn-primary" href="/productos/nueva">
    Agregar pieza
  </a>
)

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
      {admin && <AgregarPieza />}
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
export function ListaPage({ env, url, account, lista, tipos, filtros, abierto, aviso }: ListaProps) {
  const admin = can(account.role, 'productos:administrar')
  const ocultas = filtros.ver === 'ocultas'
  // La pieza abierta se ve aunque ya no esté en esta página de la lista.
  const fuera = abierto !== undefined && !lista.items.some((p) => p.id === abierto.pieza.id)
  const filas = fuera ? [abierto.pieza, ...lista.items] : lista.items
  const cambiarPrecio = (slug: string) => `${pageHref('/productos', { q: filtros.q, tipo: filtros.tipo?.slug, ver: filtros.ver, pagina: lista.page > 1 ? lista.page : undefined, precio: slug }, 1)}#${slug}`
  const filtrada = filtros.q !== '' || filtros.tipo !== undefined
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Productos" description="Precio, costo y existencia de cada pieza." current="/productos" styles={ESTILOS_PRODUCTOS}>
      <div class="titulo-pagina">
        <h1>Productos</h1>
        {admin && filas.length + lista.total > 0 && <AgregarPieza />}
      </div>
      {aviso}
      <AvisoErrores errores={abierto?.errores ?? {}} solo />
      {(lista.total > 0 || filtrada || ocultas) && <Buscar filtros={filtros} tipos={tipos} />}
      {filas.length === 0 ? (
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
            {filas.map((pieza) => (
              <Fila pieza={pieza} precio={admin ? cambiarPrecio(pieza.slug) : undefined}>
                {pieza.id === abierto?.pieza.id && <CambiarPrecio abierto={abierto} filtros={filtros} page={lista.page} />}
              </Fila>
            ))}
          </ul>
        </section>
      )}
      <Paginacion page={lista.page} pageCount={lista.pageCount} total={lista.total} hrefFor={(p) => listaHref(filtros, p)} />
    </PanelLayout>
  )
}
