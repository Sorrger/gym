import { fmtVol } from './units'
// Numbers for the Progress tab (overview + per plan)
import { PLAN, FREE, isAssisted, entriesOf, rangeOf, unitOfKey, visiblePlans } from './plan'
import { prefs } from './prefs'
import { sortedRaw as sorted, dataRev, iso } from './store'
import { musclesOf } from './muscles'
import { weights } from './weight'
import { bestRecord, isWork, prevSets, addPrev } from './recordRule'
import { pauseCheck } from './offday'

// results are kept until finished workouts change (store.dataRev) or the day changes; taps in an open workout don't
// recompute the Progress tab. Off until enableStatsCache() (the logic tests change workouts directly, without saving).
let cacheOn = false
export const enableStatsCache = (on = true) => { cacheOn = on }
export function memo(fn) {
  const c = new Map(); let at = ''
  return (...a) => {
    if (!cacheOn) return fn(...a)
    const now = dataRev.value + '|' + iso(new Date())
    if (now !== at) { c.clear(); at = now }
    const k = JSON.stringify(a)
    if (!c.has(k)) c.set(k, fn(...a))
    return c.get(k)
  }
}

const ticked = s => Object.values(s.ex || {}).some(a => a.some(x => x.d))
const daysAgoIso = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }

// kg × reps of one workout (only kg exercises)
export function volumeOf(s) {
  // assisted machine kg is help, not load → not volume
  const kg = new Set(entriesOf(s.day, s).filter(g => g.unit === 'kg' && !isAssisted(g)).map(g => g.key))
  let v = 0
  const inPlan = new Set(entriesOf(s.day, s).map(g => g.key))
  for (const [k, arr] of Object.entries(s.ex || {})) {
    // an exercise later removed from the plan still counts if it was done with kg × reps
    const count = kg.has(k) || (!inPlan.has(k) && !k.includes('wspomag') && arr.some(x => x.r != null))
    if (count) for (const x of arr) if (x.d && x.w != null && x.t !== 'w') v += x.w * (x.r || 0)
  }
  return Math.round(v)
}
export const setsOf = s => Object.values(s.ex || {}).reduce((a, arr) => a + arr.filter(x => x.d && x.t !== 'w').length, 0)

// every record of one exercise, oldest first (same rule as the workout pop-up, src/recordRule.js): { kind, w, r, prev, date }
// light weeks (deload) never make records, but their sets still count as history
function recordsOf_(key, g) {
  const out = [], prev = prevSets()
  for (const s of sorted().reverse()) {
    const sets = (s.ex?.[key] || []).filter(isWork)
    if (!sets.length) continue
    const rec = s.deload ? null : bestRecord(sets, prev, g)
    if (rec) out.push({ ...rec, date: s.date, id: s.id })
    for (const x of sets) addPrev(prev, x)
  }
  return out
}
export const recordsOf = memo((key, g) => recordsOf_(key, g))
// each exercise once, even when it is in two plans (e.g. pull-up learning)
export function plansGroups(day) {
  const plans = day == null ? PLAN.map((_, i) => i) : [day], seen = new Set(), out = []
  for (const d of plans) entriesOf(d, 'all').forEach((g, i) => { if (!seen.has(g.key)) { seen.add(g.key); out.push({ g, d, i }) } })
  // all trainings: exercises that were only ever added during a workout (incl. workouts without a plan) count too
  if (day == null) extraGroups().forEach((g, i) => { if (!seen.has(g.key)) { seen.add(g.key); out.push({ g, d: FREE, i }) } })
  return out
}
/** plansGroups(null) + every exercise ever logged that is no longer in any plan (d/i = null): past reports, records and
 *  badges must not lose an exercise because the plan changed later */
function historyGroups_() {
  const out = plansGroups(null), seen = new Set(out.map(x => x.g.key))
  for (const s of sorted()) for (const [k, arr] of Object.entries(s.ex || {})) {
    if (seen.has(k) || !arr.some(x => x.d && x.w != null)) continue
    seen.add(k); out.push({ g: { key: k, name: k.split(' · ')[0], label: k.split(' · ')[1] || null, unit: unitOfKey(k, arr), target: null }, d: null, i: null })
  }
  return out
}
export const historyGroups = memo(() => historyGroups_())
/** exercises added during workouts (session.extra) that are not in any training of the plan, oldest first – stable
 *  indices for /exercise/-1/:i */
export function extraGroups() {
  const inPlan = new Set(PLAN.flatMap((_, d) => entriesOf(d, 'all').map(g => g.key))), seen = new Set(), out = []
  for (const s of sorted().slice().reverse()) {
    if (!s.extra?.length) continue
    for (const g of entriesOf(s.day, s)) if (g.ex >= (PLAN[s.day]?.ex.length || 0) && !inPlan.has(g.key) && !seen.has(g.key)) { seen.add(g.key); const { ex: _ex, ...rest } = g; out.push(rest) }
  }
  return out
}
// new records in a period (days = null → all time)
function prEvents_(day = null, days = null) {
  const cut = days ? daysAgoIso(days) : ''
  return plansGroups(day).reduce((n, { g }) => n + recordsOf(g.key, g).filter(e => e.date >= cut).length, 0)
}
// records of one plan in the last `days` (plan page): exercises whose best in the window beat everything before
function prCount_(day = null, days = 30) {
  const cut = daysAgoIso(days)
  return plansGroups(day).filter(({ g }) => recordsOf(g.key, g).some(e => e.date >= cut)).length
}

// "strength" of one exercise in one workout: kg → estimated 1-rep max (Epley: kg × (1 + reps/30)) of the best set,
// reps/seconds → the best value. Compared only with itself, so units never mix.
export function bestValue(g, arr) {
  const done = (arr || []).filter(x => x.d && x.w != null && x.t !== 'w')
  if (!done.length) return null
  if (g.unit !== 'kg') return Math.max(...done.map(x => x.w))
  const lo = rangeOf(g.target)?.lo || 6
  if (isAssisted(g)) return Math.min(...done.map(x => x.w)) // less help = stronger
  return Math.max(...done.map(x => x.w * (1 + (x.r ?? lo) / 30)))
}

// one comparable "strength" number per exercise and workout, so different exercises can be averaged fairly:
// kg → estimated 1-rep max (Epley); assisted machine → (body weight − help) × Epley (more = stronger);
// reps without weight → 1 + reps/30 (the same Epley step as with a bar: 8 → 10 reps ≈ +5 %, not +25 %);
// seconds held → 1 + s/90 (20 → 30 s ≈ +9 %). Raw values (bestValue) stay for showing numbers.
let bodyKg = () => weights.value.at(-1)?.kg ?? null
export const setBodyKg = fn => { bodyKg = fn }
export function strengthVal(g, arr) {
  const done = (arr || []).filter(x => x.d && x.w != null && x.t !== 'w' && x.t !== 'd')
  if (!done.length) return null
  if (g.unit === 's') return Math.max(...done.map(x => 1 + x.w / 90))
  if (g.unit !== 'kg') return Math.max(...done.map(x => 1 + x.w / 30))
  const lo = rangeOf(g.target)?.lo || 6
  if (isAssisted(g)) { const bw = bodyKg() || 75; return Math.max(...done.map(x => Math.max(bw * 0.2, bw - x.w) * (1 + (x.r ?? lo) / 30))) }
  return Math.max(...done.map(x => x.w * (1 + (x.r ?? lo) / 30)))
}

/** % change per exercise between a base and the end of a period (same rule everywhere: Postępy, plan pages, reports):
 *  base = the last workout before `from` (none → the first one inside); now = the better of the last 2 inside.
 *  groups = [{ g, d, i }], from/to = 'YYYY-MM-DD' ('' / null = open). Light weeks and warm-ups never count. */
export const CALIB = 2
export function gainsOf(groups, from = '', to = '9999') {
  const all = sorted().filter(s => ticked(s) && !s.deload && !s.easy && !s.offApp).reverse(), out = [], inPause = pauseCheck()
  for (const { g, d, i } of groups) {
    const pts = []
    // light on purpose (comeback ramp) or trained around an injury / during a break: not a strength measure
    for (const s of all) { const v = s.ramp?.[g.key] || inPause(s.date, g.key) ? null : strengthVal(g, s.ex?.[g.key]); if (v != null && v > 0) pts.push({ date: s.date, v, raw: bestValue(g, s.ex?.[g.key]) }) }
    // the first CALIB workouts of an exercise are finding the working weight, not getting stronger: the base is the
    // best of them and the % starts after them (else a too-light first try reads as +30% in two workouts)
    if (pts.length <= CALIB) continue
    const calib = pts.slice(0, CALIB).reduce((a, b) => (b.v > a.v ? b : a)), after = pts.slice(CALIB)
    const inside = after.filter(x => x.date >= (from || '') && x.date <= to)
    if (!inside.length) continue
    const prev = from ? after.filter(x => x.date < from).at(-1) : null
    const base = prev || calib
    const tail = inside.slice(-2), best = tail.reduce((a, b) => (b.v > a.v ? b : a))
    out.push({ key: g.key, g, d, i, from: base.raw, to: best.raw, pct: Math.round((best.v / base.v - 1) * 1000) / 10 })
  }
  return out.sort((a, b) => b.pct - a.pct)
}
export const avgPct = ex => (ex.length ? Math.round(ex.reduce((a, e) => a + e.pct, 0) / ex.length * 10) / 10 : null)

// strength index of a plan per workout: average of every exercise vs its first workout (100 = start)
function strength_(day) {
  const groups = entriesOf(day, 'all')
  // deload weeks are lighter on purpose: they don't count for the strength index
  const list = sorted().filter(s => s.day === day && ticked(s) && !s.deload && !s.easy).reverse() // oldest first
  const first = {}, last = {}, prev = {}, seen = {}, inPause = pauseCheck()
  const index = []
  for (const s of list) {
    const rel = []
    for (const g of groups) {
      const v = s.ramp?.[g.key] || inPause(s.date, g.key) ? null : strengthVal(g, s.ex?.[g.key])
      if (v == null) continue
      // first CALIB workouts = finding the weight: the start is their best, they count as 100
      seen[g.key] = (seen[g.key] || 0) + 1
      if (seen[g.key] <= CALIB) first[g.key] = Math.max(first[g.key] ?? 0, v)
      prev[g.key] = last[g.key]; last[g.key] = v
      rel.push(seen[g.key] <= CALIB ? 1 : first[g.key] > 0 ? v / first[g.key] : 1)
    }
    if (rel.length) index.push(rel.reduce((a, b) => a + b, 0) / rel.length * 100)
  }
  // exercises that went up last time (vs the time before)
  let up = 0, tracked = 0
  for (const g of groups) {
    if (last[g.key] == null || prev[g.key] == null) continue
    tracked++
    if (last[g.key] > prev[g.key]) up++
  }
  // the headline number = the same rule as everywhere else (each exercise: first workout vs the better of the last 2)
  const gain = avgPct(gainsOf(groups.map((g, i) => ({ g, d: day, i }))))
  return { index, gain, up, tracked }
}

function planSummary_(day) {
  const list = sorted().filter(s => s.day === day && ticked(s))
  const vols = list.slice(0, 8).map(volumeOf).reverse()
  const n = vols.length, hi = Math.max(1, ...vols)
  const st = strength(day)
  const idx = st.index.slice(-8), lo = Math.min(...idx), hi2 = Math.max(...idx, lo + 0.0001)
  return { last: list[0] || null, count: list.length, prs: prCount(day, 30), vol: n ? vols[n - 1] : 0,
    gain: st.gain, up: st.up, tracked: st.tracked,
    sbars: idx.map(v => Math.round(30 + (v - lo) / (hi2 - lo) * 70)),
    volDiff: n > 1 && vols[n - 2] ? Math.round((vols[n - 1] / vols[n - 2] - 1) * 100) : null,
    bars: vols.map(v => Math.max(6, Math.round(v / hi * 100))) }
}

// newest records (all plans), ONE row per exercise (its newest record) – double progression makes a reps record
// almost every workout, so a plain list of events was the same few exercises over and over.
// [{ key, name, label, unit, kind, w, r, prev, date, day, i, as, n }] – n = records of that exercise in the period,
// i = index in entriesOf(day, 'all')
function recentPRs_(limit = 5, days = null) {
  return prBoard(days).filter(x => x.n > 0).slice(0, limit).map(x => ({ ...x.last, key: x.key, name: x.name, label: x.label, unit: x.unit, day: x.day, i: x.i, as: x.as, n: x.n, best: x.best }))
}
// every exercise with at least one record, newest record first: its best set ever (heaviest – assisted: least help –
// and the most reps at it), the newest record, records in the period (days = null → all) and ever
function prBoard_(days = null) {
  const cut = days ? daysAgoIso(days) : '', out = []
  for (const { g, d, i } of historyGroups()) {
    const recs = recordsOf(g.key, g)
    if (!recs.length) continue
    const as = isAssisted(g), last = recs[recs.length - 1]
    let best = null
    for (const s of sorted()) for (const x of (s.ex?.[g.key] || []).filter(isWork)) {
      if (!best || (as ? x.w < best.w : x.w > best.w) || (x.w === best.w && (x.r || 0) > (best.r || 0))) best = { w: x.w, r: x.r ?? null, date: s.date }
    }
    out.push({ key: g.key, name: g.name, label: g.label, unit: g.unit, as, day: d, i, best,
      last: { kind: last.kind, w: last.w, r: last.r, prev: last.prev, date: last.date }, n: recs.filter(e => e.date >= cut).length, total: recs.length })
  }
  return out.sort((a, b) => b.last.date.localeCompare(a.last.date))
}
// workouts per week (Mon–Sun), oldest first, last n weeks incl. this one; marks "done without the app" count too
function weekly_(n = 8) {
  const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const all = sorted().filter(s => ticked(s) || s.offApp)
  return Array.from({ length: n }, (_, k) => {
    const a = new Date(mon); a.setDate(mon.getDate() - (n - 1 - k) * 7)
    const b = new Date(a); b.setDate(a.getDate() + 7)
    const from = iso(a), to = iso(b)
    return { from, to, n: all.filter(s => s.date >= from && s.date < to).length, label: a.getDate() + '.' + String(a.getMonth() + 1).padStart(2, '0'), now: k === n - 1 }
  })
}
// trainings a week that count as a full week (streak, Start week strip, Postępy bars): the person's choice, else the
// whole plan (prefs.streakWeek 0) – ready programs set it to their days a week (FBW: 2 trainings, 3 a week)
export const weekGoal = () => prefs.streakWeek || visiblePlans().length || 1
// average trainings per finished week in the period (days = null → since the first week with a workout)
function weekAvg_(days = null) {
  const first = sorted().filter(s => ticked(s) || s.offApp).at(-1)?.date
  if (!first) return null
  const weeks = days ? Math.ceil(days / 7) : Math.ceil((Date.now() - Date.parse(first + 'T12:00')) / 6048e5) + 1
  const past = weekly(weeks + 1).slice(0, -1).filter(w => w.to > first)
  return past.length ? past.reduce((a, w) => a + w.n, 0) / past.length : null
}
// overall strength trend: every workout (all plans) vs each exercise's first workout, averaged over the last 4 workouts
function strengthTrend_(max = 16) {
  const first = {}, per = [], inPause = pauseCheck()
  for (const s of sorted().filter(s => ticked(s) && !s.deload).reverse()) {
    const rel = []
    for (const g of entriesOf(s.day, s)) {
      const v = s.ramp?.[g.key] || inPause(s.date, g.key) ? null : strengthVal(g, s.ex?.[g.key])
      if (v == null) continue
      if (first[g.key] == null) first[g.key] = v
      rel.push(first[g.key] > 0 ? v / first[g.key] : 1)
    }
    if (rel.length) per.push(rel.reduce((a, b) => a + b, 0) / rel.length * 100)
  }
  const roll = per.map((_, i) => { const w = per.slice(Math.max(0, i - 3), i + 1); return w.reduce((a, b) => a + b, 0) / w.length })
  return roll.slice(-max)
}

// period stats, days = null → all time; records = the same count as the Rekordy list (every exercise ever done)
function overview_(days = null) {
  const cut = days ? daysAgoIso(days) : ''
  const list = sorted().filter(s => s.date >= cut && ticked(s))
  return { workouts: list.length, sets: list.reduce((a, s) => a + setsOf(s), 0), vol: list.reduce((a, s) => a + volumeOf(s), 0), prs: prBoard(days).reduce((a, x) => a + x.n, 0) }
}

// sets per muscle (main = 1, helping = ½): all time when days = null
function muscleSets_(days = null) {
  const cut = days ? daysAgoIso(days) : '', out = {}
  for (const s of sorted()) {
    if (s.date < cut) continue
    const perEx = {}
    for (const [k, arr] of Object.entries(s.ex || {})) {
      const base = k.split(' · ')[0], n = arr.filter(x => x.d && x.t !== 'w').length
      perEx[base] = Math.max(perEx[base] || 0, n)
    }
    for (const [base, n] of Object.entries(perEx)) {
      const m = musclesOf(base)
      m.main.forEach(x => (out[x] = (out[x] || 0) + n))
      m.help.forEach(x => (out[x] = (out[x] || 0) + n / 2))
    }
  }
  return out
}
// distinct plans (Push, Pull…) trained at least once, all time
export const plansDone = (days = null) => { const cut = days ? daysAgoIso(days) : ''; return new Set(sorted().filter(s => s.date >= cut && ticked(s) && !PLAN[s.day]?.hidden).map(s => s.day)).size }

// sets per muscle per week in a period (days = null → all time)
function muscleWeek_(days = null) {
  const out = muscleSets(days)
  // average over the weeks actually trained (a new user with 2 weeks of data is not divided by 4)
  const first = sorted().filter(ticked).map(s => s.date).sort()[0]
  const span = first ? Math.ceil((Date.now() - new Date(first + 'T00:00').getTime()) / 864e5 + 1) : days
  const weeks = Math.max(1, (days ? Math.min(days, span) : span) / 7)
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v / weeks * 10) / 10]))
}

export const fmtTon = v => fmtVol(v) // kg × reps: tonnes in kg, thousands of lb in lb

// sets per muscle in one week of the plan (same weighting as muscleSets: main 1, helping ½)
export function planMuscleSets() {
  const out = {}
  PLAN.forEach((p, d) => {
    if (p.hidden) return
    const perEx = {}
    entriesOf(d).forEach(g => (perEx[g.name] = Math.max(perEx[g.name] || 0, g.sets || 0)))
    for (const [base, n] of Object.entries(perEx)) {
      const m = musclesOf(base)
      m.main.forEach(x => (out[x] = (out[x] || 0) + n))
      m.help.forEach(x => (out[x] = (out[x] || 0) + n / 2))
    }
  })
  return out
}
// weeks in a row (Mon–Sun) with at least one training; the current week only adds once it has one (it never breaks the streak)
// weeks in a row with at least `need` trainings; the current week adds once it gets there, never breaks the streak
// pauses (injury, illness, holiday: [{ from, to|null }]) freeze it: a short week that touches a pause is skipped
function weekStreak_(need = 1, pauses = []) {
  const k = Math.max(1, need || 1), today = iso(new Date())
  const paused = x => (pauses || []).some(p => p.from < x.to && (p.to || today) >= x.from)
  // 2 years of weeks first; a streak that reaches back that far looks further (it used to stop at 104)
  for (let len = 104; ; len *= 2) {
    const w = weekly(len)
    let n = 0, i = w.length - 1, broke = false
    if (w[i].n >= k) n++
    for (i--; i >= 0; i--) {
      if (w[i].n >= k) n++
      else if (!paused(w[i])) { broke = true; break }
    }
    if (broke || len >= 1664) return n
  }
}

export const prEvents = memo(prEvents_)
export const prCount = memo(prCount_)
export const strength = memo(strength_)
export const planSummary = memo(planSummary_)
export const recentPRs = memo(recentPRs_)
export const prBoard = memo(prBoard_)
export const weekly = memo(weekly_)
export const weekAvg = memo(weekAvg_)
export const strengthTrend = memo(strengthTrend_)
/** "Siła od startu" in Postępy: every exercise once, first workout vs the better of the last 2 */
export const strengthGain = memo(() => avgPct(gainsOf(plansGroups(null))))
export const overview = memo(overview_)
export const muscleSets = memo(muscleSets_)
export const muscleWeek = memo(muscleWeek_)
export const weekStreak = memo(weekStreak_)
