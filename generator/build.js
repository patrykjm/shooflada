import { checkValues } from '../js/collection.js'
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { path, readLibrary, read } from './validate.js'
const { items } = readLibrary()
checkValues(items, read('config.json').customColumns ?? [])
const catalog = { version: 1, items: items.map((item) => item.id) }
await writeFile(path('catalog.json'), JSON.stringify(catalog, null, 2) + '\n')
console.log(items.length + ' egzemplarzy')
await mkdir(path('vendor'), { recursive: true })
const font = path('node_modules/@fontsource-variable/dm-sans')
for (const subset of ['latin', 'latin-ext', 'extra']) {
  const file = 'dm-sans-' + subset + '-wght-normal.woff2'
  await copyFile(font + '/files/' + file, path('vendor', file))
}
const css = await readFile(font + '/wght.css', 'utf8')
await writeFile(
  path('vendor/font.css'),
  css.replaceAll('DM Sans Variable', 'DM Sans').replaceAll('./files/', './'),
)
await copyFile(font + '/LICENSE', path('vendor/OFL-DM-Sans.txt'))
await copyFile(path('node_modules/three/LICENSE'), path('vendor/LICENSE-Three.txt'))
await build({
  entryPoints: [path('generator/three.js')],
  outfile: path('vendor/three.js'),
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  legalComments: 'inline',
})
