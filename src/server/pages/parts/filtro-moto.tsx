import type { MotoOption } from '../../../shared/schemas/catalog'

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
          <option value="">{brand === undefined ? '—' : 'Elige'}</option>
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
          <option value="">{model === undefined ? '—' : 'Elige'}</option>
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
  title?: string
  folio?: string
}

/**
 * Filtro por moto (CA2): `GET /catalogo` en dos pasos sin JavaScript. Sin marca no ofrece modelos;
 * con la marca, sus modelos; con marca y modelo, sus años (/analyze A13). `filtro-moto.js` lo
 * acota al instante cuando hay JavaScript.
 */
export function FiltroMoto({ brands, selected, title = 'Tu moto', folio = 'Filtro' }: FiltroMotoProps) {
  return (
    <form class="sheet" action="/catalogo" method="get" role="search" aria-labelledby="tu-moto-titulo" data-motos={motosData(brands)}>
      <div class="sheet-head">
        <h2 id="tu-moto-titulo">{title}</h2>
        <span class="folio mono">{folio}</span>
      </div>
      <CamposMoto brands={brands} selected={selected} />
      <button class="btn btn-secondary btn-block" type="submit">
        Ver piezas
      </button>
    </form>
  )
}
