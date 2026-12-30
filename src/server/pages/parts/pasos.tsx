import { CieloBajo } from './cielo'

const PASOS = [
  { titulo: 'Escribe tu correo', detalle: 'El mismo con el que entras.' },
  { titulo: 'Abre el enlace que te llega', detalle: 'Vence en 30 minutos y sirve una sola vez.' },
  { titulo: 'Pon tu contraseña nueva', detalle: 'Y entra con ella.' },
]

/** Los tres pasos de la recuperación, con el actual marcado (005 CA4). */
export function Pasos({ actual }: { actual: 1 | 2 | 3 }) {
  return (
    <CieloBajo titulo="Así recuperas tu cuenta">
      <ol class="pasos" role="list">
        {PASOS.map(({ titulo, detalle }, i) => (
          <li aria-current={i + 1 === actual ? 'step' : undefined}>
            <span>
              <b>{titulo}</b>
              {detalle}
            </span>
          </li>
        ))}
      </ol>
    </CieloBajo>
  )
}
