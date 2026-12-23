import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { PanelLayout } from '../panel-layout'
import { vigencia } from './fecha'
import { primerNombre } from './inicio-empleado'

export type TalonProps = {
  env: Bindings
  url: string
  account: Account
  titulo: 'Cuenta creada' | 'Contraseña nueva'
  persona: { name: string; email: string }
  temporal: string
  expiresAt: string
}

/** Contraseña temporal, solo en la respuesta que la crea (CA5). El script añade "Copiar contraseña". */
export function TalonPage({ env, url, account, titulo, persona, temporal, expiresAt }: TalonProps) {
  return (
    <PanelLayout env={env} url={url} account={account} titulo={titulo} description="Contraseña temporal para entregar." current="/admin/personal">
      <div class="page-head">
        <h1>{titulo}</h1>
        <p class="lede">Entrégale este talón a {persona.name}.</p>
      </div>
      <section class="sheet talon">
        <div class="sheet-head">
          <h2>Contraseña temporal</h2>
          <span class="folio">Se muestra una sola vez</span>
        </div>
        <dl class="ficha-datos">
          <div>
            <dt>Para</dt>
            <dd>{persona.name}</dd>
          </div>
          <div>
            <dt>Correo</dt>
            <dd>{persona.email}</dd>
          </div>
        </dl>
        <p class="clave-temporal" data-copiar>
          {temporal}
        </p>
        <p>
          Vence el {vigencia(expiresAt, ' a las ')}. Al entrar, {primerNombre(persona)} pondrá la suya.
        </p>
      </section>
      <p class="estrecho">Si sales de aquí sin copiarla, tendrás que generar otra.</p>
      <p>
        <a class="btn btn-secondary" href="/admin/personal">
          Ya la entregué
        </a>
      </p>
    </PanelLayout>
  )
}
