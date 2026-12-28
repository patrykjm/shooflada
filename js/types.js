// Jedna lista dla obu galerii i obu edytorów. Przywrócenie typu nie wymaga migracji plików.
const types = [
  { name: 'Kalkulator', icon: 'calc' },
  { name: 'Databank', icon: 'databank' },
  { name: 'Translator', icon: 'translator' },
  { name: 'Pocket PC', icon: 'pocketPC' },
  { name: 'Telefon', icon: 'phone', hidden: true },
  { name: 'Konsola', icon: 'pad', hidden: true },
]
export const activeTypes = types.filter((t) => !t.hidden).map((t) => t.name)
const oldTypes = new Set([
  'naukowy',
  'personalny',
  'finansowy',
  'graficzny',
  'biurowy',
  'kieszonkowy',
  'programowalny',
])
export function deviceType(value) {
  const name = value?.trim() || ''
  const key = name.toLowerCase()
  if (oldTypes.has(key.replace(/^kalkulator\s+/, ''))) return 'Kalkulator'
  return types.find((t) => t.name.toLowerCase() === key)?.name ?? name
}
export function hiddenType(value) {
  return types.some((t) => t.hidden && t.name === deviceType(value))
}
export function typeIcon(name) {
  return types.find((t) => t.name === name)?.icon ?? 'box'
}
export function typeOptions(select, placeholder, current = '') {
  const value = deviceType(current)
  select.replaceChildren(new Option(placeholder, ''), ...activeTypes.map((k) => new Option(k, k)))
  if (value && !hiddenType(value) && !activeTypes.includes(value))
    select.add(new Option(value, value))
  select.value = hiddenType(value) ? '' : value
}
