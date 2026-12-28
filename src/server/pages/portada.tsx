import { MENSAJE_GENERAL, NEGOCIO, direccionTexto, horarioTexto, whatsappUrl } from '../../shared/config/negocio'
import type { MotoOption, ProductListItem } from '../../shared/schemas/catalog'
import { Layout, type Seo } from './layout'
import { CamposMoto, motosData } from './parts/filtro-moto'
import { Local } from './parts/local'
import { Renglon } from './parts/renglon'

// Portada de la tienda (spec 002), construida desde el candidato c7: primero el negocio, después el
// buscador. `data-reveal` y `data-scene` son las marcas de `portada.js`; sin él la página está completa.

/** Imagen al compartir de la portada (CA6). */
export const PORTADA_IMAGE = '/og/portada.png'

/** Datos del negocio para buscadores (CA6): los mismos de la configuración que se ven en la página. */
export function negocioJsonLd(origin: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoRepair',
    name: NEGOCIO.nombre,
    description: NEGOCIO.descripcion,
    url: `${origin}/`,
    image: `${origin}${PORTADA_IMAGE}`,
    telephone: NEGOCIO.telefono.internacional,
    address: { '@type': 'PostalAddress', streetAddress: direccionTexto(), addressCountry: 'MX' },
    openingHoursSpecification: NEGOCIO.horario.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: h.dias,
      opens: h.abre,
      closes: h.cierra,
    })),
  }
}

/** Horario en líneas. */
function Horario() {
  return (
    <>
      {NEGOCIO.horario.map((h, i) => (
        <>
          {i > 0 && <br />}
          {horarioTexto(h)}
        </>
      ))}
    </>
  )
}

/** Presentación del negocio: la primera pantalla (CA1). */
function Presentacion() {
  return (
    <section class="negocio" aria-labelledby="nombre">
      <div class="wrap negocio-grid">
        <div class="negocio-nombre">
          <h1 id="nombre">{NEGOCIO.nombre}</h1>
          <p class="lema">{NEGOCIO.descripcion}</p>
        </div>
        <figure class="negocio-local">
          <Local />
        </figure>
        <div class="negocio-datos">
          <dl class="datos-negocio">
            <div>
              <dt>Horario</dt>
              <dd>
                <Horario />
              </dd>
            </div>
            <div>
              <dt>Dirección</dt>
              <dd>{direccionTexto()}</dd>
            </div>
          </dl>
          <a class="btn btn-primary" href={whatsappUrl(MENSAJE_GENERAL)}>
            Escríbenos por WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}

/** Lo que vende: seis tipos de pieza sobre la repisa. Con la base, solo los que existen. */
function Anaquel({ categories }: { categories: string[] | null }) {
  const piezas = NEGOCIO.anaquel.filter((a) => categories === null || categories.includes(a.slug))
  if (piezas.length === 0) return null
  return (
    <section class="section" aria-labelledby="vendemos">
      <div class="wrap">
        <h2 id="vendemos" class="sr-only">
          Lo que vendemos
        </h2>
        <ul class="anaquel">
          {piezas.map((a) => (
            <li data-reveal>
              <a href={`/catalogo/${a.slug}`}>
                <img src={`/img/categorias/${a.dibujo}.svg`} width="72" height="72" alt="" data-origen="dibujada" />
                <span>{a.nombre}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Franja de la calle, con foto de muestra (escena M-5). */
function Calle() {
  return (
    <section class="calle" data-scene="calle" aria-labelledby="calle-titulo">
      <div class="scene-stage">
        <figure class="calle-foto">
          <img src="/img/portada/calle-motos.webp" width="1200" height="675" loading="lazy" decoding="async" alt="" data-origen="muestra" />
          <figcaption>Foto de muestra</figcaption>
        </figure>
        <div class="calle-texto sheet">
          <div class="sheet-head">
            <h2 id="calle-titulo">Para la moto que te lleva todos los días</h2>
            <span class="folio mono">Nota 0001</span>
          </div>
          <p>Cada pieza dice su nº de parte y las motos en las que entra, para que la compres sin adivinar.</p>
        </div>
      </div>
    </section>
  )
}

/** "Cuenta clara": las promesas del negocio (CA5, escena M-6). */
function CuentaClara() {
  return (
    <section class="cuenta-escena" data-scene="cuenta" aria-labelledby="cuenta-titulo">
      <div class="scene-stage">
        <div class="wrap">
          <div class="sheet cuenta-nota">
            <div class="sheet-head">
              <h2 id="cuenta-titulo">Cuenta clara</h2>
              <span class="folio mono">Condiciones</span>
            </div>
            <dl class="claras">
              {NEGOCIO.promesas.map((p) => (
                <div>
                  <dt>{p.titulo}</dt>
                  <dd>{p.detalle}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}

/** "Elige tu moto" (006 CA2): `GET /catalogo` con marca, modelo y año, usable sin JavaScript. */
function EligeTuMoto({ brands }: { brands: MotoOption[] }) {
  return (
    <form class="sheet" action="/catalogo" method="get" aria-labelledby="elige-titulo" data-motos={motosData(brands)} data-reveal>
      <div class="sheet-head">
        <h3 id="elige-titulo">Elige tu moto</h3>
      </div>
      <CamposMoto brands={brands} selected={{}} />
      <button class="btn btn-primary btn-block" type="submit">
        Ver piezas
      </button>
    </form>
  )
}

function Buscador({ brands }: { brands: MotoOption[] }) {
  return (
    <section class="section" id="buscar" aria-labelledby="buscar-titulo">
      <div class="wrap busca-grid">
        <div>
          <h2 id="buscar-titulo">Busca tu refacción</h2>
          <p>Dinos qué moto tienes y te mostramos solo lo que le queda, con su precio.</p>
          <p>¿No sabes cómo se llama la pieza? Mándanos una foto y te decimos cuál es.</p>
          <a class="enlace" href={whatsappUrl(MENSAJE_GENERAL)}>
            Mandar foto por WhatsApp →
          </a>
          <figure class="busca-foto">
            <img
              src="/img/portada/rueda-freno.webp"
              width="640"
              height="800"
              loading="lazy"
              decoding="async"
              alt="Rueda de moto con disco y caliper de freno"
              data-origen="muestra"
            />
            <figcaption>Foto de muestra · disco y caliper, donde trabajan las balatas</figcaption>
          </figure>
        </div>
        <EligeTuMoto brands={brands} />
      </div>
    </section>
  )
}

/** "Lo que más se pide" (CA4). Sin productos, no hay sección. */
function MasPedido({ products, demo }: { products: ProductListItem[]; demo: boolean }) {
  if (products.length === 0) return null
  return (
    <section class="section" aria-labelledby="mas-pedido">
      <div class="wrap">
        <div class="sheet lista-sheet" data-reveal>
          <div class="section-head">
            <h2 id="mas-pedido">Lo que más se pide</h2>
            {demo && <p>Precios de ejemplo</p>}
          </div>
          <div class="lista-head" aria-hidden="true">
            <span />
            <span>Pieza</span>
            <span>Compatibilidad</span>
            <span class="der">Importe</span>
            <span />
          </div>
          <ul class="renglones portada-lista">
            {products.map((item) => (
              <Renglon item={item} portada />
            ))}
          </ul>
          <a class="enlace" href="/catalogo">
            Ver todo el catálogo →
          </a>
        </div>
      </div>
    </section>
  )
}

/** Servicios, solo informativos (CA11), y dónde está el taller (CA5). */
function Taller() {
  const { servicios, telefono, datosDePrueba } = NEGOCIO
  return (
    <section class="section">
      <div class={servicios.length > 0 ? 'wrap final' : 'wrap'}>
        {servicios.length > 0 && (
          <div id="servicios">
            <div class="section-head">
              <h2>Servicios del taller</h2>
              {datosDePrueba && <p>Servicios de ejemplo</p>}
            </div>
            <ul class="servicios">
              {servicios.map((s) => (
                <li>{s}</li>
              ))}
            </ul>
            <p>No se agendan por internet: ven directo al taller en nuestro horario.</p>
          </div>
        )}
        <div id="taller">
          <div class="section-head">
            <h2>Dónde estamos</h2>
            {datosDePrueba && <p>Datos de prueba</p>}
          </div>
          <dl class="datos-negocio">
            <div>
              <dt>Dirección</dt>
              <dd>{direccionTexto()}</dd>
            </div>
            <div>
              <dt>Horario</dt>
              <dd>
                <Horario />
              </dd>
            </div>
            <div>
              <dt>Teléfono</dt>
              <dd>
                <a class="mono" href={`tel:${telefono.internacional}`}>
                  {telefono.texto}
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  )
}

export type PortadaProps = {
  seo: Seo
  demo: boolean
  brands: MotoOption[]
  /** Slugs de las categorías que existen; `null` si la base no respondió (CA10). */
  categories: string[] | null
  products: ProductListItem[]
}

export function PortadaPage({ seo, demo, brands, categories, products }: PortadaProps) {
  return (
    <Layout seo={seo} demo={demo} styles={['/styles/portada.css']} headScripts={['/js/portada.js']} scripts={['/js/filtro-moto.js']}>
      <Presentacion />
      <Anaquel categories={categories} />
      <Calle />
      <CuentaClara />
      <Buscador brands={brands} />
      <MasPedido products={products} demo={demo} />
      <Taller />
    </Layout>
  )
}
