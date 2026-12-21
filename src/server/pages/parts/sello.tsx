import type { Child } from 'hono/jsx'

export type SelloTipo = 'compat' | 'universal' | 'agotado' | 'disponible'

const CLASS: Record<SelloTipo, string> = {
  compat: 'sello',
  universal: 'sello sello-universal',
  agotado: 'sello sello-agotado',
  disponible: 'sello sello-disponible',
}

/** Sello (system.md → Sello): siempre con texto, nunca solo el color. */
export function Sello({ tipo = 'compat', children }: { tipo?: SelloTipo; children?: Child }) {
  return <span class={CLASS[tipo]}>{children}</span>
}
