import type { CategoryCount } from '../../catalog/repository'

/** Tipos de pieza con su conteo: a un lado del catálogo o, en dos columnas, cuando no hay resultados. */
export function ListaTipos({ categories, title = 'Tipos de pieza', columnas = false }: { categories: CategoryCount[]; title?: string; columnas?: boolean }) {
  return (
    <nav class={columnas ? 'lista-tipos lista-columnas' : 'lista-tipos'} aria-labelledby="tipos-titulo">
      <h2 id="tipos-titulo">{title}</h2>
      <ul>
        {categories.map((c) => (
          <li>
            <a href={`/catalogo/${c.slug}`}>
              {c.name} <span class="suave">{c.count}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
