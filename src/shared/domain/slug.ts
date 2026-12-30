// Direcciones a partir de un nombre (spec 007, CA4 y CA9). Siempre cumplen `CatalogSlug`.

const MAX = 80
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** `Bujía NGK CR7` → `bujia-ngk-cr7`. Al pasar de 80 caracteres corta entre palabras, si se puede. */
function slugify(text: string): string {
  const slug = plain(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (slug.length <= MAX) return slug
  const cut = slug.slice(0, MAX + 1).lastIndexOf('-')
  return cut > 0 ? slug.slice(0, cut) : slug.slice(0, MAX)
}

/** Dirección que le toca a una pieza. `nueva` es la página de agregar. */
export function productSlug(name: string, partNumber: string): string {
  const slug = slugify(name) || slugify(partNumber) || 'pieza'
  return slug === 'nueva' ? 'pieza-nueva' : slug
}

/** La misma dirección o, si está ocupada, la primera libre con `-2`, `-3`… */
export function freeSlug(base: string, taken: readonly string[]): string {
  if (!taken.includes(base)) return base
  for (let n = 2; ; n++) {
    const suffix = `-${n}`
    const slug = base.slice(0, MAX - suffix.length).replace(/-$/, '') + suffix
    if (!taken.includes(slug)) return slug
  }
}

/** Dirección de una marca o modelo de moto, y clave para compararlos: `FT 150`, `ft-150` y `FT150` son la misma. */
export const motoSlug = (name: string): string =>
  plain(name)
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, MAX)
