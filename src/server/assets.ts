import type { Handler } from 'hono'
import type { AppEnv } from './env'
import { notFound } from './errors'

/** Paso a los estáticos; lo que no existe responde el 404 (página propia fuera de `/api`). */
export const serveAssets: Handler<AppEnv> = async (c) => {
  const res = await c.env.ASSETS.fetch(c.req.raw)
  if (res.status === 404) return notFound(c)
  // Copia con cabeceras modificables, para que los middlewares añadan las suyas.
  return new Response(res.body, res)
}
