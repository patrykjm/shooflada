import { mkdirSync, statSync, existsSync, rmdirSync } from 'node:fs'
import { readLibrary, checkRecipe, path } from './validate.js'
import { catalogRow, catalogFor } from './catalog.js'
import { generateBytes } from './generate-model.js'
import { assertCurrent, serialize, saveFiles, localDirectory } from '../../generator/files.js'

export async function applyEdit({ action, before, value }) {
  if (!['create', 'update'].includes(action)) throw Error('Nieznana operacja.')
  checkRecipe(value)
  if (action === 'update') {
    checkRecipe(before)
    if (value.id !== before.id) throw Error('Zachowaj ID albo dodaj osobny model.')
  }
  const bytes = await generateBytes(value)
  const { models } = readLibrary()
  const { id } = value
  assertCurrent(models.get(id), action === 'create' ? null : before)
  const rows = [catalogRow(value, bytes.length)]
  for (const spec of models.values()) {
    if (spec.id !== id) rows.push(catalogRow(spec, statSync(path('models', spec.id, 'model.glb')).size))
  }
  const directory = path('models', id)
  localDirectory(path('models'))
  const createDir = !existsSync(directory)
  if (createDir) mkdirSync(directory)
  try {
    const json = path('models', id, 'model.json')
    const glb = path('models', id, 'model.glb')
    const changes = [
      [glb, bytes],
      [path('catalog.json'), serialize(catalogFor(rows))],
    ]
    if (action === 'create' || JSON.stringify(value) !== JSON.stringify(before))
      changes.unshift([json, serialize(value)])
    saveFiles(changes)
  } catch (error) {
    if (createDir) rmdirSync(directory)
    throw error
  }
  return { id, bytes: bytes.length }
}
