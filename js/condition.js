// The state belongs to a physical item. Leaving it out means it has not been tested.
export const statusLabels = Object.freeze({
  working: 'Działa',
  intermittent: 'Przerywa',
  broken: 'Nie działa',
  untested: 'Niesprawdzony',
})

export function conditionOf(item) {
  return {
    status:
      typeof item.status === 'string' && Object.hasOwn(statusLabels, item.status)
        ? item.status
        : 'untested',
    power: typeof item.power === 'string' ? item.power.trim() : '',
  }
}

// Match "2 x AAA" and "2×AAA" alike, while keeping AA and AAA distinct.
const normalizePower = (value) =>
  value
    .toLowerCase()
    .replace(/×/g, 'x')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[\s-]/g, '')
export function matchesPower(power, search) {
  if (!power) return false
  const needle = normalizePower(search)
  const value = normalizePower(power)
  if (/^(?:[0-9]+x?)?a{2,4}$/.test(needle)) {
    const cells = value.match(/(?:[0-9]+x?)?a{2,}/g) || []
    return cells.some((cell) =>
      /^a/.test(needle) ? cell.replace(/^[0-9]+x?/, '') === needle : cell === needle,
    )
  }
  return value.includes(needle)
}
