export const idPart = (s) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/\+/g, ' plus ')
    .replace(/[^a-z0-9]+/gu, '-')
    .replace(/^-|-$/g, '')
export function makeId(number, make, model) {
  return [String(number).padStart(3, '0'), idPart(make), idPart(model)].join('_')
}
