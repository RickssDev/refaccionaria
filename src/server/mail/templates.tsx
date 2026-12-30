/** @jsxImportSource hono/jsx */
import type { Child } from 'hono/jsx'
import { NEGOCIO, direccionTexto } from '../../shared/config/negocio'
import { fechaLarga } from '../pages/panel/fecha'
import type { Mail } from '../ports'

// Los tres correos (spec 005, CA10; candidato c2). Los programas de correo no leen hojas de estilo ni variables, así
// que los valores van en línea; `mail-tokens.test.ts` exige que cada uno sea el de un token.

const LETRA = "'Atkinson Hyperlegible Next',Verdana,Arial,sans-serif"
const TEXTO = '#141211'
const SUAVE = '#5A5450'
const FONDO = '#F5F3F1'
const BLANCO = '#FFFFFF'
const FRANJAS = ['#F5DA83', '#F6AE4D', '#E96A47', '#D43F3B']

/**
 * Saludo con el primer nombre, solo si es una palabra normal. Cualquiera puede registrar un correo ajeno: su "nombre" no
 * debe llevarle a esa persona una dirección ni otro mensaje (TM15).
 */
function saluda(name: string): string {
  const first = name.trim().split(/\s+/)[0] ?? ''
  return /^[\p{L}\p{M}'’-]{1,30}\.?$/u.test(first) ? `Hola, ${first.replace(/\.$/, '')}.` : 'Hola.'
}

function Parrafo({ children, suave }: { children?: Child; suave?: boolean }) {
  return <p style={`margin:0 0 16px;font:400 ${suave ? '15px/1.5' : '17px/1.5'} ${LETRA};color:${suave ? SUAVE : TEXTO}`}>{children}</p>
}

function Boton({ url, children }: { url: string; children?: Child }) {
  return (
    <p style="margin:0 0 16px">
      <a href={url} style={`display:inline-block;padding:14px 24px;border-radius:6px;background:#C9302C;color:${BLANCO};font:700 18px/1.2 ${LETRA};text-decoration:none`}>
        {children}
      </a>
    </p>
  )
}

function Copia({ url }: { url: string }) {
  return (
    <Parrafo suave>
      ¿El botón no abre? Copia esta dirección en tu navegador:
      <br />
      <span style={`word-break:break-all;color:${TEXTO}`}>{url}</span>
    </Parrafo>
  )
}

function Correo({ titulo, children }: { titulo: string; children?: Child }) {
  return (
    <html lang="es-MX">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{titulo}</title>
      </head>
      <body style={`margin:0;padding:0;background:${FONDO}`}>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style={`background:${FONDO}`}>
          <tr>
            <td align="center" style="padding:16px">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style={`max-width:560px;background:${BLANCO}`}>
                <tr>
                  <td style={`background:${TEXTO};padding:16px 24px;font:700 20px/1.2 ${LETRA};color:${BLANCO}`}>{NEGOCIO.nombre}</td>
                </tr>
                {FRANJAS.map((color) => (
                  <tr>
                    <td height="3" style={`height:3px;line-height:3px;font-size:0;background:${color}`} />
                  </tr>
                ))}
                <tr>
                  <td style="padding:24px 24px 8px">
                    <h1 style={`margin:0 0 16px;font:700 26px/1.2 ${LETRA};color:${TEXTO}`}>{titulo}</h1>
                    {children}
                  </td>
                </tr>
                <tr>
                  <td style={`padding:16px 24px 24px;border-top:1px solid #E2DEDA;font:400 15px/1.4 ${LETRA};color:${SUAVE}`}>
                    {NEGOCIO.nombre} · {NEGOCIO.lema}
                    <br />
                    {direccionTexto()}
                    <br />
                    Teléfono {NEGOCIO.telefono.texto}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  )
}

const html = (page: unknown) => `<!doctype html>${String(page)}`
const firma = `${NEGOCIO.nombre} · ${NEGOCIO.lema}\n${direccionTexto()}\nTeléfono ${NEGOCIO.telefono.texto}`
const texto = (...parrafos: string[]) => [...parrafos, firma].join('\n\n')

type ConEnlace = { to: string; name: string; url: string }

export function correoRecuperar({ to, name, url }: ConEnlace): Mail {
  const titulo = 'Pon tu contraseña nueva'
  const saludo = `${saluda(name)} Recibimos una solicitud para cambiar la contraseña de tu cuenta.`
  const ajena = '¿No lo pediste? No hagas nada: tu contraseña sigue igual.'
  return {
    kind: 'recuperar',
    to,
    subject: titulo,
    html: html(
      <Correo titulo={titulo}>
        <Parrafo>{saludo}</Parrafo>
        <Boton url={url}>Poner contraseña nueva</Boton>
        <Parrafo>
          <b>Vence en 30 minutos</b> y sirve una sola vez.
        </Parrafo>
        <Parrafo>{ajena}</Parrafo>
        <Copia url={url} />
      </Correo>,
    ),
    text: texto(saludo, `Abre este enlace para ponerla:\n${url}`, 'Vence en 30 minutos y sirve una sola vez.', ajena),
  }
}

export function correoConfirmar({ to, name, url }: ConEnlace): Mail {
  const titulo = 'Confirma tu correo'
  const saludo = `${saluda(name)} Confirma que este correo es tuyo para poder recuperar tu cuenta si olvidas la contraseña.`
  const ajena = '¿No creaste esta cuenta? No la confirmes. Puedes borrar este mensaje.'
  return {
    kind: 'confirmar',
    to,
    subject: titulo,
    html: html(
      <Correo titulo={titulo}>
        <Parrafo>{saludo}</Parrafo>
        <Boton url={url}>Confirmar mi correo</Boton>
        <Parrafo>
          <b>Vence en 24 horas.</b>
        </Parrafo>
        <Parrafo>{ajena}</Parrafo>
        <Copia url={url} />
      </Correo>,
    ),
    text: texto(saludo, `Abre este enlace para confirmarlo:\n${url}`, 'Vence en 24 horas.', ajena),
  }
}

/** Qué cambió: la contraseña propia, una temporal que dio un admin, o Google unido a la cuenta. */
export type Cambio = 'clave' | 'temporal' | 'google'
type Aviso = { to: string; name: string; cambio: Cambio; at: Date; googleDesconectado?: boolean }

const AVISO: Record<Cambio, { titulo: string; paso: (cuando: string) => string; siFuiste: string }> = {
  clave: { titulo: 'Cambió tu contraseña', paso: (cuando) => `La contraseña de tu cuenta cambió el ${cuando}.`, siFuiste: 'Si fuiste tú, no tienes que hacer nada.' },
  temporal: {
    titulo: 'Cambió tu contraseña',
    paso: (cuando) => `La contraseña de tu cuenta cambió el ${cuando}. La cambió un admin, que te dará una temporal para entrar.`,
    siFuiste: 'Si la pediste, entra con ella y pon la tuya.',
  },
  google: {
    titulo: 'Tu cuenta ya entra con Google',
    paso: (cuando) => `El ${cuando} unimos tu cuenta con la de Google de este correo. Tu contraseña sigue sirviendo.`,
    siFuiste: 'Si fuiste tú, no tienes que hacer nada.',
  },
}

/** Aviso al dueño. Sin enlaces: un correo falso que lo imite no puede apoyarse en ellos. */
export function correoAviso({ to, name, cambio, at, googleDesconectado = false }: Aviso): Mail {
  const { titulo, paso, siFuiste } = AVISO[cambio]
  const saludo = `${saluda(name)} ${paso(fechaLarga(at))}`
  const google = 'También desconectamos Google de tu cuenta. Para volver a usarlo, elige "Continuar con Google" al entrar.'
  const pregunta = '¿No fuiste tú?'
  const ayuda = `Abre la tienda. Si tienes tu cuenta abierta, sal primero. En "Entrar", elige "¿Olvidaste tu contraseña?" para poner otra. Si necesitas ayuda, llámanos al ${NEGOCIO.telefono.texto}.`
  return {
    kind: 'aviso',
    to,
    subject: titulo,
    html: html(
      <Correo titulo={titulo}>
        <Parrafo>{saludo}</Parrafo>
        {googleDesconectado && <Parrafo>{google}</Parrafo>}
        <Parrafo>{siFuiste}</Parrafo>
        <Parrafo>
          <b>{pregunta}</b> {ayuda}
        </Parrafo>
      </Correo>,
    ),
    text: texto(saludo, ...(googleDesconectado ? [google] : []), siFuiste, `${pregunta} ${ayuda}`),
  }
}
