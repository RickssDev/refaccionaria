import type { Bindings } from '../../env'
import { Layout } from '../layout'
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
