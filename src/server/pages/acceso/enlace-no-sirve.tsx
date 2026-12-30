import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { PanelLayout } from '../panel-layout'
import { Pasos } from '../parts/pasos'
import { ESTILOS, seoPrivada } from './campos'

/** Enlace vencido, usado, anulado, alterado o ausente: siempre lo mismo, sin decir cuál (005 CA6). */
export function EnlaceNoSirvePage({ env, url }: { env: Bindings; url: string }) {
  return (
    <Layout seo={seoPrivada(env, url, 'Este enlace ya no sirve', 'El enlace venció o ya se usó. Pide otro para seguir.')} demo={false} actual="cuenta" styles={ESTILOS}>
      <div class="wrap acceso">
        <div>
          <h1>Este enlace ya no sirve</h1>
          <p>Cada enlace vence pronto y se usa una sola vez. Al abrirlo no cambió nada en tu cuenta.</p>
          <div class="acciones">
            <a class="btn btn-primary" href="/recuperar">
              Pedir otro enlace
            </a>
            <a class="enlace" href="/login">
              Volver a entrar
            </a>
          </div>
        </div>
        <Pasos actual={1} />
      </div>
    </Layout>
  )
}

/** El mismo mensaje para un enlace de confirmar, dentro de la cuenta (005 CA8). Con el correo ya confirmado no ofrece otro. */
export function ConfirmacionNoSirvePage({ env, url, account, confirmado }: { env: Bindings; url: string; account: Account; confirmado: boolean }) {
  return (
    <PanelLayout env={env} url={url} account={account} titulo="Este enlace ya no sirve" description="El enlace venció o ya se usó. Pide otro para confirmar tu correo." current="/cuenta">
      <h1>Este enlace ya no sirve</h1>
      <p>Cada enlace vence pronto y se usa una sola vez. Al abrirlo no cambió nada en tu cuenta.</p>
      <div class="acciones">
        {!confirmado && (
          <form method="post" action="/cuenta/confirmacion">
            <button class="btn btn-primary" type="submit" data-enviando="Enviando…">
              Enviar otra vez
            </button>
          </form>
        )}
        <a class="enlace" href="/cuenta">
          Volver a mi cuenta
        </a>
      </div>
    </PanelLayout>
  )
}
