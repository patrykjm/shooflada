import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import Ajv from 'ajv'
import { idPart } from '../../js/ids.js'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const path = (...p) => join(root, ...p)
export const read = (file) => JSON.parse(readFileSync(path(file), 'utf8'))
const ajv = new Ajv({ strict: true })
const recipeValidator = ajv.compile(read('schemas/model.schema.json'))
function check(validator, data, label) {
  if (!validator(data))
    throw new Error(label + ' ' + ajv.errorsText(validator.errors, { separator: ' | ' }))
}
export function checkRecipe(recipe) {
  check(recipeValidator, recipe, recipe.id || 'Model')
  if (recipe.id !== idPart(recipe.brand) + '_' + idPart(recipe.model))
    throw Error('Nieprawidłowe ID modelu ' + recipe.id)
  const { width, height, radius, bottomRight = radius } = recipe.body
  if (recipe.body.hinge?.y >= height) throw Error('Zawias poza obudową')
  if (recipe.body.hinge && recipe.body.tiltPanel)
    throw Error('Wybierz zawias albo pochylenie panelu')
  let last = -1
  for (const [y, left, right = left] of recipe.body.outline || []) {
    if (y <= last || y >= height || 2 * Math.max(left, right) >= width)
      throw Error('Nieprawidłowy obrys obudowy ' + recipe.id)
    last = y
  }
  if (recipe.body.tiltPanel?.height > height) throw Error('Panel poza obudową')
  if (Math.max(radius, bottomRight) > Math.min(width, height) / 2)
    throw Error('Za duży promień ' + recipe.id)
  for (const side of ['front', 'back']) {
    for (const [i, p] of recipe[side].entries()) {
      if (p.x + (p.w || 1) > width || p.y + (p.h || 1) > height)
        throw Error(recipe.id + ' ' + side + '[' + i + '] poza obudową')
    }
  }
}
export function readLibrary() {
  const models = new Map()
  for (const dir of readdirSync(path('models'), { withFileTypes: true })) {
    if (!dir.isDirectory() || dir.name.startsWith('.')) continue
    const spec = read('models/' + dir.name + '/model.json')
    checkRecipe(spec)
    if (spec.id !== dir.name) throw Error('Błędny katalog ' + dir.name)
    models.set(spec.id, spec)
  }
  return { models }
}
