// records of a workout – pure functions (no Vue), so the logic tests can check them; the rule is in src/recordRule.js
import { isAssisted, fmtVal } from '../../plan'
import { sorted } from '../../store'
import { recordOf, bestRecord, isWork } from '../../recordRule'

// workouts done before this one (earlier day, or earlier the same day)
export const before = s => sorted().filter(o => o.id !== s.id && (o.date < s.date || (o.date === s.date && o.started < s.started)))
const prevSets = (prevOnes, g) => prevOnes.flatMap(o => (o.ex?.[g.key] || []).filter(isWork))

// a set just ticked: a record against earlier workouts and the sets already ticked today? null = no (or the first time)
export function setRecord(s, g, si) {
  const prev = prevSets(before(s), g)
  if (!prev.length) return null
  ;(s.ex?.[g.key] || []).forEach((x, i) => { if (i !== si && isWork(x)) prev.push(x) })
  return recordOf((s.ex?.[g.key] || [])[si], prev, g)
}

// per group of the workout: done?, working sets, best today, best before, the record (if any, vs earlier workouts)
export function sessionRecords(s, groups) {
  const prevOnes = before(s)
  return groups.map(g => {
    const arr = s.ex?.[g.key] || []
    const work = arr.filter(isWork)
    const as = isAssisted(g)
    const prev = prevSets(prevOnes, g)
    const pick = v => (as ? Math.min(...v) : Math.max(...v))
    // light weeks never make records – the same rule as the records list (stats.recordsOf) and the live pop-up
    const rec = s.deload ? null : bestRecord(work, prev, g)
    return { ...g, as, done: arr.some(x => x.d), work, rec, pr: !!rec,
      max: work.length ? pick(work.map(x => x.w)) : null, prev: prev.length ? pick(prev.map(x => x.w)) : null }
  })
}

// texts for a record row: "62,5 kg" / "60 kg × 9" and "było 60 kg" / "było 60 kg × 8"
export const recVal = r => (r.rec ? fmtVal(r.rec.w, r.unit) + (r.rec.kind === 'r' || (r.unit === 'kg' && r.rec.r) ? ' × ' + r.rec.r : '') : '')
export const recWas = r => (!r.rec ? '' : r.rec.kind === 'r' ? 'było ' + fmtVal(r.rec.w, r.unit) + ' × ' + r.rec.prev
  : (r.as ? 'pomoc było ' : 'było ') + fmtVal(r.rec.prev, r.unit))
