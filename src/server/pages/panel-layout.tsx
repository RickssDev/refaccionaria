import type { Child } from 'hono/jsx'
import { NEGOCIO } from '../../shared/config/negocio'
import { ROLE_HOME } from '../../shared/auth/permissions'
import type { Role } from '../../shared/schemas/auth'
import type { Account } from '../auth/session'
import type { Bindings } from '../env'
import { ESTILOS, SCRIPTS, Salir, seoPrivada } from './acceso/campos'
import { Documento } from './layout'
import { Icono, type IconoNombre } from './parts/iconos'
import { Franjas } from './parts/pie'

export const ROL: Record<Role, string> = { admin: 'Admin', empleado: 'Empleado', cliente: 'Cliente' }

type Enlace = { href: string; texto: string; icono: IconoNombre }
const MENU: Record<Role, Enlace[]> = {
  admin: [
    { href: ROLE_HOME.admin, texto: 'Inicio', icono: 'casa' },
    { href: '/productos', texto: 'Productos', icono: 'caja' },
    { href: '/admin/personal', texto: 'Personal', icono: 'personal' },
    { href: '/', texto: 'Ver la tienda', icono: 'tienda' },
  ],
  empleado: [
    { href: ROLE_HOME.empleado, texto: 'Inicio', icono: 'casa' },
    { href: '/productos', texto: 'Productos', icono: 'caja' },
    { href: '/', texto: 'Ver la tienda', icono: 'tienda' },
  ],
  cliente: [
    { href: ROLE_HOME.cliente, texto: 'Mi cuenta', icono: 'cuenta' },
    { href: '/', texto: 'Ver la tienda', icono: 'tienda' },
  ],
}

function Menu({ account, current }: { account: Account; current?: string }) {
  return (
    <nav class="panel-nav" aria-label="Panel">
      <ul>
        {MENU[account.role].map(({ href, texto, icono }) => (
          <li>
            <a href={href} aria-current={href === current ? 'page' : undefined}>
              <Icono nombre={icono} />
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
  /** Hojas de estilos propias de la página. */
  styles?: string[]
  children?: Child
}

/** Estructura de los paneles (system.md → Panel; 006 CA8), aparte de la tienda: base de los paneles de las próximas specs. */
export function PanelLayout({ env, url, account, titulo, description, current, styles = [], children }: PanelProps) {
  return (
    <Documento seo={seoPrivada(env, url, titulo, description)} styles={[...ESTILOS, ...styles]} scripts={SCRIPTS}>
      <header class="barra barra-panel oscuro">
        <div class="wrap">
          <a class="marca" href={ROLE_HOME[account.role]}>
            <span class="marca-letra" aria-hidden="true">
              R
            </span>
            <span>
              {NEGOCIO.nombre}
              <small class="solo-ancho">Panel de {account.role}</small>
              <small class="solo-celular">
                {account.name} · {ROL[account.role]}
              </small>
            </span>
          </a>
          <p class="quien">
            <b>{account.name}</b> <small>{ROL[account.role]}</small>
          </p>
          <Salir />
        </div>
      </header>
      <Franjas />
      <div class="panel">
        <Menu account={account} current={current} />
        <main id="contenido" class="panel-contenido">
          {children}
        </main>
      </div>
    </Documento>
  )
}
