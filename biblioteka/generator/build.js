import { writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { path, readLibrary } from './validate.js'
import { generate } from './generate-model.js'

import { catalogFor, catalogRow } from './catalog.js'
const { models } = readLibrary()
const rows = []
for (const spec of models.values()) rows.push(catalogRow(spec, await generate(spec)))
const catalog = catalogFor(rows)
await writeFile(path('catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
console.log(catalog.models.length + ' modeli • walidacja Khronos OK')
