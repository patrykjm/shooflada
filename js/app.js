import { checkColumns, museumGroups, randomEntry } from './collection.js'
import { manageColumns } from './columns.js'
import { deviceType, hiddenType, typeIcon, typeOptions } from './types.js'
import { conditionOf, matchesPower, statusLabels } from './condition.js'
import { admin, localBar, notify, saveLocal } from './local.js'
import { keyFor, connect, libraryPage, validKey } from './library.js'
import { makeId, idPart } from './ids.js'
import { paint } from './renderer.js'
import { json, binary, download } from './storage.js'

async function main() {
  const [catalog, config, sample] = await Promise.all([
    json('catalog.json'),
    json('config.json'),
    admin ? json('docs/example.json') : null,
  ])
  connect(config)
  let columns = config.customColumns ?? []
  checkColumns(columns)
  const asDisplay = (d) => ({
    source: d,
    id: d.id,
    make: d.brand,
    model: d.model,
    year: d.year ?? d.modelYear ?? null,
    modelYear: d.modelYear ?? null,
    kind: deviceType(d.type),
    ...conditionOf(d),
    serialNumber: d.serialNumber || '',
    customFields: d.customFields || {},
    description: d.description,
    art: keyFor(d) || 'missing',
    requested: d.model3d || null,
    tint: d.tint ?? 0,
    notes: (d.notes || []).map((n) => ({ ...n })),
  })
  // One typo in a hand-edited JSON file should leave the rest of the gallery usable.
  const entries = await Promise.allSettled(
    catalog.items.map(async (id) => {
      if (!/^[0-9]{3,}_[a-z0-9-]+_[a-z0-9-]+$/.test(id))
        throw Error('Niepoprawne ID w catalog.json')
      const item = await json('collection/' + id + '.json')
      if (item.id !== id) throw Error('Niezgodne ID ' + id)
      if (
        ![item.brand, item.model, item.description, item.type].every(
          (s) => typeof s === 'string' && s.trim(),
        )
      )
        throw Error('Niepełny wpis')
      if (item.modelYear != null && !Number.isInteger(item.modelYear)) throw Error('Błędny rok modelu')
      if (item.year != null && !Number.isInteger(item.year)) throw Error('Błędny rok')
      if (item.tint != null && (!Number.isInteger(item.tint) || item.tint < 0 || item.tint > 7))
        throw Error('Nieznany kolor')
      if (
        !Array.isArray(item.notes) ||
        item.notes.some(
          (note) =>
            typeof note.text !== 'string' ||
            typeof note.date !== 'string' ||
            !Number.isFinite(Date.parse(note.date)),
        )
      )
        throw Error('Sprawdź notatki')
      return asDisplay(item)
    }),
  )
  const data = [],
    problems = []
  entries.forEach((result, i) => {
    if (result.status === 'fulfilled') {
      if (!hiddenType(result.value.kind)) data.push(result.value)
    } else problems.push('collection/' + catalog.items[i] + '.json')
  })
  let nextNumber = 1 + Math.max(0, ...catalog.items.map((id) => parseInt(id, 10)))
  const demo = sample && asDisplay(sample)
  const store = 'shooflada:' + location.pathname
  const initial = document.getElementById('initial')
  initial.hidden = problems.length === 0
  if (problems.length)
    initial.textContent =
      'Pominięto błędne lub niedostępne pliki. Sprawdź ' + problems.join(', ') + '.'
  const app = document.getElementById('shooflada'),
    one = (s) => app.querySelector(s),
    many = (s) => Array.from(app.querySelectorAll(s))
  const icons = {
    shuffle:
      '<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-3.5M14 9c1.5-2 2-3 4-3h3m-3-3 3 3-3 3"/>',
    museum: '<path d="M2 9l10-6 10 6zM3 21h18M5 12v6m4.5-6v6m5-6v6m4.5-6v6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M11 11h1v5m-1 0h2M12 7.5h.01"/>',
    columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',
    databank:
      '<rect x="5" y="3" width="15" height="18" rx="2"/><path d="M3 7h4M3 12h4M3 17h4M10 8h6M10 12h4M10 16h6"/>',
    pocketPC:
      '<rect x="3" y="2" width="14" height="20" rx="2"/><path d="M6 5h8v10H6zM9 18.5h2M21 5v10l-1 2"/>',
    translator:
      '<path d="M2 5h12M8 2v3M5 8c1 4 4 6 7 8M12 5c-1 6-5 10-10 12M12 22l5-12 5 12M14 18h6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    pencil:
      '<path d="M3 21l1.2-5.3L17.6 2.4a1.7 1.7 0 0 1 2.4 0L21.6 4a1.7 1.7 0 0 1 0 2.4L8.3 19.8zM15 5l4 4"/>',
    trash:
      '<path d="M3 6h18M9 6V3h6v3M5 6l1 14a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-14m-9 4v7m4-7v7"/>',
    stack:
      '<path d="M12 2 1.8 7.4 12 13l10.2-5.6z"/><path d="m2 12 10 5.4 10-5.4M2 16.7l10 5.4 10-5.4" fill="none"/>',
    plus: '<path stroke-width="2.8" d="M12 4v16M4 12h16"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.4 5.4"/>',
    status: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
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
  if (admin) {
    localBar()
    one('.local-bar').insertAdjacentHTML(
      'beforeend',
      '<a class="sf-switch" href="./biblioteka/">Zarządzaj modelami</a><button type="button" class="sf-secondary" data-act="columns">' +
        ico('columns', 16) +
        'Własne kolumny</button>',
    )
    one('.sf-top').insertAdjacentHTML(
      'beforeend',
      '<button class="sf-primary" data-act="new">' + ico('plus', 20) + 'Dodaj sprzęt</button>',
    )
  }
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
    era: '',
    make: '',
    kind: '',
    status: '',
    order: 'recent',
    list: false,
    page: 0,
    opened: 0,
    yaw: 0,
  }
  let state = { ...startState },
    draft = null,
    localFile = null,
    localURL = '',
    view = 'gallery',
    section = 'all',
    results = [],
    amount = 8
  const query = one('#sf-q'),
    grid = one('#sf-items'),
    pager = one('#sf-page'),
    stat = one('#sf-stat')
  const changes = { era: 'Dekada', make: 'Marka', kind: 'Typ', status: 'Stan' }
  const byId = (id) => data.find((d) => d.id === id)

  function restorePreferences() {
    try {
      const prefs = JSON.parse(localStorage.getItem(store) || '{}')
      state.list = Boolean(prefs.list)
    } catch {}
  }
  function save() {
    try {
      localStorage.setItem(store, JSON.stringify({ list: state.list }))
    } catch {}
  }
  const dateLabel = d => d.source.year ?? (d.modelYear ? '≈' + d.modelYear : '—')
  const decade = (d) => (d.year ? Math.floor(d.year / 10) * 10 + '' : '?')
  const textEra = (e) =>
    e === '?'
      ? 'Bez roku'
      : e === '2000'
        ? '2000–09'
        : Number(e) >= 2010
          ? e + '–' + String(Number(e) + 9).slice(-2)
          : 'Lata ' + e.slice(-2) + '.'
  const lower = (s) =>
    s
      .toLocaleLowerCase('pl')
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ł/g, 'l')
      .replace(/[ -]/g, '')
  function options() {
    for (const button of many('[data-act=random]')) {
      button.disabled = !data.length
      button.title = data.length ? '' : 'Kolekcja jest pusta'
    }
    for (const [k, name] of Object.entries(changes)) {
      const sel = one('#sf-' + k)
      if (k === 'kind') {
        typeOptions(sel, name)
        continue
      }
      if (k === 'status') {
        sel.replaceChildren(
          new Option(name, ''),
          ...Object.entries(statusLabels).map(([key, label]) => new Option(label, key)),
        )
        continue
      }
      const choices = [...new Set(data.map((d) => (k === 'era' ? decade(d) : d[k])))].sort(
        (a, b) => (a === '?' ? 1 : b === '?' ? -1 : a.localeCompare(b, 'pl')),
      )
      sel.replaceChildren(new Option(name, ''))
      choices.forEach((val) => sel.add(new Option(k === 'era' ? textEra(val) : val, val)))
    }
  }
  function show(screen) {
    if (view === 'museum' && screen !== view) {
      museumObserver?.disconnect()
      one('#sf-timeline').replaceChildren()
    }
    if (screen !== view) {
      window.scrollTo(0, 0)
    }
    view = screen
    const titles = {
      gallery: 'Moja kolekcja',
      museum: 'Muzeum',
      about: 'O projekcie',
      add: 'Edycja kolekcji',
      item: 'Egzemplarz',
    }
    document.title = 'SHOOFLADA · ' + titles[screen]
    many('[data-screen]').forEach((el) => {
      el.hidden = el.dataset.screen !== screen
    })
    for (const button of many('nav [data-act]')) {
      button.setAttribute('aria-current', section === button.dataset.act ? 'page' : 'false')
    }
    if (admin) one('.sf-top [data-act="new"]').disabled = screen === 'add'
  }
  function attributes(d) {
    return [
      ['Numer seryjny', d.serialNumber],
      ...columns.map(({ id, label }) => [label, d.customFields[id]]),
    ].filter(([, v]) => v)
  }
  function listFields(d) {
    if (!state.list) return ''
    const filled = attributes(d)
    if (!filled.length) return ''
    return (
      '<span class="sf-list-fields">' +
      filled
        .map(([label, value]) => '<span><b>' + safe(label) + '</b> ' + safe(value) + '</span>')
        .join('') +
      '</span>'
    )
  }
  function sprite(d) {
    return (
      '<canvas ' +
      'data-draw="' +
      d.id +
      '" role="img" aria-label="Pikselowy model ' +
      title(d) +
      '"></canvas>'
    )
  }
  function renderArt(el) {
    el.querySelectorAll('canvas[data-draw]').forEach((c) => {
      const target = byId(c.dataset.draw) || demo
      if (target?.art) paint(c, target)
    })
  }
  const glyph = (d) => typeIcon(d.kind)
  const chip = (d) => '<span class="sf-ref">' + d.id + '</span>'
  const thumb = (d) =>
    d.art
      ? sprite(d)
      : !d.url
        ? ico(glyph(d), 36)
        : d.video
          ? '<video muted playsinline preload="metadata" src="' + d.url + '"></video>'
          : '<img alt="" src="' + d.url + '">'
  function statusMark(status, full = false) {
    const symbols = { working: '✓', broken: '×', intermittent: '!', untested: '?' }
    const label = statusLabels[status]
    return `<span class="sf-condition" data-status="${status}" title="${label}"><span aria-hidden="true">${symbols[status]}</span>${full ? label : ''}</span>`
  }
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
      ' · ' +
      statusLabels[d.status] +
      '"><span class="sf-swatch">' +
      thumb(d) +
      statusMark(d.status) +
      '</span><span class="sf-caption"><span class="sf-caption-head"><span class="sf-name' +
      (who.length + what.length > 19 ? ' sf-long' : '') +
      '">' +
      name +
      '</span>' +
      chip(d) +
      listFields(d) +
      '</span><span class="sf-meta"><span>' +
      ico(glyph(d), 15) +
      safe(d.kind) +
      '</span><time>' +
      dateLabel(d) +
      '</time></span></span></button>' +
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
    section = 'all'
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
    one('#sf-order-txt').textContent = sort.selectedOptions[0]?.text || 'Najnowsze'
    one('[data-act="grid"]').setAttribute('aria-pressed', String(!state.list))
    one('[data-act="list"]').setAttribute('aria-pressed', String(state.list))
    const needle = lower(state.q)
    results = data.filter(
      (d) =>
        (!state.era || decade(d) === state.era) &&
        (!state.make || d.make === state.make) &&
        (!state.kind || d.kind === state.kind) &&
        (!state.status || d.status === state.status) &&
        (lower(d.id).includes(needle) ||
          lower(String(d.serialNumber)).includes(needle) ||
          Object.values(d.customFields).some((value) => lower(String(value)).includes(needle)) ||
          matchesPower(d.power, state.q) ||
          lower(d.make + d.model + (d.art === 'nintendo_game-boy-advance' ? ' gba' : '')).includes(
            needle,
          )),
    )
    if (state.order === 'alpha')
      results.sort((a, b) => title(a).localeCompare(title(b), 'pl', { numeric: true }))
    if (state.order === 'old' || state.order === 'young')
      results.sort((a, b) =>
        !a.year && !b.year
          ? 0
          : !a.year
            ? 1
            : !b.year
              ? -1
              : (a.year - b.year) * (state.order === 'old' ? 1 : -1),
      )
    const filtering = !!(state.era || state.kind || state.make || state.status || state.q)
    stat.hidden = !filtering
    stat.firstElementChild.textContent = 'Wyniki wyszukiwania (' + results.length + ')'
    one('#sf-count').textContent = data.length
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
        ico('search', 34) +
        '<h2>' +
        'Brak pasujących urządzeń' +
        '</h2><button class="sf-secondary" data-act="' +
        (filtering ? 'clear' : 'all') +
        '">' +
        (filtering ? 'Pokaż wszystkie' : 'Przejdź do kolekcji') +
        '</button></div>'
    if (!data.length && !filtering) {
      grid.innerHTML =
        '<div class="sf-empty">' +
        ico('stack', 34) +
        '<h2>Kolekcja jest pusta</h2>' +
        (admin
          ? '<button class="sf-primary" data-act="new">' +
            ico('plus') +
            'Dodaj pierwszy sprzęt</button>'
          : '') +
        '</div>'
    }
    renderArt(grid)
    pagination(pages)
  }
  const details = one('[data-screen="item"]'),
    addition = one('[data-screen="add"]')
  const back = () =>
    '<button class="sf-back" data-act="back">' +
    ico('back') +
    (section === 'museum' ? 'Wróć do muzeum' : 'Wróć do kolekcji') +
    '</button>'
  function museum() {
    section = 'museum'
    show('museum')
    const timeline = one('#sf-timeline')
    const groups = museumGroups(data)
    results = [...groups.values()].flat()
    timeline.innerHTML =
      [...groups]
        .map(
          ([decade, items]) =>
            `<section class="sf-era">
        <h2><span>${decade ? decade + '–' + (decade + 9) : 'Rok nieustalony'}</span></h2>
        <ol>${items
          .map(
            (d) => `<li>
          <button class="sf-exhibit" data-act="open" data-id="${d.id}">
            ${d.year ? '<time>' + dateLabel(d) + '</time>' : ''}
            <span class="sf-mini" style="${surface(d)}">${sprite(d)}</span>
            <span class="sf-exhibit-copy"><strong>${title(d)}</strong>${chip(d)}</span>
            <span class="sf-exhibit-type">${ico(glyph(d), 16)}${safe(d.kind)}</span>
            ${ico('right', 18)}
          </button>
        </li>`,
          )
          .join('')}</ol>
      </section>`,
        )
        .join('') || '<p class="sf-empty">W muzeum nie ma jeszcze egzemplarzy.</p>'
    if (!('IntersectionObserver' in window)) return renderArt(timeline)
    // Only load the 3D assets near the visible part of a long timeline.
    museumObserver?.disconnect()
    museumObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            renderArt(entry.target)
            museumObserver.unobserve(entry.target)
          }
      },
      { rootMargin: '250px' },
    )
    timeline.querySelectorAll('.sf-mini').forEach((el) => museumObserver.observe(el))
  }
  let museumObserver
  function goBack() {
    const id = state.opened
    release()
    state.opened = 0
    if (section === 'museum' && view === 'item') {
      museum()
      one('#sf-timeline [data-id="' + id + '"]')?.focus()
    } else gallery()
  }
  function drawRandom() {
    const item = randomEntry(data, state.opened)
    if (!item) {
      gallery()
      return
    }
    section = 'random'
    results = data
    openEntry(item.id)
    window.scrollTo(0, 0)
  }
  function viewer(d) {
    const accessible = title(d)
    const body = d.art
      ? '<canvas role="img" aria-label="Obracany model ' +
        accessible +
        '"></canvas><div class="sf-turn"><button aria-label="Obróć w lewo" data-act="rotate" data-deg="-30">' +
        ico('left') +
        '</button><button aria-label="Przywróć ustawienie początkowe" data-act="reset">' +
        ico('turn', 20) +
        '360°</button><button aria-label="Obróć w prawo" data-act="rotate" data-deg="30">' +
        ico('right') +
        '</button></div>'
      : !d.url
        ? ico(glyph(d), 54)
        : d.video
          ? '<video playsinline controls src="' + d.url + '"></video>'
          : '<img alt="Przesłane zdjęcie" src="' + d.url + '">'
    return (
      '<div><div class="sf-hero sf-swatch" style="' +
      surface(d) +
      '">' +
      body +
      (d.art ? '<span class="sf-id sf-step">' + ico('box', 16) + ' 3D</span>' : '') +
      '</div>' +
      (d.art
        ? '<div class="sf-note">' + ico('turn', 17) + 'Przeciągnij, aby obrócić model</div>'
        : '<div class="sf-note">' +
          (d.url ? 'Podgląd pliku na tym urządzeniu' : 'Brak modelu 3D') +
          '</div>') +
      '</div>'
    )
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

  const records = new Map(data.map((d) => [d.id, d.notes]))
  function exportItem(d) {
    download(d.id + '.json', JSON.stringify(d.source, null, 2) + '\n', 'application/json')
  }
  function actions(d) {
    const modelLink = admin && libraryPage(d.art)
    const glb = '<button hidden data-real data-act="glb">' + ico('box') + 'Pobierz GLB</button>'
    const library = modelLink
      ? '<a hidden data-real href="' +
        safe(modelLink) +
        '" rel="noopener noreferrer" target="_self">' +
        ico('stack') +
        'W bibliotece</a>'
      : ''
    const edit = admin
      ? '<div class="admin-actions"><button class="sf-secondary" data-act="edit-item">' +
        ico('pencil', 16) +
        'Edytuj sprzęt</button><button class="danger" data-act="remove-item">' +
        ico('trash', 16) +
        'Usuń egzemplarz</button></div>'
      : ''
    return (
      '<div class="sf-actions">' +
      glb +
      '<button data-act="json">' +
      ico('download') +
      'Pobierz JSON</button>' +
      library +
      '</div>' +
      edit +
      '<p class="sf-missing" hidden>Brakuje modelu <code>' +
      safe(d.art) +
      '</code> lub biblioteka jest niedostępna. Po odświeżeniu strony ponownie sprawdzimy dostępność.</p>'
    )
  }
  const drafts = new Map(),
    undo = new Map()
  const noteDate = new Intl.DateTimeFormat('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const dateText = (at) => noteDate.format(new Date(at.length === 10 ? at + 'T12:00:00' : at))
  function copyPicker(d) {
    const copies = results.filter((item) => item.make === d.make && item.model === d.model)
    if (copies.length < 2) return '<div class="sf-kicker">Egzemplarz ' + chip(d) + '</div>'
    return (
      '<div class="sf-copies" role="group" aria-label="Egzemplarze tego modelu"><span class="sf-kicker">Egzemplarz</span>' +
      copies
        .map(
          (item) =>
            '<button data-act="copy" data-id="' +
            item.id +
            '" aria-label="Egzemplarz ' +
            item.id +
            '" aria-pressed="' +
            (d.id === item.id) +
            '">' +
            item.id +
            '</button>',
        )
        .join('') +
      '</div>'
    )
  }
  const noteIcon =
    '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="#252234" shape-rendering="crispEdges"><path d="M2 3h20v2h2v13h-2v2H10v2H8v2H5v-4H2v-2H0V5h2z"/><path d="M2 5h20v13H8v2H7v-2H2z" fill="#fffdf3"/><path d="M5 10h3v3H5zm6 0h3v3h-3zm6 0h3v3h-3z"/></svg>'
  function drawBook(d, focusField = false, notice = '') {
    const panel = details.querySelector('.sf-book')
    const id = d.id,
      items = records.get(id) || [],
      draft = drafts.get(id)
    if (!records.has(id)) records.set(id, items)
    const header =
      '<div class="sf-between"><h2>Notatki<span class="sf-more"> do egzemplarza</span><span class="sf-badge">' +
      id +
      '</span></h2>' +
      (!admin || draft
        ? ''
        : '<button class="sf-primary" type="button" data-log="new" aria-label="Dodaj notatkę">' +
          ico('plus', 17) +
          'Dodaj<span class="sf-more">notatkę</span></button>') +
      '</div>'
    const form = draft
      ? '<div class="sf-compose"><textarea maxlength="1500" rows="3" aria-label="Treść notatki do egzemplarza ' +
        id +
        '" placeholder="Co warto zapamiętać o tym egzemplarzu?">' +
        safe(draft.text) +
        '</textarea><div class="sf-between"><span class="sf-help">Notatka trafi do pliku tego egzemplarza. Po publikacji będzie widoczna dla każdego.</span><div class="sf-decide"><button data-log="cancel">Anuluj</button><button class="sf-primary" data-log="save">' +
        ico('check', 16) +
        (draft.item ? 'Zapisz zmiany' : 'Zapisz notatkę') +
        '</button></div></div></div>'
      : ''
    const removed = undo.has(id)
      ? '<div class="sf-dropnote">Usunięto notatkę.<button data-log="undo">Cofnij</button></div>'
      : ''
    const lines = items
      .map((note, index) =>
        draft?.item === note
          ? ''
          : '<div class="sf-logline"><span class="sf-stamp" style="' +
            surface(d) +
            '">' +
            noteIcon +
            '</span><div class="sf-date"><time datetime="' +
            safe(note.date) +
            '">' +
            dateText(note.date) +
            '</time>' +
            (note.edited ? ' · po edycji' : '') +
            '</div><p>' +
            safe(note.text) +
            '</p>' +
            (!admin
              ? ''
              : '<div class="sf-log-actions"><button data-log="edit" data-num="' +
                index +
                '" aria-label="Edytuj notatkę z dnia ' +
                dateText(note.date) +
                '">' +
                ico('pencil', 17) +
                '</button><button data-log="delete" data-num="' +
                index +
                '" aria-label="Usuń notatkę z dnia ' +
                dateText(note.date) +
                '">' +
                ico('trash', 18) +
                '</button></div>') +
            '</div>',
      )
      .join('')
    panel.innerHTML =
      header +
      form +
      removed +
      lines +
      (!draft && !items.length && !undo.has(id)
        ? '<p class="sf-blanklog">Ten egzemplarz nie ma jeszcze notatek.</p>'
        : '')
    details.querySelector('.sf-status').textContent = notice
    if (!admin) return
    const field = panel.querySelector('textarea')
    if (field) {
      const update = () => {
        draft.text = field.value
        panel.querySelector('[data-log=save]').disabled = !draft.text.trim()
      }
      field.oninput = update
      update()
      if (focusField) {
        field.focus({ preventScroll: true })
        field.setSelectionRange(field.value.length, field.value.length)
      }
      field.onkeydown = (e) => {
        if (e.isComposing) return
        if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === 'Enter')) {
          e.preventDefault()
          e.stopPropagation()
          panel.querySelector(e.key === 'Escape' ? '[data-log=cancel]' : '[data-log=save]').click()
        }
      }
      panel.querySelectorAll('[data-log=edit],[data-log=delete]').forEach((btn) => {
        btn.hidden = true
      })
    }
    panel.onclick = async (e) => {
      const b = e.target.closest('button[data-log]')
      if (!b || b.disabled) return
      const act = b.dataset.log,
        i = Number(b.dataset.num)
      let note = ''
      if (act === 'new' || act === 'edit') {
        const item = items[i]
        drafts.set(id, { item, text: item?.text || '' })
        drawBook(d, true)
        return
      }
      if (act === 'cancel') {
        drafts.delete(id)
        drawBook(d)
        return
      }
      const updated = items.slice()
      if (act === 'save' && draft?.text.trim()) {
        if (draft.item) {
          updated[items.indexOf(draft.item)] = {
            ...draft.item,
            text: draft.text.trim(),
            edited: true,
          }
          note = 'Zapisano zmiany.'
        } else {
          updated.unshift({ date: new Date().toISOString(), text: draft.text.trim() })
          note = 'Dodano notatkę.'
        }
      } else if (act === 'delete' && items[i]) {
        if (!confirm('Usunąć notatkę z egzemplarza ' + id + '?')) return
        updated.splice(i, 1)
        note = 'Usunięto notatkę.'
      } else if (act === 'undo' && undo.has(id)) {
        updated.push(undo.get(id))
        updated.sort((a, b) => b.date.localeCompare(a.date))
        note = 'Przywrócono notatkę.'
      } else return
      const value = { ...d.source, notes: updated }
      app.inert = true
      try {
        await saveLocal('update', d.source, value)
      } catch (error) {
        notify(error.message)
        return
      } finally {
        app.inert = false
      }
      if (act === 'delete') undo.set(id, items[i])
      if (act === 'undo') undo.delete(id)
      drafts.delete(id)
      d.source = value
      d.notes = updated
      records.set(id, updated)
      notify(note + ' Zapisano lokalnie.')
      drawBook(d, false, note)
      if (e.detail === 0)
        panel
          .querySelector(act === 'delete' ? '[data-log=undo]' : '[data-log=new]')
          ?.focus({ preventScroll: true })
    }
  }
  function openEntry(id, keep = false) {
    const d = byId(id)
    if (!d) return
    show('item')
    state.opened = d.id
    if (!keep) state.yaw = 0
    const pos = results.findIndex((v) => v.id === d.id)
    if (section === 'all' && pos >= 0) state.page = Math.floor(pos / amount)
    const row = (name, value) =>
      '<div><dt>' + safe(name) + '</dt><dd>' + safe(value) + '</dd></div>'
    const stepper =
      results.length > 1 && pos >= 0
        ? '<div class="sf-steps"><span>' +
          (pos + 1) +
          ' / ' +
          results.length +
          '</span><div class="sf-pager"><button data-act="prev" aria-label="Poprzedni sprzęt" ' +
          (pos === 0 ? 'disabled' : '') +
          '>' +
          ico('left', 16) +
          '</button><button data-act="next" aria-label="Następny sprzęt" ' +
          (pos === results.length - 1 ? 'disabled' : '') +
          '>' +
          ico('right', 16) +
          '</button></div></div>'
        : ''
    details.innerHTML =
      '<div class="sf-between">' +
      back() +
      (section === 'random'
        ? data.length > 1
          ? '<button class="sf-reroll" data-act="random">' +
            ico('shuffle') +
            'Losuj ponownie</button>'
          : ''
        : stepper) +
      '</div><div class="sf-detail">' +
      viewer(d) +
      '<article class="sf-copy">' +
      copyPicker(d) +
      '<h1>' +
      title(d) +
      '</h1><p>' +
      safe(d.description) +
      '</p><dl>' +
      row('Marka', d.make) +
      row('Model', d.model) +
      row('Rok produkcji', d.source.year || 'Nieustalony') +
      (d.modelYear ? row('Rok modelu (orientacyjny)', '≈' + d.modelYear) : '') +
      row('Typ', d.kind) +
      '<div><dt>Stan</dt><dd>' +
      statusMark(d.status, true) +
      '</dd></div>' +
      row('Zasilanie', d.power || 'Brak danych') +
      attributes(d)
        .map(([label, value]) => row(label, value))
        .join('') +
      '</dl>' +
      actions(d) +
      '</article></div><section class="sf-book" aria-label="Notatki do egzemplarza ' +
      id +
      '"></section><div role="status" class="sf-status" aria-live="polite"></div>'
    attachViewer(details, d)
    drawBook(d)
    document.title = d.make + ' ' + d.model + ' · SHOOFLADA'
  }
  function release() {
    if (localURL) URL.revokeObjectURL(localURL)
    localFile = null
    localURL = ''
    draft = null
    turning = null
    addition.replaceChildren()
  }
  function addScreen() {
    release()
    show('add')
    addition.className = 'sf-add'
    addition.innerHTML =
      back() +
      '<h1>Dodaj sprzęt</h1><p>Uzupełnij dane ręcznie. Jeśli chcesz mieć obok zdjęcie lub film, wybierz plik z dysku.</p><button class="sf-primary manual" data-act="manual">' +
      ico('pencil', 16) +
      'Wpisz dane bez zdjęcia</button><div class="sf-drop"><span data-pic="upload">' +
      ico('upload', 25) +
      '</span><h2>Przeciągnij tu zdjęcie lub film</h2><button class="sf-primary" data-act="choose">Wybierz plik</button><input type="file" accept="image/*,video/*" hidden aria-label="Zdjęcie lub film"><p>Zdjęcie lub film służy wyłącznie do podglądu. Na dysku zapisujemy tylko dane sprzętu.</p><p role="alert" hidden></p></div><div class="sf-sample"><div class="sf-swatch" style="' +
      surface(demo) +
      '">' +
      sprite(demo) +
      '</div><div><h3>Przykładowy wpis</h3><p>Zobacz, jak wygląda karta Casio fx-991EX.</p></div><button class="sf-secondary" data-act="demo">' +
      ico('spark') +
      'Użyj przykładu</button></div>'
    const drop = addition.querySelector('.sf-drop'),
      file = drop.querySelector('input')
    paint(addition.querySelector('canvas'), demo)
    function select(f) {
      if (!f) return
      if (!(f.type.startsWith('image/') || f.type.startsWith('video/'))) {
        const alert = drop.querySelector('[role=alert]')
        alert.hidden = false
        alert.textContent = 'Wybierz zdjęcie lub film.'
        return
      }
      localFile = f
      localURL = URL.createObjectURL(f)
      edit(false)
    }
    file.onchange = () => select(file.files[0])
    drop.ondragover = (e) => {
      e.preventDefault()
      drop.classList.add('sf-over')
    }
    drop.ondragleave = () => drop.classList.remove('sf-over')
    drop.ondrop = (e) => {
      e.preventDefault()
      drop.classList.remove('sf-over')
      select(e.dataTransfer.files[0])
    }
  }
  function conditionFields(d) {
    const selected = d.status || 'untested'
    const options = Object.entries(statusLabels)
      .map(
        ([key, label]) => `
      <label data-status="${key}">
        <input type="radio" name="status" value="${key}" ${key === selected ? 'checked' : ''} required>
        <span>${label}</span>
      </label>`,
      )
      .join('')
    return `<fieldset class="sf-span sf-conditions"><legend>Stan egzemplarza</legend>
      <div>${options}</div></fieldset>
      <label class="sf-span"><span>Zasilanie <span class="sf-opt">(opcjonalnie)</span></span>
        <input name="power" type="text" maxlength="180" value="${safe(d.power)}" placeholder="Np. 2 × AAA lub 1 × LR44 + panel słoneczny">
      </label>`
  }
  function renderFields(form, values) {
    const container = form.querySelector('.sf-custom')
    container.innerHTML = columns
      .map(
        ({ id, label }) =>
          `<label class="sf-span">${safe(label)}<input name="${id}" type="text" maxlength="500" value="${safe(values[id])}"></label>`,
      )
      .join('')
  }
  function edit(sample, existing = null) {
    if (!admin) return
    const serial = existing ? parseInt(existing.id, 10) : nextNumber
    state.yaw = 0
    draft = existing
      ? { ...existing }
      : sample
        ? { ...demo }
        : {
            make: '',
            model: '',
            year: null,
            kind: '',
            description: '',
            art: '',
            tint: (serial - 1) % 8,
            video: localFile?.type.startsWith('video/'),
            url: localURL,
          }
    show('add')
    const textInput = (label, name) =>
      '<label>' +
      label +
      '<input autocomplete="off" name="' +
      name +
      '" value="' +
      safe(draft[name]) +
      '" maxlength="80" required></label>'
    const intro = existing
      ? 'Numer i notatki pozostają przy egzemplarzu. Zmiana marki lub modelu aktualizuje nazwę pliku.'
      : sample
        ? 'Sprawdź dane przykładowego egzemplarza. Rok produkcji możesz zostawić pusty.'
        : 'Wyszukamy model według marki i nazwy. Jeśli go zabraknie, zobaczysz model zastępczy.'
    addition.innerHTML =
      '<button data-act="new" class="sf-back">' +
      ico('back') +
      (existing ? 'Wróć do egzemplarza' : 'Wróć do dodawania') +
      '</button><h1>' +
      (existing ? 'Edytuj sprzęt' : sample ? 'Sprawdź dane sprzętu' : 'Opisz urządzenie') +
      '</h1><p>' +
      intro +
      '</p><div class="sf-detail' +
      (!draft.art && !draft.url ? ' no-photo' : '') +
      '">' +
      (draft.art || draft.url ? viewer(draft) : '') +
      '<form class="sf-form" novalidate>' +
      textInput('Marka', 'make') +
      textInput('Model', 'model') +
      '<label><span>Rok produkcji <span class="sf-opt">(opcjonalnie)</span></span><input name="year" type="number" placeholder="Nieustalony" min="1800" max="' +
      new Date().getFullYear() +
      '"></label><label>Typ<select name="kind" required></select></label>' +
      `<label class="sf-span"><span>Rok modelu <span class="sf-opt">(orientacyjny, opcjonalnie)</span></span>
       <input name="modelYear" type="number" min="1800" max="${new Date().getFullYear()}" value="${safe(draft.modelYear)}"></label>` +
      conditionFields(draft) +
      `<label class="sf-span"><span>Numer seryjny <span class="sf-opt">(opcjonalnie)</span></span>
        <input name="serialNumber" type="text" maxlength="100" value="${safe(draft.serialNumber)}" placeholder="Np. A00123456">
      </label>
      <div class="sf-custom"></div>
      <div class="sf-span sf-custom-actions"><button type="button" data-act="columns">${ico('columns', 16)} Własne kolumny</button>
      <p>Po publikacji również numer seryjny i własne pola będą publiczne.</p></div>` +
      '<label class="sf-span">Krótki opis<textarea name="description" placeholder="Opisz sprzęt w dwóch lub trzech zdaniach." required maxlength="1200">' +
      safe(draft.description) +
      '</textarea></label><p class="sf-span sf-error" role="alert" hidden></p><div class="sf-between sf-span"><button type="button" data-act="back">Anuluj</button><button class="sf-primary" type="button">' +
      ico('check') +
      (existing ? 'Zapisz zmiany' : 'Dodaj do kolekcji') +
      '</button></div></form></div>'
    attachViewer(addition, draft)
    const form = addition.querySelector('form')
    renderFields(form, draft.customFields || {})
    if (existing) {
      addition.querySelector('.sf-back').dataset.act = 'cancel-item'
      form.querySelector('[data-act=back]').dataset.act = 'cancel-item'
    }
    typeOptions(form.elements.namedItem('kind'), 'Wybierz typ', draft.kind)
    form.elements.namedItem('year').value = draft.source?.year ?? ''
    const preview = document.createElement('output')
    preview.className = 'sf-span sf-generated'
    form.querySelector('label').nextElementSibling.after(preview)
    const override = document.createElement('label')
    override.className = 'sf-span'
    override.innerHTML =
      '<span>ID modelu 3D <span class="sf-opt">(opcjonalnie)</span></span><input name="model3d" autocomplete="off" placeholder="Automatycznie według marki i modelu">'
    form.querySelector('textarea').closest('label').before(override)
    if (existing) form.elements.namedItem('model3d').value = draft.requested || ''
    const showId = () => {
      const make = form.elements.namedItem('make').value,
        model = form.elements.namedItem('model').value
      preview.hidden = !idPart(make) || !idPart(model)
      preview.textContent = 'ID · ' + makeId(serial, make, model)
    }
    form.addEventListener('input', showId)
    showId()
    const apply = form.querySelector('button.sf-primary')
    apply.type = 'button'
    form.onkeydown = (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'radio') {
        e.preventDefault()
        apply.click()
      }
    }
    apply.onclick = async () => {
      const fields = Object.fromEntries(new FormData(form)),
        error = form.querySelector('[role=alert]')
      for (const k of Object.keys(fields)) fields[k] = fields[k].trim()
      const field = ['make', 'model', 'kind', 'description'].find((k) => !fields[k])
      const year = form.elements.namedItem('year')
      const modelYear = form.elements.namedItem('modelYear')
      if (!modelYear.validity.valid || (fields.modelYear && !/^\d{4}$/.test(fields.modelYear))) {
        error.hidden = false
        error.textContent = 'Sprawdź rok modelu.'
        modelYear.focus()
        return
      }
      if (field || !year.validity.valid || (fields.year && !/^\d{4}$/.test(fields.year))) {
        error.hidden = false
        error.textContent = field
          ? 'Uzupełnij markę, model, typ i opis.'
          : 'Wpisz czterocyfrowy rok produkcji lub pozostaw puste pole.'
        form.elements.namedItem(field || 'year').focus()
        return
      }
      if (!idPart(fields.make) || !idPart(fields.model)) {
        error.hidden = false
        error.textContent = 'Wpisz markę i model zawierające litery lub cyfry.'
        return
      }
      if (fields.model3d && !validKey(fields.model3d)) {
        error.hidden = false
        error.textContent =
          'Wpisz ID modelu z biblioteki, np. casio_fx-82ms, albo pozostaw pole puste.'
        form.elements.namedItem('model3d').focus()
        return
      }
      const id = makeId(serial, fields.make, fields.model)
      const customFields = { ...existing?.customFields }
      for (const { id } of columns) {
        if (fields[id]) customFields[id] = fields[id]
        else delete customFields[id]
      }
      const value = {
        $schema: '../schemas/collection.schema.json',
        id,
        brand: fields.make,
        model: fields.model,
        ...(fields.modelYear ? { modelYear: Number(fields.modelYear) } : {}),
        year: fields.year ? Number(fields.year) : null,
        type: fields.kind,
        status: fields.status,
        power: fields.power || null,
        serialNumber: fields.serialNumber || null,
        ...(Object.keys(customFields).length ? { customFields } : {}),
        description: fields.description,
        model3d: fields.model3d || null,
        tint: draft.tint,
        notes: existing?.notes || [],
      }
      app.inert = true
      try {
        await saveLocal(existing ? 'update' : 'create', existing?.source || null, value)
      } catch (err) {
        error.hidden = false
        error.textContent = err.message
        return
      } finally {
        app.inert = false
      }
      const entry = asDisplay(value)
      if (existing) {
        data[data.indexOf(existing)] = entry
        forget(existing.id)
      } else {
        data.unshift(entry)
        nextNumber++
      }
      records.set(id, entry.notes)
      release()
      options()
      if (section === 'museum') results = [...museumGroups(data).values()].flat()
      else if (section === 'random') results = data
      else {
        state = { ...startState, list: state.list }
        gallery()
      }
      openEntry(id)
      save()
      notify('Zapisano lokalnie · ' + id)
    }
  }

  function forget(id) {
    records.delete(id)
    undo.delete(id)
    drafts.delete(id)
  }
  async function removeEntry(d) {
    if (
      !admin ||
      !confirm(
        'Usunąć ' + d.id + ' wraz z notatkami z dysku? Wspólny model pozostanie w bibliotece.',
      )
    )
      return
    app.inert = true
    try {
      await saveLocal('delete', d.source, null)
    } catch (error) {
      notify(error.message)
      return
    } finally {
      app.inert = false
    }
    forget(d.id)
    data.splice(data.indexOf(d), 1)
    state.opened = 0
    release()
    clearFilters()
    options()
    gallery()
    save()
    notify('Usunięto lokalnie · ' + d.id)
  }
  restorePreferences()
  options()
  gallery()
  function clearFilters() {
    Object.assign(state, { q: '', era: '', make: '', kind: '', status: '', page: 0 })
  }
  query.addEventListener('input', () => {
    state.q = query.value
    state.page = 0
    gallery()
    save()
  })
  for (const name of [...Object.keys(changes), 'order'])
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
    if (admin && act === 'columns') {
      const form = addition.querySelector('form')
      const pending = form ? Object.fromEntries(new FormData(form)) : {}
      const used = (key) =>
        Boolean(pending[key]?.trim()) || data.some((d) => Boolean(d.customFields[key]))
      manageColumns(columns, used, (updated) => {
        columns = updated
        if (view === 'gallery') gallery()
        if (view === 'item') openEntry(state.opened, true)
        if (form) renderFields(form, pending)
      })
      return
    }
    if (admin && act === 'edit-item') {
      edit(false, byId(state.opened))
      return
    }
    if (admin && act === 'remove-item') {
      removeEntry(byId(state.opened))
      return
    }
    if (admin && act === 'manual') {
      edit(false)
      return
    }
    if (admin && act === 'cancel-item') {
      release()
      openEntry(state.opened)
      return
    }
    if (act === 'json') {
      exportItem(byId(state.opened))
      return
    }
    if (act === 'glb') {
      const d = byId(state.opened)
      binary(d.art)
        .then((bytes) => download(d.art + '.glb', bytes, 'model/gltf-binary'))
        .catch(() => {
          b.textContent = 'Brak pliku GLB'
        })
      return
    }
    if (act === 'random') {
      release()
      drawRandom()
    } else if (act === 'museum' || act === 'about') {
      release()
      state.opened = 0
      section = act
      if (act === 'museum') museum()
      else show('about')
    } else if (['home', 'all'].includes(act)) {
      release()
      clearFilters()
      state.opened = 0
      gallery()
    } else if (act === 'grid' || act === 'list') {
      state.list = act === 'list'
      gallery()
    } else if (act === 'clear') {
      clearFilters()
      gallery()
    } else if (act === 'page') {
      state.page = Number(b.dataset.page)
      gallery()
    } else if (act === 'open' || act === 'copy') {
      openEntry(id, act === 'copy')
    } else if (act === 'back') {
      goBack()
    } else if (act === 'prev' || act === 'next') {
      const target =
        results[results.findIndex((v) => v.id === state.opened) + (act === 'prev' ? -1 : 1)]
      if (target) openEntry(target.id)
    } else if (act === 'rotate' || act === 'reset') {
      if (turning) turning(act === 'rotate' ? Number(b.dataset.deg) : null)
    } else if (admin && act === 'new') {
      section = 'all'
      addScreen()
    } else if (act === 'choose') {
      addition.querySelector('input[type=file]').click()
      return
    } else if (admin && act === 'demo') {
      edit(true)
    }
    save()
  })
  app.addEventListener('keydown', (e) => {
    if (e.target.closest('dialog') || e.target.matches('input,textarea,select')) return
    if (e.key === 'Escape' && view !== 'gallery') {
      goBack()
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
        query.clientWidth < 198
          ? 'Szukaj…'
          : query.clientWidth < 270
            ? 'Szukaj sprzętu lub numeru…'
            : 'Szukaj marki, modelu, numeru seryjnego…'
  }).observe(query)
  new ResizeObserver(() => {
    const n = Number(getComputedStyle(one('main')).getPropertyValue('--amount')) || 8
    if (n === amount) return
    state.page = Math.floor(
      (view === 'item' && section === 'all'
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
  initial.textContent = 'Nie udało się otworzyć kolekcji. ' + e.message
})
