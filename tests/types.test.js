import test from 'node:test'
import assert from 'node:assert/strict'
import { activeTypes, deviceType, hiddenType, typeIcon } from '../js/types.js'
import { defaultFor } from '../js/library.js'

test('Lista typów działa także przed dodaniem pierwszego urządzenia danego typu', () => {
  assert.deepEqual(activeTypes, ['Kalkulator', 'Databank', 'Translator', 'Pocket PC'])
  for (const type of activeTypes) {
    assert.equal(deviceType(type), type)
    assert.equal(hiddenType(type), false)
  }
  assert.equal(new Set(activeTypes.map(typeIcon)).size, 4)
  assert.deepEqual(activeTypes.map(defaultFor), ['@calculator', '@device', '@device', '@device'])
})
test('Dawne podtypy są kalkulatorami, telefon i konsola pozostają ukryte', () => {
  for (const type of [
    'Naukowy',
    'Finansowy',
    'Personalny',
    'Graficzny',
    'Biurowy',
    'Kalkulator naukowy',
  ]) {
    assert.equal(deviceType(type), 'Kalkulator')
  }
  for (const type of ['Telefon', 'Konsola']) assert.ok(hiddenType(type))
  assert.equal(deviceType('Radio'), 'Radio')
})
