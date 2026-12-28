import {
  existsSync,
  lstatSync,
  readFileSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  realpathSync,
  rmSync,
} from 'node:fs'
import { dirname, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { root } from './validate.js'

export const serialize = (value) => JSON.stringify(value, null, 2) + '\n'
export function assertCurrent(current, before) {
  if (!isDeepStrictEqual(current ?? null, before)) {
    const error = new Error(
      'Dane na dysku zmieniły się lub ID jest już zajęte. Odśwież stronę przed kolejną zmianą.',
    )
    error.status = 409
    throw error
  }
}
export function localDirectory(dir) {
  const base = realpathSync(root)
  if (
    (realpathSync(dir) !== base && !realpathSync(dir).startsWith(base + sep)) ||
    lstatSync(dir).isSymbolicLink()
  )
    throw Error('Wymagany jest lokalny katalog projektu.')
}
function replace(file, content) {
  if (content === null) {
    if (existsSync(file)) unlinkSync(file)
    return
  }
  const temp = file + '.' + randomUUID() + '.tmp'
  try {
    writeFileSync(temp, content, { flag: 'wx' })
    renameSync(temp, file)
  } finally {
    rmSync(temp, { force: true })
  }
}
// Stage each replacement next to its target. Restore earlier files if a later write fails.
export function saveFiles(changes) {
  const previous = new Map()
  for (const [file] of changes) {
    localDirectory(dirname(file))
    if (existsSync(file) && !lstatSync(file).isFile()) throw Error('Nieprawidłowy plik docelowy.')
    previous.set(file, existsSync(file) ? readFileSync(file) : null)
  }
  const written = []
  try {
    for (const [file, data] of changes) {
      if (data !== null && previous.get(file)?.equals(Buffer.from(data))) continue
      replace(file, data)
      written.push(file)
    }
  } catch (error) {
    for (const file of written.reverse()) replace(file, previous.get(file))
    throw error
  }
}
