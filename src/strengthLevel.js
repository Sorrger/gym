// Strength level of the 4 big barbell lifts vs body weight (estimated 1-rep max ÷ body weight).
// The thresholds are rounded from the widely used strength standards (no study defines the levels); the app says
// "orientacyjnie". Only the classic barbell versions count – a Zercher squat, a rack pull or dumbbells would mislead.
import { byName } from './catalog'

export const LEVEL_NAMES = ['Początkujący', 'Nowicjusz', 'Średniozaawansowany', 'Zaawansowany', 'Elita']
// × body weight needed for levels 1…4 (level 0 below the first)
const STD = {
  squat: { m: [1, 1.5, 2, 2.5], f: [0.75, 1.1, 1.5, 2] },
  bench: { m: [0.75, 1, 1.5, 2], f: [0.4, 0.6, 0.9, 1.2] },
  deadlift: { m: [1.25, 1.75, 2.25, 3], f: [0.9, 1.3, 1.75, 2.3] },
  ohp: { m: [0.5, 0.65, 0.9, 1.15], f: [0.3, 0.45, 0.6, 0.8] }
}

/** exercise name (or key "name · label") → 'squat' | 'bench' | 'deadlift' | 'ohp' | null */
export function liftOf(name) {
  const c = byName(String(name || '').split(' · ')[0])
  if (!c || c.sel.eq !== 'bb') return null
  const id = c.base.id, s = c.sel
  if (id === 'squat') return s.v === 'back' ? 'squat' : null
  if (id === 'bench-press') return s.angle === 'flat' ? 'bench' : null
  if (id === 'deadlift') return s.v === 'floor' ? 'deadlift' : null
  if (id === 'ohp') return s.side !== 'one' && s.pos !== 'floor' ? 'ohp' : null
  return null
}

/** lift + 1RM (kg) + body weight (kg) + 'm' | 'f' → { lvl 0–4, name, ratio, next: { name, kg, ratio } | null } */
export function levelOf(lift, e1, bodyKg, sex = 'm') {
  const t = STD[lift]?.[sex === 'f' ? 'f' : 'm']
  if (!t || !(e1 > 0) || !(bodyKg > 0)) return null
  const ratio = e1 / bodyKg
  let lvl = 0
  while (lvl < t.length && ratio >= t[lvl]) lvl++
  const next = lvl < t.length ? { name: LEVEL_NAMES[lvl + 1], ratio: t[lvl], kg: Math.max(0, t[lvl] * bodyKg - e1) } : null
  return { lvl, name: LEVEL_NAMES[lvl], ratio, next }
}
