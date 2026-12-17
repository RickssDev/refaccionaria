import type { CategoryCount } from '../../catalog/repository'

/** Índice "Por tipo de pieza" (system.md → Índice de catálogo). */
export function IndiceTipos({ categories, title = 'Por tipo de pieza' }: { categories: CategoryCount[]; title?: string }) {
  return (
    <nav aria-labelledby="tipo-titulo">
      <h2 id="tipo-titulo" class="index-title">
        {title}
      </h2>
      <ul class="indice">
        {categories.map((c) => (
          <li>
            <a href={`/catalogo/${c.slug}`}>
              {c.name} <span class="cuenta-tipo">{c.count}</span>
              <span class="flecha" aria-hidden="true">
                →
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
