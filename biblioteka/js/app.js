import { deviceType, hiddenType, typeIcon, typeOptions } from '../../js/types.js'
import { connect } from '../../js/library.js'
import { admin } from '../../js/local.js'
import { installEditor } from './editor.js'
import { paint } from '../../js/renderer.js'
import { json, binary, download } from '../../js/storage.js'

async function main() {
  installEditor()
  const catalog = await json('catalog.json')
  connect({ modelsBaseUrl: './' }, true)
  const featured = [
    'casio_fx-82ms',
    'sharp_el-1609',
    'hp_12c',
    'casio_hs-8er',
    'sharp_el-8',
    'privileg_solar-30',
    'texas-instruments_ti-30',
    'casio_mini',
  ]
  const rank = (id) => (featured.includes(id) ? featured.indexOf(id) : featured.length)
  const data = catalog.models
    .filter((model) => !hiddenType(model.type))
    .sort((a, b) => rank(a.id) - rank(b.id))
    .map((model, index) => {
      if (!/^[a-z0-9-]+_[a-z0-9-]+$/.test(model.id)) throw Error('Sprawdź ID modelu')
      return {
        ...model,
        art: model.id,
        make: model.brand,
        kind: deviceType(model.type) || 'Inny sprzęt',
        layout: model.wide ? 'Poziomy' : 'Pionowy',
        tint: index % 8,
      }
    })
  const originalIds = new Set(catalog.models.map((m) => m.id))
  const store = 'shooflada-models:' + location.pathname
  document.getElementById('initial').hidden = true
  const app = document.getElementById('shooflada'),
    one = (s) => app.querySelector(s),
    many = (s) => Array.from(app.querySelectorAll(s))
  const icons = {
    databank:
      '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4M10 8h6M10 12h4M10 16h6"/>',
    pocketPC: '<rect x="3" y="2" width="14" height="20" rx="2"/><path d="M6 5h8v10H6zM9 18.5h2M21 5v10l-1 2"/>',
    translator:
      '<path d="M2 5h12M8 2v3M5 8c1 4 4 6 7 8M12 5c-1 6-5 10-10 12M12 22l5-12 5 12M14 18h6"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 .3l3-3a5 5 0 0 0-7-7L11 5m3 6a5 5 0 0 0-7-.3l-3 3a5 5 0 0 0 7 7l2-2"/>',
    layout:
      '<rect x="3" y="3" width="8" height="18" rx="1"/><rect x="14" y="11" width="7" height="10" rx="1"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',

    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    stack:
      '<path d="M12 2 1.8 7.4 12 13l10.2-5.6z"/><path d="m2 12 10 5.4 10-5.4M2 16.7l10 5.4 10-5.4" fill="none"/>',
    heart:
      '<path d="M20.6 5.5a5.6 5.6 0 0 0-7.9 0l-.7.8-.8-.8a5.55 5.55 0 0 0-7.9 7.8L12 21.5l8.6-8.2a5.5 5.5 0 0 0 0-7.8Z"/>',
    plus: '<path stroke-width="2.8" d="M12 4v16M4 12h16"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.4 5.4"/>',
    calendar:
      '<rect x="3" y="5" width="18" height="16" rx="2.3"/><path d="M7.5 3v4m9-4v4M3 10.5h18M8 15h.2M12 15h.2"/>',
    tag: '<path d="m3 4 9-1 9.2 9a1.5 1.5 0 0 1 0 2.2l-7 7a1.6 1.6 0 0 1-2.2 0L3 12z"/><circle cx="8" cy="8" r="1.2"/>',
    box: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3.3 7l8.7 5 8.7-5M12 12v10m-4.5-17.5 9 5"/>',
    down: '<path stroke-width="2.4" d="m6 9 6 6 6-6"/>',
    sort: '<path d="M6 4v16l-3.5-4M11 5h10M11 11h7M11 17h4"/>',
    grid: '<g fill="currentColor" stroke="none"><rect x="2" y="2" width="8.5" height="8.5" rx="1"/><rect x="13.5" y="2" width="8.5" height="8.5" rx="1"/><rect x="2" y="13.5" width="8.5" height="8.5" rx="1"/><rect x="13.5" y="13.5" width="8.5" height="8.5" rx="1"/></g>',
    list: '<path stroke-width="2.4" d="M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13"/>',
    x: '<path d="m6 6 12 12M6 18 18 6"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2.5"/><path d="M8 6.7h8M8 12h.2m3.7 0h.2m3.7 0h.2M8 16.5h.2m3.7 0h.2m3.7 0h.2"/>',
    pad: '<path d="M8 5h8c3 0 4 2.6 4.7 5.6l1.2 6.2c.4 2.6-2.6 3.8-4.1 2.1L15 16H9l-2.8 2.9c-1.6 1.7-4.5.5-4.1-2.1l1.2-6.2C4 7.6 5 5 8 5Z"/><path d="M6 10.5h4M8 8.5v4m7-1h.1m2.4-2.2h.1"/>',
    phone: '<rect x="6" y="2" width="12" height="20" rx="2.3"/><path d="M11 18.5h2M10 5h4"/>',
    back: '<path d="M21 12H3m8 8-8-8 8-8"/>',
    reset: '<path d="M3 4v6h6M3.4 10a9 9 0 1 1 1.2 7"/>',
    turn: '<path d="M8 6C4 7 2 9 2 12s4 6 10 6 10-2.7 10-6c0-2.5-2.7-4.5-6-5.5M6 3l3.2 3-2.6 3.6"/>',
    upload: '<path d="M12 15V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
    spark: '<path d="m11 5 2.7 6.3L20 14l-6.3 2.7L11 23l-2.7-6.3L2 14l6.3-2.7zM19 1v6m-3-3h6"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
  }
  const ico = (k, n = 18) =>
    '<svg aria-hidden="true" focusable="false" width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    icons[k] +
    '</svg>'
  many('[data-pic]').forEach((t) => {
    const k = t.dataset.pic
    t.innerHTML = ico(k, k === 'down' ? 15 : k === 'search' || k === 'plus' ? 20 : 18)
  })
  const pastels = [
    ['#dcd5ff', '#544a75'],
    ['#bdecd7', '#285b51'],
    ['#ffdbb8', '#76503d'],
    ['#c4e3fc', '#345774'],
    ['#ffccd8', '#71455a'],
    ['#ffe69f', '#725831'],
    ['#bbebe9', '#2c5e65'],
    ['#ded9fc', '#50496e'],
  ]
  const surface = (d) => {
    const c = pastels[d.tint]
    return '--tint:light-dark(' + c[0] + ',' + c[1] + ')'
  }
  const safe = (v) => String(v ?? '').replace(/[<>&"']/g, (t) => '&#' + t.charCodeAt(0) + ';')
  const title = (d) => safe(d.make + ' ' + d.model)
  const startState = {
    q: '',
    layout: '',
    make: '',
    kind: '',
    order: 'featured',
    favorites: false,
    hearts: [],
    list: false,
    page: 0,
    opened: 0,
    yaw: 0,
  }
  let state = { ...startState },
    view = 'gallery',
    results = [],
    amount = 8
  const query = one('#sf-q'),
    grid = one('#sf-items'),
    pager = one('#sf-page'),
    stat = one('#sf-stat'),
    heading = one('.sf-heading h1')
  const changes = { make: 'Marka', kind: 'Typ', layout: 'Układ' }
  const byId = (id) => data.find((d) => d.id === id)

  function restorePreferences() {
    try {
      const prefs = JSON.parse(localStorage.getItem(store) || '{}')
      if (Array.isArray(prefs.hearts))
        state.hearts = prefs.hearts.filter((id) => originalIds.has(id))
      state.list = Boolean(prefs.list)
    } catch {}
  }
  function save() {
    try {
      localStorage.setItem(
        store,
        JSON.stringify({
          hearts: state.hearts.filter((id) => originalIds.has(id)),
          list: state.list,
        }),
      )
    } catch {}
  }
  const lower = (s) =>
    s
      .toLocaleLowerCase('pl')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ł/g, 'l')
      .replace(/[ -]/g, '')
  function options() {
    for (const [k, name] of Object.entries(changes)) {
      const sel = one('#sf-' + k)
      if (k === 'kind') {
        typeOptions(sel, name)
        continue
      }
      const choices = [...new Set(data.map((d) => d[k]))].sort((a, b) => a.localeCompare(b, 'pl'))
      sel.replaceChildren(new Option(name, ''))
      choices.forEach((val) => sel.add(new Option(val, val)))
    }
  }
  function show(screen) {
    if (screen !== view) {
      window.scrollTo(0, 0)
    }
    view = screen
    document.title = 'SHOOFLADA · ' + (state.favorites ? 'Ulubione' : 'Biblioteka modeli')
    many('[data-screen]').forEach((el) => {
      el.hidden = el.dataset.screen !== screen
    })
    for (const k of ['all', 'fav'])
      one('[data-act="' + k + '"]').setAttribute(
        'aria-current',
        state.favorites === (k === 'fav') ? 'page' : 'false',
      )
  }
  function like(d) {
    const on = state.hearts.includes(d.id)
    return (
      '<button class="sf-like" data-act="like" data-id="' +
      d.id +
      '" aria-label="' +
      (on ? 'Usuń z ulubionych' : 'Dodaj do ulubionych') +
      ' – ' +
      title(d) +
      '" aria-pressed="' +
      on +
      '">' +
      ico('heart', 19) +
      '</button>'
    )
  }
  function sprite(d) {
    return (
      '<canvas ' +
      (d.wide ? 'class="sf-wide" ' : '') +
      'data-draw="' +
      d.id +
      '" role="img" aria-label="Pikselowy model ' +
      title(d) +
      '"></canvas>'
    )
  }
  function renderArt(el) {
    el.querySelectorAll('canvas[data-draw]').forEach((c) => {
      const target = byId(c.dataset.draw)
      if (target.art) paint(c, target)
    })
  }
  const glyph = (d) => typeIcon(d.kind)
  const chip = (d) => '<span class="sf-ref">' + d.id + '</span>'
  const bytesLabel = (d) => Math.ceil(d.bytes / 1024) + ' KB'
  function tile(d) {
    const who = d.make,
      what = d.model === 'Game Boy Advance' ? 'GBA' : d.model
    const name =
      safe(who) +
      ' <span class="sf-model' +
      (what.length < 13 ? ' sf-keep' : '') +
      '">' +
      safe(what) +
      '</span>'
    return (
      '<article class="sf-entry" style="' +
      surface(d) +
      '"><button class="sf-open" data-act="open" data-id="' +
      d.id +
      '" aria-label="Zobacz ' +
      title(d) +
      ' – ' +
      d.id +
      '"><span class="sf-swatch">' +
      sprite(d) +
      '</span><span class="sf-caption"><span class="sf-caption-head"><span class="sf-name' +
      (who.length + what.length > 19 ? ' sf-long' : '') +
      '">' +
      name +
      '</span>' +
      chip(d) +
      '</span><span class="sf-meta"><span>' +
      ico(glyph(d), 15) +
      safe(d.kind) +
      '</span><b class="bytes">' +
      bytesLabel(d) +
      '</b></span></span></button>' +
      like(d) +
      '</article>'
    )
  }
  function pagination(numPages) {
    const step = (p, txt, label, disabled = false, current = false) =>
      '<button data-act="page" data-page="' +
      p +
      '" aria-label="' +
      label +
      '" ' +
      (current ? 'aria-current="page"' : '') +
      (disabled ? ' disabled' : '') +
      '>' +
      txt +
      '</button>'
    let pages = ''
    for (let i = 0; i < numPages; i++)
      if (i === 0 || i === numPages - 1 || numPages <= 6 || Math.abs(i - state.page) <= 1)
        pages += step(i, i + 1, 'Strona ' + (i + 1), false, state.page === i)
      else if (i === 1 || i === numPages - 2) pages += '<span>…</span>'
    pager.innerHTML =
      '<span>' +
      (state.page * amount + 1) +
      '–' +
      Math.min((state.page + 1) * amount, results.length) +
      ' z ' +
      results.length +
      '</span><div class="sf-pager">' +
      step(state.page - 1, ico('left', 16), 'Poprzednia strona', !state.page) +
      pages +
      step(state.page + 1, ico('right', 16), 'Następna strona', state.page === numPages - 1) +
      '</div>'
    pager.hidden = numPages <= 1
  }
  function gallery() {
    show('gallery')
    if (query.value !== state.q) query.value = state.q
    for (const k of Object.keys(changes)) {
      const inp = one('#sf-' + k)
      inp.value = state[k]
      if (!inp.selectedOptions.length) {
        state[k] = ''
        inp.value = ''
      }
      const label = inp.parentElement
      const val = inp.selectedOptions[0].text
      label.querySelector('.sf-val').textContent = val
      label.classList.toggle('sf-set', !!state[k])
      inp.setAttribute('aria-label', changes[k] + (state[k] ? ' – ' + val : ''))
    }
    const sort = one('#sf-order')
    sort.value = state.order
    one('#sf-order-txt').textContent = sort.selectedOptions[0]?.text || 'Polecane'
    one('[data-act="grid"]').setAttribute('aria-pressed', String(!state.list))
    one('[data-act="list"]').setAttribute('aria-pressed', String(state.list))
    heading.textContent = state.favorites ? 'Ulubione' : 'Biblioteka modeli'
    const set = data.filter((d) => !state.favorites || state.hearts.includes(d.id))
    const needle = lower(state.q)
    results = set.filter(
      (d) =>
        (!state.layout || d.layout === state.layout) &&
        (!state.make || d.make === state.make) &&
        (!state.kind || d.kind === state.kind) &&
        (lower(d.id).includes(needle) ||
          lower(d.make + d.model + (d.art === 'nintendo_game-boy-advance' ? ' gba' : '')).includes(
            needle,
          )),
    )
    if (state.order === 'alpha')
      results.sort((a, b) => title(a).localeCompare(title(b), 'pl', { numeric: true }))
    if (state.order === 'small' || state.order === 'large')
      results.sort((a, b) => (a.bytes - b.bytes) * (state.order === 'small' ? 1 : -1))
    const filtering = !!(state.layout || state.kind || state.make || state.q)
    stat.hidden = !filtering
    stat.firstElementChild.textContent = 'Wyniki wyszukiwania (' + results.length + ')'
    one('#sf-count').textContent = set.length
    amount = Number(getComputedStyle(one('main')).getPropertyValue('--amount')) || 8
    const pages = Math.ceil(results.length / amount)
    state.page = Math.max(0, Math.min(pages - 1, state.page))
    grid.classList.toggle('sf-rows', state.list)
    grid.innerHTML = results
      .slice(state.page * amount, (state.page + 1) * amount)
      .map(tile)
      .join('')
    if (!results.length)
      grid.innerHTML =
        '<div class="sf-empty">' +
        ico(filtering ? 'search' : 'heart', 34) +
        '<h2>' +
        (filtering ? 'Brak pasujących modeli' : 'Nie masz jeszcze ulubionych') +
        '</h2><button class="sf-secondary" data-act="' +
        (filtering ? 'clear' : 'all') +
        '">' +
        (filtering ? 'Pokaż wszystkie' : 'Pokaż modele') +
        '</button></div>'
    if (!data.length)
      grid.innerHTML =
        '<div class="sf-empty">' +
        ico('box', 34) +
        '<h2>Biblioteka czeka na pierwszy model</h2></div>'
    renderArt(grid)
    pagination(pages)
  }
  const details = one('[data-screen="item"]')
  const back = () =>
    '<button class="sf-back" data-act="back">' +
    ico('back') +
    (state.favorites ? 'Wróć do ulubionych' : 'Wróć do biblioteki') +
    '</button>'
  function viewer(d) {
    return `<div><div class="sf-hero sf-swatch" style="${surface(d)}">
    <canvas role="img" aria-label="Obracany model ${title(d)}"></canvas>
    <div class="sf-turn">
      <button aria-label="Obróć w lewo" data-act="rotate" data-deg="-30">${ico('left')}</button>
      <button aria-label="Przywróć ustawienie początkowe" data-act="reset">${ico('turn', 20)}360°</button>
      <button aria-label="Obróć w prawo" data-act="rotate" data-deg="30">${ico('right')}</button>
    </div><span class="sf-id sf-step">${ico('box', 16)} 3D</span>${like(d)}
   </div><div class="sf-note">${ico('turn', 17)}Przeciągnij, aby obrócić model</div></div>`
  }
  let turning = null
  function attachViewer(el, d) {
    turning = null
    const canvas = el.querySelector('canvas')
    if (!canvas) return
    let last = null,
      pending = 0
    function render() {
      if (pending) return
      pending = requestAnimationFrame(() => {
        pending = 0
        paint(canvas, d, state.yaw, true)
      })
    }
    paint(canvas, d, state.yaw, true)
    turning = (degrees) => {
      state.yaw = degrees === null ? 0 : (state.yaw + degrees) % 360
      render()
    }
    canvas.onpointerdown = (e) => {
      if (e.button !== 0 || last !== null) return
      canvas.setPointerCapture(e.pointerId)
      last = e.clientX
    }
    canvas.onpointermove = (e) => {
      if (last === null || !canvas.hasPointerCapture(e.pointerId)) return
      turning(((e.clientX - last) * 330) / Math.max(180, canvas.clientWidth))
      last = e.clientX
    }
    canvas.onlostpointercapture = () => {
      last = null
      save()
    }
  }

  function openEntry(id) {
    const d = byId(id)
    if (!d) return
    show('item')
    state.opened = id
    state.yaw = 0
    const pos = results.findIndex((v) => v.id === d.id)
    if (pos >= 0) state.page = Math.floor(pos / amount)
    const row = (name, value) => '<div><dt>' + name + '</dt><dd>' + safe(value) + '</dd></div>'
    const stepper =
      results.length > 1 && pos >= 0
        ? '<div class="sf-steps"><span>' +
          (pos + 1) +
          ' / ' +
          results.length +
          '</span><div class="sf-pager"><button data-act="prev" aria-label="Poprzedni model" ' +
          (pos === 0 ? 'disabled' : '') +
          '>' +
          ico('left', 16) +
          '</button><button data-act="next" aria-label="Następny model" ' +
          (pos === results.length - 1 ? 'disabled' : '') +
          '>' +
          ico('right', 16) +
          '</button></div></div>'
        : ''
    details.innerHTML = `
     <div class="sf-between">${back()}${stepper}</div>
     <div class="sf-detail">${viewer(d)}
       <article class="sf-copy">
        <div class="sf-kicker">${safe(d.kind)}</div>
        <h1>${title(d)}</h1>
        ${d.description ? '<p>' + safe(d.description) + '</p>' : ''}
        <dl>${row('Marka', d.brand)}${row('Model', d.model)}${row('Format', 'glTF 2.0 · GLB · ' + bytesLabel(d))}
         <div><dt>ID modelu</dt><dd class="model-key"><code>${d.id}</code>
           <button data-act="copy-id" aria-label="Kopiuj ID modelu" title="Kopiuj ID modelu">${ico('copy', 16)}</button></dd></div>
        </dl>
        <div class="model-actions">
          <button class="sf-primary" data-act="glb">${ico('download', 17)}Pobierz GLB</button>
          <button class="sf-secondary" data-act="recipe">${ico('download', 17)}Pobierz JSON</button>
        </div>
        ${admin ? '<div class="admin-actions"><button class="sf-secondary" data-edit-model="' + d.id + '">Edytuj model</button></div>' : ''}
        <p role="status" id="download-notice"  hidden></p>
       </article>
     </div>`
    attachViewer(details, d)
    document.title = d.brand + ' ' + d.model + ' · SHOOFLADA'
  }
  async function copyValue(button, value, element) {
    const old = button.innerHTML
    button.disabled = true
    try {
      await navigator.clipboard.writeText(value)
      button.innerHTML = ico('check') + 'Skopiowano'
    } catch {
      if (element.tagName === 'INPUT') element.select()
      else {
        const range = document.createRange()
        range.selectNodeContents(element)
        getSelection().removeAllRanges()
        getSelection().addRange(range)
      }
      button.textContent = 'Skopiuj zaznaczenie'
    }
    setTimeout(() => {
      button.innerHTML = old
      button.disabled = false
    }, 1650)
  }
  function navigate() {
    const id = location.hash.slice(1)
    if (id && byId(id)) {
      if (!results.some((d) => d.id === id)) {
        clearFilters()
        state.favorites = false
        gallery()
      }
      openEntry(id)
    } else {
      state.opened = 0
      gallery()
    }
  }
  function closeDetails() {
    if (location.hash) {
      try {
        history.replaceState(null, '', location.href.split('#')[0])
      } catch {
        location.hash = ''
      }
    }
    state.opened = 0
    gallery()
  }
  restorePreferences()
  options()
  gallery()
  if (location.hash) navigate()
  window.addEventListener('hashchange', navigate)
  function clearFilters() {
    Object.assign(state, { q: '', layout: '', make: '', kind: '', page: 0 })
  }
  query.addEventListener('input', () => {
    state.q = query.value
    state.page = 0
    gallery()
    save()
  })
  for (const name of ['layout', 'make', 'kind', 'order'])
    one('#sf-' + name).onchange = (e) => {
      state[name] = e.target.value
      state.page = 0
      gallery()
      save()
    }
  app.addEventListener('click', (event) => {
    const b = event.target.closest('button[data-act]')
    if (!b || b.disabled) return
    const act = b.dataset.act,
      id = b.dataset.id
    if (act === 'copy-id') {
      copyValue(b, state.opened, one('.model-key code'))
      return
    }
    if (act === 'glb' || act === 'recipe') {
      const id = state.opened
      const notice = one('#download-notice')
      const task =
        act === 'glb'
          ? binary(id).then((bytes) => download(id + '.glb', bytes, 'model/gltf-binary'))
          : json('models/' + id + '/model.json').then((spec) =>
              download(id + '.json', JSON.stringify(spec, null, 2) + '\n', 'application/json'),
            )
      task.catch(() => {
        notice.textContent = 'Nie udało się pobrać pliku. Spróbuj ponownie.'
        notice.hidden = false
      })
      return
    }
    if (['home', 'all', 'fav'].includes(act)) {
      clearFilters()
      state.favorites = act === 'fav'
      closeDetails()
    } else if (act === 'grid' || act === 'list') {
      state.list = act === 'list'
      gallery()
    } else if (act === 'clear') {
      clearFilters()
      gallery()
    } else if (act === 'page') {
      state.page = Number(b.dataset.page)
      gallery()
    } else if (act === 'like') {
      const was = state.hearts.includes(id)
      state.hearts = was ? state.hearts.filter((i) => i !== id) : [...state.hearts, id]
      if (view === 'gallery' && state.favorites) gallery()
      else {
        b.setAttribute('aria-pressed', String(!was))
        b.setAttribute(
          'aria-label',
          (was ? 'Dodaj do ulubionych' : 'Usuń z ulubionych') +
            ' – ' +
            byId(id).make +
            ' ' +
            byId(id).model,
        )
        if (view === 'item' && state.favorites && was) {
          const next = details.querySelector('.sf-steps')
          if (next) next.hidden = true
        } else if (view === 'item' && state.favorites) {
          const next = details.querySelector('.sf-steps')
          if (next) next.hidden = false
        }
      }
    } else if (act === 'open') {
      location.hash = id
    } else if (act === 'back') {
      closeDetails()
    } else if (act === 'prev' || act === 'next') {
      const target =
        results[results.findIndex((v) => v.id === state.opened) + (act === 'prev' ? -1 : 1)]
      if (target) location.replace('#' + target.id)
    } else if (act === 'rotate' || act === 'reset') {
      if (turning) turning(act === 'rotate' ? Number(b.dataset.deg) : null)
    }
    save()
  })
  app.addEventListener('keydown', (e) => {
    if (one('#model-editor')?.open || e.target.matches('input,textarea,select')) return
    if (e.key === 'Escape' && view !== 'gallery') {
      closeDetails()
      save()
    } else if (
      view === 'item' &&
      turning &&
      ['ArrowRight', 'ArrowLeft'].includes(e.key) &&
      !e.altKey &&
      !e.ctrlKey
    ) {
      e.preventDefault()
      turning(e.key === 'ArrowRight' ? 15 : -15)
      save()
    }
  })
  new ResizeObserver(() => {
    if (query.clientWidth > 0)
      query.placeholder =
        query.clientWidth < 238 ? 'Szukaj modelu…' : 'Szukaj marki, modelu lub ID…'
  }).observe(query)
  new ResizeObserver(() => {
    const n = Number(getComputedStyle(one('main')).getPropertyValue('--amount')) || 8
    if (n === amount) return
    state.page = Math.floor(
      (view === 'item'
        ? Math.max(
            0,
            results.findIndex((d) => d.id === state.opened),
          )
        : amount * state.page) / n,
    )
    amount = n
    if (view === 'gallery') gallery()
  }).observe(app)
}
main().catch((e) => {
  console.error(e)
  const initial = document.getElementById('initial')
  initial.hidden = false
  initial.textContent = 'Nie udało się otworzyć biblioteki. ' + e.message
})
