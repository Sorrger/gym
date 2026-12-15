// One weaker workout (bad day, first one back after an injury, a workout during a break) must not pull the next
// suggestion down. Pure helpers shared by the coach (coach.js) and the prefill of a new workout (store.js).
// hist = earlier workouts of one exercise, newest first: [{ date, sets }] (sets = done sets, no warm-ups)
import { prefs, failNow } from './prefs'
import { hits } from './injury'
import { epley } from './metrics'

export const OFF = 0.05 // more than 5 % weaker than the workout before = an off day (8,8,8 → 7,7,7 is ~3 %: normal)

const working = x => x.t !== 'w' && x.t !== 'd'
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }

/** a day inside a break (prefs.pauses: injury, illness, holiday); with an exercise name an injury break only counts
 *  for the exercises it touches – the rest of the body was trained as usual */
/** inPause for a loop over many workouts: reads the settings once; no breaks at all → a function that says no */
export const pauseCheck = () => ((prefs.pauses || []).length ? inPause : () => false)
export function inPause(date, name = null) {
  return (prefs.pauses || []).some(p => p && date >= p.from && date <= (p.to || today()) && (!name || p.why !== 'injury' || hits(p, name)))
}

/** how strong a workout was, one number: average of the n best working sets (missing sets count as 0)
 *  kg: Epley e1RM (assisted machine: less help = stronger); reps / seconds: the value itself */
export function score(sets, unit, n, assist = false) {
  const vals = sets.filter(x => working(x) && x.w != null).map(x =>
    unit !== 'kg' ? x.w : epley(assist ? Math.max(1, 100 - x.w) : x.w, x.r ?? 0))
  if (!vals.length) return 0
  vals.sort((a, b) => b - a)
  const k = Math.max(1, n || vals.length)
  return vals.slice(0, k).reduce((a, b) => a + b, 0) / k
}

/** the working weight that was used for the most sets (tie → harder) */
function mainWeight(sets, assist) {
  const c = new Map()
  for (const x of sets) if (working(x)) c.set(x.w, (c.get(x.w) || 0) + 1)
  let best = null, cnt = 0
  for (const [w, k] of c) if (k > cnt || (k === cnt && (assist ? w < best : w > best))) { best = w; cnt = k }
  return best
}

/** the coach's "stuck" rule on a history (hist[0] = the workout just done): prefs.failN workouts in a row at the
 *  working weight at least 2 reps short of the bottom of the range and no more total reps than the time before */
export function stuck(hist, lo, assist = false) {
  if (!hist.length) return false
  const W = mainWeight(hist[0].sets, assist)
  const sum = a => a.reduce((t, r) => t + (r ?? 0), 0)
  const runs = hist.slice(0, failNow()).map(h => h.sets.filter(x => x.w === W && working(x)))
  // one rep short in one set (6, 6, 5 at 6-8) is a normal day, not a failure: at least 2 reps missing in total
  const short = a => a.reduce((t, x) => t + (x.r != null && x.r < lo ? lo - x.r : 0), 0)
  return runs.length === failNow() && runs.every(a => a.length && short(a) >= 2) &&
    runs.every((a, k) => !k || sum(runs[k - 1].map(x => x.r).slice(0, a.length)) <= sum(a.map(x => x.r).slice(0, runs[k - 1].length)))
}

/** which earlier workouts to build on: workouts during a break are left out (unless there is nothing else), and a
 *  single weaker last workout is skipped – unless the one before was also weaker (then it's a real drop) or the
 *  lighter weight was the coach's own "go lighter" advice. → { hist, skipped } (skipped = the workout left out) */
export function pickHistory(all, { unit, sets: n, lo = null, assist = false, name = null }) {
  const out = all.filter(h => !inPause(h.date, name))
  let hist = out.length ? out : all
  const paused = out.length && out.length < all.length ? all.find(h => inPause(h.date, name)) : null
  if (hist.length < 2) return { hist, skipped: null, paused }
  const s0 = score(hist[0].sets, unit, n, assist), s1 = score(hist[1].sets, unit, n, assist)
  if (!(s1 > 0 && s0 < s1 * (1 - OFF))) return { hist, skipped: null, paused }
  if (hist.length >= 3 && s1 < score(hist[2].sets, unit, n, assist) * (1 - OFF)) return { hist, skipped: null, paused } // two weaker in a row: real
  if (unit === 'kg' && lo != null && stuck(hist.slice(1), lo, assist)) return { hist, skipped: null, paused } // planned lighter
  return { hist: hist.slice(1), skipped: hist[0], paused }
}
