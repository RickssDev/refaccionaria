---
id: 0010
status: proposed
date: 2026-12-24
---

# ADR 0010 · Dirección visual "Atardecer", letra Saira y recursos de terceros

## Contexto
El usuario pidió rediseñar la tienda y el panel con los colores del logo del negocio y la estructura de una
refaccionaria en línea conocida (spec 006). El sistema vigente ("Remisión": papel crema, azul de sello y
renglones) prohibía justo eso: negro con rojo, tarjetas y fotos. El diseño aprobado (`c3`, 85/100) necesita
además una letra para títulos y precios que el sitio no tiene, fotos de muestra y los logotipos de las marcas
de moto.

## Decisión
### Dirección
(decisión del usuario, 2026-12-24)
"Atardecer" sustituye a "Remisión" en todo el sitio, sin convivir: fondo blanco, barra negra, rojo para la
acción principal y las cuatro franjas del logo como firma. `docs/design/system.md` pasa a la versión 2.0.0.
El nombre y el logo del negocio no se usan.

### Letra
Saira 800 para títulos, precios y la marca; Atkinson Hyperlegible sigue en todo el texto y en los números de
parte, porque distingue 0/O y 1/l/I. Se copian dos archivos a `public/fonts/`, como en el
[ADR 0006](0006-dependencias-catalogo.md): woff2 para el sitio y woff para las imágenes al compartir. No se
instala el paquete.

| Dato | Valor (verificado el 2026-12-24) |
|---|---|
| Origen | `@fontsource/saira` 5.3.1, publicado el 2026-12-06; sin dependencias ni scripts de instalación |
| Licencia | OFL-1.1, The Saira Project Authors (github.com/Omnibus-Type/Saira); se añade a `public/fonts/OFL.txt` |
| `saira-latin-800-normal.woff2` | 13,648 bytes · SHA-256 `ca7a9220a7b6e47bc36d6dfbee1eb11a6375c5aa4fc57c62b27f63ee05be1163` |
| `saira-latin-800-normal.woff` | 17,436 bytes · SHA-256 `d6cfbacfe514f9853a39cbcba9044c00ea38fd40e85809abd0425ac3b8fab5bf` |
| Caracteres | todos los del español, comillas «», raya, signo de pesos y cifras |

### Recursos de terceros
(decisión del usuario, 2026-12-24)
- **Fotos de muestra:** de Pexels y Unsplash, servidas desde el propio sitio, rotuladas y con autor, origen y
  licencia registrados. Se cambian por fotos propias antes de publicar.
- **Logotipos de marcas de moto:** solo en "Marcas de moto" de la portada, para decir a qué motos les quedan las
  piezas, con el aviso de que son de sus dueños. Son SVG reducidos a trazos y se muestran como `<img>`. El de
  Italika es CC BY-SA 4.0: su archivo lleva dentro el crédito y la licencia. Una marca sin archivo muestra su
  nombre escrito.

Todo queda anotado en [LICENCIAS.md](../specs/006-rediseno-visual/design/img/LICENCIAS.md).

## Alternativas consideradas
- **Cambiar solo los colores de "Remisión":** el usuario pidió la estructura de una tienda, con fotos y tarjetas.
- **Atkinson también en títulos:** sin peso extra, pero no se acerca a la letra del logo ni da carácter a los
  precios.
- **Letra desde Google Fonts:** depende de otro sitio y manda ahí la visita de cada persona.
- **Marcas con su nombre escrito:** evita usar marcas ajenas; el usuario prefirió los logotipos al ver las
  pantallas.

## Consecuencias
- Positivas: la tienda usa los colores del negocio y se entiende a la primera; una sola letra nueva de 14 KB;
  sigue sin costo ni servicios externos.
- Negativas: hay que sustituir 8 fotos y 2 siluetas antes de publicar, y conviene confirmar entonces el uso de
  los logotipos; si un dueño pide retirar el suyo, se borra su archivo y queda el nombre.
