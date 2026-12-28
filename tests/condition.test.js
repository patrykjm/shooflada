import test from 'node:test'
import assert from 'node:assert/strict'
import { checkEntry, read } from '../generator/validate.js'
import { conditionOf, matchesPower, statusLabels } from '../js/condition.js'

test('Wpisy bez nowych pól działają bez migracji i nie zmieniają się przy odczycie', () => {
  const old = read('docs/example.json')
  delete old.power
  delete old.status
  checkEntry(old)
  assert.deepEqual(conditionOf(old), { status: 'untested', power: '' })
  assert.equal('power' in old || 'status' in old, false)
})
test('Jeden stan na egzemplarz, opcjonalne zasilanie', () => {
  const example = read('docs/example.json')
  for (const status of Object.keys(statusLabels)) {
    for (const power of [null, '', '2 × AAA', '1 × LR44 + panel słoneczny', 'akumulator 3,7 V']) {
      const item = { ...example, status, power }
      checkEntry(item)
      assert.deepEqual(conditionOf(item), { status, power: power || '' })
    }
  }
  for (const fields of [
    { status: 'unknown' },
    { status: ['working', 'broken'] },
    { power: 12 },
    { power: '1'.repeat(181) },
  ]) {
    assert.throws(() => checkEntry({ ...example, ...fields }))
  }
})
test('Wyszukiwanie zasilania odróżnia AA od AAA i rozpoznaje znak mnożenia', () => {
  assert.ok(matchesPower('1 × LR44 + panel słoneczny', 'lr44'))
  assert.ok(matchesPower('1 × LR44 + panel słoneczny', 'sloneczny'))
  assert.ok(matchesPower('2 × AAA', '2xaaa'))
  assert.ok(matchesPower('2 × AA', 'aa'))
  assert.ok(!matchesPower('2 × AAA', 'aa'))
  assert.ok(!matchesPower('2 × AA', 'aaa'))
  assert.ok(!matchesPower('', 'AA'))
})
