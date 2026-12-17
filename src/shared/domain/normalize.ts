/**
 * Clave de búsqueda: minúsculas, sin acentos, sin espacios ni guiones (spec 003, CA3).
 * "BD-FT150", "bd ft150" y "bdft150" dan "bdft150"; "Baleró" da "balero".
 */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[\s\p{Pd}]+/gu, '')
}
