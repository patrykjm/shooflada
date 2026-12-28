import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { keyFor, defaults } from '../js/library.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { path, read } from './validate.js'
const catalog = read('catalog.json')
const files = {
  'catalog.json': catalog,
  'docs/example.json': read('docs/example.json'),
  'config.json': read('config.json'),
}
const meshes = {}
for (const id of catalog.items) {
  const url = 'collection/' + id + '.json'
  files[url] = read(url)
}
// Package only the models used in the collection.
const library = resolve(process.argv[3] || path('biblioteka'))
const localCatalog = resolve(library, 'catalog.json')
const known = new Set(
  existsSync(localCatalog)
    ? JSON.parse(readFileSync(localCatalog, 'utf8')).models.map((m) => m.id)
    : [],
)
const add = (key, file) => {
  meshes[key] = gzipSync(readFileSync(file), { level: 9 }).toString('base64')
}
for (const name of defaults) add('@' + name, path('defaults', name + '.glb'))
for (const id of [
  ...catalog.items.map((id) => 'collection/' + id + '.json'),
  'docs/example.json',
]) {
  const key = keyFor(files[id])
  if (known.has(key)) {
    const file = resolve(library, 'models', key, 'model.glb')
    if (existsSync(file)) add(key, file)
  }
}
const pack = JSON.stringify({ files, meshes }).replaceAll('<', '\\u003c')
const compiled = await build({
  entryPoints: [path('js/app.js')],
  bundle: true,
  format: 'iife',
  target: 'es2022',
  minify: true,
  write: false,
  legalComments: 'inline',
})
const text = (f) => readFileSync(path(f), 'utf8')
const font = text('vendor/font.css').replace(
  /url\(\.\/(.*?)\)/g,
  (_, name) =>
    'url(data:font/woff2;base64,' + readFileSync(path('vendor', name)).toString('base64') + ')',
)
const logo = 'data:image/svg+xml;base64,' + readFileSync(path('./js/logo.svg')).toString('base64')
const icon = 'data:image/png;base64,' + readFileSync(path('./js/favicon.png')).toString('base64')
const licenses = ['vendor/OFL-DM-Sans.txt', 'vendor/LICENSE-Three.txt'].map(text).join('\n')
const page = text('index.html')
  .replace(/<a class="sf-switch".*?<\/a>/, '')
  .replace('./js/favicon.png', icon)
  .replaceAll('./js/logo.svg', logo)
  .replace('<link rel="stylesheet" href="./vendor/font.css">', () => '<style>' + font + '</style>')
  .replace(
    '<link rel="stylesheet" href="./js/style.css">',
    () => '<style>' + text('js/style.css') + '</style>',
  )
  .replace(
    '<body>',
    () =>
      '<body>\n<!--' + licenses + '-->\n<script>globalThis.SHOOFLADA_OFFLINE=' + pack + '</script>',
  )
  .replace(
    '<script type="module" src="./js/app.js"></script>',
    () =>
      '<script>' + compiled.outputFiles[0].text.replaceAll('</script', '<\\/script') + '</script>',
  )
const destination = process.argv[2] || path('shooflada-offline.html')
writeFileSync(destination, page)
console.log(destination, Buffer.byteLength(page), 'B')
