// What counts as a record – one rule for the workout pop-up, the summary and Postępy.
// • weight record: heavier than ever (assisted machine: less help than ever); reps-only / seconds exercises: more than ever
// • reps record (kg exercises): a weight done before, now for more reps than ever at that weight or heavier
//   (double progression mostly adds reps, so this is the usual progress). Drop sets don't count for reps records.
// A first time is never a record. Warm-up sets never count.
import { isAssisted } from './plan.js'

export const isWork = x => !!x && x.d && x.w != null && x.t !== 'w'

/** Earlier working sets as a running summary: lightest / heaviest weight and the most reps at each weight.
 *  Records of a long history are found in one pass (a plain list made every set compare with all earlier sets:
 *  ~1 s per year of history on a phone). Build with prevSets(list) or add sets as you go with addPrev. */
export function prevSets(list = []) {
  const P = { n: 0, minW: Infinity, maxW: -Infinity, reps: new Map() }
  for (const x of list) addPrev(P, x)
  return P
}
export function addPrev(P, x) {
  if (!x || !Number.isFinite(x.w)) return P
  P.n++
  if (x.w < P.minW) P.minW = x.w
  if (x.w > P.maxW) P.maxW = x.w
  const r = x.r || 0
  if (!(P.reps.get(x.w) >= r)) P.reps.set(x.w, r)
  return P
}
const summary = prev => (prev && prev.reps instanceof Map ? prev : prevSets(prev || []))

// x = one set, prev = earlier working sets of the same exercise (a list or prevSets()) → null | { kind: 'w', prev } | { kind: 'r', prev }
export function recordOf(x, prev, g) {
  const P = summary(prev)
  if (!isWork(x) || !P.n || !Number.isFinite(x.w)) return null
  const as = isAssisted(g)
  const bestW = as ? P.minW : P.maxW
  if (as ? x.w < bestW : x.w > bestW) return { kind: 'w', prev: bestW }
  if (g.unit !== 'kg' || x.t === 'd' || !(x.r > 0) || !P.reps.has(x.w)) return null
  let bestR = 0
  for (const [w, r] of P.reps) if ((as ? w <= x.w : w >= x.w) && r > bestR) bestR = r
  return x.r > bestR ? { kind: 'r', prev: bestR } : null
}

// the record of one workout for one exercise (vs earlier workouts only): a weight record first, else the most reps
export function bestRecord(sets, prev, g) {
  const P = summary(prev)
  let out = null
  for (const x of sets) {
    const r = recordOf(x, P, g)
    if (!r) continue
    const cand = { ...r, w: x.w, r: x.r ?? null }
    if (!out) { out = cand; continue }
    const as = isAssisted(g)
    if (cand.kind === 'w' && (out.kind !== 'w' || (as ? cand.w < out.w : cand.w > out.w))) out = cand
    else if (cand.kind === 'r' && out.kind === 'r' && (cand.r > out.r || (cand.r === out.r && (as ? cand.w < out.w : cand.w > out.w)))) out = cand
  }
  return out
}
