import type { PanelMoto } from '../../../../shared/schemas/products'
import type { MotoModel } from '../../../catalog/motos'
import { ErrorCampo, type Errores } from '../../acceso/campos'
import { sinPartir } from '../../parts/etiquetas'
import { Texto, estadoCampo } from './campos'
import { anios } from './pieza'

/** Lo que se escribió en cada campo del formulario. */
export type Escrito = Readonly<Record<string, string>>
/** Campos de una moto que no está en la lista. */
export const CAMPOS_MOTO_NUEVA = ['marca_nueva', 'modelo_nuevo', 'desde_nueva', 'hasta_nueva'] as const

type MotosProps = {
  motos: PanelMoto[]
  models: MotoModel[]
  valores: Escrito
  errores: Errores
  /** Lo que se acaba de agregar o quitar; recibe el foco. */
  cambio?: string
  /** Dirección del formulario: agregar y quitar regresan a esta sección. */
  action: string
}

function Elegidas({ motos, destino }: { motos: PanelMoto[]; destino: string }) {
  if (motos.length === 0) return <p class="suave motos-vacio">Todavía no eliges ninguna. Sin motos, la pieza no sale cuando alguien busca por la suya.</p>
  return (
    <ul class="a-motos motos-editar">
      {motos.map((m, i) => (
        <li>
          <span>
            <b>
              {m.brand} {sinPartir(m.model)}
            </b>{' '}
            <span class="suave">{anios(m)}</span>
          </span>
          <button class="enlace" type="submit" name="accion" value={`quitar:${i}`} formaction={destino} data-enviando="Quitando…">
            Quitar{' '}
            <span class="sr-only">
              {m.brand} {m.model}, {anios(m)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** "¿A qué motos le queda?" (CA8, CA9). Sin JavaScript: cada botón envía el formulario, que vuelve con todo lo escrito. */
export function Motos({ motos, models, valores, errores, cambio, action }: MotosProps) {
  const destino = `${action}#motos`
  const marcas = [...new Set(models.map((m) => m.brand))]
  const universal = valores.universal === '1'
  const nuevaAbierta = CAMPOS_MOTO_NUEVA.some((name) => errores[name] !== undefined || (valores[name] ?? '') !== '')
  const texto = (name: string) => ({ name, value: valores[name], errores, opcional: true })
  return (
    <section class="caja motos-caja" id="motos" aria-labelledby="motos-titulo">
      <h2 id="motos-titulo">¿A qué motos le queda?</h2>
      {cambio !== undefined && (
        <p class="motos-cambio" id="motos-cambio" tabindex={-1}>
          {cambio}
        </p>
      )}
      <fieldset class="roles">
        <legend class="sr-only">A qué motos</legend>
        <label>
          <input type="radio" name="universal" value="0" checked={!universal} />
          <span>
            <b>Solo a algunas</b> <span class="suave">Las eliges aquí abajo.</span>
          </span>
        </label>
        <label>
          <input type="radio" name="universal" value="1" checked={universal} />
          <span>
            <b>Universal</b> <span class="suave">A cualquier moto.</span>
          </span>
        </label>
      </fieldset>
      {errores.elegidas !== undefined && <ErrorCampo name="elegidas">{errores.elegidas}</ErrorCampo>}
      <Elegidas motos={motos} destino={destino} />
      <fieldset class="moto-agregar">
        <legend>{motos.length > 0 ? 'Agregar otra moto' : 'Agregar una moto'}</legend>
        <div class="field todo">
          <label for="moto">Moto</label>
          <select id="moto" name="moto" {...estadoCampo({ name: 'moto', errores })}>
            <option value="">Elige la moto</option>
            {marcas.map((marca) => (
              <optgroup label={marca}>
                {models
                  .filter((m) => m.brand === marca)
                  .map((m) => (
                    <option value={m.id} selected={m.id === valores.moto}>
                      {m.brand} {m.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          {errores.moto !== undefined && <ErrorCampo name="moto">{errores.moto}</ErrorCampo>}
        </div>
        <Texto {...texto('desde')} label="Del año" numero placeholder="Todos" />
        <Texto {...texto('hasta')} label="Al año" numero placeholder="Todos" />
        <button class="btn" type="submit" name="accion" value="agregar" formaction={destino} data-enviando="Agregando…">
          Agregar moto
        </button>
      </fieldset>
      <details class="moto-nueva" open={nuevaAbierta}>
        <summary class="enlace">¿No está la moto en la lista?</summary>
        <div class="moto-agregar">
          <Texto {...texto('marca_nueva')} label="Marca" />
          <Texto {...texto('modelo_nuevo')} label="Modelo" />
          <Texto {...texto('desde_nueva')} label="Del año" numero />
          <Texto {...texto('hasta_nueva')} label="Al año" numero />
          <button class="btn" type="submit" name="accion" value="agregar-nueva" formaction={destino} data-enviando="Agregando…">
            Agregar moto nueva
          </button>
        </div>
      </details>
    </section>
  )
}
