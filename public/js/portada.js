/* global window, document, matchMedia, IntersectionObserver, addEventListener, requestAnimationFrame, getComputedStyle */
// Movimiento de la portada (spec 002, fichas M-1 a M-6) y foco del campo con error (CA3). Va en la
// cabecera para marcar `js` antes de pintar: sin la marca, la página se ve completa y quieta.
;(() => {
  const root = document.documentElement
  const moves = !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window
  if (moves) root.classList.add('js')

  /** Entradas (anaquel, M-2 y M-3): una sola vez, al asomar el elemento o si al cargar ya está a la vista o arriba (#buscar). */
  function reveals() {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting && e.boundingClientRect.top >= window.innerHeight) continue
          e.target.classList.add('is-in')
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    for (const el of document.querySelectorAll('[data-reveal]')) {
      const order = [...el.parentElement.children].indexOf(el)
      el.style.setProperty('--i', Math.min(order, 3))
      io.observe(el)
    }
    document.querySelectorAll('.lista-sheet .renglon').forEach((row, i) => row.style.setProperty('--n', Math.min(i, 3)))
  }

  /** Escenas (M-5 y M-6): el avance sale de la posición en la página; no se captura la rueda. */
  function scenes() {
    const visible = new Set()
    const update = (scene) => {
      const stage = scene.querySelector('.scene-stage')
      const box = scene.getBoundingClientRect()
      const top = parseFloat(getComputedStyle(stage).top) || 0
      const p = Math.min(1, Math.max(0, (top - box.top) / Math.max(1, box.height - stage.offsetHeight)))
      scene.style.setProperty('--p', p.toFixed(4))
      // Un renglón tras otro; el primero ya está escrito al llegar.
      scene.querySelectorAll('.claras > div').forEach((row, k) => {
        const x = Math.min(1, Math.max(0, p * 2.6 - k + 1))
        row.style.setProperty('--x', x.toFixed(4))
        row.classList.toggle('en-tinta', x === 1)
      })
    }
    let pending = false
    const schedule = () => {
      if (pending) return
      pending = true
      requestAnimationFrame(() => {
        pending = false
        visible.forEach(update)
      })
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target)
        else visible.delete(e.target)
        update(e.target)
      }
    })
    for (const scene of document.querySelectorAll('[data-scene]')) {
      io.observe(scene)
    }
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
  }

  /** Búsqueda vacía: el foco va al campo y su mensaje queda a la vista. */
  function focusError() {
    const field = document.querySelector('[aria-invalid="true"]')
    if (field === null) return
    field.focus({ preventScroll: true })
    field.closest('.field').scrollIntoView({ block: 'center' })
  }

  if (moves) {
    addEventListener('DOMContentLoaded', () => {
      reveals()
      scenes()
    })
  }
  // Tras `load`: el salto del navegador a #buscar ya ocurrió y no se lleva el foco.
  addEventListener('load', focusError)
})()
