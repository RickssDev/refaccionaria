import type { Child } from 'hono/jsx'

/** Siluetas del cielo (system.md → Franjas y cielo): adorno sacado de una foto, sin nadie reconocible. */
export const Salto = () => <img class="salto" src="/img/cielo/salto.webp" width="784" height="798" alt="" data-origen="muestra" />

export const Cerro = () => <img class="cerro" src="/img/cielo/cerro.webp" width="1600" height="379" alt="" data-origen="muestra" />

/** Panel de cielo bajo que acompaña a los formularios de recuperar, unir y confirmar (005, candidato c2). */
export function CieloBajo({ titulo, children }: { titulo: string; children?: Child }) {
  return (
    <aside class="otra otra-baja oscuro">
      <div class="otra-cielo">
        <Salto />
        <Cerro />
      </div>
      <div class="otra-texto">
        <h2>{titulo}</h2>
        {children}
      </div>
    </aside>
  )
}
