import test from 'node:test'
import assert from 'node:assert/strict'
import { checkColumns, checkValues, museumGroups, randomEntry } from '../js/collection.js'
import { checkEntry, read } from '../generator/validate.js'

const id = 'field_123456abcdef'
const country = { id, label: 'Kraj produkcji' }
const example = read('docs/example.json')

test('Stare wpisy, zera w numerze seryjnym i opcjonalne wartości', () => {
  for (const serialNumber of ['000012A', null, 'X-122']) {
    checkEntry({ ...example, serialNumber, customFields: { [id]: 'Japonia' } })
  }
  checkEntry(example)
  for (const invalid of [
    { serialNumber: 23 },
    { serialNumber: 'x'.repeat(101) },
    { customFields: { [id]: null } },
    { customFields: { [id]: 'X'.repeat(501) } },
    { customFields: { wrong: 'x' } },
    { customFields: JSON.parse('{"__proto__":"bad"}') },
  ]) {
    assert.throws(() => checkEntry({ ...example, ...invalid }))
  }
})
test('Kolumny mają unikalne nazwy i stabilne klucze', () => {
  checkColumns([])
  checkColumns([country])
  for (const column of [
    { id, label: 'Druga' },
    { id: 'model', label: 'Druga' },
    ...[' ', 'numer SERYJNY', 'Kraj  produkcji', 'Opis', 'A'.repeat(61)].map((label) => ({
      id: 'field_aabbccdd1100',
      label,
    })),
  ]) {
    assert.throws(() => checkColumns([country, column]))
  }
})
test('Można przemianować używaną kolumnę, ale usunąć tylko pustą', () => {
  const values = [{ ...example, customFields: { [id]: 'Japonia' } }]
  checkValues(values, [{ id, label: 'Państwo' }])
  checkValues([example], [])
  assert.throws(() => checkValues(values, []))
})
test('Dekady i lata w kolejności rosnącej, nieustalone na końcu, bez zmiany kolejności kolekcji', () => {
  const rows = [null, 2000, 1999, 1989, 1980, undefined, 1980].map((year, i) => ({
    id: String(i),
    year,
  }))
  const groups = museumGroups(rows)
  assert.deepEqual([...groups.keys()], [1980, 1990, 2000, null])
  assert.deepEqual(
    [...groups.values()].flat().map((x) => x.id),
    ['4', '6', '3', '2', '1', '0', '5'],
  )
  assert.equal(rows[0].year, null)
  assert.equal(museumGroups([]).size, 0)
})
test('Losowanie działa dla jednego urządzenia i unika bezpośrednich powtórek', () => {
  const a = { id: 'a' },
    b = { id: 'b' }
  assert.equal(randomEntry([], null), undefined)
  assert.equal(randomEntry([a], a.id), a)
  assert.equal(randomEntry([a, b], a.id), b)
})
