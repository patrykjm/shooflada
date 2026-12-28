import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import validator from 'gltf-validator'
import { read, checkRecipe, path } from './validate.js'
import { makeGLB } from './mesh.js'

export async function generateBytes(spec) {
  checkRecipe(spec)
  const bytes = await makeGLB(spec)
  const { issues } = await validator.validateBytes(bytes)
  if (issues.numErrors || issues.numWarnings)
    throw Error(spec.id + ' ' + JSON.stringify(issues.messages))
  return bytes
}
export async function generate(spec) {
  const bytes = await generateBytes(spec)
  await writeFile(path('models', spec.id, 'model.glb'), bytes)
  return bytes.length
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = process.argv[2]
  if (!/^[a-z0-9-]+_[a-z0-9-]+$/.test(id)) throw Error('Użycie: npm run model -- casio_fx-82ms')
  const spec = read('models/' + id + '/model.json')
  if (spec.id !== id) throw Error('ID modelu musi odpowiadać nazwie katalogu')
  console.log(id, await generate(spec), 'B')
}
