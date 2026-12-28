import { assetURL, fetchAsset } from './library.js'
// The standalone edition carries the very same catalog and GLB files in the HTML.
// In the normal edition Pages serves individual, directly editable JSON files.
const offline = globalThis.SHOOFLADA_OFFLINE
export async function json(file) {
  if (offline) return offline.files[file]
  const response = await fetch('./' + file, { cache: 'no-cache' })
  if (!response.ok) throw Error('Brak pliku ' + file)
  return response.json()
}
export async function binary(key) {
  if (!offline) return fetchAsset(assetURL(key), 'arrayBuffer', 7000)
  const bytes = Uint8Array.from(atob(offline.meshes[key]), (c) => c.charCodeAt(0))
  const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(decoded).arrayBuffer()
}
export function download(file, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.download = file
  a.href = url
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
