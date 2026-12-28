import { type Horario, NEGOCIO, direccionTexto, horarioTexto } from '../../../shared/config/negocio'

/** Horario de un renglón con las horas juntas: "9:00 a 18:00" no se parte entre dos líneas. */
export function HorarioRenglon({ horario }: { horario: Horario }) {
  const [dias = '', horas = ''] = horarioTexto(horario).split(' de ')
  return (
    <>
      {dias} de <span class="junto">{horas}</span>
    </>
  )
}

/** Marca: la "R" sobre las franjas y el nombre. Lleva al inicio. */
export function Marca({ lema = false }: { lema?: boolean }) {
  return (
    <a class="marca" href="/">
      <span class="marca-letra" aria-hidden="true">
        R
      </span>
      <span>
        {NEGOCIO.nombre}
        {lema && <small>{NEGOCIO.lema}</small>}
      </span>
    </a>
  )
}

/** Franjas del atardecer: separan el encabezado y el pie del contenido. */
export const Franjas = () => <div class="franjas" aria-hidden="true" />

/** Qué es de prueba en la página, o nada cuando todo es real (CA10 de la 003, CA5 de la 002). */
function rotulo(demo: boolean): string | null {
  if (demo) return `Datos de prueba: productos${NEGOCIO.datosDePrueba ? ', precios, dirección y teléfono' : ' y precios'} inventados para probar la tienda.`
  return NEGOCIO.datosDePrueba ? 'Dirección y teléfono de prueba.' : null
}

/** Pie de la tienda (system.md → Pie). */
export function Pie({ demo }: { demo: boolean }) {
  const nota = rotulo(demo)
  return (
    <>
      <Franjas />
      <footer class="pie oscuro">
        <div class="wrap">
          <div>
            <Marca />
            <p class="chico">{NEGOCIO.lema}</p>
          </div>
          <div>
            <h2>Tipos de pieza</h2>
            <ul class="pie-tipos">
              {NEGOCIO.tipos.map((t) => (
                <li>
                  <a href={`/catalogo/${t.slug}`}>{t.nombre}</a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2>Visítanos</h2>
            <p>{direccionTexto()}</p>
            {NEGOCIO.horario.map((h) => (
              <p>
                <HorarioRenglon horario={h} />
              </p>
            ))}
            <a href={`tel:${NEGOCIO.telefono.internacional}`}>{NEGOCIO.telefono.texto}</a>
          </div>
          {nota !== null && <p class="pie-nota">{nota}</p>}
        </div>
      </footer>
    </>
  )
}
