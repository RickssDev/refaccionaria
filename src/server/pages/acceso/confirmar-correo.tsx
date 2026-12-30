import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { PanelLayout } from '../panel-layout'

/** Confirmar el correo con un botón: abrir el enlace no lo confirma (005 CA8). */
export function ConfirmarCorreoPage({ env, url, account }: { env: Bindings; url: string; account: Account }) {
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Confirma tu correo" description="Confirma que el correo de tu cuenta es tuyo." current="/cuenta">
      <h1>Confirma tu correo</h1>
      <section class="caja angosta" aria-label="Tu correo">
        <dl class="datos datos-cuenta">
          <div>
            <dt>Correo</dt>
            <dd>{account.email}</dd>
          </div>
        </dl>
        <p>Si es tuyo, confírmalo. Lo usaremos para que recuperes tu cuenta si olvidas la contraseña.</p>
        <form method="post" action="/confirmar-correo">
          <button class="btn btn-primary" type="submit" data-enviando="Confirmando…">
            Confirmar mi correo
          </button>
        </form>
      </section>
    </PanelLayout>
  )
}
