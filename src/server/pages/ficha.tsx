import { MENSAJE_GENERAL, mensajeProducto, whatsappUrl } from '../../shared/config/negocio'
import { formatMxn, priceValue } from '../../shared/domain/money'
import type { ProductDetail } from '../../shared/schemas/catalog'
import { Layout, type Seo } from './layout'
import { Migas } from './parts/migas'
import { imageOf, years } from './parts/renglon'
import { Sello } from './parts/sello'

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

/** Ficha de producto (CA5, CA6, CA7): la hoja de remisión completa de una pieza. */
export function FichaPage({ seo, demo, product: p }: { seo: Seo; demo: boolean; product: ProductDetail }) {
  const img = imageOf(p)
  const first = p.compat[0]
  return (
    <Layout seo={seo} demo={demo} actual={{ tipo: p.category.slug, dentro: true }}>
      <div class="wrap">
        <Migas
          items={[
            { label: 'Inicio', href: '/' },
            { label: 'Catálogo', href: '/catalogo' },
            { label: p.category.name, href: `/catalogo/${p.category.slug}` },
            { label: p.name },
          ]}
        />
        <div class="ficha">
          <figure class="foto foto-grande">
            <img src={img.src} alt={img.alt} width="320" height="320" data-origen="dibujada" />
          </figure>
          <div class="sheet">
            <div class="sheet-head">
              <h1>{p.name}</h1>
              <span class="folio mono">{p.partNumber}</span>
            </div>
            <div class="precio">
              <span class="importe mono">{formatMxn(p.priceCents)}</span>
              {p.available ? <Sello tipo="disponible">Disponible</Sello> : <Sello tipo="agotado">Agotado</Sello>}
            </div>
            {p.universal ? (
              <Sello tipo="universal">Universal: revisa la medida</Sello>
            ) : (
              first !== undefined && <Sello>{`Le queda a ${first.brand} ${first.model} ${years(first.yearFrom, first.yearTo)}`}</Sello>
            )}
            <dl class="datos">
              <div>
                <dt>Nº de parte</dt>
                <dd class="mono">{p.partNumber}</dd>
              </div>
              {p.partBrand !== null && (
                <div>
                  <dt>Marca de la pieza</dt>
                  <dd>{p.partBrand}</dd>
                </div>
              )}
              <div>
                <dt>Tipo</dt>
                <dd>{p.category.name}</dd>
              </div>
            </dl>
            <a class="btn btn-primary btn-block" href={whatsappUrl(mensajeProducto(p.name, p.partNumber))}>
              Pregunta por WhatsApp
            </a>
            <p class="ayuda">Te confirmamos que le queda antes de que pagues.</p>
          </div>
        </div>
        <div class="ficha-mas section">
          <section aria-labelledby="motos-titulo">
            <div class="section-head">
              <h2 id="motos-titulo">Motos en las que entra</h2>
            </div>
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
                    <span>
                      {c.brand} {c.model}
                    </span>{' '}
                    <span class="anios">{years(c.yearFrom, c.yearTo)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section class="texto" aria-labelledby="desc-titulo">
            <div class="section-head">
              <h2 id="desc-titulo">Descripción</h2>
            </div>
            {p.description !== null && <p>{p.description}</p>}
            <p>Antes de comprar, compara la forma con la que traes: si no coincide, escríbenos y lo revisamos contigo.</p>
          </section>
        </div>
      </div>
    </Layout>
  )
}
