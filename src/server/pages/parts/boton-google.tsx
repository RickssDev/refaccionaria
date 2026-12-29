/** "Continuar con Google" bajo el formulario (005 CA1, ADR 0013). Es un enlace: `form-action` no deja salir a un formulario. */
export function BotonGoogle({ volver = null, nota }: { volver?: string | null; nota?: string }) {
  return (
    <div class="otra-forma">
      <p class="o">o</p>
      <a class="btn-google" href={volver === null ? '/login/google' : `/login/google?volver=${encodeURIComponent(volver)}`}>
        <img src="/img/google-g.png" width="80" height="80" alt="" data-origen="marca" />
        Continuar con Google
      </a>
      {nota !== undefined && <p class="ayuda">{nota}</p>}
    </div>
  )
}
