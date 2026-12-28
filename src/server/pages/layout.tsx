import type { Child } from 'hono/jsx'
import { raw } from 'hono/html'
import { MENSAJE_GENERAL, NEGOCIO, direccionTexto, whatsappUrl } from '../../shared/config/negocio'
import type { Bindings } from '../env'
import { canonicalFor, isIndexable, siteUrl } from '../middleware/robots'

// Layout de las páginas públicas con JSX de Hono (ADR 0005): el texto se escapa solo (TM2).

export type Seo = {
  title: string
  description: string
  /** Canónica absoluta, o `null` fuera de producción o sin URL del sitio. */
  canonical: string | null
  noindex: boolean
  /** URL absoluta de la página para la vista previa al compartir. */
  url: string
  image: { url: string; alt: string }
  type?: 'website' | 'product'
  jsonLd?: Record<string, unknown>
}

export type SeoInput = {
  title: string
  description: string
  /** Ruta base de la canónica (sin parámetros). */
  basePath: string
  /** Imagen al compartir, ruta del sitio. Por defecto la general del catálogo. */
  imagePath?: string
  imageAlt?: string
  type?: 'website' | 'product'
  jsonLd?: Record<string, unknown>
  /** Fuerza `noindex` (páginas de error, búsqueda). */
  noindex?: boolean
  /** Página de acceso o privada (spec 004): sin canónica y con `noindex`. */
  privada?: boolean
}

/** Origen absoluto del sitio: `SITE_URL` válida o, si falta, el de la petición. */
export function siteOrigin(env: Pick<Bindings, 'SITE_URL'>, requestUrl: string): string {
  return siteUrl(env.SITE_URL) ?? new URL(requestUrl).origin
}

/** Metadatos de una página: `noindex` y canónica según el entorno y la dirección (P22, TM7). */
export function pageSeo(env: Pick<Bindings, 'ENVIRONMENT' | 'SITE_URL'>, requestUrl: string, input: SeoInput): Seo {
  const url = new URL(requestUrl)
  const origin = siteOrigin(env, requestUrl)
  return {
    title: input.title,
    description: input.description,
    canonical: input.privada === true ? null : canonicalFor(env, input.basePath),
    noindex: input.noindex === true || input.privada === true || !isIndexable(env, url.pathname, url.search),
    url: `${origin}${url.pathname}`,
    image: {
      url: `${origin}${input.imagePath ?? '/og/catalogo.png'}`,
      alt: input.imageAlt ?? `${NEGOCIO.nombre}: catálogo de refacciones para moto`,
    },
    type: input.type ?? 'website',
    ...(input.jsonLd === undefined ? {} : { jsonLd: input.jsonLd }),
  }
}

/** `--color-bar` de tokens.css: el color de la barra del navegador (CA7; lo comprueba design-assets.test.ts). */
const THEME_COLOR = '#141211'

/** Entornos que muestran los datos de prueba, rotulados (CA10). */
const DEMO_ENVIRONMENTS: ReadonlySet<string> = new Set(['local', 'staging'])

/**
 * Los datos de prueba solo se muestran en local y staging. Cualquier otro valor de `ENVIRONMENT`,
 * también vacío o mal escrito, los oculta como en producción (/review R10, TM6).
 */
export const showsDemo = (env: Pick<Bindings, 'ENVIRONMENT'>) => DEMO_ENVIRONMENTS.has(env.ENVIRONMENT ?? '')

export type DocumentoProps = {
  seo: Seo
  /** Hojas de estilos propias de la página, después de las comunes. */
  styles?: string[]
  /** Scripts que deben correr antes de pintar (marcan que hay JavaScript). */
  headScripts?: string[]
  scripts?: string[]
  children?: Child
}

export type LayoutProps = DocumentoProps & {
  /** Hay datos de prueba en la página: se rotula (CA10). */
  demo: boolean
  current?: 'catalogo' | 'portada' | 'cuenta'
}

/** JSON-LD dentro de `<script>`: `<` escapado para que ningún texto cierre la etiqueta (TM2). */
export function jsonLdText(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
}

/** Documento HTML con sus metadatos, estilos y scripts; la barra y el contenido van dentro. */
export function Documento({ seo, styles = [], headScripts = [], scripts = [], children }: DocumentoProps) {
  return (
    <>
      {raw('<!doctype html>')}
      <html lang="es-MX">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="theme-color" content={THEME_COLOR} />
          {headScripts.map((src) => (
            <script src={src} />
          ))}
          <title>{seo.title}</title>
          <meta name="description" content={seo.description} />
          {/* Texto fijo, igual que en la portada; el JSX de Hono cerraría la etiqueta con "/>". */}
          {seo.noindex && raw('<meta name="robots" content="noindex">')}
          {seo.canonical !== null && <link rel="canonical" href={seo.canonical} />}
          <meta property="og:type" content={seo.type ?? 'website'} />
          <meta property="og:site_name" content={NEGOCIO.nombre} />
          <meta property="og:locale" content="es_MX" />
          <meta property="og:title" content={seo.title} />
          <meta property="og:description" content={seo.description} />
          <meta property="og:url" content={seo.url} />
          <meta property="og:image" content={seo.image.url} />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta property="og:image:alt" content={seo.image.alt} />
          <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <link rel="preload" href="/fonts/atkinson-hyperlegible-next-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
          <link rel="stylesheet" href="/styles/tokens.css" />
          <link rel="stylesheet" href="/styles/catalogo.css" />
          {styles.map((href) => (
            <link rel="stylesheet" href={href} />
          ))}
          {seo.jsonLd && <script type="application/ld+json">{raw(jsonLdText(seo.jsonLd))}</script>}
          {scripts.map((src) => (
            <script src={src} defer />
          ))}
        </head>
        <body>
          <a class="saltar" href="#contenido">
            Ir al contenido
          </a>
          {children}
        </body>
      </html>
    </>
  )
}

export function Pie({ demo = false }: { demo?: boolean }) {
  return (
    <footer class="pie">
      <div class="wrap">
        <p>
          <strong>{NEGOCIO.nombre}</strong> · {NEGOCIO.lema} · {direccionTexto()}
          {NEGOCIO.datosDePrueba && ' (dato de prueba)'}
        </p>
        {demo && <p>Datos de prueba: productos, precios e imágenes inventados para probar la tienda.</p>}
      </div>
    </footer>
  )
}

export function Layout({ demo, current, children, ...documento }: LayoutProps) {
  return (
    <Documento {...documento}>
      <header class="bar">
        <div class="wrap">
          <a class="brand" href="/">
            <span class="brand-mark" aria-hidden="true">
              R
            </span>
            <span>
              {NEGOCIO.nombre}
              <small>{NEGOCIO.lema}</small>
            </span>
          </a>
          <nav class="nav" aria-label="Principal">
            <a href="/catalogo" aria-current={current === 'catalogo' ? 'page' : undefined}>
              Catálogo
            </a>
            {current === 'portada' ? (
              <>
                {NEGOCIO.servicios.length > 0 && (
                  <a class="nav-wide" href="#servicios">
                    Servicios
                  </a>
                )}
                <a class="nav-wide" href="#taller">
                  Dónde estamos
                </a>
              </>
            ) : (
              <a class="nav-wide" href={whatsappUrl(MENSAJE_GENERAL)}>
                Escríbenos
              </a>
            )}
            <a href="/login" aria-current={current === 'cuenta' ? 'page' : undefined}>
              Mi cuenta
            </a>
          </nav>
        </div>
      </header>
      <main id="contenido">{children}</main>
      <Pie demo={demo} />
    </Documento>
  )
}
