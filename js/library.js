import { idPart } from './ids.js'

export const defaults = ['calculator', 'console', 'phone', 'device']
export const validKey = (key) =>
  typeof key === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*_[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)
export function keyFor({ model3d, brand, model }) {
  const key = model3d || idPart(brand) + '_' + idPart(model)
  return validKey(key) ? key : ''
}
export function defaultFor(type) {
  const text = idPart(type || '')
  if (/konsol|console/.test(text)) return '@console'
  if (/telefon|phone|smartfon|komork/.test(text)) return '@phone'
  if (
    /kalkulator|calculator|^(naukowy|personalny|graficzny|biurowy|finansowy|kieszonkowy|programowalny)$/.test(
      text,
    )
  )
    return '@calculator'
  return '@device'
}
export function libraryURL(base, page) {
  if (typeof base !== 'string' || !base.trim()) throw Error('Brak adresu biblioteki')
  const url = new URL(base.trim(), page)
  if (!['http:', 'https:'].includes(url.protocol)) throw Error('Niepoprawny adres biblioteki')
  url.hash = ''
  url.search = ''
  if (!url.pathname.endsWith('/')) url.pathname += '/'
  return url
}
export async function fetchAsset(url, method, timeout) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      cache: 'no-cache',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
    if (!response.ok) throw Error('HTTP ' + response.status)
    return await response[method]()
  } finally {
    clearTimeout(timer)
  }
}
let base = null
let available = Promise.resolve(new Set())
const offline = globalThis.SHOOFLADA_OFFLINE
let browsingModels = false
export function connect(config, browsing = false) {
  browsingModels = browsing
  if (offline) {
    available = Promise.resolve(new Set(Object.keys(offline.meshes)))
    return
  }
  try {
    base = libraryURL(config.modelsBaseUrl, document.baseURI)
    if (browsingModels) return
    // Start loading the public catalog without delaying the local entries.
    available = fetchAsset(new URL('catalog.json', base), 'json', 3800)
      .then(({ models }) => new Set(models.map((m) => m?.id).filter(validKey)))
      .catch(() => new Set())
  } catch {
    base = null
    available = Promise.resolve(new Set())
  }
}
export function libraryPage(id) {
  return base && validKey(id) ? new URL('#' + id, base).href : ''
}
export function assetURL(key) {
  if (key.startsWith('@') && defaults.includes(key.slice(1)))
    return './defaults/' + key.slice(1) + '.glb'
  if (!base || !validKey(key)) throw Error('Niepoprawny klucz modelu')
  return new URL('models/' + key + '/model.glb', base)
}
const failures = new Set()
export async function resolveModel(d, load) {
  const key = d.art
  if (browsingModels) return { key, value: await load(key) }
  if (validKey(key) && (await available).has(key) && !failures.has(key)) {
    try {
      return { key, value: await load(key) }
    } catch {
      failures.add(key)
    }
  }
  // Keep the intended key in the entry. A reload will check the library again.
  const fallback = defaultFor(d.kind)
  return { key: fallback, value: await load(fallback) }
}
