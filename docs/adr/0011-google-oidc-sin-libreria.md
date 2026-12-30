---
id: 0011
status: accepted
date: 2026-12-29
---

# ADR 0011 · Entrar con Google: código de autorización hecho a mano

## Contexto
La spec 005 deja entrar a los clientes con Google. `docs/security.md` ya fijaba OIDC con `state`, `nonce` y PKCE
sobre la sesión propia del [ADR 0009](0009-autenticacion-propia.md). Falta decidir cómo se habla con Google.

Comprobado el 2026-12-29 en una copia desechable, con el motor local de Workers y Chromium:

| Qué | Resultado |
|---|---|
| Un formulario `POST` que redirige a otro sitio, con `form-action 'self'` | Chromium lo bloquea; un enlace pasa |
| `fetch` a `https://oauth2.googleapis.com/token` | responde (401 `invalid_client` con datos inventados) |
| `AbortSignal.timeout` en ese `fetch` | corta con `TimeoutError` |
| Documento de descubrimiento de Google | `S256`, `client_secret_post` y RS256 |

El intercambio completo con una cuenta real no se ha probado: exige la credencial del usuario.

## Decisión
- **Flujo:** código de autorización con PKCE (S256), `state` y `nonce`, sin paquete nuevo: son dos direcciones fijas
  de Google, una redirección y un `fetch`. Vive en `src/server/auth/google.ts`, detrás de una interfaz que las pruebas
  sustituyen.
- **Inicio con un enlace**, no con un formulario: la política de contenido no se relaja.
- **Estado del intento:** en la cookie `__Host-google` (`HttpOnly`, `Secure`, `SameSite=Lax`, 10 minutos), que se borra
  al volver. Así solo termina en el navegador que empezó y no se escribe nada en la base.
- **Datos de la persona:** solo del `id_token` recibido directamente de Google por HTTPS en el intercambio. Se comprueban
  emisor, destinatario, vencimiento y `nonce`; no la firma, como permiten Google y OpenID Connect Core 3.1.3.7 cuando
  no hay intermediarios. Un `id_token` que llegue por otra vía no se acepta.
- **Identidad:** el campo `sub`, en `users.google_sub`, único. El correo solo sirve para encontrar una cuenta la
  primera vez. Alcances: `openid email profile`; no se guardan los tokens de Google.
- **Unión con una cuenta que ya existe:** sola únicamente si el correo está confirmado aquí y Google responde por él: es
  `@gmail.com` o el `id_token` trae `hd` (Google Workspace). Con otro correo se pide la contraseña, porque Google avisa que
  pudo cambiar de dueño después de confirmarse. Recuperar la contraseña borra `google_sub`.
- **Dirección de regreso:** sale de `SITE_URL`, o de `http://localhost:5173` en local; nunca del visitante. Sin ella, Google
  cuenta como no configurado.
- **Tope:** 10 segundos para el intercambio completo.

## Alternativas consideradas
- **Librería (`openid-client`, `arctic`, `jose`)** — menos código propio, pero otra dependencia que vigilar para un solo
  proveedor y un solo flujo. Si se añade otro proveedor, se reconsidera.
- **Botón de Google Identity Services** — exige cargar JavaScript de Google, relajar la política de contenido y no
  funciona sin JavaScript.
- **Verificar la firma con las llaves de Google** — otra petición y su caché, sin ganancia en este canal.

## Consecuencias
- Positivas: sin costo ni paquetes; funciona sin JavaScript; la política de contenido queda igual.
- Negativas: las comprobaciones del `id_token` son nuestras y llevan una prueba cada una; si Google cambia sus
  direcciones hay que editarlas.
- Quien usa en Google un correo de otro proveedor escribe su contraseña una vez al unir, y otra vez tras recuperarla.
