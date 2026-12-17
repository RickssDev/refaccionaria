// Datos de prueba del catálogo (spec 003, CA10). Solo local y staging; nunca producción (TM6).
// Productos, precios y compatibilidades son inventados para probar la tienda: no son del negocio.
// Sin importaciones: lo leen el script de carga, el de imágenes al compartir y las pruebas del Worker.

export type DemoCategory = { id: string; slug: string; name: string; title: string; drawing: string; sort: number }
export type DemoModel = { id: string; slug: string; name: string; yearFrom: number; yearTo: number }
export type DemoBrand = { id: string; slug: string; name: string; models: DemoModel[] }
export type DemoMovement = { kind: 'entrada' | 'venta' | 'ajuste'; quantity: number }
export type DemoProduct = {
  id: string
  slug: string
  name: string
  partNumber: string
  partBrand: string | null
  category: string
  priceCents: number
  costCents: number | null
  description: string
  /** Ruta del dibujo propio en `public/`, o `null` para usar el de su categoría. */
  image: string | null
  imageAlt: string | null
  universal: boolean
  active: boolean
  /** `marca/modelo` con su rango de años. */
  compat: { model: string; yearFrom: number; yearTo: number }[]
  movements: DemoMovement[]
}
export type CatalogoDemo = { categories: DemoCategory[]; brands: DemoBrand[]; products: DemoProduct[] }

/** UUID v7 fijo por serie y número, para que la carga sea repetible. */
const id = (serie: number, n: number) => `019b1000-000${serie}-7000-8000-${String(n).padStart(12, '0')}`

const categories: DemoCategory[] = [
  { slug: 'llantas', name: 'Llantas', title: 'Llantas para moto', drawing: 'llantas' },
  { slug: 'balatas', name: 'Balatas', title: 'Balatas para moto', drawing: 'balatas' },
  { slug: 'baleros', name: 'Baleros', title: 'Baleros para moto', drawing: 'baleros' },
  { slug: 'aceites', name: 'Aceites', title: 'Aceites para moto', drawing: 'aceites' },
  { slug: 'filtros', name: 'Filtros', title: 'Filtros para moto', drawing: 'filtros' },
  { slug: 'bujias', name: 'Bujías', title: 'Bujías para moto', drawing: 'bujias' },
  { slug: 'transmision', name: 'Transmisión', title: 'Kits de arrastre y cadenas para moto', drawing: 'transmision' },
  { slug: 'cables', name: 'Cables', title: 'Cables de clutch y acelerador para moto', drawing: 'cables' },
].map((c, i) => ({ ...c, id: id(1, i + 1), sort: i + 1 }))

let modelN = 0
const model = (slug: string, name: string, yearFrom: number, yearTo: number): DemoModel => ({
  id: id(3, ++modelN),
  slug,
  name,
  yearFrom,
  yearTo,
})

const brands: DemoBrand[] = [
  {
    slug: 'italika',
    name: 'Italika',
    models: [model('ft150', 'FT150', 2015, 2024), model('ft125', 'FT125', 2014, 2023), model('dm150', 'DM150', 2016, 2024), model('vort-x-300', 'Vort-X 300', 2019, 2024)],
  },
  {
    slug: 'honda',
    name: 'Honda',
    models: [model('cgl-125-tool', 'CGL 125 Tool', 2012, 2024), model('cargo-150', 'Cargo 150', 2016, 2024), model('xr150l', 'XR150L', 2015, 2024)],
  },
  { slug: 'yamaha', name: 'Yamaha', models: [model('ybr-125', 'YBR 125', 2010, 2024), model('fz-2-0', 'FZ 2.0', 2017, 2024)] },
  { slug: 'suzuki', name: 'Suzuki', models: [model('gn-125', 'GN 125', 2010, 2024), model('gsx-r150', 'GSX-R150', 2018, 2024)] },
  { slug: 'vento', name: 'Vento', models: [model('workman-150', 'Workman 150', 2018, 2024), model('rocketman-250', 'Rocketman 250', 2017, 2024)] },
  // La Pulsar NS200 no tiene piezas registradas: sirve para probar "Aún no tenemos piezas…".
  { slug: 'bajaj', name: 'Bajaj', models: [model('pulsar-ns200', 'Pulsar NS200', 2017, 2024), model('boxer-150', 'Boxer 150', 2016, 2024)] },
].map((b, i) => ({ ...b, id: id(2, i + 1) }))

const DRAWING: Record<string, { image: string; alt: string }> = {
  disco: { image: '/img/productos/balatas-disco.svg', alt: 'Dibujo de balatas de disco' },
  tambor: { image: '/img/productos/balatas-tambor.svg', alt: 'Dibujo de balatas de tambor' },
  juego: { image: '/img/productos/juego-balatas.svg', alt: 'Dibujo de juego de balatas' },
  balero: { image: '/img/productos/balero.svg', alt: 'Dibujo de balero' },
  aceite: { image: '/img/productos/aceite.svg', alt: 'Dibujo de botella de aceite' },
  bujia: { image: '/img/productos/bujia.svg', alt: 'Dibujo de bujía' },
  cable: { image: '/img/productos/cable-clutch.svg', alt: 'Dibujo de cable de clutch' },
  filtro: { image: '/img/productos/filtro-aire.svg', alt: 'Dibujo de filtro de aire' },
  kit: { image: '/img/productos/kit-arrastre.svg', alt: 'Dibujo de kit de arrastre' },
  llanta: { image: '/img/productos/llanta.svg', alt: 'Dibujo de llanta' },
}

type Row = [
  slug: string,
  name: string,
  partNumber: string,
  partBrand: string,
  category: string,
  priceCents: number,
  drawing: keyof typeof DRAWING | null,
  compat: string[] | 'universal',
  stock: number,
  description: string,
]

/** Compatibilidad abreviada: `marca/modelo:desde-hasta`. */
function compat(list: string[]) {
  return list.map((c) => {
    const [m = '', years = ''] = c.split(':')
    const [from = '0', to = '0'] = years.split('-')
    return { model: m, yearFrom: Number(from), yearTo: Number(to) }
  })
}

/** Movimientos que dejan `stock` unidades: entrada y, si se agotó, la venta de todo. */
function movements(stock: number): DemoMovement[] {
  if (stock > 0) return [{ kind: 'entrada', quantity: stock }]
  return [
    { kind: 'entrada', quantity: 3 },
    { kind: 'venta', quantity: -3 },
  ]
}

const rows: Row[] = [
  ['balatas-delanteras-ft150', 'Balatas delanteras', 'BD-FT150', 'Genérica', 'balatas', 18500, 'disco', ['italika/ft150:2019-2024', 'italika/ft125:2018-2023', 'vento/workman-150:2020-2024'], 12, 'Juego de dos balatas para el freno de disco delantero. Compuesto semimetálico para uso diario en ciudad.'],
  ['juego-balatas-ft150', 'Juego de balatas delanteras y traseras', 'KBDT-FT150', 'Genérica', 'balatas', 33000, 'juego', ['italika/ft150:2019-2024'], 4, 'Balatas de disco delanteras y zapatas traseras en un solo juego para la FT150.'],
  ['balatas-traseras-cgl125', 'Balatas traseras de tambor', 'BT-CGL125', 'Fras-le', 'balatas', 21000, 'tambor', ['honda/cgl-125-tool:2012-2024', 'honda/cargo-150:2016-2024'], 8, 'Zapatas para freno de tambor trasero, con resortes incluidos.'],
  ['balatas-delanteras-fz', 'Balatas delanteras de disco FZ', 'BD-FZ20', 'Vesrah', 'balatas', 42000, 'disco', ['yamaha/fz-2-0:2017-2024'], 3, 'Balatas sinterizadas para el disco delantero de la FZ 2.0.'],
  ['balatas-delanteras-gn125', 'Balatas delanteras GN 125', 'BD-GN125', 'Genérica', 'balatas', 16500, 'disco', ['suzuki/gn-125:2010-2024'], 0, 'Balatas de disco delanteras para la GN 125.'],
  ['balero-rueda-6204', 'Baleró de rueda 6204-2RS', '6204-2RS', 'SKF', 'baleros', 9500, 'balero', 'universal', 20, 'Balero sellado de doble hilera de bolas. Mide 20 × 47 × 14 mm: compara la medida con el que traes.'],
  ['balero-rueda-6301', 'Balero de rueda 6301-2RS', '6301-2RS', 'NTN', 'baleros', 8900, 'balero', 'universal', 15, 'Balero sellado de 12 × 37 × 12 mm para rueda delantera.'],
  ['balero-direccion-ft150', 'Balero de dirección FT150', 'BDIR-FT150', 'Genérica', 'baleros', 26000, 'balero', ['italika/ft150:2015-2024', 'italika/dm150:2016-2024'], 5, 'Juego de balero cónico para la dirección, con pistas superior e inferior.'],
  ['llanta-trasera-130-70-17', 'Llanta trasera 130/70-17', 'LL-1307017', 'Pirelli', 'llantas', 123450, null, 'universal', 6, 'Llanta trasera para rin de 17 pulgadas, uso mixto. Revisa la medida marcada en el costado de tu llanta.'],
  ['llanta-delantera-90-90-18', 'Llanta delantera 90/90-18', 'LL-909018', 'Michelin', 'llantas', 98000, 'llanta', 'universal', 4, 'Llanta delantera para rin de 18 pulgadas, con cámara.'],
  ['llanta-trasera-xr150l', 'Llanta trasera de doble propósito', 'LL-XR150L', 'Kenda', 'llantas', 115000, 'llanta', ['honda/xr150l:2015-2024'], 0, 'Llanta de taco para terracería y calle, medida 4.10-18.'],
  ['camara-17', 'Cámara para rin 17', 'CAM-17', 'Kenda', 'llantas', 14500, null, 'universal', 30, 'Cámara de hule butilo para llantas de rin 17.'],
  ['aceite-20w50-1l', 'Aceite 4T 20W-50, 1 L', 'AC-20W50-1L', 'Motul', 'aceites', 16900, 'aceite', 'universal', 40, 'Aceite mineral para motor de cuatro tiempos. Revisa la viscosidad que pide el manual de tu moto.'],
  ['aceite-10w40-sintetico', 'Aceite 4T 10W-40 semisintético', 'AC-10W40-1L', 'Castrol', 'aceites', 23900, 'aceite', 'universal', 25, 'Aceite semisintético para motor y clutch en baño de aceite.'],
  ['aceite-2t-500ml', 'Aceite 2T de 500 ml', 'AC-2T-500', 'Motul', 'aceites', 12900, 'aceite', 'universal', 0, 'Aceite para mezcla en motores de dos tiempos.'],
  ['filtro-aire-cgl125', 'Filtro de aire CGL 125', 'FA-CGL125', 'Genérica', 'filtros', 11500, 'filtro', ['honda/cgl-125-tool:2012-2024'], 10, 'Elemento de espuma para la caja de filtro original.'],
  ['filtro-aire-ft150', 'Filtro de aire FT150', 'FA-FT150', 'Genérica', 'filtros', 9800, 'filtro', ['italika/ft150:2015-2024', 'italika/ft125:2014-2023'], 9, 'Filtro de papel para la caja de aire de la FT150 y la FT125.'],
  ['filtro-aceite-gsx', 'Filtro de aceite GSX-R150', 'FO-GSXR150', 'Hiflo', 'filtros', 18900, null, ['suzuki/gsx-r150:2018-2024'], 7, 'Filtro de aceite de cartucho para cambio de servicio.'],
  ['filtro-aire-pulsar-boxer', 'Filtro de aire Boxer 150', 'FA-BOX150', 'Genérica', 'filtros', 10500, 'filtro', ['bajaj/boxer-150:2016-2024'], 6, 'Filtro de aire de papel para la Boxer 150.'],
  ['bujia-d8ea', 'Bujía D8EA', 'D8EA', 'NGK', 'bujias', 6500, 'bujia', ['honda/cgl-125-tool:2012-2024', 'suzuki/gn-125:2010-2024', 'italika/ft125:2014-2023'], 50, 'Bujía estándar de rosca de 12 mm.'],
  ['bujia-cr7hsa', 'Bujía CR7HSA', 'CR7HSA', 'NGK', 'bujias', 7200, 'bujia', ['italika/ft150:2015-2024', 'italika/dm150:2016-2024', 'vento/workman-150:2018-2024'], 35, 'Bujía de resistencia para motores de 150 cc.'],
  ['bujia-iridium-cr8eix', 'Bujía de iridio CR8EIX', 'CR8EIX', 'NGK', 'bujias', 32000, 'bujia', ['yamaha/fz-2-0:2017-2024', 'italika/vort-x-300:2019-2024'], 0, 'Bujía de iridio para encendido más estable y mayor duración.'],
  ['kit-arrastre-ft150', 'Kit de arrastre 428', 'KA-FT150', 'Genérica', 'transmision', 129000, 'kit', ['italika/ft150:2019-2024'], 0, 'Cadena 428 de 118 eslabones con sprocket y piñón para la FT150.'],
  ['kit-arrastre-cgl125', 'Kit de arrastre CGL 125', 'KA-CGL125', 'DID', 'transmision', 168000, 'kit', ['honda/cgl-125-tool:2012-2024'], 2, 'Cadena reforzada con sprocket de 43 dientes y piñón de 14.'],
  ['kit-arrastre-rocketman', 'Kit de arrastre Rocketman 250', 'KA-RKM250', 'Genérica', 'transmision', 189000, 'kit', ['vento/rocketman-250:2017-2024'], 1, 'Cadena 520 con sprocket y piñón para la Rocketman 250.'],
  ['cadena-428-118', 'Cadena 428 de 118 eslabones', 'CAD-428-118', 'DID', 'transmision', 52000, null, 'universal', 8, 'Cadena estándar con candado. Cuenta los eslabones de la tuya antes de comprar.'],
  ['cable-clutch-ft150', 'Cable de clutch FT150', 'CC-FT150', 'Genérica', 'cables', 8500, 'cable', ['italika/ft150:2015-2024'], 14, 'Cable de clutch con funda y terminales originales.'],
  ['cable-clutch-ybr125', 'Cable de clutch YBR 125', 'CC-YBR125', 'Genérica', 'cables', 9900, 'cable', ['yamaha/ybr-125:2010-2024'], 6, 'Cable de clutch para la YBR 125.'],
  ['cable-acelerador-dm150', 'Cable de acelerador DM150', 'CA-DM150', 'Genérica', 'cables', 7900, 'cable', ['italika/dm150:2016-2024'], 0, 'Cable de acelerador sencillo con regulador.'],
  ['cable-velocimetro-gn125', 'Cable de velocímetro GN 125', 'CV-GN125', 'Genérica', 'cables', 6900, null, ['suzuki/gn-125:2010-2024'], 5, 'Cable de velocímetro con terminal cuadrada.'],
  ['balatas-delanteras-xr150l', 'Balatas delanteras XR150L', 'BD-XR150L', 'Vesrah', 'balatas', 24500, 'disco', ['honda/xr150l:2015-2024'], 7, 'Balatas para el disco delantero de la XR150L.'],
  ['balatas-delanteras-vortx', 'Balatas delanteras Vort-X 300', 'BD-VX300', 'Genérica', 'balatas', 31500, 'disco', ['italika/vort-x-300:2019-2024'], 3, 'Balatas de disco para la Vort-X 300.'],
  ['amortiguador-trasero-workman', 'Amortiguador trasero Workman 150', 'AMT-WK150', 'Genérica', 'transmision', 210000, null, ['vento/workman-150:2018-2024'], 2, 'Par de amortiguadores traseros de resorte, con bujes.'],
  ['balero-rueda-trasera-boxer', 'Balero de rueda trasera Boxer', '6202-2RS', 'SKF', 'baleros', 8500, 'balero', ['bajaj/boxer-150:2016-2024'], 9, 'Balero sellado de 15 × 35 × 11 mm para la rueda trasera.'],
]

const products: DemoProduct[] = rows.map(([slug, name, partNumber, partBrand, category, priceCents, drawing, fit, stock, description], i) => {
  const d = drawing === null ? null : DRAWING[drawing]
  return {
    id: id(4, i + 1),
    slug,
    name,
    partNumber,
    partBrand,
    category,
    priceCents,
    costCents: Math.round((priceCents * 6) / 10),
    description,
    image: d?.image ?? null,
    imageAlt: d?.alt ?? null,
    universal: fit === 'universal',
    active: true,
    compat: fit === 'universal' ? [] : compat(fit),
    movements: movements(stock),
  }
})

export const catalogoDemo: CatalogoDemo = { categories, brands, products }
