const token = document.querySelector('meta[name=shooflada-admin]')?.content
export const admin = Boolean(
  token && ['127.0.0.1', 'localhost'].includes(location.hostname) && location.protocol === 'http:',
)
let status, timer
export function localBar(label) {
  if (!admin) return
  const main = document.querySelector('#shooflada main')
  const bar = document.createElement('div')
  bar.className = 'local-bar'
  bar.innerHTML =
    '<span class="local-marker">Panel lokalny</span><span class="local-status" role="status"></span>'
  main.prepend(bar)
  status = bar.querySelector('.local-status')
  status.textContent = 'Zmiany zapisujesz na tym komputerze.'
  if (label) {
    const add = document.createElement('button')
    add.type = 'button'
    add.className = 'sf-primary'
    add.dataset.act = 'add-model'
    add.textContent = label
    bar.append(add)
  }
}
export function localStatus(text) {
  if (status) status.textContent = text
}
export function notify(message) {
  let el = document.querySelector('#shooflada .local-toast')
  if (!el) {
    el = document.createElement('div')
    el.setAttribute('role', 'status')
    el.className = 'local-toast'
    document.getElementById('shooflada').append(el)
  }
  el.textContent = message
  el.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => {
    el.hidden = true
  }, 3800)
}
export async function saveLocal(action, before, value) {
  if (!admin) throw Error('Zapis jest dostępny w panelu lokalnym.')
  localStatus('Zapisuję na dysku…')
  try {
    const result = await fetch('./_local/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Shooflada': token },
      body: JSON.stringify({ action, before, value }),
    })
    const body = await result.json()
    if (!result.ok) throw Error(body.error || 'Błąd zapisu.')
    localStatus('Zapisano na dysku. Publikacja po git push.')
    return body
  } catch (error) {
    localStatus('Zapis nie powiódł się.')
    if (error instanceof TypeError || error instanceof SyntaxError)
      throw Error('Sprawdź, czy działa lokalny panel. Odśwież stronę po ponownym uruchomieniu.')
    throw error
  }
}
