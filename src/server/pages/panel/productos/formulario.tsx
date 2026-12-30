import type { Child } from 'hono/jsx'
import { type PanelMoto, serializeMotos } from '../../../../shared/schemas/products'
import type { Account } from '../../../auth/session'
import { type MotoModel, toPieceMoto } from '../../../catalog/motos'
import type { PieceType } from '../../../catalog/products'
import type { Bindings } from '../../../env'
import { AvisoErrores, ErrorCampo, type Errores } from '../../acceso/campos'
import { PanelLayout } from '../../panel-layout'
import { ESTILOS_PRODUCTOS, Ojo, Pesos, Texto, costo, estadoCampo } from './campos'
import { type Escrito, Motos } from './motos'

/** Avisos que dejan guardar (CA6, CA7): la otra pieza con ese nº y el costo que queda por encima del precio. */
export type Avisos = { parte?: { slug: string; name: string }; costo?: number }

export type FormularioProps = {
  env: Bindings
  url: string
  account: Account
  /** Dirección de la pieza que se edita; sin ella, es nueva. */
  slug?: string
  tipos: PieceType[]
  models: MotoModel[]
  /** Lo escrito en cada campo, tal cual, con los ocultos. */
  valores: Escrito
  motos: PanelMoto[]
  errores?: Errores
  avisos?: Avisos
  aviso?: Child
  cambio?: string
}

/** Agregar o editar una pieza (CA4, CA5, CA7 a CA9, CA11). */
export function FormularioPage({ env, url, account, slug, tipos, models, valores, motos, errores = {}, avisos = {}, aviso, cambio }: FormularioProps) {
  const titulo = slug === undefined ? 'Agregar pieza' : 'Editar pieza'
  const action = slug === undefined ? '/productos/nueva' : `/productos/${slug}/editar`
  const volver = slug === undefined ? '/productos' : `/productos/${slug}`
  const campo = (name: string) => ({ name, value: valores[name], errores })
  const oculto = (name: string) => (valores[name] ?? '') !== '' && <input type="hidden" name={name} value={valores[name]} />
  return (
    <PanelLayout env={env} url={url} account={account} titulo={titulo} description="Datos, precio y motos de una pieza." current="/productos" styles={ESTILOS_PRODUCTOS}>
      <div class="titulo-pagina">
        <h1>{titulo}</h1>
        <a class="enlace" href={volver}>
          Volver<span class="sr-only"> {slug === undefined ? 'a Productos' : 'a la pieza'}</span>
        </a>
      </div>
      <AvisoErrores errores={errores} />
      {aviso}
      <form class="pieza-form" method="post" action={action} novalidate>
        {/* Con Enter, el navegador usa el primer botón: que sea guardar y no "Quitar". */}
        <button class="sr-only" type="submit" name="accion" value="guardar" tabindex={-1} aria-hidden="true">
          Guardar pieza
        </button>
        {['version', 'clave', 'vistos'].map(oculto)}
        <input type="hidden" name="elegidas" value={serializeMotos(motos.map(toPieceMoto))} />
        <section class="caja" aria-labelledby="necesario">
          <h2 id="necesario">Lo necesario</h2>
          <div class="campos campos-tres">
            <div class="todo">
              <Texto {...campo('nombre')} label="Nombre" />
            </div>
            <div class="parte-campo">
              <Texto {...campo('parte')} label="Nº de parte" aviso={avisos.parte !== undefined} />
            </div>
            <div class="field">
              <label for="tipo">Tipo</label>
              <select id="tipo" name="tipo" required {...estadoCampo({ name: 'tipo', errores })}>
                {!tipos.some((t) => t.slug === valores.tipo) && <option value="">Elige un tipo</option>}
                {tipos.map((t) => (
                  <option value={t.slug} selected={t.slug === valores.tipo}>
                    {t.name}
                  </option>
                ))}
              </select>
              {errores.tipo !== undefined && <ErrorCampo name="tipo">{errores.tipo}</ErrorCampo>}
            </div>
            <Pesos {...campo('precio')} label="Precio de venta" aviso={avisos.costo !== undefined} foco={avisos.costo !== undefined && avisos.parte === undefined} />
            {avisos.parte !== undefined && (
              <div class="todo">
                <Ojo name="parte">
                  El nº de parte {valores.parte?.trim()} también lo tiene <a href={`/productos/${avisos.parte.slug}`}>{avisos.parte.name}</a>. Si está bien así, guarda otra vez.
                </Ojo>
              </div>
            )}
            {avisos.costo !== undefined && (
              <div class="todo">
                <Ojo name="precio">Queda por debajo del costo, {costo(avisos.costo)}. Si está bien así, guarda otra vez.</Ojo>
              </div>
            )}
          </div>
        </section>
        <Motos motos={motos} models={models} valores={valores} errores={errores} cambio={cambio} action={action} />
        <section class="caja" aria-labelledby="opcional">
          <h2 id="opcional">Si lo tienes a la mano</h2>
          <div class="campos">
            <Texto {...campo('marca')} label="Marca de la pieza" opcional />
            <Pesos {...campo('costo')} label="Costo" opcional ayuda="No se ve en la tienda." />
            <div class="field todo">
              <label for="descripcion">Descripción</label>
              <textarea id="descripcion" name="descripcion" rows={3} {...estadoCampo({ name: 'descripcion', errores })}>
                {valores.descripcion}
              </textarea>
              {errores.descripcion !== undefined && <ErrorCampo name="descripcion">{errores.descripcion}</ErrorCampo>}
            </div>
          </div>
        </section>
        <div class="acciones pieza-guardar">
          <button class="btn btn-primary" type="submit" name="accion" value="guardar" data-enviando="Guardando…">
            Guardar pieza
          </button>
          <a class="btn" href={volver}>
            Cancelar
          </a>
        </div>
      </form>
    </PanelLayout>
  )
}
