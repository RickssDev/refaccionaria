import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

// Pestañas del Chrome que ya abrió la prueba, por su puerto de depuración y con el `WebSocket` de
// Node (ADR 0007): sin Playwright ni Puppeteer.

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

type Reply = { id?: number; method?: string; result?: unknown; error?: { message: string } }
type Evaluated = { result?: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } }

export type AxeViolation = { id: string; impact: string; targets: string[] }
export type TabOptions = { width: number; height?: number; reducedMotion?: boolean }

export type Tab = {
  /** Navega y espera a que termine de cargar. */
  goto: (url: string) => Promise<void>
  /** Evalúa una expresión (o promesa) en la página y devuelve su valor. */
  evaluate: <T>(expression: string) => Promise<T>
  /** Hace algo que navega (enviar un formulario) y espera a que cargue la página siguiente. */
  navigate: (expression: string) => Promise<void>
  /** Orden directa al navegador (teclado, permisos, JavaScript apagado). */
  send: (method: string, params?: object) => Promise<unknown>
  /** Violaciones serias y críticas de WCAG 2.0 a 2.2 A y AA. */
  axe: () => Promise<AxeViolation[]>
  close: () => Promise<void>
}

/** Abre una pestaña del ancho pedido. Por defecto con movimiento reducido: la composición final. */
export async function openTab(port: number, { width, height = width < 600 ? 844 : 900, reducedMotion = true }: TabOptions): Promise<Tab> {
  const target = (await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()) as { id: string; webSocketDebuggerUrl: string }
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise<void>((ok, fail) => {
    ws.addEventListener('open', () => ok(), { once: true })
    ws.addEventListener('error', () => fail(new Error('no se pudo abrir la pestaña')), { once: true })
  })

  let last = 0
  const pending = new Map<number, (r: Reply) => void>()
  let onLoad: (() => void) | undefined
  ws.addEventListener('message', (event) => {
    const reply = JSON.parse(String(event.data)) as Reply
    if (reply.id !== undefined) pending.get(reply.id)?.(reply)
    else if (reply.method === 'Page.loadEventFired') onLoad?.()
  })

  async function send(method: string, params: object = {}): Promise<unknown> {
    const id = ++last
    const reply = await new Promise<Reply>((ok) => {
      pending.set(id, ok)
      ws.send(JSON.stringify({ id, method, params }))
    })
    pending.delete(id)
    if (reply.error) throw new Error(`${method}: ${reply.error.message}`)
    return reply.result
  }

  async function evaluate<T>(expression: string): Promise<T> {
    const r = (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })) as Evaluated
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result?.value as T
  }

  /** Arranca `action` y espera el siguiente evento de carga, con límite. */
  async function loading(action: () => Promise<unknown>): Promise<void> {
    let timer: NodeJS.Timeout | undefined
    const loaded = new Promise<void>((ok, fail) => {
      onLoad = ok
      timer = setTimeout(() => fail(new Error('la página no terminó de cargar en 20 s')), 20_000)
    })
    try {
      await Promise.all([action(), loaded])
    } finally {
      clearTimeout(timer)
      onLoad = undefined
    }
  }

  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reducedMotion ? 'reduce' : 'no-preference' }] })

  return {
    evaluate,
    send,
    goto: (url) => loading(() => send('Page.navigate', { url })),
    navigate: (expression) => loading(() => evaluate(`(() => { ${expression} })()`)),
    async axe() {
      await send('Runtime.evaluate', { expression: AXE })
      return evaluate<AxeViolation[]>(
        `axe.run(document, { runOnly: ${JSON.stringify(AXE_TAGS)}, resultTypes: ['violations'] }).then((r) => r.violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => ({ id: v.id, impact: v.impact, targets: v.nodes.map((n) => n.target.join(' ')) })))`,
      )
    },
    async close() {
      await fetch(`http://127.0.0.1:${port}/json/close/${target.id}`)
      ws.close()
    },
  }
}
