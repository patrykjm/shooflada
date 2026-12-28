import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { build } from 'esbuild'
import { path, read } from './validate.js'
const catalog = read('catalog.json')
const files = { 'catalog.json': catalog }
const meshes = {}
for (const { id } of catalog.models) {
  const file = 'models/' + id + '/model.json'
  files[file] = read(file)
  meshes[id] = gzipSync(readFileSync(path('models', id, 'model.glb')), { level: 9 }).toString(
    'base64',
  )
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
const font = text('../vendor/font.css').replace(
  /url\(\.\/(.*?)\)/g,
  (_, name) =>
    'url(data:font/woff2;base64,' +
    readFileSync(path('..', 'vendor', name)).toString('base64') +
    ')',
)
const logo = 'data:image/svg+xml;base64,' + readFileSync(path('../js/logo.svg')).toString('base64')
const icon = 'data:image/png;base64,' + readFileSync(path('../js/favicon.png')).toString('base64')
const licenses = ['vendor/OFL-DM-Sans.txt', 'vendor/LICENSE-Three.txt']
  .map((f) => text('../' + f))
  .join('\n')
const page = text('index.html')
  .replace(/<a class="sf-switch".*?<\/a>/, '')
  .replace('../js/favicon.png', icon)
  .replaceAll('../js/logo.svg', logo)
  .replace('<link rel="stylesheet" href="../vendor/font.css">', () => '<style>' + font + '</style>')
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
const destination = process.argv[2] || path('..', 'shooflada-modele-offline.html')
writeFileSync(destination, page)
console.log(destination, Buffer.byteLength(page), 'B')
