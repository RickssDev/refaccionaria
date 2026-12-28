import type { MotoOption } from '../../../shared/schemas/catalog'

/** Marcas con logotipo en `/img/marcas` (fuentes en LICENCIAS.md); las demás salen con su nombre. */
const LOGOTIPOS: ReadonlySet<string> = new Set(['bajaj', 'honda', 'italika', 'suzuki', 'vento', 'yamaha'])

/** "Marcas de moto" (006 CA4, CA10): el único lugar con logotipos ajenos. Sin marcas, no hay sección. */
export function MarcasDeMoto({ brands }: { brands: MotoOption[] }) {
  if (brands.length === 0) return null
  return (
    <section class="seccion" aria-labelledby="marcas-titulo">
      <div class="wrap">
        <div class="seccion-cabeza">
          <h2 id="marcas-titulo">Marcas de moto</h2>
        </div>
        <ul class="marcas">
          {brands.map((b) => (
            <li>
              <a href={`/catalogo/marca/${b.slug}`}>
                {LOGOTIPOS.has(b.slug) ? (
                  <img src={`/img/marcas/${b.slug}.svg`} alt={b.name} width="152" height="64" loading="lazy" decoding="async" data-origen="marca" />
                ) : (
                  <b>{b.name}</b>
                )}
              </a>
            </li>
          ))}
        </ul>
        <p class="marcas-nota chico suave">Los logotipos son de sus dueños. Indican para qué motos hay piezas.</p>
      </div>
    </section>
  )
}
