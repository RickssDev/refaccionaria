import type { Account } from '../../auth/session'
import type { Bindings } from '../../env'
import { Layout } from '../layout'
import { AYUDA_CLAVE, AvisoErrores, AvisoEspera, Campo, ESTILOS, type Errores, SCRIPTS, Salir, seoPrivada } from './campos'

/** Poner la contraseña propia tras entrar con la temporal (004 CA5). */
export function ContrasenaPage({ env, url, account, errores = {}, espera }: { env: Bindings; url: string; account: Account; errores?: Errores; espera?: number }) {
  const seo = seoPrivada(env, url, 'Pon tu propia contraseña', 'Cambia la contraseña temporal por una tuya para seguir.')
  return (
    <Layout seo={seo} demo={false} actual="cuenta" rediseno styles={ESTILOS} scripts={SCRIPTS}>
      <div class="wrap simple">
        <h1>Pon tu propia contraseña</h1>
        <p>Entraste con una contraseña temporal. Cámbiala para seguir.</p>
        {espera !== undefined && <AvisoEspera segundos={espera} accion="intentar" />}
        <AvisoErrores errores={errores} />
        <section class="caja angosta" aria-label="Tu contraseña">
          <dl class="datos">
            <div>
              <dt>Para</dt>
              <dd>{account.name}</dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>{account.email}</dd>
            </div>
          </dl>
          <form class="pila" method="post" action="/contrasena">
            <input type="hidden" name="usuario" value={account.email} autocomplete="username" />
            <Campo name="nueva" label="Contraseña nueva" type="password" autocomplete="new-password" ayuda={AYUDA_CLAVE} errores={errores} />
            <button class="btn btn-primary" type="submit" data-enviando="Guardando…">
              Guardar y continuar
            </button>
          </form>
          <Salir texto="Salir sin cambiarla" clase="enlace" />
        </section>
      </div>
    </Layout>
  )
}
