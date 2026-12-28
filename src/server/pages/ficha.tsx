import { MENSAJE_GENERAL, mensajeProducto, whatsappUrl } from '../../shared/config/negocio'
import { formatMxn, priceValue } from '../../shared/domain/money'
import type { ProductDetail } from '../../shared/schemas/catalog'
import { Layout, type Seo } from './layout'
import { Estado, MotoYAnios, Queda } from './parts/etiquetas'
import { Icono } from './parts/iconos'
import { Migas } from './parts/migas'
import { NombrePieza, imageOf } from './parts/tarjeta'

/** Datos estructurados de la ficha: `Product` con su `Offer` en MXN (CA8). */
export function productJsonLd(p: ProductDetail, url: string, image: string, brandFallback: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    mpn: p.partNumber,
    sku: p.partNumber,
    url,
    image,
    category: p.category.name,
    ...(p.description === null ? {} : { description: p.description }),
    brand: { '@type': 'Brand', name: p.partBrand ?? brandFallback },
    offers: {
      '@type': 'Offer',
      url,
      price: priceValue(p.priceCents),
      priceCurrency: 'MXN',
      availability: p.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    },
  }
}

/** Ficha de una pieza (003 CA5–CA7, 006 CA6): lo que hace falta para decidir, y debajo sus motos y datos. */
export function FichaPage({ seo, demo, product: p }: { seo: Seo; demo: boolean; product: ProductDetail }) {
  const img = imageOf(p)
  return (
    <Layout seo={seo} demo={demo} actual={{ tipo: p.category.slug, dentro: true }} rediseno styles={['/styles/catalogo.css']}>
      <div class="wrap">
        <Migas
          items={[
            { label: 'Inicio', href: '/' },
            { label: 'Catálogo', href: '/catalogo' },
            { label: p.category.name, href: `/catalogo/${p.category.slug}` },
            { label: p.name },
          ]}
        />
        <div class={p.available ? 'ficha' : 'ficha agotada'}>
          <div class="ficha-cabeza">
            <h1>
              <NombrePieza>{p.name}</NombrePieza>
            </h1>
            <p class="suave">
              Nº de parte <span class="mono">{p.partNumber}</span>
            </p>
          </div>
          <div class="ficha-img">
            <img src={img.src} alt={img.alt} width="330" height="330" data-origen="dibujada" />
          </div>
          <div class="compra">
            <div class="compra-precio">
              <p class="precio">{formatMxn(p.priceCents)}</p>
              {p.available ? <Estado tipo="bien">Disponible</Estado> : <Estado tipo="agotado">Agotado</Estado>}
            </div>
            <Queda item={p} />
            <a class="btn btn-primary btn-block" href={whatsappUrl(mensajeProducto(p.name, p.partNumber))}>
              <Icono nombre="whatsapp" />
              Pregunta por WhatsApp
            </a>
            <p class="chico suave">{p.available ? 'Te confirmamos que le queda antes de que pagues.' : 'Pregúntanos cuándo vuelve a llegar.'}</p>
          </div>
        </div>
      </div>
      <div class="seccion gris">
        <div class="wrap detalle">
          <section aria-labelledby="motos-titulo">
            <h2 id="motos-titulo">Motos en las que entra</h2>
            {p.universal ? (
              <p>Universal: entra en cualquier moto con la misma medida. Compárala con la que traes o pregúntanos.</p>
            ) : p.compat.length === 0 ? (
              <p>
                Aún no registramos sus motos. <a href={whatsappUrl(MENSAJE_GENERAL)}>Pregúntanos por WhatsApp</a>.
              </p>
            ) : (
              <ul class="motos">
                {p.compat.map((c) => (
                  <li>
                    <MotoYAnios compat={c} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="datos-titulo">
            <h2 id="datos-titulo">Datos de la pieza</h2>
            <dl class="datos">
              <div>
                <dt>Nº de parte</dt>
                <dd class="mono">{p.partNumber}</dd>
              </div>
              {p.partBrand !== null && (
                <div>
                  <dt>Marca</dt>
                  <dd>{p.partBrand}</dd>
                </div>
              )}
              <div>
                <dt>Tipo</dt>
                <dd>{p.category.name}</dd>
              </div>
            </dl>
          </section>
          <section aria-labelledby="desc-titulo">
            <h2 id="desc-titulo">Descripción</h2>
            {p.description !== null && <p>{p.description}</p>}
            <p>Antes de comprar, compara la forma con la que traes: si no coincide, escríbenos y lo revisamos contigo.</p>
          </section>
        </div>
      </div>
    </Layout>
  )
}
