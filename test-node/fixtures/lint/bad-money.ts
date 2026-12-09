// Fixture: dinero como decimal (P11). No es código del proyecto.
declare const totalCentavos: number
declare const entrada: string

export const texto = (totalCentavos / 100).toFixed(2)
export const a = parseFloat(entrada)
export const b = Number.parseFloat(entrada)
export const c = (totalCentavos / 100).toPrecision(4)
