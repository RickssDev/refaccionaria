export type PaginacionProps = {
  page: number
  pageCount: number
  /** Dirección de una página, con los demás parámetros de la consulta. */
  hrefFor: (page: number) => string
}

/** Anterior y siguiente, sin JavaScript; nada si hay una sola página. */
export function Paginacion({ page, pageCount, hrefFor }: PaginacionProps) {
  if (pageCount <= 1) return null
  return (
    <nav class="paginas" aria-label="Páginas del listado">
      {page > 1 && (
        <a class="btn btn-secondary" href={hrefFor(page - 1)} rel="prev">
          ← Anterior
        </a>
      )}
      <p>
        Página {page} de {pageCount}
      </p>
      {page < pageCount && (
        <a class="btn btn-secondary" href={hrefFor(page + 1)} rel="next">
          Siguiente →
        </a>
      )}
    </nav>
  )
}

/** Dirección con los parámetros en orden fijo; la página 1 no lleva `pagina`. */
export function pageHref(path: string, params: Record<string, string | number | undefined>, page: number): string {
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== '') qs.set(key, String(value))
  if (page > 1) qs.set('pagina', String(page))
  const s = qs.toString()
  return s === '' ? path : `${path}?${s}`
}
