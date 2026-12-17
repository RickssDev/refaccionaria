/**
 * Formato de dinero (P11): único módulo que convierte centavos enteros en texto.
 * `123450` → `$1,234.50`. Solo aritmética entera; nunca `toFixed` ni flotantes.
 */
export function formatMxn(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new RangeError('El importe debe ser un número entero de centavos ≥ 0')
  const pesos = Math.trunc(cents / 100)
  const centavos = cents % 100
  const miles = String(pesos).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `$${miles}.${String(centavos).padStart(2, '0')}`
}

/** Precio para datos estructurados (schema.org `price`): `123450` → `1234.50`. */
export function priceValue(cents: number): string {
  return formatMxn(cents).slice(1).replaceAll(',', '')
}
