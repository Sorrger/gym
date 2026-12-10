// Polish number agreement: 1 trening · 2–4 treningi (not 12–14) · 5+ treningów; fractions (2,5) take the "many" form
export const pl = (n, one, few, many) => {
  const v = Math.abs(+n)
  if (!Number.isInteger(v)) return many
  return v === 1 ? one : v % 10 >= 2 && v % 10 <= 4 && (v % 100 < 12 || v % 100 > 14) ? few : many
}
/** the number with its word: cnt(3, 'seria', 'serie', 'serii') → '3 serie' */
export const cnt = (n, one, few, many) => n + ' ' + pl(n, one, few, many)
