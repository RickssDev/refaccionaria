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

/** Importe más alto que se puede capturar: $999,999.99 (spec 007, CA7). */
export const MAX_CENTS = 99_999_999

export type ParsedMxn = { ok: true; cents: number } | { ok: false; reason: 'vacio' | 'formato' | 'decimales' | 'negativo' | 'maximo' }

/**
 * Importe escrito por una persona → centavos enteros: `185`, `185.5`, `1,234.50`, con `$` o sin él.
 * Lo dudoso se rechaza: en `185,50` la coma pudo ser el punto. Solo lee dígitos, nunca flotantes (P11).
 */
export function parseMxn(text: string): ParsedMxn {
  const typed = text.trim().replace(/^\$\s*/, '')
  if (typed === '') return { ok: false, reason: 'vacio' }
  if (/^-\s*\d/.test(typed)) return { ok: false, reason: 'negativo' }
  const parts = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/.exec(typed)
  if (parts === null) return { ok: false, reason: 'formato' }
  const [, whole = '', decimals = ''] = parts
  if (decimals.length > 2) return { ok: false, reason: 'decimales' }
  const digits = (whole.replaceAll(',', '') + decimals.padEnd(2, '0')).replace(/^0+(?=\d)/, '')
  if (digits.length > String(MAX_CENTS).length || Number(digits) > MAX_CENTS) return { ok: false, reason: 'maximo' }
  return { ok: true, cents: Number(digits) }
}
