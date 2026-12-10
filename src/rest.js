// Rest between sets, per exercise (Ustawienia → Trening → Minutnik przerwy → "Według ćwiczenia").
// Research (NOTES "Rest per exercise"): 1 min costs reps on every exercise, 2 ≈ 3 min for reps on squat, leg extension,
// fly and bench (Rosa 2023, Senna 2011/2015, Miranda); 3+ min gave more strength and muscle than 1 min over weeks
// (Schoenfeld 2016, de Salles 2009 review) → multi-joint lifts longer, heavy sets (top of the range ≤ 6) longer still.
// Where the exercise sits in the workout does not change the rest it needs (exercise order changes only which lift
// gains most strength, Nunes 2021), so position is not used.
import { prefs } from './prefs'
import { rangeOf } from './plan'
import { musclesOf } from './muscles'

const TORSO = new Set(['chest', 'shoulders', 'lats', 'upperback'])
const BIG = new Set(['quads', 'glutes', 'hamstrings', 'chest', 'lats', 'upperback', 'shoulders'])
const ARMS = new Set(['triceps', 'biceps'])
/** multi-joint: two big muscles working as the main ones (squat, RDL, rows), or a torso muscle with the arms helping
 *  (presses, pull-ups, pulldowns); main/help can be passed for own exercises */
export function isCompound(name, mus = musclesOf(name)) {
  const main = mus.main || [], help = mus.help || []
  if (main.filter(m => BIG.has(m)).length >= 2) return true
  return main.some(m => TORSO.has(m)) && [...main, ...help].some(m => ARMS.has(m))
}
export const HEAVY_REPS = 6, HEAVY_EXTRA = 30
/** seconds of rest after a set of g ({ name, target }) */
export function restFor(g) {
  if (prefs.restAuto === false) return prefs.restSec
  const multi = isCompound(g?.name || g?.key || '')
  const r = rangeOf(g?.target)
  return (multi ? prefs.restMulti : prefs.restIso) + (multi && r && r.hi <= HEAVY_REPS ? HEAVY_EXTRA : 0)
}
