import type { GoogleClient, GoogleFailure, GoogleIdentity } from '../../src/server/ports'
import type { GoogleAttempt } from '../../src/shared/schemas/auth'
import { type SendOptions, type authApp, cookieOf } from './auth'

// Google sustituto (spec 005): la persona que "elige" la decide cada prueba.

export function fakeGoogle() {
  const calls: { code: string; attempt: GoogleAttempt }[] = []
  const state: { next: GoogleIdentity | { failure: GoogleFailure }; before: (() => Promise<unknown>) | null } = { next: { failure: 'rejected' }, before: null }
  const client: GoogleClient = {
    startUrl: async (attempt) => `https://google.test/elige?state=${attempt.state}`,
    identify: async (code, attempt) => {
      calls.push({ code, attempt })
      await state.before?.()
      return state.next
    },
  }
  return {
    client,
    /** Intercambios pedidos. */
    calls,
    will: (next: GoogleIdentity | { failure: GoogleFailure }) => {
      state.next = next
    },
    /** Algo que pasa mientras Google contesta. */
    meanwhile: (work: (() => Promise<unknown>) | null) => {
      state.before = work
    },
  }
}
export type FakeGoogle = ReturnType<typeof fakeGoogle>

let seq = 0
export const person = (extra: Partial<GoogleIdentity> = {}): GoogleIdentity => ({ sub: `sub-${++seq}`, email: `google${seq}@gmail.com`, email_verified: true, name: 'Daniel Ortega', ...extra })

type Site = Awaited<ReturnType<typeof authApp>>
export const GOOGLE_COOKIE = '__Host-google'

/** Empieza en este sitio: la cookie del intento y su `state`. */
export async function start(site: Site, { volver, ...opts }: SendOptions & { volver?: string } = {}) {
  const res = await site.get(`/login/google${volver === undefined ? '' : `?volver=${encodeURIComponent(volver)}`}`, opts)
  const cookie = cookieOf(res, GOOGLE_COOKIE)
  const state = new URL(res.headers.get('Location') ?? '', 'https://refaccionaria.test').searchParams.get('state')
  if (cookie === null || state === null) throw new Error(`no empezó: ${res.status}`)
  return { res, cookie, state }
}

/** Todo el recorrido con esa persona: empieza, elige en Google y vuelve. */
export async function enter(site: Site, google: FakeGoogle, who: GoogleIdentity | { failure: GoogleFailure }, opts: SendOptions & { volver?: string } = {}) {
  google.will(who)
  const { cookie, state } = await start(site, opts)
  return site.get(`/login/google/regreso?code=codigo&state=${state}`, { ...opts, cookie: opts.cookie ? `${opts.cookie}; ${cookie}` : cookie })
}

/** Aviso que verá en "Entrar" al seguir la redirección. */
export async function noticeAfter(site: Site, res: Response): Promise<string> {
  const page = await site.get(res.headers.get('Location') ?? '', { cookie: cookieOf(res, '__Host-aviso') })
  return page.text()
}
