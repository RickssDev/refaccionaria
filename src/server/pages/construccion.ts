import type { Handler } from 'hono'
import type { AppEnv } from '../env'
import { canonicalUrl, isIndexable } from '../middleware/robots'

const escapeAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Raíz: aviso "Sitio en construcción", sin scripts ni estilos en línea (P20, P21, P22). */
export const construccionPage: Handler<AppEnv> = (c) => {
  const robotsTag = isIndexable(c.env, '/')
    ? `<link rel="canonical" href="${escapeAttr(canonicalUrl(c.env, '/'))}">`
    : '<meta name="robots" content="noindex">'
  return c.html(`<!doctype html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Refaccionaria · Sitio en construcción</title>
<meta name="description" content="Refaccionaria de motos y cuatrimotos. Sitio en construcción.">
${robotsTag}
<link rel="stylesheet" href="/styles/tokens.css">
<link rel="stylesheet" href="/styles/construccion.css">
</head>
<body>
<main>
<h1>Sitio en construcción</h1>
<p>Pronto podrás buscar refacciones para tu moto o cuatrimoto aquí.</p>
</main>
</body>
</html>
`)
}
