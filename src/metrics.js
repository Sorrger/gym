// ONE definition of every basic number the app shows (owner, Dec 15 2026: "the same thing counted in different places
// must give the same value"). Screens and other modules never count sets, workouts, tonnes, minutes or the estimated
// max on their own – they call these. Period totals, records and strength live in stats.js on top of these;
// tests/logic/t13.mjs checks that every screen path gives the same numbers.
// Pure functions over stored workouts (no store / Vue imports, so store.js can use them too).
import { entriesOf, isAssisted } from './plan'

// ---- sets -------------------------------------------------------------------------------------------------------
/** a ticked set that counts as a set: warm-ups never (sets, the workout counts, muscles) */
export const isDoneSet = x => !!x && !!x.d && x.t !== 'w'
/** a ticked set with a value: tonnes, records, strength (isDoneSet + a weight / reps / seconds) */
export const isWorkSet = x => isDoneSet(x) && x.w != null
/** sets of one workout: n = ticked (warm-ups never), t = planned (warm-ups never) – "12/15 serii" everywhere */
export function setCounts(s) {
  let n = 0, t = 0
  for (const a of Object.values(s?.ex || {})) for (const x of a) if (x && x.t !== 'w') { t++; if (x.d) n++ }
  return { n, t }
}
/** ticked sets of one workout (warm-ups never) */
export const setsOf = s => setCounts(s).n

// ---- workouts ---------------------------------------------------------------------------------------------------
/** has at least one ticked set that counts (warm-ups alone are not a workout) */
export const isLogged = s => !!s && !s.offApp && Object.values(s.ex || {}).some(a => a.some(isDoneSet))
/** counts as a training: logged sets, or marked "done without the app" (streak, week strip, Regularność, challenge,
 *  every "N treningów") */
export const isWorkout = s => !!s && (!!s.offApp || isLogged(s))

// ---- tonnes -----------------------------------------------------------------------------------------------------
/** kg × reps of one workout (only kg exercises; an assisted machine's kg is help, not load) */
export function volumeOf(s) {
  const groups = entriesOf(s.day, s)
  const kg = new Set(groups.filter(g => g.unit === 'kg' && !isAssisted(g)).map(g => g.key))
  const inPlan = new Set(groups.map(g => g.key))
  let v = 0
  for (const [k, arr] of Object.entries(s.ex || {})) {
    // an exercise later removed from the plan still counts if it was done with kg × reps
    const count = kg.has(k) || (!inPlan.has(k) && !k.includes('wspomag') && arr.some(x => x.r != null))
    if (count) for (const x of arr) if (isWorkSet(x)) v += x.w * (x.r || 0)
  }
  return Math.round(v)
}

// ---- time -------------------------------------------------------------------------------------------------------
/** a workout longer than this was left open (forgotten "Zakończ"): its time counts nowhere */
export const MAX_MINUTES = 300

// ---- strength of one set ----------------------------------------------------------------------------------------
/** Epley: weight × (1 + reps / 30) – the one formula behind every strength number and estimated max */
export const epley = (w, r) => w * (1 + r / 30)
/** a set's estimated 1-rep max (Epley + reps in reserve); a true single is its own max. Sets over 10 reps say little
 *  about a single (Epley drifts), so they give 0 – the exercise page, strength level and max test all use this */
export function e1Of(x) {
  const r = +x.r, q = +(x.q || 0)
  if (!(x.w > 0) || !(r >= 1) || r > 10) return 0
  return r + q <= 1 ? x.w * (r + q === 1 && q ? 1.033 : 1) : epley(x.w, r + q)
}
