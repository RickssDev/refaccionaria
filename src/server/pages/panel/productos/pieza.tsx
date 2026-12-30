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

export type PiezaProps = { env: Bindings; url: string; account: Account; pieza: PanelDetail }

/** Una pieza con todos sus datos (CA3). */
export function PiezaPage({ env, url, account, pieza }: PiezaProps) {
  return (
    <PanelLayout env={env} url={url} account={account} titulo={pieza.name} description="Precio, costo, existencia y motos de esta pieza." current="/productos" styles={ESTILOS_PRODUCTOS}>
      <a class="enlace volver" href="/productos">
        Volver a Productos
      </a>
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
        {pieza.active && (
          <div class="acciones pieza-acciones">
            <a class="btn" href={`/producto/${pieza.slug}`}>
              Ver en la tienda
            </a>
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
