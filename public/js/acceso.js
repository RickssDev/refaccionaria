/* global document, window, navigator, location, setTimeout */
// Mejoras de las páginas de cuentas (spec 004): ver y copiar la contraseña, evitar el doble envío y llevar
// el foco a lo que hay que atender. Sin este script todo funciona igual, sin esos botones.

/** Botón "Ver" pegado a cada contraseña (CA2). */
for (const input of document.querySelectorAll('.clave > input[type="password"]')) {
  const label = document.querySelector(`label[for="${input.id}"]`).textContent.trim().toLowerCase()
  const button = document.createElement('button')
  button.type = 'button'
  const show = (visible) => {
    input.type = visible ? 'text' : 'password'
    button.textContent = visible ? 'Ocultar' : 'Ver'
    // El nombre dice lo mismo que el texto: se puede pedir por voz lo que se ve (WCAG 2.5.3).
    button.setAttribute('aria-label', `${button.textContent} ${label}`)
  }
  button.addEventListener('click', () => show(input.type === 'password'))
  // Al enviar vuelve a ser contraseña: el navegador no la guarda como texto escrito.
  input.form.addEventListener('submit', () => show(false))
  show(false)
  input.after(button)
}

/** "Copiar contraseña", bajo la contraseña temporal (004 CA5). */
for (const clave of document.querySelectorAll('[data-copiar]')) {
  if (!navigator.clipboard) continue
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'btn'
  button.textContent = 'Copiar contraseña'
  const status = document.createElement('span')
  status.className = 'copiado'
  status.setAttribute('role', 'status')
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(clave.textContent.trim())
      status.textContent = 'Copiada.'
    } catch {
      status.textContent = 'No se pudo copiar. Selecciónala y cópiala.'
    }
  })
  const row = document.createElement('p')
  row.className = 'copiar'
  row.append(button, status)
  clave.after(row)
}

/** Un solo envío: el botón dice qué está pasando y los siguientes se ignoran. */
for (const form of document.querySelectorAll('form[method="post"]')) {
  let sent = false
  form.addEventListener('submit', (event) => {
    if (sent) {
      event.preventDefault()
      return
    }
    sent = true
    // El que se usó; con Enter en un formulario de varios botones, el principal.
    const used = event.submitter
    const button = used?.dataset.enviando ? used : form.querySelector('.btn-primary[type="submit"]') || form.querySelector('button[type="submit"]')
    // Después de que el navegador arme el envío: un botón deshabilitado antes lo cancelaría.
    setTimeout(() => {
      button.setAttribute('aria-disabled', 'true')
      if (button.dataset.enviando) button.textContent = button.dataset.enviando
    })
  })
}

/**
 * El foco va a la pregunta, al primer campo con error, al aviso de error, al campo que lo pide, a lo que cambió en las
 * motos, al aviso de lo que se guardó o, al cancelar, a "Administrar".
 */
const aviso = document.querySelector('.aviso[role="alert"]') || document.querySelector('.aviso-bien, .titulo-pagina + .aviso')
if (aviso) aviso.tabIndex = -1
const destino =
  document.querySelector('#confirmar') ||
  document.querySelector('[aria-invalid="true"]') ||
  document.querySelector('.aviso[role="alert"]') ||
  document.querySelector('main [autofocus], #motos-cambio') ||
  aviso ||
  document.querySelector('.admin[open] > summary')
if (destino) destino.focus()

/** Las anclas de la pregunta, del precio y de las motos son para quien no tiene JavaScript: con las dos, el navegador movía el foco otra vez, más tarde. */
for (const a of document.querySelectorAll('.opciones a[href$="#confirmar"], .pieza-accion')) a.hash = ''
for (const button of document.querySelectorAll('button[formaction$="#motos"]')) button.formAction = button.formAction.replace(/#.*/, '')

/** Al volver atrás, el navegador puede mostrar la página guardada: se pide otra vez (CA4). */
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload()
})
