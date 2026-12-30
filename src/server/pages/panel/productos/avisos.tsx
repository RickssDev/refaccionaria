import { formatMxn } from '../../../../shared/domain/money'
import type { PieceNotice } from '../../../../shared/schemas/products'
import { Aviso } from '../../acceso/campos'

/** Lo que se acaba de guardar en "Productos" (spec 007, CA4, CA6, CA10, CA11). */
export function AvisoPieza({ aviso }: { aviso: PieceNotice }) {
  switch (aviso.kind) {
    case 'precio':
      return (
        <Aviso tono="bien" titulo="Precio guardado.">
          {aviso.name}: antes {formatMxn(aviso.before)}, ahora {formatMxn(aviso.after)}.
        </Aviso>
      )
    case 'alta':
      return (
        <Aviso tono="bien" titulo="Pieza guardada.">
          Ya está en la tienda como Agotado hasta que registres su existencia. <a href="/productos/nueva">Agregar otra</a>
        </Aviso>
      )
    case 'guardada':
      return (
        <Aviso tono="bien" titulo="Cambios guardados.">
          Ya se ven en la tienda.
        </Aviso>
      )
    case 'igual':
      return (
        <Aviso tono="bien" titulo="No cambió nada.">
          {aviso.name} ya estaba así.
        </Aviso>
      )
    case 'repetida':
      return (
        <Aviso tono="ojo" titulo="Esta pieza ya estaba guardada.">
          Lo que cambiaste después no se guardó: hazlo en "Editar".
        </Aviso>
      )
    case 'oculta':
      return (
        <Aviso tono="bien" titulo="Pieza oculta.">
          Ya no se ve en la tienda. Sus datos y su existencia siguen aquí.
        </Aviso>
      )
    case 'visible':
      return (
        <Aviso tono="bien" titulo="Pieza a la vista.">
          Ya está otra vez en la tienda.
        </Aviso>
      )
  }
}
