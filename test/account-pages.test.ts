import { env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { attr, h1s, tags, text } from './helpers/catalog-fixture'
import { addLink } from './helpers/correo'
import { prohibidos } from './helpers/textos-prohibidos'
import { TEMP, type Clock, type TestUser, authApp, createUser, fixedClock, sessionCookie } from './helpers/auth'

// Spec 004, CA1, CA3, CA5 y CA6: qué muestra cada pantalla (candidato c5 y observaciones del acta).

let clock: Clock
let site: Awaited<ReturnType<typeof authApp>>
let admin: TestUser
let luis: TestUser
beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions'),
    env.DB.prepare('DELETE FROM account_links'),
    env.DB.prepare('DELETE FROM auth_attempts'),
    env.DB.prepare('DELETE FROM auth_blocks'),
    env.DB.prepare('DELETE FROM users'),
  ])
  // 23 dic a las 21:00 en el negocio; en UTC ya es 24.
  clock = fixedClock('2026-12-24T03:00:00.000Z')
  site = await authApp({ clock })
  admin = await createUser({ role: 'admin', name: 'Marisol Vega', createdAt: '2026-12-01T00:00:00.000Z' })
  luis = await createUser({ role: 'empleado', name: 'Luis Ortega', createdAt: '2026-12-02T00:00:00.000Z' })
})
const page = async (path: string, cookie: string | null = null) => {
  const res = await site.get(path, { cookie })
  return { res, html: await res.text() }
}
const pageAs = async (user: TestUser, path: string) => page(path, await site.login(user))
/** Primer bloque entre dos marcas; falla si no está. */
function block(html: string, from: string | RegExp, to: string): string {
  const i = html.search(from)
  expect(i, String(from)).toBeGreaterThanOrEqual(0)
  return html.slice(i, html.indexOf(to, i) + to.length)
}
const links = (html: string) => tags(html, 'a').map((a) => attr(a, 'href'))
const input = (html: string, name: string) => tags(html, 'input').find((i) => attr(i, 'name') === name) ?? ''
// El renglón de la lista, no el nombre de la barra ni el de un aviso.
const row = (html: string, name: string) => html.slice(html.indexOf('<ul class="personal')).split(/<li\b/).find((li) => li.includes(`<b>${name}</b>`)) ?? ''
const salir = (html: string) => block(html, /<form[^>]*action="\/salir"/, '</form>')

describe('qué ve cada rol', () => {
  it('cliente: su propio panel, aparte de la tienda, con su nombre, su menú y sus datos', async () => {
    const jorge = await createUser({ name: 'Jorge Medina' })
    const { html } = await pageAs(jorge, '/cuenta')
    expect(h1s(html)).toEqual(['Hola, Jorge'])
    const menu = block(html, '<nav class="panel-nav"', '</nav>')
    expect(links(menu)).toEqual(['/cuenta', '/'])
    expect(text(menu)).toBe('Mi cuenta Ver la tienda')
    expect(text(block(html, '<header', '</header>'))).toContain('Jorge Medina Cliente')
    // Nada del encabezado ni del pie de la tienda.
    expect(html).not.toMatch(/name="q"|<footer/)
    expect(text(html)).toContain(jorge.email)
    expect(salir(html)).toMatch(/method="post"/)
  })

  it('empleado: su nombre, su rol, y el menú sin "Personal"', async () => {
    const { html } = await pageAs(luis, '/empleado')
    expect(h1s(html)).toEqual(['Hola, Luis'])
    const menu = block(html, '<nav class="panel-nav"', '</nav>')
    expect(links(menu)).toEqual(['/empleado', '/productos', '/'])
    expect(text(menu)).toBe('Inicio Productos Ver la tienda')
    expect(text(block(html, '<header', '</header>'))).toContain('Luis Ortega')
    expect(text(block(html, '<header', '</header>'))).toContain('Empleado')
    expect(salir(html)).toMatch(/method="post"/)
  })

  it('admin: quién puede entrar y el menú con "Personal"; en /empleado conserva su menú', async () => {
    const cookie = await site.login(admin)
    const { html } = await page('/admin', cookie)
    expect(h1s(html)).toEqual(['Hola, Marisol'])
    expect(text(html)).toContain('Quién puede entrar')
    expect(links(block(html, '<nav class="panel-nav"', '</nav>'))).toEqual(['/admin', '/productos', '/admin/personal', '/'])
    const empleado = await page('/empleado', cookie)
    expect(empleado.res.status).toBe(200)
    expect(links(block(empleado.html, 'class="panel-nav"', '</nav>'))).toEqual(['/admin', '/productos', '/admin/personal', '/'])
  })

  it.each([
    ['empleado', '/admin/personal', 'solo para admin', '/empleado', 'Ir a mi inicio'],
    ['cliente', '/admin', 'solo para admin', '/cuenta', 'Volver a mi cuenta'],
    ['cliente', '/empleado', 'solo para el personal', '/cuenta', 'Volver a mi cuenta'],
    ['empleado', '/cuenta', 'solo para clientes', '/empleado', 'Ir a mi inicio'],
    ['admin', '/cuenta', 'solo para clientes', '/admin', 'Ir a mi inicio'],
  ] as const)('sin permiso, %s en %s ve por qué y cómo volver', async (role, path, para, home, label) => {
    const { res, html } = await pageAs({ admin, empleado: luis, cliente: await createUser({ name: 'Jorge Medina' }) }[role], path)
    expect(res.status).toBe(403)
    expect(h1s(html)).toEqual([`Esta página es ${para}`])
    expect(text(html)).toContain(`con rol de ${role}`)
    expect(text(html).includes('pídelo al admin'), 'solo si un admin puede darlo').toBe(para !== 'solo para clientes')
    expect(html).toMatch(new RegExp(`href="${home}"[^>]*>${label}<`))
  })
})

describe('aviso de contraseña guardada (CA7)', () => {
  const AVISO = 'Contraseña guardada.'
  it('sale una vez tras el cambio, y nunca por abrir una dirección', async () => {
    const cookie = await site.login(luis)
    expect((await page('/empleado?aviso=contrasena', cookie)).html).not.toContain(AVISO)
    const done = await site.post('/contrasena', { actual: luis.password, nueva: 'otra frase distinta' }, { cookie })
    expect(done.status).toBe(303)
    const flash = done.headers.getSetCookie().find((c) => c.startsWith('__Host-aviso=')) ?? ''
    expect(flash).toMatch(/HttpOnly/i)
    const first = await page(done.headers.get('Location') ?? '', `${cookie}; ${flash.split(';')[0]}`)
    expect(first.html).toContain(AVISO)
    expect(first.res.headers.getSetCookie().join()).toMatch(/__Host-aviso=;[^,]*Max-Age=0/)
    expect((await page('/empleado', cookie)).html).not.toContain(AVISO)
  })
})

describe('formularios (CA1, CA2)', () => {
  it('cada campo tiene etiqueta y el autocompletado que esperan los gestores de contraseñas', async () => {
    const cookie = await site.login(luis)
    const cases = [
      [(await page('/login')).html, { correo: 'username', clave: 'current-password' }],
      [(await page('/registro')).html, { nombre: 'name', correo: 'username', clave: 'new-password' }],
      [(await page('/empleado', cookie)).html, { actual: 'current-password', nueva: 'new-password' }],
    ] as const
    for (const [html, fields] of cases) {
      for (const [name, autocomplete] of Object.entries(fields)) {
        const field = input(html, name)
        expect(attr(field, 'autocomplete'), name).toBe(autocomplete)
        expect(html, name).toContain(`<label for="${attr(field, 'id')}">`)
      }
    }
  })

  it('un error se anuncia, y cada campo dice el suyo', async () => {
    const res = await site.post('/registro', { nombre: 'Jorge', correo: 'jorge@', clave: 'password' })
    const html = await res.text()
    expect(text(block(html, 'role="alert"', '</div>'))).toContain('Revisa 2 datos')
    for (const name of ['correo', 'clave']) {
      expect(attr(input(html, name), 'aria-invalid')).toBe('true')
      expect(attr(input(html, name), 'aria-describedby')?.split(' ')).toContain(`${name}-error`)
      expect(html).toContain(`id="${name}-error"`)
    }
    expect(attr(input(html, 'nombre'), 'aria-invalid')).toBeNull()
  })

  it('"Ver" y "Copiar" no están en el HTML: sin JavaScript no harían nada', async () => {
    const cookie = await site.login(admin)
    const talon = await (await site.post(`/admin/personal/${luis.id}/temporal`, {}, { cookie })).text()
    expect(talon).toMatch(TEMP)
    for (const html of [(await page('/login')).html, (await page('/registro')).html, talon]) {
      expect(html).toContain('/js/acceso.js')
      expect(html).not.toMatch(/>\s*(Ver|Ocultar|Copiar contraseña)\s*</)
    }
  })
})

describe('sesión terminada (CA4)', () => {
  it('lo dice, conserva el regreso y borra la cookie que ya no sirve', async () => {
    const cookie = await site.login(luis)
    clock.advance({ hours: 13 })
    const back = await site.get('/empleado', { cookie })
    const { res, html } = await page(back.headers.get('Location') ?? '', cookie)
    expect(text(block(html, '<div class="aviso"', '</div>'))).toBe('Tu sesión terminó. Entra otra vez y te llevamos a donde estabas.')
    expect(attr(input(html, 'volver'), 'value')).toBe('/empleado')
    expect(res.headers.getSetCookie().join()).toMatch(/__Host-sesion=;.*Max-Age=0/)
  })

  it('quien nunca entró no ve ese aviso', async () => {
    const { html } = await page('/login')
    expect(h1s(html)).toEqual(['Entra a tu cuenta'])
    expect(html).not.toContain('Tu sesión terminó')
  })
})

describe('horas en la zona del negocio', () => {
  it('la sesión del personal termina mañana a las 9:00 a. m., no en UTC', async () => {
    expect(text((await pageAs(luis, '/empleado')).html)).toContain('Mañana a las 9:00 a. m.')
  })

  it('si termina el mismo día, dice "Hoy"', async () => {
    clock.advance({ hours: 12 })
    expect(text((await pageAs(luis, '/empleado')).html)).toContain('Hoy a las 9:00 p. m.')
  })

  it('la vigencia de la temporal es corta y no se parte (observación 2)', async () => {
    // 26 dic a las 23:30 en el negocio; en UTC ya es 27.
    await createUser({ role: 'empleado', name: 'Daniela Ruiz', mustChange: true, tempExpiresAt: '2026-12-27T05:30:00.000Z' })
    const daniela = row((await pageAs(admin, '/admin/personal')).html, 'Daniela Ruiz')
    expect(daniela).toMatch(/<span class="vigencia">Vence el 26 dic, 11:30 p\. m\.<\/span>/)
    expect(text(daniela)).toContain('Pendiente')
    // En el aviso del inicio, el punto de "p. m." también cierra la frase.
    expect((await pageAs(admin, '/admin')).html).toMatch(/vence el 26 dic a las 11:30 p\. m\.</)
  })
})

describe('"Personal" (CA5, CA6)', () => {
  it('sin empleados, lo dice y explica qué hacer', async () => {
    await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(luis.id).run()
    const { html } = await pageAs(admin, '/admin/personal')
    expect(text(html)).toContain('Todavía solo tú puedes entrar a la administración.')
    expect(text(html)).toContain('Pueden entrar 1 de 1')
    expect(links(html)).toContain('/admin/personal/alta')
  })

  it('el total cuenta activos y pendientes vigentes, y deja fuera a clientes', async () => {
    await createUser({ name: 'Jorge Medina' })
    await createUser({ role: 'empleado', name: 'Daniela Ruiz', mustChange: true, tempExpiresAt: '2026-12-26T00:00:00.000Z' })
    await createUser({ role: 'empleado', name: 'Vencida Díaz', mustChange: true, tempExpiresAt: '2026-12-20T00:00:00.000Z' })
    await createUser({ role: 'empleado', name: 'Óscar Peña', active: false })
    const cookie = await site.login(admin)
    for (const path of ['/admin', '/admin/personal']) {
      const { html } = await page(path, cookie)
      expect(text(html), path).toContain('Pueden entrar 3 de 5')
      expect(html, path).not.toContain('Jorge Medina')
    }
    const { html } = await page('/admin/personal', cookie)
    expect(text(row(html, 'Vencida Díaz'))).toMatch(/Venció el 19 dic/)
    expect(text(row(html, 'Óscar Peña'))).toContain('Desactivada')
  })

  it('en su propio renglón no hay nada que administrar', async () => {
    const { html } = await pageAs(admin, '/admin/personal')
    expect(text(row(html, 'Marisol Vega'))).toContain('Eres tú')
    expect(row(html, 'Marisol Vega')).not.toContain('<details')
    // Cerrado dice "Administrar" y abierto "Cerrar": el nombre va dentro, para quien no ve el renglón.
    expect(text(block(row(html, 'Luis Ortega'), '<summary', '</summary>'))).toMatch(/^Administrar Cerrar a Luis Ortega$/)
  })

  it.each([
    ['desactivar', '¿Desactivar la cuenta de Luis Ortega?', 'Su sesión se cierra', 'estado', /name="activa" value="0"/],
    ['rol', '¿Hacer admin a Luis Ortega?', 'administrar al personal', 'rol', /name="rol" value="admin"/],
    ['temporal', '¿Generar otra contraseña para Luis Ortega?', 'deja de servir', 'temporal', /./],
  ])('confirmar "%s": pregunta con su consecuencia, en el renglón de la persona', async (action, question, effect, path, field) => {
    const { html } = await pageAs(admin, `/admin/personal?abrir=${luis.id}&confirmar=${action}`)
    const li = row(html, 'Luis Ortega')
    expect(text(block(li, '<h3', '</h3>'))).toBe(question)
    expect(text(li)).toContain(effect)
    const form = block(li, new RegExp(`<form[^>]*action="/admin/personal/${luis.id}/${path}"`), '</form>')
    expect(form).toMatch(/method="post"/)
    expect(form).toMatch(field)
    expect(links(li)).toContain(`/admin/personal?abrir=${luis.id}`)
  })

  it('una confirmación inventada, o sobre uno mismo, no muestra ninguna pregunta', async () => {
    const cookie = await site.login(admin)
    for (const query of [`abrir=${luis.id}&confirmar=borrar`, `abrir=${admin.id}&confirmar=desactivar`, 'abrir=x&confirmar=rol']) {
      const { res, html } = await page(`/admin/personal?${query}`, cookie)
      expect(res.status, query).toBe(200)
      expect(html, query).not.toContain('<h3')
    }
  })

  it('la contraseña temporal dice para quién es, hasta cuándo sirve y que no se repite', async () => {
    const cookie = await site.login(admin)
    const html = await (await site.post('/admin/personal/alta', { nombre: 'Daniela Ruiz', correo: 'daniela@ejemplo.test', rol: 'empleado' }, { cookie })).text()
    expect(h1s(html)).toEqual(['Cuenta creada'])
    for (const t of ['Se muestra una sola vez', 'Daniela Ruiz', 'daniela@ejemplo.test', 'Vence el 26 dic a las 9:00 p. m. Al entrar', 'Daniela pondrá la suya']) expect(text(html)).toContain(t)
  })
})

// Spec 006 (CA7, CA11 a CA13): las mismas pantallas con el diseño de la tienda.
describe('acceso y cuenta con el diseño de la tienda (006)', () => {
  const RARO = '<b onclick="alert(1)">Ana</b> "de" Prueba'
  const nuevaTemporal = () => createUser({ role: 'empleado', name: 'Daniela Ruiz', mustChange: true, tempExpiresAt: '2026-12-26T00:00:00.000Z' })
  const cajas = (html: string) => html.split(/<section class="caja/).slice(1).map((s) => s.slice(0, s.indexOf('</section>')))
  const conClave = async (u: TestUser) => sessionCookie(await site.post('/login', { correo: u.email, clave: u.password }))

  /** Cada pantalla del acceso y de la cuenta, con su HTML. */
  async function pantallas(): Promise<[string, string][]> {
    return [
      ['entrar', (await page('/login')).html],
      ['entrar con error', await (await site.post('/login', { correo: 'nadie@ejemplo.test', clave: 'no es esta' })).text()],
      ['crear cuenta', (await page('/registro')).html],
      ['crear cuenta con errores', await (await site.post('/registro', { nombre: 'Jorge', correo: 'jorge@', clave: 'password' })).text()],
      ['poner contraseña', (await page('/contrasena', await conClave(await nuevaTemporal()))).html],
      ['formulario enorme', await (await site.post('/registro', { nombre: 'a'.repeat(20_000), correo: 'a@ejemplo.test', clave: 'una frase propia' })).text()],
    ]
  }

  /** Avisos de acceso que no llevan a un formulario (/review R4). */
  async function avisos(): Promise<[string, number, string, Response][]> {
    const fail = () => Promise.reject(new Error('sin base'))
    const stmt = { bind: () => stmt, all: fail, first: fail, run: fail, raw: fail }
    const caida = await authApp({ clock, bindings: { DB: { prepare: () => stmt, batch: fail, exec: fail } as unknown as D1Database } })
    return [
      ['operación de otro sitio', 403, 'No pudimos hacer esto', await site.post('/login', { correo: 'a@ejemplo.test', clave: 'x' }, { origin: 'other' })],
      ['temporal sin cambiar', 403, 'Primero pon tu propia contraseña', await site.post('/admin/personal/alta', {}, { cookie: await conClave(await nuevaTemporal()) })],
      ['base caída', 503, 'No pudimos abrir las cuentas', await caida.get('/cuenta', { cookie: `__Host-sesion=${'A'.repeat(43)}` })],
    ]
  }

  it('los avisos de acceso también usan el encabezado, las hojas y una salida clara (CA7)', async () => {
    for (const [nombre, status, titulo, res] of await avisos()) {
      const html = await res.text()
      expect(res.status, nombre).toBe(status)
      expect(h1s(html), nombre).toEqual([titulo])
      expect(tags(html, 'link').filter((l) => attr(l, 'rel') === 'stylesheet').map((l) => attr(l, 'href')).slice(0, 2), nombre).toEqual(['/styles/tokens.css', '/styles/base.css'])
      expect(input(block(html, '<header', '</header>'), 'q'), nombre).not.toBe('')
      expect(html, nombre).toMatch(/<footer/)
      expect(block(html, '<main', '</main>'), nombre).toMatch(/<a class="btn/)
      expect(prohibidos(text(html)), nombre).toEqual([])
    }
  })

  it('usan el encabezado de la tienda y sus hojas, sin la temporal ni el dibujo anterior, y no anuncian lo que no hay', async () => {
    for (const [nombre, html] of await pantallas()) {
      expect(tags(html, 'link').filter((l) => attr(l, 'rel') === 'stylesheet').map((l) => attr(l, 'href')), nombre).toEqual(['/styles/tokens.css', '/styles/base.css', '/styles/acceso.css'])
      expect(input(block(html, '<header', '</header>'), 'q'), nombre).not.toBe('')
      expect(h1s(html), nombre).toHaveLength(1)
      expect(html, nombre).not.toMatch(/class="[^"]*\b(sheet|toldo|local|nota-aviso|page-head)\b/)
      expect(prohibidos(text(html)), nombre).toEqual([])
    }
  })

  it('cada aviso y cada error lleva ícono y texto: nunca solo color', async () => {
    const mal = await (await site.post('/registro', { nombre: 'Jorge', correo: 'jorge@', clave: 'password' })).text()
    const aviso = block(mal, '<div class="aviso aviso-mal" role="alert"', '</div>')
    expect(aviso).toMatch(/<svg class="icono"/)
    for (const name of ['correo', 'clave']) {
      const error = block(mal, `<p class="error" id="${name}-error"`, '</p>')
      expect(error, name).toMatch(/<svg class="icono"/)
      expect(text(error).length, name).toBeGreaterThan(10)
      // Junto a su campo: dentro del mismo bloque.
      expect(mal.slice(mal.indexOf(`id="${name}"`), mal.indexOf(`id="${name}-error"`)), name).not.toContain('class="field"')
    }
  })

  it('"Entrar" y "Crear cuenta" llevan una a la otra, con el cielo de la portada como adorno', async () => {
    for (const [path, href, texto] of [['/login', '/registro', 'Crear cuenta'], ['/registro', '/login', 'Entrar']] as const) {
      const otra = block((await page(path)).html, '<aside class="otra', '</aside>')
      const a = otra.match(/<a\b[^>]*>[\s\S]*?<\/a>/)?.[0] ?? ''
      expect([attr(a, 'href'), text(a)], path).toEqual([href, texto])
      expect(tags(otra, 'img').map((i) => attr(i, 'src')), path).toEqual(['/img/cielo/salto.webp', '/img/cielo/cerro.webp'])
      for (const i of tags(otra, 'img')) expect(i, path).toMatch(/\salt=""/)
    }
  })

  it('los datos van primero y "Cambiar contraseña" en su propio bloque (004, observación 1)', async () => {
    const jorge = await createUser()
    const [datos = '', clave = '', ...mas] = cajas((await pageAs(jorge, '/cuenta')).html)
    expect(mas).toEqual([])
    expect(datos).toContain(jorge.email)
    expect(datos).not.toContain('Cambiar contraseña')
    expect(links(datos)).toEqual(['/catalogo'])
    expect(text(clave)).toContain('Cambiar contraseña')
    expect(input(clave, 'actual')).not.toBe('')
  })

  it('"Pon tu propia contraseña" dice para quién es y deja salir sin cambiarla (004, observación 3)', async () => {
    const { html } = await page('/contrasena', await conClave(await nuevaTemporal()))
    expect(h1s(html)).toEqual(['Pon tu propia contraseña'])
    const [caja = ''] = cajas(html)
    expect(caja).toContain('Daniela Ruiz')
    expect(input(caja, 'nueva')).not.toBe('')
    expect(html).not.toMatch(/name="actual"/)
    expect(salir(html)).toContain('Salir sin cambiarla')
  })

  it('un nombre con marcado sale como texto en cada pantalla que lo dice', async () => {
    const cliente = await site.login(await createUser({ name: RARO }))
    const temporal = await createUser({ role: 'empleado', name: RARO, mustChange: true, tempExpiresAt: '2026-12-26T00:00:00.000Z' })
    for (const [nombre, html] of [
      ['mi cuenta', (await page('/cuenta', cliente)).html],
      ['sin permiso', (await page('/admin', cliente)).html],
      ['poner contraseña', (await page('/contrasena', await conClave(temporal))).html],
      ['crear cuenta', await (await site.post('/registro', { nombre: RARO, correo: 'jorge@', clave: 'password' })).text()],
    ] as const) {
      expect(html, nombre).not.toContain('<b onclick')
      expect(nombre === 'crear cuenta' ? html : text(html), nombre).toContain(nombre === 'crear cuenta' ? '&lt;b onclick' : RARO)
    }
  })
})

// Spec 006 (CA8, CA11 a CA13): el panel con los colores y componentes de la tienda.
describe('panel con el diseño nuevo (006)', () => {
  const RARO = '<b onclick="alert(1)">Ana</b> "de" Prueba'
  const barra = (html: string) => block(html, '<header', '</header>')
  const menu = (html: string) => block(html, '<nav class="panel-nav"', '</nav>')
  const boton = (html: string, texto: string) => [...html.matchAll(/<(a|button)\b[^>]*>[\s\S]*?<\/\1>/g)].map((m) => m[0]).find((b) => text(b) === texto) ?? ''
  const clase = (html: string, texto: string) => attr(boton(html, texto).match(/^<[^>]*>/)?.[0] ?? '', 'class')?.split(' ') ?? []

  const [LUIS, JORGE] = ['Luis Ortega Empleado', 'Jorge Medina Cliente']
  /** Cada pantalla del panel, con la sección que le toca en el menú y quién está dentro (si no se dice, Marisol). */
  async function pantallas(): Promise<[string, string, string | null, string?][]> {
    const cookie = await site.login(admin)
    const deLuis = await site.login(luis)
    const deJorge = await site.login(await createUser({ name: 'Jorge Medina' }))
    return [
      ['inicio de admin', (await page('/admin', cookie)).html, '/admin'],
      ['inicio de empleado', (await page('/empleado', deLuis)).html, '/empleado', LUIS],
      ['inicio de empleado, visto por admin', (await page('/empleado', cookie)).html, '/admin'],
      ['cuenta de cliente', (await page('/cuenta', deJorge)).html, '/cuenta', JORGE],
      ['sin permiso, cliente', (await page('/admin', deJorge)).html, null, JORGE],
      ['personal', (await page('/admin/personal', cookie)).html, '/admin/personal'],
      ['personal, abierta', (await page(`/admin/personal?abrir=${luis.id}`, cookie)).html, '/admin/personal'],
      ['personal, pregunta', (await page(`/admin/personal?abrir=${luis.id}&confirmar=desactivar`, cookie)).html, '/admin/personal'],
      ['alta', (await page('/admin/personal/alta', cookie)).html, '/admin/personal'],
      ['alta con errores', await (await site.post('/admin/personal/alta', { nombre: 'Daniela', correo: luis.email, rol: 'empleado' }, { cookie })).text(), '/admin/personal'],
      ['sin permiso', (await page('/admin', deLuis)).html, null, LUIS],
      // Al final: cierra la sesión de Luis.
      ['contraseña temporal', await (await site.post(`/admin/personal/${luis.id}/temporal`, {}, { cookie })).text(), '/admin/personal'],
    ]
  }

  it('sin la hoja temporal, con quién está dentro, "Salir", un solo menú y la sección actual', async () => {
    for (const [nombre, html, seccion, quien = 'Marisol Vega Admin'] of await pantallas()) {
      expect(tags(html, 'link').filter((l) => attr(l, 'rel') === 'stylesheet').map((l) => attr(l, 'href')), nombre).toEqual(['/styles/tokens.css', '/styles/base.css', '/styles/acceso.css'])
      expect(text(barra(html)), nombre).toContain(quien)
      expect(salir(barra(html)), nombre).toMatch(/method="post"/)
      expect(html.match(/class="panel-nav"/g), nombre).toHaveLength(1)
      expect(tags(menu(html), 'a').filter((a) => attr(a, 'aria-current') === 'page').map((a) => attr(a, 'href')), nombre).toEqual(seccion === null ? [] : [seccion])
      expect(menu(html).match(/<svg class="icono"/g)?.length, nombre).toBe(tags(menu(html), 'a').length)
      expect(h1s(html), nombre).toHaveLength(1)
      expect(html, nombre).not.toMatch(/class="[^"]*\b(sheet|talon|raya|sello|brand|bar|nota-aviso|page-head|ficha-datos)\b/)
      // Aparte de la tienda: ni buscador, ni tipos de pieza, ni menú, ni pie; solo la salida a ella (CA8).
      expect(html, nombre).not.toMatch(/name="q"|tipos-nav|menu-tienda|<footer|href="\/catalogo\//)
      expect(text(boton(menu(html), 'Ver la tienda')), nombre).toBe('Ver la tienda')
      expect(html, nombre).not.toMatch(/data-origen="muestra"/)
      expect(prohibidos(text(html)), nombre).toEqual([])
      expect(text(html), nombre).not.toMatch(/tal[oó]n/i)
    }
  })

  it('una acción principal por pantalla: administrar, dar de alta, crear o entregar', async () => {
    const cookie = await site.login(admin)
    expect(clase((await page('/admin', cookie)).html, 'Administrar personal')).toContain('btn-primary')
    expect(clase((await page('/admin/personal', cookie)).html, 'Dar de alta')).toContain('btn-primary')
    expect(clase((await page('/admin/personal/alta', cookie)).html, 'Crear cuenta')).toContain('btn-primary')
    const temporal = await (await site.post(`/admin/personal/${luis.id}/temporal`, {}, { cookie })).text()
    expect(clase(temporal, 'Ya la entregué')).toContain('btn-primary')
  })

  it('lo que quita acceso se distingue por su clase, su ícono y su texto', async () => {
    const cookie = await site.login(admin)
    const { html } = await page(`/admin/personal?abrir=${luis.id}`, cookie)
    expect(clase(html, 'Desactivar')).toContain('btn-danger')
    expect(boton(html, 'Desactivar')).toMatch(/<svg class="icono"/)
    for (const t of ['Generar contraseña', 'Hacer admin']) expect(clase(html, t), t).toEqual(['btn'])
    const pregunta = async (accion: string) => (await page(`/admin/personal?abrir=${luis.id}&confirmar=${accion}`, cookie)).html
    expect(clase(await pregunta('desactivar'), 'Desactivar cuenta')).toEqual(['btn', 'btn-danger-full'])
    expect(boton(await pregunta('desactivar'), 'Desactivar cuenta')).toMatch(/<svg class="icono"/)
    expect(clase(await pregunta('rol'), 'Hacer admin')).toEqual(['btn', 'btn-primary'])
    // Bajar a un admin también quita acceso (/review R21).
    const otra = await createUser({ role: 'admin', name: 'Rosa Elena Cruz' })
    const deRosa = async (q: string) => (await page(`/admin/personal?abrir=${otra.id}${q}`, cookie)).html
    expect(clase(await deRosa(''), 'Hacer empleado')).toEqual(['btn', 'btn-danger'])
    expect(boton(await deRosa(''), 'Hacer empleado')).toMatch(/<svg class="icono"/)
    expect(clase(await deRosa('&confirmar=rol'), 'Hacer empleado')).toEqual(['btn', 'btn-danger-full'])
  })

  it('un error en el rol se liga a sus opciones (/review R11)', async () => {
    const cookie = await site.login(admin)
    const radios = (html: string) => tags(html, 'input').filter((i) => attr(i, 'type') === 'radio')
    const mal = await (await site.post('/admin/personal/alta', { nombre: 'Ana', correo: 'ana@ejemplo.test', rol: 'jefe' }, { cookie })).text()
    expect(mal).toContain('id="rol-error"')
    expect(radios(mal).map((r) => [attr(r, 'aria-invalid'), attr(r, 'aria-describedby')])).toEqual([['true', 'rol-error'], ['true', 'rol-error']])
    expect(radios((await page('/admin/personal/alta', cookie)).html).join('')).not.toContain('aria-invalid')
  })

  it('la contraseña temporal avisa con ícono y texto que se ve una sola vez (/review R16)', async () => {
    const html = await (await site.post(`/admin/personal/${luis.id}/temporal`, {}, { cookie: await site.login(admin) })).text()
    expect(html).toMatch(/<span class="estado estado-pendiente"><svg class="icono"[\s\S]*?<\/svg>Se muestra una sola vez<\/span>/)
  })

  it('cada estado se dice con ícono y texto', async () => {
    await createUser({ role: 'empleado', name: 'Daniela Ruiz', mustChange: true, tempExpiresAt: '2026-12-26T00:00:00.000Z' })
    await createUser({ role: 'empleado', name: 'Óscar Peña', active: false })
    const { html } = await pageAs(admin, '/admin/personal')
    for (const [nombre, estado] of [['Luis Ortega', 'Activa'], ['Daniela Ruiz', 'Pendiente'], ['Óscar Peña', 'Desactivada']] as const) {
      expect(row(html, nombre), nombre).toMatch(new RegExp(`<span class="estado estado-[a-z]+"><svg class="icono"[\\s\\S]*?</svg>${estado}</span>`))
    }
  })

  it('quien no ha cambiado su temporal se avisa sin robar el foco', async () => {
    await createUser({ role: 'empleado', name: 'Daniela Ruiz', mustChange: true, tempExpiresAt: '2026-12-26T00:00:00.000Z' })
    const aviso = block((await pageAs(admin, '/admin')).html, '<div class="aviso"', '</div>')
    expect(aviso).toContain('role="status"')
    expect(text(aviso)).toMatch(/^Daniela Ruiz aún no entra\. Su contraseña temporal vence el /)
  })

  it('un nombre con marcado sale como texto en la barra, la lista, la pregunta, el aviso y la contraseña temporal', async () => {
    const rara = await createUser({ role: 'empleado', name: RARO, mustChange: true, tempExpiresAt: '2026-12-26T00:00:00.000Z' })
    const jefe = await createUser({ role: 'admin', name: RARO })
    const cookie = await site.login(jefe)
    const vistas: [string, string, number][] = [
      ['barra y aviso', (await page('/admin', cookie)).html, 4],
      ['lista y pregunta', (await page(`/admin/personal?abrir=${rara.id}&confirmar=desactivar`, cookie)).html, 4],
      ['temporal', await (await site.post(`/admin/personal/${rara.id}/temporal`, {}, { cookie })).text(), 3],
    ]
    for (const [nombre, html, veces] of vistas) {
      expect(html, nombre).not.toContain('<b onclick')
      expect(text(html).split(RARO).length - 1, nombre).toBeGreaterThanOrEqual(veces)
    }
  })
})

// Spec 005, CA4, CA5 y CA6: las páginas de la recuperación (candidato c2).
describe('recuperar la contraseña (005)', () => {
  const step = (html: string) => {
    const pasos = block(html, '<ol class="pasos"', '</ol>')
    const items = pasos.split(/<li\b/).slice(1)
    expect(items).toHaveLength(3)
    return items.flatMap((li, i) => (/^[^>]*aria-current="step"/.test(li) ? [i + 1] : []))
  }
  const recuperar = async () => ({ cookie: `__Host-recuperar=${await addLink('recuperar', luis.id, { expiresAt: '2027-06-01T00:00:00.000Z' })}` })

  it('cada página tiene un título, dice en qué paso va y lleva las hojas de la tienda', async () => {
    const pages: [string, number, string][] = [
      ['Recupera tu contraseña', 1, (await page('/recuperar')).html],
      ['Revisa tu correo', 2, await (await site.post('/recuperar', { correo: luis.email })).text()],
      ['Pon tu contraseña nueva', 3, await (await site.get('/recuperar/nueva', await recuperar())).text()],
      ['Este enlace ya no sirve', 1, (await page('/recuperar/nueva')).html],
    ]
    for (const [titulo, paso, html] of pages) {
      expect(h1s(html)).toEqual([titulo])
      expect(step(html), titulo).toEqual([paso])
      expect(tags(html, 'link').filter((l) => attr(l, 'rel') === 'stylesheet').map((l) => attr(l, 'href')), titulo).toEqual(['/styles/tokens.css', '/styles/base.css', '/styles/acceso.css'])
      expect(html, titulo).toMatch(/<aside class="otra otra-baja/)
      expect(prohibidos(text(html)), titulo).toEqual([])
    }
  })

  it('los campos llevan el autocompletado que esperan los gestores de contraseñas', async () => {
    expect(attr(input((await page('/recuperar')).html, 'correo'), 'autocomplete')).toBe('username')
    const html = await (await site.get('/recuperar/nueva', await recuperar())).text()
    expect(attr(input(html, 'nueva'), 'autocomplete')).toBe('new-password')
    expect(attr(input(html, 'usuario'), 'autocomplete')).toBe('username')
    expect(attr(input(html, 'usuario'), 'value')).toBe(luis.email)
  })

  it('un error se anuncia junto a su campo, y la espera como aviso', async () => {
    const { html } = await page('/recuperar')
    expect(html).not.toContain('role="alert"')
    const mal = await (await site.post('/recuperar/nueva', { nueva: 'password' }, await recuperar())).text()
    expect(attr(input(mal, 'nueva'), 'aria-invalid')).toBe('true')
    expect(attr(input(mal, 'nueva'), 'aria-describedby')).toContain('nueva-error')
    for (let i = 0; i < 10; i++) await site.post('/recuperar', { correo: `p${i}@ejemplo.test` })
    const espera = await site.post('/recuperar', { correo: 'otro@ejemplo.test' })
    expect(espera.status).toBe(429)
    expect(await espera.text()).toMatch(/<div class="aviso" role="alert"/)
  })

  it('"Entrar" lleva a recuperar', async () => {
    const { html } = await page('/login')
    expect(links(block(html, '<main', '</main>'))).toContain('/recuperar')
    expect(text(html)).toContain('¿Olvidaste tu contraseña?')
  })
})

// Spec 005, CA7 y CA9: cómo entra cada cliente y la contraseña de quien entra con Google.
describe('"Mi cuenta": correo y formas de entrar (005)', () => {
  const datos = (html: string) => text(block(html, '<dl class="datos datos-cuenta"', '</dl>'))
  /** La sesión se pone a mano: una cuenta sin contraseña no entra con "Entrar". */
  async function cuenta(input: Parameters<typeof createUser>[0]) {
    const user = await createUser(input)
    const token = String(user.id).replaceAll('-', '').padEnd(43, 'k').slice(0, 43)
    const { hashToken } = await import('../src/server/auth/session')
    await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, last_seen_at, expires_at) VALUES (?, ?, ?, ?, '2027-06-01T00:00:00.000Z')")
      .bind(await hashToken(token), user.id, clock.now().toISOString(), clock.now().toISOString())
      .run()
    const cookie = `__Host-sesion=${token}`
    return { user, cookie, html: (await page('/cuenta', cookie)).html }
  }
  const crear = (cookie: string) => site.post('/cuenta/crear-contrasena', {}, { cookie })

  it('dice si el correo está confirmado y con qué entra', async () => {
    const cases = [
      [{}, 'Sin confirmar', 'Entras con Correo y contraseña'],
      [{ confirmed: true }, 'Confirmado', 'Entras con Correo y contraseña'],
      [{ confirmed: true, googleSub: 'sub-a' }, 'Confirmado', 'Entras con Google, o correo y contraseña'],
      [{ confirmed: true, googleSub: 'sub-b', passwordHash: null }, 'Confirmado', 'Entras con Google'],
    ] as const
    for (const [input, estado, entra] of cases) {
      const { user, html } = await cuenta(input)
      expect(datos(html)).toBe(`Nombre ${user.name} Correo ${user.email} ${estado} ${entra}`)
      expect(html.includes('/cuenta/confirmacion'), estado).toBe(estado === 'Sin confirmar')
      expect(html).toMatch(/<span class="estado estado-(bien|pendiente)"><svg/)
    }
  })

  it('sin contraseña, ofrece crearla en lugar de cambiarla y no pide la actual (CA9)', async () => {
    const { html } = await cuenta({ confirmed: true, googleSub: 'sub-c', passwordHash: null })
    expect(html).not.toContain('Cambiar contraseña')
    expect(input(html, 'actual')).toBe('')
    const caja = text(block(html, '<h2>Crear contraseña</h2>', '</section>'))
    expect(caja).toContain('Entras con Google, así que tu cuenta no tiene contraseña.')
    expect(caja).toContain('quizá te pidamos esa contraseña para volver a unirlo.')
    const { html: normal } = await cuenta({})
    expect(normal).toContain('Cambiar contraseña')
    expect(normal).not.toContain('Crear contraseña')
  })

  it('"Enviar enlace" manda el de poner contraseña y lo dice; al cuarto en una hora avisa la espera', async () => {
    const { user, cookie } = await cuenta({ confirmed: true, googleSub: 'sub-d', passwordHash: null })
    const res = await crear(cookie)
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/cuenta'])
    expect(site.mail.to(user.email).map((m) => m.kind)).toEqual(['recuperar'])
    const notice = res.headers.getSetCookie().find((c) => c.startsWith('__Host-aviso='))?.split(';')[0] ?? ''
    expect(text((await page('/cuenta', `${cookie}; ${notice}`)).html)).toContain('Te enviamos un enlace. Vence en 30 minutos.')
    await crear(cookie)
    await crear(cookie)
    const cuarto = await crear(cookie)
    expect(cuarto.status).toBe(429)
    expect(text(await cuarto.text())).toContain('Demasiados intentos. Espera 60 minutos')
    expect(site.mail.to(user.email)).toHaveLength(3)
  })

  it('si el enlace no sale, lo dice (CA11)', async () => {
    const { cookie } = await cuenta({ confirmed: true, googleSub: 'sub-falla', passwordHash: null })
    site.mail.fail()
    const notice = (await crear(cookie)).headers.getSetCookie().find((c) => c.startsWith('__Host-aviso='))?.split(';')[0] ?? ''
    const { html } = await page('/cuenta', `${cookie}; ${notice}`)
    expect(html).toMatch(/<div class="aviso aviso-mal" role="alert">/)
    expect(text(html)).toContain('No pudimos enviar el correo. Intenta otra vez en unos minutos.')
  })

  it('comparte el límite con "Recuperar" (CA12)', async () => {
    const { user, cookie } = await cuenta({ confirmed: true, googleSub: 'sub-e', passwordHash: null })
    for (let i = 0; i < 3; i++) await site.post('/recuperar', { correo: user.email })
    expect((await crear(cookie)).status).toBe(429)
    expect(site.mail.to(user.email)).toHaveLength(3)
  })

  it('un cliente que ya tiene contraseña no recibe nada', async () => {
    const { cookie } = await cuenta({})
    const res = await crear(cookie)
    expect([res.status, res.headers.get('Location')]).toEqual([303, '/cuenta'])
    expect(res.headers.getSetCookie().some((c) => /^__Host-aviso=[^;]/.test(c))).toBe(false)
    expect(site.mail.sent).toHaveLength(0)
  })
})
