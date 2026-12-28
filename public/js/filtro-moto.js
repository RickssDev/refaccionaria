/* global document, Option */
// Filtro por moto (spec 003, CA2): acota modelos y años al elegir, sin recargar. Sin este
// script el formulario funciona igual, en dos pasos.
for (const form of document.querySelectorAll('form[data-motos]')) {
  const data = JSON.parse(form.dataset.motos)
  const marca = form.elements.marca
  const modelo = form.elements.modelo
  const anio = form.elements.anio
  const fill = (select, hint, items) => {
    select.replaceChildren(new Option(hint, ''), ...items.map(([value, text]) => new Option(text, value)))
  }
  const models = () => (data.find(([slug]) => slug === marca.value) || ['', []])[1]
  marca.addEventListener('change', () => {
    fill(modelo, marca.value ? 'Elige' : 'Primero la marca', models().map(([s, n]) => [s, n]))
    fill(anio, 'Primero el modelo', [])
  })
  modelo.addEventListener('change', () => {
    const m = models().find(([s]) => s === modelo.value)
    const years = []
    if (m) for (let y = m[3]; y >= m[2]; y--) years.push([String(y), String(y)])
    fill(anio, m ? 'Elige' : 'Primero el modelo', years)
  })
}
