import type { Child } from 'hono/jsx'
import type { Bindings } from '../../env'
import { type Seo, pageSeo } from '../layout'
import { Cerro, Salto } from '../parts/cielo'
import { Icono, type IconoNombre } from '../parts/iconos'

// Piezas de los formularios de cuentas (specs 004 y 006, candidato c3).

export const ESTILOS = ['/styles/acceso.css']
export const SCRIPTS = ['/js/acceso.js']

/** Metadatos de una página de cuentas: `noindex` y sin canónica (CA9). */
export const seoPrivada = (env: Bindings, requestUrl: string, titulo: string, description: string): Seo =>
  pageSeo(env, requestUrl, { title: `${titulo} · Refaccionaria`, description, basePath: new URL(requestUrl).pathname, privada: true })

/** Error de cada campo, por su nombre. */
export type Errores = Record<string, Child>

export const AYUDA_CLAVE = 'Al menos 8 caracteres. Una frase corta es fácil de recordar.'

export type CampoProps = {
  name: string
  label: string
  type?: 'text' | 'email' | 'password'
  autocomplete: string
  value?: string
  ayuda?: string
  errores?: Errores
}

/** Error de un campo, con ícono y texto; el campo lo nombra en `aria-describedby`. */
export function ErrorCampo({ name, children }: { name: string; children?: Child }) {
  return (
    <p class="error" id={`${name}-error`}>
      <Icono nombre="mal" />
      <span>{children}</span>
    </p>
  )
}

/** Campo con su etiqueta, ayuda y error. En las contraseñas, el script añade el botón "Ver". */
export function Campo({ name, label, type = 'text', autocomplete, value, ayuda, errores = {} }: CampoProps) {
  const error = errores[name]
  const describedBy = [ayuda !== undefined && `${name}-ayuda`, error !== undefined && `${name}-error`].filter(Boolean).join(' ')
  const input = (
    <input
      id={name}
      name={name}
      type={type}
      value={type === 'password' ? undefined : value}
      autocomplete={autocomplete}
      aria-describedby={describedBy || undefined}
      aria-invalid={error === undefined ? undefined : 'true'}
      required
    />
  )
  return (
    <div class="field">
      <label for={name}>{label}</label>
      {type === 'password' ? <div class="clave">{input}</div> : input}
      {ayuda !== undefined && (
        <p class="ayuda" id={`${name}-ayuda`}>
          {ayuda}
        </p>
      )}
      {error !== undefined && <ErrorCampo name={name}>{error}</ErrorCampo>}
    </div>
  )
}

export type AvisoProps = { tono?: 'mal' | 'ojo' | 'bien'; titulo: string; children?: Child }

const ICONO: Record<NonNullable<AvisoProps['tono']>, IconoNombre> = { mal: 'mal', ojo: 'reloj', bien: 'bien' }
const CLASE: Record<NonNullable<AvisoProps['tono']>, string> = { mal: 'aviso aviso-mal', ojo: 'aviso', bien: 'aviso aviso-bien' }

/** Aviso con filete, ícono y texto. Los errores y bloqueos interrumpen al lector de pantalla; los demás no. */
export function Aviso({ tono, titulo, children }: AvisoProps) {
  return (
    <div class={CLASE[tono ?? 'ojo']} role={tono === 'mal' || tono === 'ojo' ? 'alert' : 'status'}>
      <Icono nombre={ICONO[tono ?? 'ojo']} />
      <p>
        <b>{titulo}</b> {children}
      </p>
    </div>
  )
}

/** Resumen de los errores de un formulario. `solo`: es su único campo, así que no hay nada más que conservar. */
export function AvisoErrores({ errores, solo = false }: { errores: Errores; solo?: boolean }) {
  const n = Object.keys(errores).length
  if (n === 0) return null
  return (
    <Aviso tono="mal" titulo={n === 1 ? 'Revisa 1 dato.' : `Revisa ${n} datos.`}>
      {solo ? undefined : 'Lo demás se quedó como lo escribiste.'}
    </Aviso>
  )
}

/** Tiempo de espera de un bloqueo, en minutos completos (CA10). */
export function AvisoEspera({ segundos, accion }: { segundos: number; accion: string }) {
  const min = Math.ceil(segundos / 60)
  return (
    <Aviso tono="ojo" titulo="Demasiados intentos.">
      Espera {min === 1 ? '1 minuto' : `${min} minutos`} y vuelve a {accion}.
    </Aviso>
  )
}

/** Salida junto a cada campo que pide la contraseña (005 CA4). */
export const Olvido = () => (
  <a class="enlace olvido" href="/recuperar">
    ¿Olvidaste tu contraseña?
  </a>
)

/** "Salir" es una operación: siempre un formulario (TM6). */
export function Salir({ texto = 'Salir', clase = 'btn salir' }: { texto?: string; clase?: string }) {
  return (
    <form method="post" action="/salir">
      <button class={clase} type="submit">
        {texto}
      </button>
    </form>
  )
}

/** La otra opción, bajo el cielo de la portada (006): crear cuenta desde "Entrar", y al revés. */
export function OtraOpcion({ titulo, texto, href, accion }: { titulo: string; texto: string; href: string; accion: string }) {
  return (
    <aside class="otra oscuro">
      <div class="otra-cielo">
        <Salto />
        <Cerro />
      </div>
      <div class="otra-texto">
        <h2>{titulo}</h2>
        <p>{texto}</p>
        <a class="btn" href={href}>
          {accion}
        </a>
      </div>
    </aside>
  )
}
