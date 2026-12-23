import type { Child } from 'hono/jsx'
import type { Bindings } from '../../env'
import { type Seo, pageSeo } from '../layout'

// Piezas de los formularios de cuentas (spec 004, candidato c5).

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
      {error !== undefined && (
        <p class="error" id={`${name}-error`}>
          {error}
        </p>
      )}
    </div>
  )
}

export type AvisoProps = { tono?: 'mal' | 'ojo' | 'bien'; titulo: string; children?: Child }

/** Aviso con filete. Los errores y bloqueos interrumpen al lector de pantalla; los demás no. */
export function Aviso({ tono, titulo, children }: AvisoProps) {
  return (
    <div class={tono === undefined ? 'nota-aviso' : `nota-aviso ${tono}`} role={tono === 'mal' || tono === 'ojo' ? 'alert' : 'status'}>
      <p>
        <strong>{titulo}</strong> {children}
      </p>
    </div>
  )
}

/** Resumen de los errores de un formulario. */
export function AvisoErrores({ errores }: { errores: Errores }) {
  const n = Object.keys(errores).length
  if (n === 0) return null
  return (
    <Aviso tono="mal" titulo={n === 1 ? 'Revisa 1 dato.' : `Revisa ${n} datos.`}>
      Lo demás se quedó como lo escribiste.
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

/** "Salir" es una operación: siempre un formulario (TM6). */
export function Salir({ texto = 'Salir', clase = 'btn btn-secondary salir' }: { texto?: string; clase?: string }) {
  return (
    <form method="post" action="/salir">
      <button class={clase} type="submit">
        {texto}
      </button>
    </form>
  )
}

const FRANJAS = [
  'M12 1h35L38.2 31H1.0z',
  'M47 1h35L75.4 31H38.2z',
  'M82 1h35L112.6 31H75.4z',
  'M117 1h35L149.8 31H112.6z',
  'M152 1h35L187.0 31H149.8z',
  'M187 1h35L224.2 31H187.0z',
  'M222 1h35L261.4 31H224.2z',
  'M257 1h35L298.6 31H261.4z',
  'M292 1h35L335.8 31H298.6z',
  'M327 1h35L373.0 31H335.8z',
]

/** Toldo del local sobre el formulario; decorativo, solo por debajo de 900 px. */
export function Toldo() {
  return (
    <svg class="toldo-form" viewBox="0 0 374 32" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" data-origen="dibujada" aria-hidden="true">
      {FRANJAS.map((d, i) => (
        <path fill={i % 2 === 0 ? 'var(--color-primary)' : 'var(--color-surface)'} d={d} />
      ))}
    </svg>
  )
}
