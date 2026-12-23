/** UUID v7 (RFC 9562): 48 bits de hora y 74 al azar, así las filas nuevas quedan juntas en el índice. */
export function uuidv7(now: Date): string {
  const time = now.getTime().toString(16).padStart(12, '0')
  // Del v4 se conserva todo desde la versión: la variante y sus bits al azar.
  return `${time.slice(0, 8)}-${time.slice(8)}-7${crypto.randomUUID().slice(15)}`
}
