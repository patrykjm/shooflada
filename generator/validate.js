import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import Ajv from 'ajv'
import { makeId } from '../js/ids.js'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const path = (...p) => join(root, ...p)
export const read = (file) => JSON.parse(readFileSync(path(file), 'utf8'))
const ajv = new Ajv({ strict: true })
const itemValidator = ajv.compile(read('schemas/collection.schema.json'))
function check(validator, data, label) {
  if (!validator(data))
    throw new Error(label + ' ' + ajv.errorsText(validator.errors, { separator: ' | ' }))
}
export function checkEntry(d) {
  check(itemValidator, d, d.id || 'Egzemplarz')
  const serial = Number(d.id.split('_')[0])
  if (!Number.isSafeInteger(serial) || serial < 1 || d.id !== makeId(serial, d.brand, d.model))
    throw Error('Nieprawidłowe ID egzemplarza ' + d.id)
  for (const n of d.notes) {
    const date = new Date(n.date)
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== n.date.slice(0, 10))
      throw Error('Błędna data notatki ' + d.id)
  }
  return serial
}
export function readLibrary() {
  const items = [],
    serials = new Set()
  for (const file of readdirSync(path('collection')).filter((name) => name.endsWith('.json'))) {
    const item = read('collection/' + file)
    const number = checkEntry(item)
    if (file !== item.id + '.json' || serials.has(number))
      throw Error('Sprawdź nazwę pliku i numer ' + file)
    serials.add(number)
    items.push(item)
  }
  items.sort((a, b) => parseInt(b.id) - parseInt(a.id))
  return { items }
}
