// What counts as a record – one rule for the workout pop-up, the summary, Postępy and the Strava description.
// • weight record: heavier than ever (assisted machine: less help than ever); reps-only / seconds exercises: more than ever
// • reps record (kg exercises): a weight done before, now for more reps than ever at that weight or heavier
//   (double progression mostly adds reps, so this is the usual progress). Drop sets don't count for reps records.
// A first time is never a record. Warm-up sets never count.
import { isAssisted } from './plan.js'

export const isWork = x => !!x && x.d && x.w != null && x.t !== 'w'

// x = one set, prev = earlier working sets of the same exercise → null | { kind: 'w', prev } | { kind: 'r', prev }
export function recordOf(x, prev, g) {
  if (!isWork(x) || !prev.length) return null
  const as = isAssisted(g)
  const ws = prev.map(p => p.w), bestW = as ? Math.min(...ws) : Math.max(...ws)
  if (as ? x.w < bestW : x.w > bestW) return { kind: 'w', prev: bestW }
  if (g.unit !== 'kg' || x.t === 'd' || !(x.r > 0) || !prev.some(p => p.w === x.w)) return null
  const reps = prev.filter(p => (as ? p.w <= x.w : p.w >= x.w)).map(p => p.r || 0)
  const bestR = Math.max(0, ...reps)
  return x.r > bestR ? { kind: 'r', prev: bestR } : null
}

// the record of one workout for one exercise (vs earlier workouts only): a weight record first, else the most reps
export function bestRecord(sets, prev, g) {
  let out = null
  for (const x of sets) {
    const r = recordOf(x, prev, g)
    if (!r) continue
    const cand = { ...r, w: x.w, r: x.r ?? null }
    if (!out) { out = cand; continue }
    const as = isAssisted(g)
    if (cand.kind === 'w' && (out.kind !== 'w' || (as ? cand.w < out.w : cand.w > out.w))) out = cand
    else if (cand.kind === 'r' && out.kind === 'r' && (cand.r > out.r || (cand.r === out.r && (as ? cand.w < out.w : cand.w > out.w)))) out = cand
  }
  return out
}
