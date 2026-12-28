export type PaginacionProps = {
  page: number
  pageCount: number
  /** Piezas en todas las páginas. */
  total: number
  /** Dirección de una página, con los demás parámetros de la consulta. */
  hrefFor: (page: number) => string
}

/** Anterior y siguiente, sin JavaScript; nada si hay una sola página. */
export function Paginacion({ page, pageCount, total, hrefFor }: PaginacionProps) {
  if (pageCount <= 1) return null
  return (
    <nav class="paginas" aria-label="Páginas del listado">
      <p>
        Página {page} de {pageCount} · {total} piezas
      </p>
      <div class="acciones">
        {page > 1 && (
          <a class="btn" href={hrefFor(page - 1)} rel="prev">
            Anterior
          </a>
        )}
        {page < pageCount && (
          <a class="btn" href={hrefFor(page + 1)} rel="next">
            Siguiente
          </a>
        )}
      </div>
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
