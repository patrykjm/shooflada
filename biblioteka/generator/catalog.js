export function catalogRow({ id, brand, model, body, type = 'Inny sprzęt', description = '' }, bytes) {
  return { id, brand, model, type, description, wide: body.width > body.height, bytes }
}
export function catalogFor(rows) {
  return { version: 1, models: rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) }
}
