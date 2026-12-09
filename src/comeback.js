// Coming back after time off or an injury: a short ramp of lighter workouts per exercise, then normal progression.
// Research (Dec 2026): trained strength barely drops in ~3 weeks off (Ogasawara 2011/2013, Travis 2022) and comes back
// fast, so longer gaps start lighter and build back over a few workouts; muscle strains are graded 1 (pain, strength
// normal) / 2 (clear strength loss, swelling) / 3 (rupture) – the worse, the slower; during rehab pain up to ~3/10
// that settles by the next morning is fine, more = don't progress (pain-monitoring model).
// Two independent reasons, the stricter one wins:
//  • time off: the real gap between workouts (any training), ≥ prefs.comebackGap days. A marked break is not needed
//    (prefs.comebackAuto); training other parts during a break means there was no gap.
//  • injury: a marked break with why 'injury' that hits the exercise (injury.js), ramp by severity, counted from its start.
// prefs.comeback = off → no ramps at all; prefs.comebackPace slow / normal / fast reshapes every ramp.
import { prefs } from './prefs'
import { isAssisted, incOf } from './plan'
import { lighter } from './gear'
import { hits } from './injury'
export { AREAS, SEVERITY, hits } from './injury'

// ramp = [start share, number of workouts incl. the last one, last share (default 100 %)]
const INJURY = { light: [0.8, 3], mid: [0.6, 5], hard: [0.5, 6] }
function gapShape(days) {
  if (days < (prefs.comebackGap ?? 14)) return null
  if (days < 28) return [0.9, 2]
  if (days < 56) return [0.8, 3]
  if (days < 120) return [0.7, 4]
  if (days < 240) return [0.6, 5]
  // very long breaks (Dec 2026): after ~8+ months a real part of the strength is gone (roughly 20–40 % after a year or
  // more), so the ramp starts lower and ends BELOW the old weight; normal double progression takes it from there
  if (days < 365) return [0.55, 6, 0.9]
  return [0.5, 6, 0.8]
}
/** the person's usual days between training days: median of the (up to) 6 newest gaps in `datesDesc` (training
 *  dates, newest first); null without any gap yet */
export function usualGap(datesDesc) {
  const g = []
  for (let i = 1; i < datesDesc.length && g.length < 6; i++) g.push(days(datesDesc[i], datesDesc[i - 1]))
  if (!g.length) return null
  g.sort((a, b) => a - b)
  return g[Math.floor(g.length / 2)]
}
/** is `off` days without training a break? At least prefs.comebackGap, and below 4 weeks also clearly longer than the
 *  person's usual rhythm (2×): someone who trains every ~2 weeks isn't "coming back" every time (Dec 2026).
 *  usual null = rhythm unknown (or a marked break) → only the gap setting counts */
export function isBreak(off, usual = null) {
  return off >= (prefs.comebackGap ?? 14) && (off >= 28 || !usual || off >= 2 * usual)
}
const ILL = [0.9, 2] // a marked illness of 5+ days: one easier workout, even when the gap itself is short
const r20 = v => Math.round(v * 20) / 20
/** the shares of the old weight, one per comeback workout, shaped by prefs.comebackPace */
export function ramp(shape, pace = prefs.comebackPace) {
  if (!shape) return []
  let [start, n, end = 1] = shape
  if (pace === 'slow') { start = Math.max(0.4, start - 0.1); n++ }
  if (pace === 'fast') { start += 0.1; n-- }
  if (start >= Math.min(0.95, end) || n < 2) return []
  return Array.from({ length: n }, (_, i) => r20(start + (end - start) * i / (n - 1)))
}
export const injuryRamp = sev => ramp(INJURY[sev] || INJURY.light)
export const illRamp = () => ramp(ILL)

const DAY = 864e5
const days = (a, b) => Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / DAY)
const addDay = d => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + 1); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }
const working = x => x.d && x.w != null && x.t !== 'w'
const trained = o => o.offApp || Object.values(o.ex || {}).some(a => (a || []).some(x => x.d))
const did = (o, key) => !o.deload && (o.ex?.[key] || []).some(working)

/** the comeback state of one exercise on `date` (self = id of the workout being planned, left out): null, or
 *  { pct, step, steps, injured, sev, pause, days, before } (before = done sets of the reference workout) */
export function comeback(g, date, list, self = null) {
  if (prefs.comeback === false) return null
  const key = g.key, name = g.name || g.key
  const earlier = list.filter(o => o.id !== self && o.date <= date)
  // workouts of this exercise since `from` (comeback steps); a painful one doesn't move on, every further one goes back a step
  /** @param {string} from @param {(o: any) => boolean} [pre] */
  const steps = (from, pre = undefined) => {
    let ok = 0, sore = 0
    for (const o of earlier) if (o.date >= from && !pre?.(o) && did(o, key)) { if (o.pain?.[key]) sore++; else ok++ }
    return Math.max(0, ok - Math.max(0, sore - 1))
  }
  const cands = []
  const add = (r, from, ref, extra, pre) => {
    if (!r.length || !ref) return
    const step = steps(from, pre)
    if (step < r.length) cands.push({ pct: r[step], step, steps: r.length, last: step === r.length - 1, before: ref.ex[key].filter(working), ...extra })
  }
  // time off: the newest gap between training days (or up to today) of at least comebackGap days, ended ≤ 120 days ago
  const dates = [...new Set(earlier.filter(trained).map(o => o.date))].sort().reverse()
  let next = date
  for (const [i, d] of dates.entries()) {
    if (d === next) continue
    if (days(next, date) > 120) break
    const off = days(d, next)
    const inGap = (prefs.pauses || []).filter(p => p && p.from <= next && (p.to || date) >= d), marked = inGap.length > 0
    // the rhythm before this gap; for the first gap ever the rhythm since (a marked break always counts)
    const shape = isBreak(off, marked ? null : usualGap(dates.slice(i)) ?? usualGap(dates)) ? gapShape(off) : null
    // a break marked "don't start lighter" keeps the weights for that time off
    if (inGap.some(p => p.light === false)) break
    if (shape && (prefs.comebackAuto !== false || marked)) {
      const ref = earlier.find(o => o.date <= d && did(o, key))
      add(ramp(shape), next, ref, { injured: false, sev: null, pause: null, days: off - 1, long: off >= 240 })
      break
    }
    next = d
  }
  // a marked illness (5+ days): the first workout after it a bit lighter, for everything
  for (const p of (prefs.pauses || []).filter(p => p && p.why === 'ill' && p.light !== false && p.from <= date && p.to && p.to < date)) {
    if (days(p.from, p.to) + 1 < 5 || days(p.to, date) > 30) continue
    const ref = earlier.find(o => o.date < p.from && did(o, key))
    add(ramp(ILL), addDay(p.to), ref, { injured: false, sev: null, pause: p, days: null, ill: true })
  }
  // injuries that touch this exercise, newest first, ignored half a year after they ended
  for (const p of (prefs.pauses || []).filter(p => p && p.why === 'injury' && p.light !== false && p.from <= date)) {
    if (days(p.to || date, date) > 180 || !hits(p, name)) continue
    // a workout already done when the break was saved (e.g. the one where it happened) is the "before"
    const pre = o => o.date < p.from || (p.t && (o.started || 0) < p.t)
    const ref = earlier.find(o => pre(o) && did(o, key))
    add(injuryRamp(p.sev), p.from, ref, { injured: true, sev: p.sev || 'light', pause: p, days: null }, pre)
  }
  if (!cands.length) return null
  // the stricter one; an injury keeps its pain note even when the time off is stricter
  const best = cands.sort((a, b) => a.pct - b.pct || (b.injured ? 1 : 0) - (a.injured ? 1 : 0))[0]
  const inj = cands.find(c => c.injured)
  return inj && !best.injured ? { ...best, injured: true, sev: inj.sev, pause: inj.pause } : best
}

const roundTo = (v, st) => Math.round(v / st) * st
function mainWeight(sets, assist) {
  const c = new Map()
  for (const x of sets) if (x.t !== 'd') c.set(x.w, (c.get(x.w) || 0) + 1)
  let best = null, cnt = 0
  for (const [w, k] of c) if (k > cnt || (k === cnt && (assist ? w < best : w > best))) { best = w; cnt = k }
  return best
}
/** the sets for a comeback step: kg → the share of the working weight before (assisted: more help) at the bottom of
 *  the range; reps / seconds → the share of the best value. → { sets, from, to } */
export function comebackSets(g, cb, lo) {
  const n = g.sets || 1
  if (g.unit === 'kg') {
    const assist = isAssisted(g), inc = incOf(g, prefs.stepKg), W0 = mainWeight(cb.before, assist)
    const w = cb.pct >= 1 ? W0 : assist ? W0 + Math.max(1, Math.round((1 - cb.pct) * 10)) * inc : Math.max(0, lighter(g, W0, roundTo(W0 * cb.pct, inc), inc))
    const r = lo ?? Math.max(...cb.before.map(x => x.r ?? 0))
    return { sets: Array.from({ length: n }, () => ({ w, r })), from: W0, to: w }
  }
  const best = Math.max(...cb.before.map(x => x.w)), v = cb.pct >= 1 ? best : Math.max(1, Math.round(best * cb.pct))
  return { sets: Array.from({ length: n }, () => ({ w: v })), from: best, to: v }
}
