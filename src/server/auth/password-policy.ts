import { COMMON_PASSWORDS } from './common-passwords'

/** ¿Es de las más usadas, o el nombre del negocio? Se compara completa, sin distinguir mayúsculas (CA2). */
export const isCommonPassword = (plain: string): boolean => COMMON_PASSWORDS.has(plain.normalize('NFKC').toLowerCase())
