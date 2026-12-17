export type Miga = { label: string; href?: string }

/** Ruta de la página (system.md → Migas): la última miga es la página actual. */
export function Migas({ items }: { items: Miga[] }) {
  return (
    <nav class="migas" aria-label="Estás en">
      <ol>
        {items.map((m, i) =>
          i < items.length - 1 && m.href !== undefined ? (
            <li>
              <a href={m.href}>{m.label}</a>
            </li>
          ) : (
            <li>
              <span aria-current="page">{m.label}</span>
            </li>
          ),
        )}
      </ol>
    </nav>
  )
}
