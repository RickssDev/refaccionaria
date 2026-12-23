import type { Context } from 'hono'
import { type Permission, ROLE_HOME, can } from '../../../shared/auth/permissions'
import type { AppEnv } from '../../env'
import { Layout } from '../layout'
import { PanelLayout } from '../panel-layout'
import { ESTILOS, SCRIPTS, seoPrivada } from './campos'

const DESCRIPTION = 'No tienes permiso para ver esta página.'

/** Para quién es una página, según su permiso. */
const paraQuien = (permission: Permission) => (can('empleado', permission) ? 'el personal' : can('admin', permission) ? 'admin' : 'clientes')

/** 403 (CA8): por rol, por contraseña temporal sin cambiar o porque la operación no salió de este sitio. */
export function forbiddenPage(c: Context<AppEnv>, permission: Permission = 'panel_admin:ver'): Response | Promise<Response> {
  const account = c.get('session')?.account
  if (account === undefined || account.must_change_password) {
    const [titulo, texto, href, enlace] =
      account === undefined
        ? ['No pudimos hacer esto', 'La operación no salió de esta página. Vuelve a abrirla e inténtalo otra vez.', '/login', 'Ir a mi cuenta']
        : ['Primero pon tu propia contraseña', 'Entraste con una contraseña temporal. Cámbiala para seguir.', '/contrasena', 'Poner mi contraseña']
    return c.html(
      <Layout seo={seoPrivada(c.env, c.req.url, 'Sin permiso', DESCRIPTION)} demo={false} current="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
        <div class="wrap">
          <Contenido titulo={titulo} texto={texto} href={href} enlace={enlace} />
        </div>
      </Layout>,
      403,
    )
  }
  const para = paraQuien(permission)
  const contenido = (
    <Contenido
      titulo={`Esta página es solo para ${para}`}
      texto={`Entraste como ${account.name}, con rol de ${account.role}.${para === 'clientes' ? '' : ' Si necesitas verla, pídelo al admin.'}`}
      href={ROLE_HOME[account.role]}
      enlace={account.role === 'cliente' ? 'Volver a mi cuenta' : 'Ir a mi inicio'}
    />
  )
  if (account.role === 'cliente') {
    return c.html(
      <Layout seo={seoPrivada(c.env, c.req.url, 'Sin permiso', DESCRIPTION)} demo={false} current="cuenta" styles={ESTILOS} scripts={SCRIPTS}>
        <div class="wrap">{contenido}</div>
      </Layout>,
      403,
    )
  }
  return c.html(
    <PanelLayout env={c.env} url={c.req.url} account={account} titulo="Sin permiso" description={DESCRIPTION}>
      {contenido}
    </PanelLayout>,
    403,
  )
}

function Contenido({ titulo, texto, href, enlace }: { titulo: string; texto: string; href: string; enlace: string }) {
  return (
    <>
      <div class="page-head">
        <h1>{titulo}</h1>
        <p class="lede">{texto}</p>
      </div>
      <p>
        <a class="btn btn-primary" href={href}>
          {enlace}
        </a>
      </p>
    </>
  )
}
