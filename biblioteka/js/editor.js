import { typeOptions } from '../../js/types.js'
import { admin, saveLocal, notify, localBar } from '../../js/local.js'
import { json } from '../../js/storage.js'
import { idPart } from '../../js/ids.js'

function template() {
  const front = [{ type: 'display', x: 8, y: 10, w: 60, h: 22, label: '1234' }]
  const labels = '789/456-123+0.=C'
  for (let i = 0; i < 16; i++) {
    front.push({
      type: 'button',
      x: 7 + 16 * (i % 4),
      y: 43 + 18 * Math.floor(i / 4),
      w: 13,
      h: 14,
      color: i === 15 ? '#ff8148' : i % 4 === 3 ? '#9288ab' : '#f3edda',
      label: labels[i],
    })
  }
  return {
    brand: '',
    model: '',
    type: 'Kalkulator',
    description: '',
    body: { width: 76, height: 120, depth: 15, radius: 7, color: '#373654' },
    front,
    back: [{ type: 'rect', x: 10, y: 74, w: 56, h: 36, r: 3, color: '#282739' }],
  }
}

function layers(parts) {
  return '[\n' + parts.map((p) => '  ' + JSON.stringify(p)).join(',\n') + '\n]'
}
export function installEditor() {
  if (!admin) return
  localBar('+ Dodaj model')
  const modal = document.createElement('dialog')
  modal.id = 'model-editor'
  modal.setAttribute('aria-labelledby', 'model-title')
  modal.innerHTML = `
 <form>
  <div class="sf-between"><h2 id="model-title"></h2><button type="button" class="close-editor" aria-label="Zamknij">✕</button></div>
  <p id="model-hint"></p>
  <div class="import-row"><button type="button" class="sf-secondary" id="import-button">Wczytaj model.json</button><input id="import-file" hidden type="file" accept=".json,application/json"><span id="import-name"></span></div>
  <div class="editor-fields">
   <label>Marka<input name="brand" maxlength="80" placeholder="np. Casio" required></label>
   <label>Model<input name="model" maxlength="80" placeholder="np. FX-120" required></label>
   <output class="span" id="editor-key"></output>
   <label>Typ<select name="type" required></select></label>
   <label>Kolor obudowy<input name="color" type="color" required></label>
   <label class="span">Opis modelu<textarea name="description" rows="2" maxlength="1200"></textarea></label>
  </div>
  <details><summary>Geometria i elementy 3D</summary>
   <p>Możesz zmienić wymiary, wyświetlacz, przyciski i inne szczegóły. Współrzędne liczymy od lewego górnego rogu każdej strony.</p>
   <label>Obudowa bez koloru<textarea spellcheck="false" name="body" rows="3"></textarea></label>
   <label>Przód<textarea spellcheck="false" name="front" rows="7"></textarea></label>
   <label>Tył<textarea spellcheck="false" name="back" rows="4"></textarea></label>
  </details>
  <p class="save-error" role="alert" hidden></p>
  <div class="editor-footer"><button type="button" class="close-editor">Anuluj</button><button type="submit" class="sf-primary">Zapisz i generuj GLB</button></div>
 </form>`
  document.getElementById('shooflada').append(modal)
  const form = modal.querySelector('form')
  const field = (name) => form.elements.namedItem(name)
  const get = (id) => modal.querySelector('#' + id)
  const error = modal.querySelector('[role=alert]')
  const file = get('import-file')
  let original = null,
    busy = false
  function report(message) {
    error.textContent = message
    error.hidden = !message
    if (message) error.scrollIntoView({ block: 'nearest' })
  }
  function key() {
    return idPart(field('brand').value) + '_' + idPart(field('model').value)
  }
  function updateKey() {
    get('editor-key').textContent =
      key() === '_' ? 'ID powstanie z marki i modelu.' : 'ID · ' + key()
  }
  function populate(spec) {
    if (
      !spec?.body ||
      !Array.isArray(spec.front) ||
      !Array.isArray(spec.back) ||
      spec.version !== 1
    )
      throw Error('Wybierz recepturę SHOOFLADY w wersji 1.')
    if (original && spec.id !== original.id)
      throw Error('To jest inny model. Użyj przycisku „Dodaj model”.')
    if (!/^#[\da-f]{6}$/i.test(spec.body.color))
      throw Error('Kolor obudowy powinien mieć format #RRGGBB.')
    const { color, ...body } = spec.body
    field('body').value = JSON.stringify(body)
    field('color').value = color
    field('front').value = layers(spec.front)
    field('back').value = layers(spec.back)
    field('brand').value = spec.brand || ''
    field('model').value = spec.model || ''
    field('description').value = spec.description || ''
    typeOptions(field('type'), 'Wybierz typ', spec.type)
    updateKey()
  }
  async function show(id) {
    if (busy || modal.open) return
    try {
      original = id ? await json('models/' + id + '/model.json') : null
      get('model-title').textContent = original ? 'Edytuj model' : 'Dodaj model'
      get('model-hint').textContent = original
        ? 'Zachowaj ID używane w kolekcjach. Zmiany wprowadzisz lokalnie.'
        : 'Wczytaj recepturę JSON lub dostosuj prosty szablon kalkulatora. Po zapisie zobaczysz obrotowy model.'
      get('import-name').textContent = original ? id : 'Szablon kalkulatora'
      file.value = ''
      form.querySelector('details').open = false
      report('')
      populate(original || { version: 1, ...template() })
      modal.showModal()
      modal.scrollTop = 0
      field(original ? 'type' : 'brand').focus()
    } catch (e) {
      notify(e.message)
    }
  }
  get('import-button').onclick = () => file.click()
  file.onchange = async () => {
    if (!file.files[0]) return
    try {
      const recipe = JSON.parse(await file.files[0].text())
      populate(recipe)
      get('import-name').textContent = file.files[0].name
      report('')
    } catch (e) {
      report('Błąd importu. ' + e.message)
    }
  }
  form.addEventListener('input', updateKey)
  for (const el of modal.querySelectorAll('.close-editor'))
    el.onclick = () => {
      if (!busy) modal.close()
    }
  modal.oncancel = (e) => {
    if (busy) e.preventDefault()
  }
  function parse(name) {
    try {
      return JSON.parse(field(name).value)
    } catch {
      form.querySelector('details').open = true
      field(name).focus()
      throw Error('Błąd w polu ' + name + '. Sprawdź składnię JSON.')
    }
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (busy) return
    try {
      const brand = field('brand').value.trim(),
        model = field('model').value.trim()
      if (!idPart(brand) || !idPart(model)) throw Error('Wpisz poprawną markę i nazwę modelu.')
      const id = key()
      if (original && original.id !== id)
        throw Error(
          'Zmiana ID zerwałaby odnośniki. Wybierz „Dodaj model”, aby zapisać osobną wersję.',
        )
      const value = {
        $schema: '../../schemas/model.schema.json',
        version: 1,
        id,
        brand,
        model,
        type: field('type').value.trim(),
        description: field('description').value.trim(),
        body: { ...parse('body'), color: field('color').value },
        front: parse('front'),
        back: parse('back'),
      }
      busy = true
      form.inert = true
      report('')
      const result = await saveLocal(original ? 'update' : 'create', original, value)
      try {
        sessionStorage.setItem('saved-model', result.id)
      } catch {}
      history.replaceState(null, '', '#' + result.id)
      location.reload()
    } catch (e) {
      report(e.message)
    } finally {
      busy = false
      form.inert = false
    }
  }
  document.querySelector('[data-act=add-model]').onclick = () => show()
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button[data-edit-model]')
    if (button) show(button.dataset.editModel)
  })
  try {
    const id = sessionStorage.getItem('saved-model')
    if (id) {
      sessionStorage.removeItem('saved-model')
      notify('Zapisano JSON i GLB · ' + id)
    }
  } catch {}
}
