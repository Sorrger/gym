// streak flame: the flame grows with the number of weeks in a row
export const FLAMES = [
  { from: 0, lv: 0, c: 'var(--app-muted)', name: 'Brak serii' },
  { from: 1, lv: 1, c: '#ff9f0a', name: 'Iskra' },
  { from: 4, lv: 2, c: '#ff6b00', name: 'Płomień' },
  { from: 8, lv: 3, c: '#ff3b30', name: 'Pożar' },
  { from: 16, lv: 4, c: '#0a84ff', name: 'Niebieski ogień' },
  { from: 26, lv: 5, c: '#bf5af2', name: 'Legenda' }
]
/** @param {number} weeks */
export function flameLevel(weeks) {
  let f = FLAMES[0]
  for (const x of FLAMES) if ((weeks || 0) >= x.from) f = x
  return f
}
/** next level and how many weeks are left to it (null at the top) */
export function nextFlame(weeks) {
  const n = FLAMES.find(x => x.from > (weeks || 0))
  return n ? { ...n, left: n.from - (weeks || 0) } : null
}
