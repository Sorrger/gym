// Monthly / yearly reports: what changed in one calendar month or year.
// Strength per exercise = best of the last 2 workouts in the period vs the last workout before it
// (no workout before → the first one in the period). Light weeks (deload) and warm-ups never count.
import { PLAN, isAssisted } from './plan'
import { sorted, hasData, iso } from './store'
import { musclesOf, MUSCLE_NAMES } from './muscles'
import { plansGroups, bestValue, volumeOf, setsOf, recordsOf } from './stats'
import { weights } from './weight'
import { measures, PART } from './measures'

const pad = n => String(n).padStart(2, '0')
const lastDay = (y, m) => new Date(y, m, 0).getDate() // m = 1..12

/** kind 'm' (key 'YYYY-MM') or 'y' (key 'YYYY') → dates + neighbours */
export function periodOf(kind, key) {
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
    if (s.started > 0 && s.updated > s.started) mins += Math.min(240, (s.updated - s.started) / 6e4)
  }
  const weeks = new Set(list.map(s => { const d = new Date(s.date + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d) }))
  return { workouts: list.length, vol: Math.round(vol), sets, mins: Math.round(mins), weeks: weeks.size, list }
}

// strength change of every exercise done in the period
function strengthOf(p) {
  const out = []
  const all = sorted().filter(s => real(s) && !s.deload).reverse() // oldest first
  for (const { g, d, i } of plansGroups(null)) {
    const pts = []
    for (const s of all) { const v = bestValue(g, s.ex?.[g.key]); if (v != null && v > 0) pts.push({ date: s.date, v }) }
    const inside = pts.filter(x => x.date >= p.from && x.date <= p.to)
    if (!inside.length) continue
    const before = pts.filter(x => x.date < p.from).at(-1)
    const base = before || (inside.length > 1 ? inside[0] : null)
    if (!base) continue
    const tail = (before ? inside : inside.slice(1)).slice(-2)
    const as = isAssisted(g)
    const now = as ? Math.min(...tail.map(x => x.v)) : Math.max(...tail.map(x => x.v))
    const pct = as ? (base.v / now - 1) * 100 : (now / base.v - 1) * 100
    out.push({ key: g.key, name: g.label ? g.name + ' · ' + g.label : g.name, unit: g.unit, as, from: base.v, to: now, pct: Math.round(pct * 10) / 10, day: d, i, main: musclesOf(g.name).main })
  }
  return out.sort((a, b) => b.pct - a.pct)
}

// average change per muscle (main muscles of each exercise)
function byMuscle(ex) {
  const acc = {}
  for (const e of ex) for (const m of e.main) (acc[m] ||= []).push(e.pct)
  return Object.fromEntries(Object.entries(acc).map(([m, a]) => [m, { pct: Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10, n: a.length, name: MUSCLE_NAMES[m] }]))
}

function recordsIn(p) {
  const out = []
  for (const { g } of plansGroups(null)) for (const e of recordsOf(g.key, g)) if (e.date >= p.from && e.date <= p.to) out.push({ ...e, name: g.label ? g.name + ' · ' + g.label : g.name, unit: g.unit, as: isAssisted(g) })
  return out.sort((a, b) => b.date.localeCompare(a.date))
}

// body weight: average of the first vs the last (up to) 3 weigh-ins in the period
function weightIn(p) {
  const l = weights.value.filter(x => x.date >= p.from && x.date <= p.to)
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
  const avg = ex.length ? Math.round(ex.reduce((a, e) => a + e.pct, 0) / ex.length * 10) / 10 : null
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
