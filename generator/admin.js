import { readLibrary, checkEntry, path, read } from './validate.js'
import { assertCurrent, serialize, saveFiles } from './files.js'
import { checkValues } from '../js/collection.js'

export function applyEdit({ action, before, value }) {
  const config = read('config.json')
  const columns = config.customColumns ?? []
  if (action === 'columns') {
    assertCurrent(columns, before)
    checkValues(readLibrary().items, value)
    saveFiles([[path('config.json'), serialize({ ...config, customColumns: value })]])
    return { customColumns: value }
  }
  if (!['create', 'update', 'delete'].includes(action)) throw Error('Nieznana operacja.')
  const { items } = readLibrary()
  const creating = action === 'create',
    deleting = action === 'delete'
  if (!creating) checkEntry(before)
  if (!deleting) {
    checkEntry(value)
    checkValues([value], columns)
  }
  const id = creating ? value.id : before.id
  const current = items.find((item) => item.id === id)
  assertCurrent(current, creating ? null : before)
  const rest = items.filter((item) => item.id !== id)
  const changes = []
  if (!deleting) {
    const number = Number.parseInt(value.id, 10)
    if (!creating && number !== Number.parseInt(id, 10))
      throw Error('Nie zmieniaj numeru egzemplarza.')
    if (rest.some((item) => Number.parseInt(item.id, 10) === number))
      throw Error('Numer jest zajęty. Odśwież stronę.')
    rest.push(value)
    changes.push([path('collection', value.id + '.json'), serialize(value)])
  }
  const catalog = {
    version: 1,
    items: rest.map((item) => item.id).sort((a, b) => parseInt(b, 10) - parseInt(a, 10)),
  }
  changes.push([path('catalog.json'), serialize(catalog)])
  if (deleting || value.id !== id) changes.push([path('collection', id + '.json'), null])
  saveFiles(changes)
  return { id: deleting ? null : value.id }
}
