import type { MotoOption } from '../../../shared/schemas/catalog'
import { CamposMoto, motosData } from './filtro-moto'

const ERROR_ID = 'q-error'

/**
 * Hoja "Elige tu moto" de la portada (002, CA2, CA3): `GET /buscar` con moto, texto o ambos, usable
 * sin JavaScript. `origen` hace que una búsqueda vacía vuelva aquí. Con la base caída no hay marcas y
 * el campo de texto sigue sirviendo (CA10).
 */
export function BuscaPortada({ brands, vacia }: { brands: MotoOption[]; vacia: boolean }) {
  return (
    <form class="sheet" action="/buscar" method="get" role="search" aria-labelledby="elige-titulo" data-motos={motosData(brands)} data-reveal>
      <div class="sheet-head">
        <h3 id="elige-titulo">Elige tu moto</h3>
        <span class="folio mono">Búsqueda</span>
      </div>
      <CamposMoto brands={brands} selected={{}} />
      <p class="or">o por número de parte</p>
      <div class="field">
        <label for="q">Pieza o nº de parte</label>
        <input
          id="q"
          name="q"
          class="mono"
          type="search"
          placeholder="6204-2RS · balatas"
          maxlength={100}
          autocomplete="off"
          aria-invalid={vacia ? 'true' : undefined}
          aria-describedby={vacia ? ERROR_ID : undefined}
        />
        {vacia && (
          <p class="error" id={ERROR_ID} role="alert">
            Escribe un nº de parte o el nombre de la pieza
          </p>
        )}
      </div>
      <input type="hidden" name="origen" value="portada" />
      <button class="btn btn-primary btn-block" type="submit">
        Buscar refacción
      </button>
    </form>
  )
}
