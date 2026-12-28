import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { PanelLayout } from '../panel-layout'
import { Estado } from '../parts/etiquetas'
import { Icono } from '../parts/iconos'
import { vigencia } from './fecha'
import { primerNombre } from './cuenta'

export type TemporalProps = {
  env: Bindings
  url: string
  account: Account
  titulo: 'Cuenta creada' | 'Contraseña nueva'
  persona: { name: string; email: string }
  temporal: string
  expiresAt: string
}

/** Contraseña temporal, solo en la respuesta que la crea (CA5). El script añade "Copiar contraseña". */
export function TemporalPage({ env, url, account, titulo, persona, temporal, expiresAt }: TemporalProps) {
  return (
    <PanelLayout env={env} url={url} account={account} titulo={titulo} description="Contraseña temporal para entregar." current="/admin/personal">
      <div>
        <h1>{titulo}</h1>
        <p class="suave">Entrégasela a {persona.name}.</p>
      </div>
      <section class="caja angosta temporal">
        <div class="titulo-pagina">
          <h2>Contraseña temporal</h2>
          <Estado tipo="pendiente">Se muestra una sola vez</Estado>
        </div>
        <p class="clave-temporal" data-copiar>
          {temporal}
        </p>
        <dl class="datos">
          <div>
            <dt>Para</dt>
            <dd>{persona.name}</dd>
          </div>
          <div>
            <dt>Correo</dt>
            <dd>{persona.email}</dd>
          </div>
        </dl>
        <p>
          Vence el {vigencia(expiresAt, ' a las ')} Al entrar, {primerNombre(persona)} pondrá la suya.
        </p>
        <div class="aviso">
          <Icono nombre="reloj" />
          <p>Si sales de aquí sin copiarla, tendrás que generar otra.</p>
        </div>
        <a class="btn btn-primary" href="/admin/personal">
          Ya la entregué
        </a>
      </section>
    </PanelLayout>
  )
}
