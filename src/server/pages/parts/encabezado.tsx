import { MENSAJE_GENERAL, NEGOCIO, direccionTexto, whatsappUrl } from '../../../shared/config/negocio'
import type { MotoSeleccion } from './filtro-moto'
import { Icono } from './iconos'
import { Franjas, HorarioRenglon, Marca } from './pie'

export type EncabezadoProps = {
  /** Página actual en el menú. Con `dentro`, la página es una pieza de ese tipo, no su listado. */
  actual?: { tipo: string; dentro?: boolean } | 'todo' | 'cuenta'
  /** Lo que conserva el buscador: el texto y la moto, solo si está completa (006 CA2). */
  busca?: { q?: string; moto?: Required<MotoSeleccion> }
}

type Actual = EncabezadoProps['actual']

/** Los tipos de pieza y todo el catálogo. Salen de la configuración: se ven aunque la base falle. */
function EnlacesTipos({ actual }: { actual: Actual }) {
  const tipo = typeof actual === 'object' ? actual : undefined
  return (
    <>
      {NEGOCIO.tipos.map((t) => (
        <li>
          <a href={`/catalogo/${t.slug}`} aria-current={t.slug === tipo?.tipo ? (tipo.dentro === true ? 'true' : 'page') : undefined}>
            {t.nombre}
          </a>
        </li>
      ))}
      <li>
        <a href="/catalogo" aria-current={actual === 'todo' ? 'page' : undefined}>
          Todo el catálogo
        </a>
      </li>
    </>
  )
}

/** Buscador de la barra: el único campo de texto libre de la tienda, con `GET /buscar`. */
function Buscador({ q = '', moto }: NonNullable<EncabezadoProps['busca']>) {
  return (
    <form class="busca" action="/buscar" method="get" role="search" aria-label="Buscar en la tienda">
      <label class="sr-only" for="q">
        Buscar pieza o nº de parte
      </label>
      <input id="q" name="q" type="search" value={q} placeholder="Pieza o nº de parte" maxlength={100} autocomplete="off" />
      {moto !== undefined && (
        <>
          <input type="hidden" name="marca" value={moto.marca} />
          <input type="hidden" name="modelo" value={moto.modelo} />
          <input type="hidden" name="anio" value={String(moto.anio)} />
        </>
      )}
      <button type="submit" aria-label="Buscar">
        <Icono nombre="lupa" />
      </button>
    </form>
  )
}

/**
 * Encabezado de la tienda (system.md → Encabezado de la tienda; 006 CA1): no consulta la base y es igual con y sin
 * sesión. "Menú" es un `<details>`: se abre sin JavaScript.
 */
export function Encabezado({ actual, busca = {} }: EncabezadoProps) {
  return (
    <>
      <header class="oscuro">
        <div class="datos-barra">
          <div class="wrap">
            <ul>
              <li>
                {NEGOCIO.horario.map((h, i) => (
                  <>
                    {i > 0 && ' · '}
                    <HorarioRenglon horario={h} />
                  </>
                ))}
              </li>
              <li>{direccionTexto()}</li>
            </ul>
            <p>
              Teléfono <a href={`tel:${NEGOCIO.telefono.internacional}`}>{NEGOCIO.telefono.texto}</a>
            </p>
          </div>
        </div>
        <div class="barra">
          <div class="wrap">
            <details class="menu-tienda">
              <summary class="accion">
                <Icono nombre="menu" />
                Menú
              </summary>
              <nav class="menu-lista" aria-label="Menú">
                <ul>
                  <EnlacesTipos actual={actual} />
                  {NEGOCIO.servicios.length > 0 && (
                    <li>
                      <a href="/#servicios">Servicios</a>
                    </li>
                  )}
                  <li>
                    <a href="/#taller">Dónde estamos</a>
                  </li>
                </ul>
              </nav>
            </details>
            <Marca lema />
            <Buscador {...busca} />
            <a class="accion" href={whatsappUrl(MENSAJE_GENERAL)}>
              <Icono nombre="whatsapp" />
              WhatsApp
            </a>
            <a class="accion" href="/login" aria-current={actual === 'cuenta' ? 'page' : undefined}>
              <Icono nombre="cuenta" />
              Mi cuenta
            </a>
          </div>
        </div>
      </header>
      <nav class="tipos-nav" aria-label="Tipos de pieza">
        <div class="wrap">
          <ul>
            <EnlacesTipos actual={actual} />
          </ul>
        </div>
      </nav>
      <Franjas />
    </>
  )
}
