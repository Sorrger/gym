// Coming back after a break or an injury: a short ramp of lighter workouts per exercise, then normal progression.
// Sources (Dec 2026 research): trained strength barely drops in ~3 weeks off (Ogasawara 2011/2013, Travis 2022), it is
// regained fast ("muscle memory"), longer breaks → start lighter and build back over 2-4 weeks; muscle strains are
// graded 1 (pain, strength normal) / 2 (clear strength loss, swelling) / 3 (rupture) – the worse, the slower the
// loading; during rehab mild pain up to ~3/10 that settles by the next morning is fine, more = don't progress.
// Pure-ish: reads prefs.pauses and the workouts passed in; used by the coach (suggest/live) and the prefill.
import { prefs } from './prefs'
import { musclesOf } from './muscles'
import { isAssisted, incOf } from './plan'
import { lighter } from './gear'

// body areas of an injury → the muscles whose exercises load it (main or helping)
export const AREAS = [
  { k: 'shoulder', t: 'Bark', m: ['shoulders', 'reardelts', 'chest'] },
  { k: 'arm', t: 'Łokieć / nadgarstek', m: ['biceps', 'triceps', 'forearms'] },
  { k: 'chest', t: 'Klatka', m: ['chest'] },
  { k: 'back', t: 'Plecy', m: ['lats', 'upperback', 'traps'] },
  { k: 'lowback', t: 'Dół pleców', m: ['lowerback', 'glutes', 'hamstrings'] },
  { k: 'hip', t: 'Biodro / pachwina', m: ['glutes', 'adductors', 'hamstrings'] },
  { k: 'knee', t: 'Kolano', m: ['quads', 'adductors'] },
  { k: 'calf', t: 'Łydka / kostka', m: ['calves'] }
]
export const SEVERITY = [
  { k: 'light', t: 'Lekka', d: 'Boli, ale siła jest normalna' },
  { k: 'mid', t: 'Średnia', d: 'Wyraźnie słabsza siła, obrzęk lub siniak' },
  { k: 'hard', t: 'Poważna', d: 'Zerwanie, operacja albo nie da się ruszyć' }
]
// share of the weight from before the break, one entry per comeback workout of that exercise (then normal again)
const INJURY = { light: [0.8, 0.9, 1], mid: [0.6, 0.7, 0.8, 0.9, 1], hard: [0.5, 0.6, 0.7, 0.8, 0.9, 1] }
function breakRamp(days) {
  if (days < 14) return []
  if (days < 28) return [0.9, 1]
  if (days < 56) return [0.8, 0.9, 1]
  return [0.7, 0.8, 0.9, 1]
}
const DAY = 864e5
const span = (a, b) => Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / DAY) + 1
const working = x => x.d && x.w != null && x.t !== 'w'

/** does this injury touch the exercise? no area picked = the whole body */
export function hits(p, name) {
  if (p?.why !== 'injury') return false
  if (!p.area?.length) return true
  const { main, help } = musclesOf(name)
  const ms = new Set([...main, ...help])
  return AREAS.some(a => p.area.includes(a.k) && a.m.some(m => ms.has(m)))
}

/** the comeback state of one exercise on `date`: null, or
 *  { pct, step, steps, pause, injured, sev, during, before } (before = done sets of the last workout before the break) */
export function comeback(g, date, list) {
  const name = g.name || g.key
  const pauses = (prefs.pauses || []).filter(p => p && p.from <= date)
  // newest break first; a break more than half a year ago doesn't matter any more
  for (const p of [...pauses].sort((a, b) => (b.from > a.from ? 1 : -1))) {
    const end = p.to || date
    if (span(end, date) > 180) continue
    const during = !p.to || date <= p.to
    const injured = hits(p, name)
    const days = span(p.from, during ? date : p.to)
    let ramp = breakRamp(days)
    if (injured) {
      const inj = INJURY[p.sev] || INJURY.light
      ramp = Array.from({ length: Math.max(inj.length, ramp.length) }, (_, i) => Math.min(inj[i] ?? 1, ramp[i] ?? 1))
    }
    if (!ramp.length || (during && !injured)) continue
    // the last workout before the break is the reference
    const before = list.find(o => !o.deload && o.date < p.from && (o.ex?.[g.key] || []).some(working))
    if (!before) continue
    // comeback workouts so far: after the break (or during it, for the injured part); a painful one moves a step back
    let ok = 0, sore = 0
    for (const o of list) {
      if (o.deload || o.date <= (during ? '' : p.to) || o.date < p.from || o.date >= date) continue
      if (!(o.ex?.[g.key] || []).some(working)) continue
      if (o.pain?.[g.key]) sore++; else ok++
    }
    const step = Math.max(0, ok - sore)
    if (step >= ramp.length) return null
    return { pct: ramp[step], step, steps: ramp.length, pause: p, injured, sev: injured ? (p.sev || 'light') : null, during, before: before.ex[g.key].filter(working) }
  }
  return null
}

const roundTo = (v, st) => Math.round(v / st) * st
function mainWeight(sets, assist) {
  const c = new Map()
  for (const x of sets) if (x.t !== 'd') c.set(x.w, (c.get(x.w) || 0) + 1)
  let best = null, cnt = 0
  for (const [w, k] of c) if (k > cnt || (k === cnt && (assist ? w < best : w > best))) { best = w; cnt = k }
  return best
}
/** the sets for a comeback step: kg → the share of the working weight before the break (assisted: more help) at the
 *  bottom of the range; reps / seconds → the share of the best value. → { sets, from, to } */
export function comebackSets(g, cb, lo) {
  const n = g.sets || 1
  if (g.unit === 'kg') {
    const assist = isAssisted(g), inc = incOf(g, prefs.stepKg), W0 = mainWeight(cb.before, assist)
    const w = cb.pct >= 1 ? W0 : assist ? W0 + Math.max(1, Math.round((1 - cb.pct) * 10)) * inc : lighter(g, W0, roundTo(W0 * cb.pct, inc), inc)
    return { sets: Array.from({ length: n }, () => ({ w, r: lo })), from: W0, to: w }
  }
  const best = Math.max(...cb.before.map(x => x.w)), v = cb.pct >= 1 ? best : Math.max(1, Math.round(best * cb.pct))
  return { sets: Array.from({ length: n }, () => ({ w: v })), from: best, to: v }
}
