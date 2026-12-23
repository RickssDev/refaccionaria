import type { Child } from 'hono/jsx'
import { NEGOCIO } from '../../shared/config/negocio'
import { ROLE_HOME } from '../../shared/auth/permissions'
import type { Role } from '../../shared/schemas/auth'
import type { Account } from '../auth/session'
import type { Bindings } from '../env'
import { ESTILOS, SCRIPTS, Salir, seoPrivada } from './acceso/campos'
import { Documento, Pie } from './layout'

export const ROL: Record<Role, string> = { admin: 'Admin', empleado: 'Empleado', cliente: 'Cliente' }

type Enlace = { href: string; texto: string }
const MENU: Record<Role, Enlace[]> = {
  admin: [
    { href: ROLE_HOME.admin, texto: 'Inicio' },
    { href: '/admin/personal', texto: 'Personal' },
    { href: '/', texto: 'Ver la tienda' },
  ],
  empleado: [
    { href: ROLE_HOME.empleado, texto: 'Inicio' },
    { href: '/', texto: 'Ver la tienda' },
  ],
  cliente: [],
}

function Menu({ account, current }: { account: Account; current?: string }) {
  return (
    <nav class="panel-nav" aria-label="Panel">
      <ul>
        {MENU[account.role].map(({ href, texto }) => (
          <li>
            <a href={href} aria-current={href === current ? 'page' : undefined}>
              {texto}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export type PanelProps = {
  env: Bindings
  url: string
  account: Account
  titulo: string
  description: string
  /** Enlace del menú que corresponde a la página. */
  current?: string
  children?: Child
}

/** Estructura de los paneles de empleado y admin: base de los paneles de las próximas specs. */
export function PanelLayout({ env, url, account, titulo, description, current, children }: PanelProps) {
  return (
    <Documento seo={seoPrivada(env, url, titulo, description)} styles={ESTILOS} scripts={SCRIPTS}>
      <header class="bar">
        <div class="wrap">
          <a class="brand de-panel" href={ROLE_HOME[account.role]}>
            <span class="brand-mark" aria-hidden="true">
              R
            </span>
            <span>
              {NEGOCIO.nombre}
              <small>
                <span class="solo-ancho">Panel de {account.role}</span>
                <span class="solo-celular">
                  {account.name} · {ROL[account.role]}
                </span>
              </small>
            </span>
          </a>
          <div class="controles">
            <div class="quien">
              <p>
                <strong>{account.name}</strong>
                <small>{ROL[account.role]}</small>
              </p>
            </div>
            <details class="menu">
              <summary>Menú</summary>
              <div class="menu-hoja">
                <Menu account={account} current={current} />
              </div>
            </details>
            <Salir />
          </div>
        </div>
      </header>
      <div class="wrap panel">
        <Menu account={account} current={current} />
        <main id="contenido" class="panel-main">
          {children}
        </main>
      </div>
      <Pie />
    </Documento>
  )
}
