import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import validator from 'gltf-validator'
import { checkRecipe, readLibrary, read, path } from '../generator/validate.js'
import { makeGLB } from '../generator/mesh.js'

test('Publiczny katalog zawiera wyłącznie dane o modelach', () => {
  const { models } = readLibrary()
  const catalog = read('catalog.json')
  assert.deepEqual(Object.keys(catalog).sort(), ['models', 'version'])
  assert.deepEqual(
    catalog.models.map((m) => m.id),
    [...models.keys()].sort(),
  )
  for (const row of catalog.models) {
    const { id, brand, model, type = 'Inny sprzęt', description = '', body } = models.get(row.id)
    assert.deepEqual(row, {
      id,
      brand,
      model,
      type,
      description,
      wide: body.width > body.height,
      bytes: readFileSync(path('models', id, 'model.glb')).length,
    })
  }
})
test('Zmiana koloru w JSON zmienia GLB, błędna wersja i położenie blokują generowanie', async () => {
  const model = {
    version: 1,
    id: 'demo_pilot',
    brand: 'Demo',
    model: 'Pilot',
    body: { width: 50, height: 80, depth: 12, color: '#403858', radius: 5 },
    front: [],
    back: [],
  }
  checkRecipe(model)
  assert.throws(() => checkRecipe({ ...model, version: 2 }))
  const part = { type: 'rect', x: model.body.width, y: 1, w: 3, h: 4, color: '#222222' }
  assert.throws(() => checkRecipe({ ...model, front: [part] }))
  const bytes = await makeGLB(model)
  model.body.color = '#d82b4b'
  assert.ok(!Buffer.from(bytes).equals(await makeGLB(model)))
})

test('Wszystkie modele są powtarzalne, samodzielne i zgodne z glTF 2.0', async () => {
  const io = new NodeIO()
  for (const spec of readLibrary().models.values()) {
    const bytes = readFileSync(path('models', spec.id, 'model.glb'))
    assert.ok(bytes.equals(await makeGLB(spec)), spec.id + ' wymaga przebudowy')
    const { issues } = await validator.validateBytes(new Uint8Array(bytes))
    assert.equal(
      issues.numErrors + issues.numWarnings,
      0,
      spec.id + ' ' + JSON.stringify(issues.messages),
    )
    const root = (await io.readBinary(new Uint8Array(bytes))).getRoot()
    assert.equal(root.getAsset().version, '2.0')
    assert.equal(root.listExtensionsRequired().length, 0)
    assert.ok(root.getDefaultScene())
    assert.deepEqual(
      root
        .listMeshes()
        .map((m) => m.getName())
        .sort(),
      ['Back', 'Edges', 'Front'],
    )
    for (const mesh of root.listMeshes()) {
      const primitive = mesh.listPrimitives()[0]
      const count = primitive.getAttribute('POSITION').getCount()
      assert.ok(count >= 4)
      assert.equal(primitive.getAttribute('NORMAL').getCount(), count)
      assert.equal(primitive.getAttribute('COLOR_0').getCount(), count)
      assert.equal(primitive.getIndices().getCount() % 3, 0)
    }
  }
})
