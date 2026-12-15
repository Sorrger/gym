// Monthly / yearly reports: what changed in one calendar month or year.
// Strength per exercise = best of the last 2 workouts in the period vs the last workout before it
// (no workout before → the first one in the period). Light weeks (deload) and warm-ups never count.
import { PLAN, isAssisted } from './plan'
import { sortedRaw as sorted, hasData, iso, minutesOf } from './store'
import { musclesOf, MUSCLE_NAMES } from './muscles'
import { historyGroups, gainsOf, avgPct, volumeOf, setsOf, recordsOf } from './stats'
import { weights, smooth } from './weight'
import { measures, PART } from './measures'
import { pad } from './dates'

const lastDay = (y, m) => new Date(y, m, 0).getDate() // m = 1..12

/** kind 'w' (key = the Monday 'YYYY-MM-DD'), 'm' (key 'YYYY-MM') or 'y' (key 'YYYY') → dates + neighbours */
export function periodOf(kind, key) {
  if (kind === 'w') {
    const at = n => { const d = new Date(key + 'T12:00'); d.setDate(d.getDate() + n); return iso(d) }
    return { kind, key, from: key, to: at(6), prev: at(-7), next: at(7) }
  }
  if (kind === 'y') {
    const y = +key
    return { kind, key, y, from: y + '-01-01', to: y + '-12-31', prev: String(y - 1), next: String(y + 1) }
  }
  const [y, m] = key.split('-').map(Number)
  const pm = m === 1 ? [y - 1, 12] : [y, m - 1], nm = m === 12 ? [y + 1, 1] : [y, m + 1]
  return { kind, key, y, m, from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(lastDay(y, m))}`, prev: `${pm[0]}-${pad(pm[1])}`, next: `${nm[0]}-${pad(nm[1])}` }
}
export const thisMonth = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1)
export const lastMonth = (d = new Date()) => periodOf('m', thisMonth(d)).prev
/** Monday of the week of d */
export const mondayOf = (d = new Date()) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return iso(x) }
/** last week's summary for Start, shown on Monday and Tuesday (null otherwise or when last week had no workouts):
 *  workouts vs the plan, sets, tonnes, records, the biggest strength gain, ± workouts vs the week before */
export function weekSummary(d = new Date()) {
  if ((d.getDay() + 6) % 7 > 1) return null
  const key = periodOf('w', mondayOf(d)).prev, R = report('w', key)
  if (!R.workouts) return null
  const top = [...R.ex].filter(e => !e.as && e.pct > 0.5).sort((a, b) => b.pct - a.pct)[0] || null
  return { key, from: R.p.from, to: R.p.to, workouts: R.workouts, sets: R.sets, vol: R.vol, records: R.records.length, top, diff: R.workouts - R.prev.workouts }
}
/** the report to show by default: the month that just ended in its first week, else the current one */
export const defaultMonth = (d = new Date()) => (d.getDate() <= 7 ? lastMonth(d) : thisMonth(d))

const real = s => s.finished && !s.offApp && hasData(s)
const inP = (p, s) => s.date >= p.from && s.date <= p.to

// totals of one period
function totals(p) {
  const list = sorted().filter(s => real(s) && inP(p, s))
  let vol = 0, sets = 0, mins = 0
  for (const s of list) {
    vol += volumeOf(s); sets += setsOf(s)
    mins += Math.min(240, minutesOf(s))
  }
  const weeks = new Set(list.map(s => { const d = new Date(s.date + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d) }))
  return { workouts: list.length, vol: Math.round(vol), sets, mins: Math.round(mins), weeks: weeks.size, list }
}

// strength change of every exercise done in the period (the shared rule in stats.js gainsOf)
function strengthOf(p) {
  return gainsOf(historyGroups(), p.from, p.to).map(e => ({ key: e.key, name: e.g.label ? e.g.name + ' · ' + e.g.label : e.g.name, unit: e.g.unit,
    as: isAssisted(e.g), from: e.from, to: e.to, pct: e.pct, day: e.d, i: e.i, main: musclesOf(e.g.name).main }))
}

// average change per muscle (main muscles of each exercise)
function byMuscle(ex) {
  const acc = {}
  for (const e of ex) for (const m of e.main) (acc[m] ||= []).push(e.pct)
  return Object.fromEntries(Object.entries(acc).map(([m, a]) => [m, { pct: Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10, n: a.length, name: MUSCLE_NAMES[m] }]))
}

function recordsIn(p) {
  const out = []
  for (const { g } of historyGroups()) for (const e of recordsOf(g.key, g)) if (e.date >= p.from && e.date <= p.to) out.push({ ...e, name: g.label ? g.name + ' · ' + g.label : g.name, unit: g.unit, as: isAssisted(g) })
  return out.sort((a, b) => b.date.localeCompare(a.date))
}

// body weight: average of the first vs the last (up to) 3 weigh-ins in the period (water after a cheat day left out,
// like on the Waga page)
function weightIn(p) {
  const l = smooth(weights.value).filter(x => !x.water && !x.odd && x.date >= p.from && x.date <= p.to)
  if (l.length < 2) return null
  const k = Math.min(3, Math.floor(l.length / 2)), avg = a => a.reduce((x, y) => x + y.kg, 0) / a.length
  const a = avg(l.slice(0, k)), b = avg(l.slice(-k))
  return { from: Math.round(a * 10) / 10, to: Math.round(b * 10) / 10, change: Math.round((b - a) * 10) / 10, n: l.length }
}

// circumferences: last value in the period vs the last one before it (or the first one in the period)
function measuresIn(p) {
  const out = []
  const all = measures.value
  for (const id of Object.keys(PART)) {
    const pts = all.filter(m => m.v[id] != null).map(m => ({ date: m.date, cm: m.v[id] }))
    const inside = pts.filter(x => x.date >= p.from && x.date <= p.to)
    if (!inside.length) continue
    const before = pts.filter(x => x.date < p.from).at(-1)
    const base = before || (inside.length > 1 ? inside[0] : null)
    if (!base) continue
    const now = inside.at(-1).cm
    out.push({ id, name: PART[id].name, up: PART[id].up, from: base.cm, to: now, change: Math.round((now - base.cm) * 10) / 10 })
  }
  return out
}

// which trainings, how often
function plansIn(list) {
  const c = {}
  for (const s of list) c[s.day] = (c[s.day] || 0) + 1
  return Object.entries(c).map(([d, n]) => ({ day: +d, n, name: PLAN[d]?.name || '?' })).sort((a, b) => b.n - a.n)
}

// per month of a year (workouts) for the yearly bar chart
function months(p) {
  if (p.kind !== 'y') return null
  return Array.from({ length: 12 }, (_, i) => totals(periodOf('m', p.y + '-' + pad(i + 1))).workouts)
}

/** everything a report page shows */
export function report(kind, key) {
  const p = periodOf(kind, key)
  const t = totals(p), prev = totals(periodOf(kind, p.prev))
  const ex = strengthOf(p)
  const avg = avgPct(ex)
  const recs = recordsIn(p)
  return {
    p, ...t, prev: { workouts: prev.workouts, vol: prev.vol, sets: prev.sets, mins: prev.mins },
    ex, up: ex.filter(e => e.pct > 0.5).length, down: ex.filter(e => e.pct < -0.5).length,
    avg, muscles: byMuscle(ex), records: recs, plans: plansIn(t.list),
    weight: weightIn(p), measures: measuresIn(p), months: months(p),
    empty: !t.workouts
  }
}

/** periods that have workouts, newest first (for the list of reports) */
export function reportList() {
  const ms = new Set(), ys = new Set()
  for (const s of sorted()) if (real(s)) { ms.add(s.date.slice(0, 7)); ys.add(s.date.slice(0, 4)) }
  return { months: [...ms].sort().reverse(), years: [...ys].sort().reverse() }
}
