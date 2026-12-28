import { MENSAJE_GENERAL, NEGOCIO, direccionTexto, whatsappUrl } from '../../shared/config/negocio'
import type { MotoOption, ProductListItem } from '../../shared/schemas/catalog'
import type { CategoryCount } from '../catalog/repository'
import { Layout, type Seo } from './layout'
import { Cerro, Salto } from './parts/cielo'
import { CamposMoto, motosData } from './parts/filtro-moto'
import { Icono, type IconoNombre } from './parts/iconos'
import { MarcasDeMoto } from './parts/marcas'
import { HorarioRenglon } from './parts/pie'
import { Tarjeta } from './parts/tarjeta'

// Portada de la tienda (specs 002 y 006), construida desde el candidato c3 de la 006.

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

/** Banner (006 CA3): para qué sirve la página, y de él nace la franja "Elige tu moto". */
function Banner() {
  return (
    <section class="cielo" aria-labelledby="titular">
      <div class="wrap">
        <div>
          <h1 id="titular">Refacciones para tu moto y cuatrimoto</h1>
          <p>Elige tu moto y ve solo las piezas que le quedan, con su precio.</p>
        </div>
        <Salto />
      </div>
      <Cerro />
    </section>
  )
}

/** "Elige tu moto" (006 CA2): `GET /catalogo` con marca, modelo y año, usable sin JavaScript. */
function EligeTuMoto({ brands }: { brands: MotoOption[] }) {
  return (
    <section class="elige oscuro" id="elige" aria-labelledby="elige-titulo">
      <div class="wrap">
        <h2 id="elige-titulo">Elige tu moto</h2>
        <form class="elige-form" action="/catalogo" method="get" aria-labelledby="elige-titulo" data-motos={motosData(brands)}>
          <CamposMoto brands={brands} selected={{}} />
          <button class="btn btn-primary" type="submit">
            Ver piezas
          </button>
        </form>
      </div>
    </section>
  )
}

const ICONOS_PROMESAS: IconoNombre[] = ['envio', 'pago', 'duda']

/** Las promesas del negocio (002 CA5): una franja corrida, no tarjetas. */
function Promesas() {
  return (
    <section class="promesas" aria-label="Cómo compras">
      <div class="wrap">
        <ul>
          {NEGOCIO.promesas.map((p, i) => (
            <li>
              <Icono nombre={ICONOS_PROMESAS[i] ?? 'bien'} />
              <div>
                <b>{p.titulo}</b> <span>{p.detalle}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Tipos de pieza con su foto de muestra. Con la base, solo los que existen y cuántas piezas hay de cada uno. */
function Tipos({ categories }: { categories: CategoryCount[] | null }) {
  const tipos = NEGOCIO.tipos.flatMap((t) => {
    const count = categories?.find((c) => c.slug === t.slug)?.count
    return categories !== null && count === undefined ? [] : [{ ...t, count }]
  })
  if (tipos.length === 0) return null
  return (
    <section class="seccion" aria-labelledby="tipos-titulo">
      <div class="wrap">
        <div class="seccion-cabeza">
          <h2 id="tipos-titulo">Tipos de pieza</h2>
          <p class="chico suave">Fotos de muestra</p>
        </div>
        <ul class="tipos">
          {tipos.map((t) => (
            <li>
              <a class="tipo" href={`/catalogo/${t.slug}`}>
                <img src={`/img/tipos/${t.slug}.webp`} width="560" height="420" alt="" loading="lazy" decoding="async" data-origen="muestra" />
                <span class="franjas" aria-hidden="true" />
                <span class="tipo-texto">
                  <b>{t.nombre}</b> {t.count !== undefined && <span class="chico suave">{t.count === 1 ? '1 pieza' : `${t.count} piezas`}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/** "Lo que más se pide" (002 CA4). Sin productos, no hay sección. */
function MasPedido({ products, demo }: { products: ProductListItem[]; demo: boolean }) {
  if (products.length === 0) return null
  return (
    <section class="seccion gris" aria-labelledby="mas-pedido">
      <div class="wrap">
        <div class="seccion-cabeza">
          <h2 id="mas-pedido">Lo que más se pide</h2>
          {demo && <p class="chico suave">Precios de ejemplo</p>}
          <a class="enlace" href="/catalogo">
            Ver todo el catálogo
          </a>
        </div>
        <ul class="piezas">
          {products.map((item) => (
            <Tarjeta item={item} titulo="h3" />
          ))}
        </ul>
      </div>
    </section>
  )
}

/** Servicios, solo informativos (002 CA11), dónde está el taller (002 CA5) y la foto por WhatsApp. */
function Taller() {
  const { servicios, telefono, horario, datosDePrueba } = NEGOCIO
  return (
    <section class="seccion gris">
      <div class="wrap final">
        {servicios.length > 0 && (
          <div id="servicios">
            <h2>Servicios del taller</h2>
            {datosDePrueba && <p class="chico suave">Servicios de ejemplo</p>}
            <ul class="servicios">
              {servicios.map((s) => (
                <li>
                  <Icono nombre="bien" />
                  {s}
                </li>
              ))}
            </ul>
            <p>No se agendan por internet: ven directo al taller en nuestro horario.</p>
          </div>
        )}
        <div id="taller">
          <h2>Dónde estamos</h2>
          {datosDePrueba && <p class="chico suave">Datos de prueba</p>}
          <dl class="datos">
            <div>
              <dt>Dirección</dt>
              <dd>{direccionTexto()}</dd>
            </div>
            <div>
              <dt>Horario</dt>
              <dd>
                {horario.map((h, i) => (
                  <>
                    {i > 0 && <br />}
                    <HorarioRenglon horario={h} />
                  </>
                ))}
              </dd>
            </div>
            <div>
              <dt>Teléfono</dt>
              <dd>
                <a class="telefono" href={`tel:${telefono.internacional}`}>
                  {telefono.texto}
                </a>
              </dd>
            </div>
          </dl>
        </div>
        <div class="foto-whatsapp">
          <h2>¿No sabes cómo se llama la pieza?</h2>
          <p>Mándanos una foto y te decimos cuál es.</p>
          <a class="btn btn-block" href={whatsappUrl(MENSAJE_GENERAL)}>
            <Icono nombre="whatsapp" />
            Escríbenos por WhatsApp
          </a>
        </div>
      </div>
    </section>
  )
}

export type PortadaProps = {
  seo: Seo
  demo: boolean
  brands: MotoOption[]
  /** Tipos que existen, con sus piezas; `null` si la base no respondió (002 CA10). */
  categories: CategoryCount[] | null
  products: ProductListItem[]
}

export function PortadaPage({ seo, demo, brands, categories, products }: PortadaProps) {
  return (
    <Layout seo={seo} demo={demo} rediseno styles={['/styles/portada.css']} scripts={['/js/filtro-moto.js']}>
      <Banner />
      <EligeTuMoto brands={brands} />
      <Promesas />
      <Tipos categories={categories} />
      <MasPedido products={products} demo={demo} />
      <MarcasDeMoto brands={brands} />
      <Taller />
    </Layout>
  )
}
