// Datos del negocio (spec 003; la portada, spec 002, añadirá horario, dirección y teléfono).
// Cambiarlos no requiere tocar las páginas. Los valores son DE PRUEBA hasta que el negocio entregue los suyos.

export const NEGOCIO = {
  nombre: 'Refaccionaria',
  lema: 'Taller de motos y cuatrimotos',
  /** Número de WhatsApp en formato internacional sin "+" (52 + 10 dígitos). DE PRUEBA: no es del negocio. */
  whatsapp: '525500000000',
  direccion: 'Dirección del taller (dato de prueba)',
} as const

/** Mensaje de WhatsApp para dudas generales (002 CA5). */
export const MENSAJE_GENERAL = 'Hola, busco una refacción para mi moto'

/** Mensaje de WhatsApp de una ficha (spec 003, CA5). */
export function mensajeProducto(nombre: string, nParte: string): string {
  return `Hola, me interesa ${nombre} (${nParte})`
}

/** Enlace que abre WhatsApp con el número del negocio y el mensaje ya escrito. */
export function whatsappUrl(mensaje: string): string {
  return `https://wa.me/${NEGOCIO.whatsapp}?text=${encodeURIComponent(mensaje)}`
}
