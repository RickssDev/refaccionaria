import type { Child } from 'hono/jsx'
import type { MotoOption } from '../../../shared/schemas/catalog'
import { Icono } from './iconos'

export type MotoSeleccion = { marca?: string; modelo?: string; anio?: number }

/** La moto con sus tres datos, o nada si falta alguno. */
export function completa({ marca, modelo, anio }: MotoSeleccion): Required<MotoSeleccion> | undefined {
  return marca === undefined || modelo === undefined || anio === undefined ? undefined : { marca, modelo, anio }
}

/** Marcas y modelos para `filtro-moto.js`, en `data-motos`: `[marca, [[modelo, nombre, desde, hasta]]]`. */
export const motosData = (brands: MotoOption[]) => JSON.stringify(brands.map((b) => [b.slug, b.models.map((m) => [m.slug, m.name, m.yearFrom, m.yearTo])]))

/** Los tres campos de la moto. Sin marca no ofrece modelos, ni años sin modelo: así funciona sin JavaScript (CA2). */
export function CamposMoto({ brands, selected }: { brands: MotoOption[]; selected: MotoSeleccion }) {
  const brand = brands.find((b) => b.slug === selected.marca)
  const model = brand?.models.find((m) => m.slug === selected.modelo)
  const yearList = model === undefined ? [] : Array.from({ length: model.yearTo - model.yearFrom + 1 }, (_, i) => model.yearTo - i)
  return (
    <fieldset class="moto">
      <legend class="sr-only">Marca, modelo y año de tu moto</legend>
      <div class="field">
        <label for="marca">Marca</label>
        <select id="marca" name="marca">
          <option value="">Elige la marca</option>
          {brands.map((b) => (
            <option value={b.slug} selected={b.slug === selected.marca}>
              {b.name}
            </option>
          ))}
        </select>
      </div>
      <div class="field">
        <label for="modelo">Modelo</label>
        <select id="modelo" name="modelo">
          <option value="">{brand === undefined ? 'Primero la marca' : 'Elige'}</option>
          {(brand?.models ?? []).map((m) => (
            <option value={m.slug} selected={m.slug === selected.modelo}>
              {m.name}
            </option>
          ))}
        </select>
      </div>
      <div class="field">
        <label for="anio">Año</label>
        <select id="anio" name="anio">
          <option value="">{model === undefined ? 'Primero el modelo' : 'Elige'}</option>
          {yearList.map((y) => (
            <option value={String(y)} selected={y === selected.anio}>
              {y}
            </option>
          ))}
        </select>
      </div>
    </fieldset>
  )
}

export type FiltroMotoProps = {
  brands: MotoOption[]
  selected: MotoSeleccion
  /** Resultados: el texto buscado, que se conserva al elegir la moto. Sin él, lleva al catálogo. */
  q?: string
  /** Falta terminar de elegir la moto: llega abierto para poder seguir sin JavaScript a 390 px. */
  abierto?: boolean
  /** Texto del botón que lo abre en celular. */
  boton?: string
  /** Lo que acompaña al formulario dentro del panel. */
  children?: Child
}

/**
 * Filtro por moto (003 CA2, 006 CA5): dos pasos sin JavaScript. Sin marca no ofrece modelos; con la
 * marca, sus modelos; con marca y modelo, sus años (/analyze A13). `filtro-moto.js` lo acota al
 * instante cuando hay JavaScript. Desde 900 px el panel se ve siempre; en celular se abre con un botón.
 */
export function FiltroMoto({ brands, selected, q, abierto = false, boton = 'Filtrar por moto o tipo de pieza', children }: FiltroMotoProps) {
  return (
    <details class="filtro" id="tu-moto" open={abierto}>
      <summary class="btn">
        <Icono nombre="filtro" />
        {boton}
      </summary>
      <div class="lateral">
        <form
          class="panel-moto oscuro"
          action={q === undefined ? '/catalogo' : '/buscar'}
          method="get"
          role="search"
          aria-labelledby="tu-moto-titulo"
          data-motos={motosData(brands)}
        >
          <h2 id="tu-moto-titulo">Tu moto</h2>
          {q !== undefined && <input type="hidden" name="q" value={q} />}
          <CamposMoto brands={brands} selected={selected} />
          <button class="btn btn-primary" type="submit">
            Ver piezas
          </button>
        </form>
        {children}
      </div>
    </details>
  )
}
