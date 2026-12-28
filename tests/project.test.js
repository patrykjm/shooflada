import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import validator from 'gltf-validator'
import { checkEntry, readLibrary, read, path } from '../generator/validate.js'
import { libraryURL, defaultFor, keyFor, connect, resolveModel, defaults } from '../js/library.js'
import { makeId } from '../js/ids.js'

test('ID egzemplarza zawiera kolejny numer, markę i model', () => {
  assert.equal(makeId(7, 'Casio', 'ASD123'), '007_casio_asd123')
  assert.equal(makeId(1024, 'Łucznik', 'Model 1+'), '1024_lucznik_model-1-plus')
  assert.equal(makeId(5, 'Texas Instruments', 'TI-83 Plus'), '005_texas-instruments_ti-83-plus')
})

test('Ten sam model może mieć różne lata i niezależne notatki', () => {
  const first = read('docs/example.json')
  const second = {
    ...first,
    id: makeId(27, first.brand, first.model),
    year: 2009,
    notes: [{ date: '2024-02-29', text: 'Wymiana baterii' }],
  }
  assert.equal(checkEntry(first), 26)
  assert.equal(checkEntry(second), 27)
  assert.equal(first.model3d, second.model3d)
  assert.notDeepEqual(first.notes, second.notes)
  assert.throws(() => checkEntry({ ...second, notes: [{ date: '2025-02-29', text: 'Błędna data' }] }))
  assert.throws(() => checkEntry({ ...first, id: '007_inna_marka' }))
  assert.throws(() => checkEntry({ ...first, year: '1999' }))
})

test('Lokalny katalog zawiera tylko indeks wpisów', () => {
  assert.deepEqual(read('catalog.json'), { version: 1, items: readLibrary().items.map((i) => i.id) })
})
test('Pole model3d może być puste lub nieobecne, odwołanie nie wymaga pliku GLB', () => {
  const sample = read('docs/example.json')
  delete sample.model3d
  for (const item of [sample, { ...sample, model3d: null }, { ...sample, model3d: '' }]) {
    checkEntry(item)
    assert.equal(keyFor(item), 'casio_fx-991ex')
  }
  const variant = { ...sample, model3d: 'casio_test' }
  checkEntry(variant)
  assert.equal(keyFor(variant), 'casio_test')
  assert.throws(() => checkEntry({ ...sample, model3d: '../secret' }))
})
test('Adres Pages działa na tym samym lub innym koncie', () => {
  const page = 'https://example.github.io/moja-shooflada/index.html'
  assert.equal(
    libraryURL(read('config.json').modelsBaseUrl, page).href,
    'https://example.github.io/moja-shooflada/biblioteka/',
  )
  assert.equal(
    libraryURL('https://friend.github.io/grafika', page).href,
    'https://friend.github.io/grafika/',
  )
  assert.throws(() => libraryURL('file:///root', page))
})
test('Wszystkie domyślne bryły są lokalnymi plikami glTF 2.0', async () => {
  assert.deepEqual(
    ['Naukowy', 'Konsola', 'Telefon', 'Radio'].map(defaultFor),
    defaults.map((v) => '@' + v),
  )
  for (const name of defaults) {
    const { issues } = await validator.validateBytes(
      new Uint8Array(readFileSync(path('defaults', name + '.glb'))),
    )
    assert.equal(issues.numErrors + issues.numWarnings, 0)
  }
})
test('Awaria biblioteki lub modelu zachowuje oryginalny klucz', async (t) => {
  const oldFetch = globalThis.fetch
  globalThis.document = { baseURI: 'https://example.github.io/gallery/' }
  t.after(() => {
    globalThis.fetch = oldFetch
    delete globalThis.document
  })
  const item = { kind: 'Konsola', art: 'sony_playstation-1' }
  const config = read('config.json')
  globalThis.fetch = async () => {
    throw new Error('Offline')
  }
  connect(config)
  const load = async (key) => key
  assert.equal((await resolveModel(item, load)).key, '@console')
  globalThis.fetch = async () => Response.json({ models: [{ id: item.art }] })
  connect(config)
  assert.equal((await resolveModel(item, load)).key, 'sony_playstation-1')
  assert.equal(
    (
      await resolveModel(item, async (key) => {
        if (key === item.art) throw new Error('404')
        return key
      })
    ).key,
    '@console',
  )
  assert.equal(item.art, 'sony_playstation-1')
})
