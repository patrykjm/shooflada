import { checkColumns } from './collection.js'
import { saveLocal, notify } from './local.js'

// Keep edits to the column definitions separate from an unsaved device form.
export function manageColumns(columns, isUsed, onSaved) {
  const dialog = document.createElement('dialog')
  dialog.className = 'sf-columns'
  dialog.setAttribute('aria-labelledby', 'columns-title')
  dialog.innerHTML = `
    <h2 id="columns-title">Własne kolumny</h2>
    <p>Dodaj pola tekstowe do wszystkich egzemplarzy. Wartości wpiszesz osobno na karcie każdego urządzenia.</p>
    <form class="sf-form">
      <div class="sf-column-list sf-span"></div>
      <button type="button" class="sf-secondary sf-span">+ Dodaj kolumnę</button>
      <p class="sf-span">Możesz usunąć tylko pustą kolumnę. Po publikacji nazwy i wpisane wartości będą publiczne.</p>
      <p class="sf-span sf-error" role="alert" hidden></p>
      <div class="sf-between sf-span"><button type="button" class="cancel">Anuluj</button>
        <button type="submit" class="sf-primary">Zapisz kolumny</button></div>
    </form>`
  document.getElementById('shooflada').append(dialog)
  const form = dialog.querySelector('form')
  const list = form.querySelector('.sf-column-list')
  const alert = form.querySelector('[role=alert]')
  const add = form.querySelector('.sf-secondary')
  function append(column) {
    const row = document.createElement('div')
    row.innerHTML =
      '<input aria-label="Nazwa kolumny" placeholder="Np. Kraj produkcji" maxlength="60" required><button type="button">Usuń</button>'
    const input = row.querySelector('input')
    input.dataset.key =
      column?.id || 'field_' + crypto.randomUUID().replaceAll('-', '').slice(0, 12)
    input.value = column?.label || ''
    const remove = row.querySelector('button')
    const used = isUsed(input.dataset.key)
    remove.disabled = used
    if (used) remove.title = 'Kolumna zawiera dane'
    remove.onclick = () => {
      row.remove()
      add.disabled = false
    }
    list.append(row)
    add.disabled = list.childElementCount >= 50
    if (!column) input.focus()
  }
  form.querySelector('.cancel').onclick = () => dialog.close()
  add.onclick = () => append()
  form.onsubmit = async (e) => {
    e.preventDefault()
    const value = Array.from(list.querySelectorAll('input'), (input) => ({
      id: input.dataset.key,
      label: input.value.trim(),
    }))
    try {
      checkColumns(value)
      form.inert = true
      await saveLocal('columns', columns, value)
    } catch (e) {
      alert.hidden = false
      alert.textContent = e.message
      return
    } finally {
      form.inert = false
    }
    dialog.close()
    onSaved(value)
    notify('Zapisano kolumny w config.json.')
  }
  dialog.oncancel = (e) => {
    if (form.inert) e.preventDefault()
  }
  dialog.onclose = () => dialog.remove()
  columns.forEach(append)
  if (!columns.length) append()
  dialog.showModal()
}
