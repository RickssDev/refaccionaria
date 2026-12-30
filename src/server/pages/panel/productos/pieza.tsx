import type { Child } from 'hono/jsx'
import { can } from '../../../../shared/auth/permissions'
import { formatMxn } from '../../../../shared/domain/money'
import type { PanelDetail, PanelMoto } from '../../../../shared/schemas/products'
import type { Account } from '../../../auth/session'
import type { Bindings } from '../../../env'
import { PanelLayout } from '../../panel-layout'
import { Estado, sinPartir } from '../../parts/etiquetas'
import { Icono } from '../../parts/iconos'
import { Dibujo, ESTILOS_PRODUCTOS, Nombre, costo, piezas } from './campos'

/** "Todos sus años, 2012 a 2024", "2019 a 2024" o un solo año. */
export function anios({ yearFrom, yearTo, modelFrom, modelTo }: Pick<PanelMoto, 'yearFrom' | 'yearTo' | 'modelFrom' | 'modelTo'>): string {
  const rango = yearFrom === yearTo ? String(yearFrom) : `${yearFrom} a ${yearTo}`
  return yearFrom <= modelFrom && yearTo >= modelTo ? `Todos sus años, ${rango}` : rango
}

function LeQuedaA({ pieza }: { pieza: PanelDetail }) {
  return (
    <section class="caja">
      <h2>Le queda a</h2>
      {pieza.universal ? (
        <p>Le queda a cualquier moto.</p>
      ) : pieza.motos.length === 0 ? (
        <p>Todavía no dice a qué motos le queda. Así no sale cuando alguien busca por la suya.</p>
      ) : (
        <ul class="a-motos">
          {pieza.motos.map((m) => (
            <li>
              <b>
                {m.brand} {sinPartir(m.model)}
              </b>{' '}
              <span class="suave">{anios(m)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Formulario que oculta o vuelve a mostrar; lleva la versión que se está viendo (CA11). */
const Estados = ({ pieza, children }: { pieza: PanelDetail; children?: Child }) => (
  <form class="acciones" method="post" action={`/productos/${pieza.slug}/estado`}>
    <input type="hidden" name="activa" value={pieza.active ? '0' : '1'} />
    <input type="hidden" name="version" value={String(pieza.version)} />
    {children}
  </form>
)

/** Pregunta antes de ocultar: qué pasa y cómo se deshace (CA10). */
const Ocultar = ({ pieza }: { pieza: PanelDetail }) => (
  <div class="pregunta" role="group" aria-labelledby="confirmar">
    <h2 id="confirmar" tabindex={-1}>
      ¿Ocultar esta pieza?
    </h2>
    <p>
      Deja de verse en la tienda desde ahora. No se borra: conservas sus datos{pieza.stock > 0 && ` y su existencia, ${piezas(pieza.stock)}`}, y puedes volver a mostrarla cuando quieras.
    </p>
    <Estados pieza={pieza}>
      <button class="btn btn-danger-full" type="submit" data-enviando="Ocultando…">
        <Icono nombre="cruz" />
        Ocultar pieza
      </button>
      <a class="btn" href={`/productos/${pieza.slug}`}>
        Cancelar
      </a>
    </Estados>
  </div>
)

export type PiezaProps = {
  env: Bindings
  url: string
  account: Account
  pieza: PanelDetail
  /** Se pidió ocultarla y falta confirmar. */
  ocultar?: boolean
  aviso?: Child
}

/** Una pieza con todos sus datos (CA3). */
export function PiezaPage({ env, url, account, pieza, ocultar = false, aviso }: PiezaProps) {
  const admin = can(account.role, 'productos:administrar')
  const pregunta = admin && ocultar && pieza.active
  return (
    <PanelLayout env={env} url={url} account={account} titulo={pieza.name} description="Precio, costo, existencia y motos de esta pieza." current="/productos" styles={ESTILOS_PRODUCTOS}>
      <a class="enlace volver" href="/productos">
        Volver a Productos
      </a>
      {aviso}
      <section class="caja pieza-resumen">
        <Dibujo pieza={pieza} />
        <div class="pieza-titulo">
          <h1>
            <Nombre>{pieza.name}</Nombre>
          </h1>
          <p>
            <span class="mono">{pieza.partNumber}</span>
            {pieza.partBrand !== null && ` · ${pieza.partBrand}`}
          </p>
          <p>
            {pieza.active ? (
              <Estado tipo="bien">En la tienda</Estado>
            ) : (
              <span class="estado estado-pendiente">
                <Icono nombre="cruz" />
                Oculta
              </span>
            )}
          </p>
        </div>
        <dl class="cifras">
          <div class="cifra-precio">
            <dt>Precio</dt>
            <dd class="precio">{formatMxn(pieza.priceCents)}</dd>
          </div>
          <div>
            <dt>Costo</dt>
            <dd>{costo(pieza.costCents)}</dd>
          </div>
          <div>
            <dt>Hay</dt>
            <dd>{pieza.stock > 0 ? piezas(pieza.stock) : 'Agotado'}</dd>
          </div>
        </dl>
        {pregunta ? (
          <Ocultar pieza={pieza} />
        ) : (
          <div class="acciones pieza-acciones">
            {admin && (
              <a class="btn btn-primary" href={`/productos/${pieza.slug}/editar`}>
                Editar pieza
              </a>
            )}
            {pieza.active && (
              <a class="btn" href={`/producto/${pieza.slug}`}>
                Ver en la tienda
              </a>
            )}
            {admin && pieza.active && (
              <a class="btn btn-danger" href={`/productos/${pieza.slug}?ocultar=1`}>
                <Icono nombre="cruz" />
                Ocultar
              </a>
            )}
            {admin && !pieza.active && (
              <Estados pieza={pieza}>
                <button class="btn" type="submit" data-enviando="Mostrando…">
                  Volver a mostrar
                </button>
              </Estados>
            )}
          </div>
        )}
      </section>
      <div class="pieza-columnas">
        <LeQuedaA pieza={pieza} />
        <section class="caja">
          <h2>Más datos</h2>
          <dl class="datos">
            <div>
              <dt>Tipo</dt>
              <dd>{pieza.categoryName}</dd>
            </div>
            <div>
              <dt>Marca</dt>
              <dd>{pieza.partBrand ?? 'Sin marca'}</dd>
            </div>
          </dl>
          <p class="pieza-descripcion">{pieza.description ?? 'Sin descripción.'}</p>
        </section>
      </div>
    </PanelLayout>
  )
}
