// Datos del negocio (specs 002 y 003). Cambiarlos no requiere tocar las páginas: de aquí leen la
// portada, el pie y los datos para buscadores. Los valores son DE PRUEBA hasta que el negocio
// entregue los suyos; mientras `datosDePrueba` sea `true`, se rotulan en cualquier entorno.

/** Día de la semana como lo pide schema.org. */
export type Dia = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday'
/** Mismo horario para varios días seguidos: `texto` es lo que se lee y `dias`, su valor para buscadores. */
export type Horario = { dias: Dia[]; texto: string; abre: string; cierra: string }
export type Direccion = { calle: string; colonia: string; ciudad: string; estado: string; cp: string }

export type Negocio = {
  nombre: string
  lema: string
  descripcion: string
  datosDePrueba: boolean
  /** Zona horaria con la que se muestran las horas (spec 004). */
  zonaHoraria: string
  /** Número de WhatsApp en formato internacional sin "+" (52 + 10 dígitos). */
  whatsapp: string
  telefono: { texto: string; internacional: string }
  /** Las partes vacías no se muestran. */
  direccion: Direccion
  horario: Horario[]
  promesas: { titulo: string; detalle: string }[]
  /** Servicios que se hacen en el local, solo informativos. Vacío: la portada no muestra la sección. */
  servicios: string[]
  /** Productos que completan "Lo que más se pide" cuando faltan ventas, por slug y en este orden. */
  destacados: string[]
  /** Los tipos de pieza del menú, en su orden: slug de la categoría y nombre (006 CA1). */
  tipos: { slug: string; nombre: string }[]
  /** Seis tipos de pieza de la portada: slug de la categoría, nombre y dibujo de `/img/categorias`. */
  anaquel: { slug: string; nombre: string; dibujo: string }[]
}

export const NEGOCIO: Negocio = {
  nombre: 'Refaccionaria',
  lema: 'Taller de motos y cuatrimotos',
  descripcion: 'Refacciones y taller para motos y cuatrimotos.',
  datosDePrueba: true,
  zonaHoraria: 'America/Mexico_City',
  whatsapp: '525500000000',
  telefono: { texto: '555 000 0000', internacional: '+525550000000' },
  direccion: { calle: 'Calle de Prueba 123', colonia: 'Centro', ciudad: '', estado: '', cp: '' },
  horario: [
    { dias: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], texto: 'Lunes a viernes', abre: '09:00', cierra: '18:00' },
    { dias: ['Saturday'], texto: 'Sábado', abre: '09:00', cierra: '14:00' },
  ],
  promesas: [
    { titulo: 'Envío gratis en zona centro', detalle: 'Fuera del centro, el costo depende de tu código postal y lo ves antes de pagar.' },
    { titulo: 'Paga con tarjeta o en efectivo en tienda', detalle: 'En línea, o aparta tu pedido y paga en el mostrador.' },
    { titulo: 'Pregunta antes de comprar', detalle: 'Te confirmamos que la pieza le queda a tu moto antes de que pagues.' },
  ],
  servicios: ['Instalación de refacciones', 'Cambio de aceite y filtro', 'Cambio de balatas', 'Cambio de llantas'],
  destacados: ['balatas-delanteras-ft150', 'aceite-20w50-1l', 'kit-arrastre-cgl125', 'llanta-trasera-130-70-17', 'bujia-cr7hsa', 'balero-rueda-6204'],
  tipos: [
    { slug: 'llantas', nombre: 'Llantas' },
    { slug: 'balatas', nombre: 'Balatas' },
    { slug: 'baleros', nombre: 'Baleros' },
    { slug: 'aceites', nombre: 'Aceites' },
    { slug: 'filtros', nombre: 'Filtros' },
    { slug: 'bujias', nombre: 'Bujías' },
    { slug: 'transmision', nombre: 'Transmisión' },
    { slug: 'cables', nombre: 'Cables' },
  ],
  anaquel: [
    { slug: 'llantas', nombre: 'Llantas', dibujo: 'llantas' },
    { slug: 'balatas', nombre: 'Balatas', dibujo: 'balatas' },
    { slug: 'baleros', nombre: 'Baleros', dibujo: 'baleros' },
    { slug: 'aceites', nombre: 'Aceites', dibujo: 'aceites' },
    { slug: 'filtros', nombre: 'Filtros', dibujo: 'filtros' },
    { slug: 'bujias', nombre: 'Bujías', dibujo: 'bujias' },
  ],
}

/** Dirección en una línea, sin las partes que falten. */
export function direccionTexto({ calle, colonia, ciudad, estado, cp }: Direccion = NEGOCIO.direccion): string {
  return [calle, colonia, ciudad, estado, cp && `C.P. ${cp}`].filter(Boolean).join(', ')
}

/** "Lunes a viernes de 9:00 a 18:00". */
export function horarioTexto(h: Horario): string {
  const hora = (t: string) => t.replace(/^0/, '')
  return `${h.texto} de ${hora(h.abre)} a ${hora(h.cierra)}`
}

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
