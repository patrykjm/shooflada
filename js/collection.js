// The keys stay stable when a collector changes a column's label.
const reserved = [
  'ID',
  'Marka',
  'Model',
  'Typ',
  'Rok produkcji',
  'Stan',
  'Zasilanie',
  'Numer seryjny',
  'Opis',
  'Krótki opis',
  'Notatki',
  'ID modelu 3D',
]
const normalized = (s) => s.trim().normalize('NFC').replace(/\s+/gu, ' ').toLocaleLowerCase('pl')

export function checkColumns(columns) {
  if (!Array.isArray(columns) || columns.length > 50)
    throw Error('Możesz dodać do 50 własnych kolumn.')
  const names = new Set(reserved.map(normalized))
  const ids = new Set()
  for (const column of columns) {
    if (
      !column ||
      typeof column.id !== 'string' ||
      !/^field_[a-f0-9]{12}$/.test(column.id) ||
      ids.has(column.id) ||
      Object.keys(column).length !== 2
    )
      throw Error('Niepoprawny identyfikator kolumny.')
    const { id, label } = column
    if (typeof label !== 'string' || !label.trim() || label.length > 60 || label !== label.trim())
      throw Error('Podaj nazwę kolumny o długości do 60 znaków.')
    if (names.has(normalized(label))) throw Error('Kolumna „' + label + '” już istnieje.')
    names.add(normalized(label))
    ids.add(id)
  }
  return ids
}

export function checkValues(items, columns) {
  const keys = checkColumns(columns)
  for (const item of items) {
    for (const key of Object.keys(item.customFields || {})) {
      if (!keys.has(key))
        throw Error(
          'Egzemplarz ' + item.id + ' używa tej kolumny. Sprawdź config.json i odśwież panel.',
        )
    }
  }
}

export function museumGroups(items) {
  const sorted = [...items].sort(
    (a, b) =>
      (a.year ?? Infinity) - (b.year ?? Infinity) || parseInt(a.id, 10) - parseInt(b.id, 10),
  )
  const groups = new Map()
  for (const item of sorted) {
    const decade = item.year ? Math.floor(item.year / 10) * 10 : null
    if (!groups.has(decade)) groups.set(decade, [])
    groups.get(decade).push(item)
  }
  return groups
}

export function randomEntry(items, previous) {
  const pool = items.length > 1 ? items.filter((d) => d.id !== previous) : items
  return pool[Math.floor(Math.random() * pool.length)]
}
