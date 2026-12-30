---
id: 0013
status: accepted
date: 2026-12-29
---

# ADR 0013 · Letra y logotipo de Google en su botón

## Contexto
Las reglas de marca de Google fijan la letra, los colores y el logotipo de "Continuar con Google"
(developers.google.com/identity/branding-guidelines, 2026-12-28). El sistema de diseño no tiene ninguno.

## Decisión
- **Letra:** Google Sans 500, solo en ese botón. Se copia un archivo a `public/fonts/`, como en el
  [ADR 0010](0010-direccion-atardecer-y-saira.md); no se instala el paquete.

| Dato | Valor (verificado el 2026-12-29) |
|---|---|
| Origen | `@fontsource/google-sans` 5.3.5, publicado el 2026-12-12; sin scripts de instalación |
| Descartadas | 6.0.0 y 6.0.1, del 25 y 27 de diciembre: menos de 7 días (P3) |
| Licencia | OFL-1.1; se añade a `public/fonts/OFL.txt` |
| `google-sans-latin-500-normal.woff2` | 23,264 bytes · SHA-256 `d3b4783117b6edbed5844c88de043af44045bb6c9975e1c53d0da82f27fe9640` |

- **Logotipo:** `google-g.png`, el oficial, recortado sin cambios de los botones que Google entrega para este uso.
- **Colores:** `--google-borde` y `--google-texto`, solo en ese botón.

## Alternativas consideradas
- **La letra del sitio** — evita 23 KB, pero incumple las reglas de marca.
- **Cargar la letra desde Google Fonts** — manda a otro sitio la visita de cada persona.

## Consecuencias
- Positivas: el botón cumple las reglas y se reconoce.
- Negativas: 23 KB más en "Entrar" y "Crear cuenta", solo cuando el botón aparece.
