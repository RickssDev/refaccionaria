---
id: 0008
status: accepted
date: 2026-12-23
---

# ADR 0008 · Acceso, cuenta e inicio de los paneles con HTML del servidor

## Contexto
`docs/architecture.md` y `docs/seo.md` preveían la cuenta y los paneles como SPA React (decisión del
usuario, 2026-12-03). La spec 004 trae las primeras pantallas privadas: entrar, crear cuenta, poner
contraseña, "Mi cuenta", inicio de empleado y de admin, y "Personal". Son formularios y listas cortas, y
el diseño aprobado funciona sin JavaScript. La SPA es hoy un esqueleto sin rutas.

## Decisión
(decisión del usuario, 2026-12-23)
Estas pantallas se escriben con el JSX de Hono, como la tienda ([ADR 0005](0005-paginas-publicas-jsx-hono.md)):
formularios `POST` que redirigen al terminar, y un script pequeño solo para mejoras (ver la contraseña,
copiarla, evitar el doble envío). El servidor decide qué ve cada rol y no manda datos de más.

React queda para los paneles con mucha interacción (inventario, ventas) y para el carrito. Cada spec dirá
cuál usa; los permisos son los mismos para los dos (`src/shared/auth/permissions.ts`).

## Alternativas consideradas
- **SPA React para "Mi cuenta", inicios y "Personal"** — base para los paneles futuros, pero exige
  JavaScript, router y estado del cliente para cuatro pantallas sencillas.
- **SPA también para entrar** — más código antes del primer formulario, y peor con conexiones lentas.

## Consecuencias
- Positivas: una sola forma de hacer páginas hoy, sin dependencias nuevas y con menos superficie de ataque.
- Negativas: la estructura del panel (barra y menú) habrá que repetirla en React cuando llegue la primera
  pantalla que la use; los tokens y las clases CSS se comparten.
