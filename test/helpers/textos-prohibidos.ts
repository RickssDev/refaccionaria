// Lo que la tienda aún no tiene y ninguna página anuncia (spec 006, CA11). Una sola lista para la
// tienda, la cuenta y el panel.
const PROHIBIDOS: readonly [string, RegExp][] = [
  ['carrito', /carrito/i],
  ['descuento', /descuento/i],
  ['oferta', /\bofertas?\b/i],
  ['cupón', /cup[oó]n/i],
  ['opiniones', /\bopini(ón|ones)/i],
  ['reseñas', /reseña/i],
  ['estrellas', /\bestrellas?\b/i],
  ['meses sin intereses', /meses sin intereses/i],
  ['MSI', /\bMSI\b/],
  ['devoluciones', /devoluci(ón|ones)/i],
  ['comprar con la cuenta', /\bpara comprar\b/i],
  ['porcentaje', /\d\s*%/],
  ['cifra con "+"', /\+\s*\d|\d\s*\+/],
]

/** Nombres de lo prohibido que dice un texto visible. */
export const prohibidos = (texto: string): string[] => PROHIBIDOS.filter(([, re]) => re.test(texto)).map(([nombre]) => nombre)

/** Un ejemplo de cada uno, para comprobar que la lista los detecta. */
export const EJEMPLOS: readonly (readonly [string, string])[] = [
  ['carrito', 'Agregar al Carrito'],
  ['descuento', 'Con descuento'],
  ['oferta', 'Ofertas de la semana'],
  ['cupón', 'Usa tu cupón'],
  ['opiniones', 'Opiniones de clientes'],
  ['reseñas', '12 reseñas'],
  ['estrellas', 'Cinco estrellas'],
  ['meses sin intereses', 'A 6 meses sin intereses'],
  ['MSI', 'Hasta 12 MSI'],
  ['devoluciones', 'Devoluciones fáciles'],
  ['comprar con la cuenta', 'Entra para comprar'],
  ['porcentaje', 'Ahorra 20 %'],
  ['cifra con "+"', '+500 clientes'],
  ['cifra con "+"', '500+ piezas'],
]
