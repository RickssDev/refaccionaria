import { raw } from 'hono/html'

/** Trazos de los íconos del sistema (system.md → Íconos), en una caja de 24 × 24. */
const TRAZOS = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',
  whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8.5 19z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .8a4 4 0 0 1-1.8-1.8l.8-1-1-2z"/>',
  cuenta: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  envio: '<path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  pago: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  duda: '<path d="M4 4h16v12H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>',
  bien: '<path d="m5 13 4 4L19 7"/>',
  mal: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.1"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cruz: '<path d="M6 6l12 12M18 6 6 18"/>',
  casa: '<path d="M4 11 12 4l8 7v9h-6v-6h-4v6H4z"/>',
  personal: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-4 3-6 7-6s6 2 7 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14c2 1 3.5 3 4 6"/>',
  tienda: '<path d="M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/>',
  caja: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  filtro: '<path d="M4 6h16M7 12h10M10 18h4"/>',
} as const

export type IconoNombre = keyof typeof TRAZOS

/** Ícono de trazo, del color del texto. Es adorno: el texto de al lado dice lo mismo. */
export function Icono({ nombre }: { nombre: IconoNombre }) {
  return (
    <svg class="icono" viewBox="0 0 24 24" aria-hidden="true">
      {raw(TRAZOS[nombre])}
    </svg>
  )
}
