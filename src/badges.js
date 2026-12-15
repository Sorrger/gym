// Personal badges: ladders measured only against the person's own history (never against other people).
// Research behind it (doc "Inch Up – rekordy i odznaki"): comparing with one's past self builds pride without a need to
// beat others; badges are information ("you grew"), never a payment; the next step is always shown (goal gradient);
// nothing can be lost (broken streaks demotivate); ladders keep going so they don't wear off after a few weeks.
// Everything is computed from the history (also backwards, like Apple's awards) – nothing is stored except
// the weight goals reached (a goal can change later) and the monthly challenges picked.
import { watch, shallowRef } from 'vue'
import { entriesOf, visiblePlans } from './plan'
import { weights, smooth } from './weight'
import { setPref } from './account'
import { sortedRaw as sorted, iso, dataRev } from './store'
import { prefs } from './prefs'
import { historyGroups, recordsOf, strengthVal, volumeOf, memo } from './stats'
import { FLAMES } from './flame'
import { isLb } from './units'
import { pauseCheck } from './offday'

const counted = s => s.offApp || Object.values(s.ex || {}).some(a => a.some(x => x.d))
const pad = n => String(n).padStart(2, '0')
import { pl } from './plural'
const mondayOf = date => { const d = new Date(date + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d) }
const addDays = (date, n) => { const d = new Date(date + 'T12:00'); d.setDate(d.getDate() + n); return iso(d) }

// tonnes are always counted in kg; lb users see the same steps in thousands of lb
const tonsText = n => (isLb() ? String(Math.round(n * 2.20462 * 10) / 10).replace('.', ',') + 'k lb' : String(n).replace('.', ',') + ' t')
/** an amount of a ladder's unit as text (tonnes follow kg / lb) */
export const amountText = (l, v) => (l.unit === 't' ? tonsText(v) : l.unit === '%' ? String(v).replace('.', ',') + '%' : String(v).replace('.', ','))
/** the ladders: id, name, what the number is, steps (thresholds) and how a step is named */
export const LADDERS = [
  { id: 'workouts', name: 'Regularność', ico: 'dumbbell', c: '#0a84ff', steps: [10, 25, 50, 100, 250, 500, 1000], word: n => `${n} treningów`, unit: 'treningi' },
  { id: 'streak', name: 'Seria', ico: 'flame', c: '#ff6b00', steps: [1, 4, 8, 16, 26, 52, 104], word: n => (FLAMES.find(f => f.from === n)?.name || '') + (FLAMES.find(f => f.from === n) ? ' · ' : '') + `${n} ${n === 1 ? 'tydzień' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'tygodnie' : 'tygodni'} z rzędu`, unit: 'tygodnie' },
  { id: 'gains', name: 'Siła od startu', ico: 'chart', c: '#34c759', steps: [5, 10, 20, 35, 50], word: n => `+${n}% siły`, unit: '%' },
  { id: 'lifts', name: 'Siła w ćwiczeniu', ico: 'chart', c: '#30b0c7', steps: [10, 25, 50, 100], word: n => `+${n}% w jednym ćwiczeniu`, unit: '%' },
  { id: 'prs', name: 'Rekordzista', ico: 'trophy', c: '#d99a00', steps: [10, 25, 50, 100, 250, 500], word: n => `${n} rekordów ciężaru`, unit: 'rekordy' },
  { id: 'tonnes', name: 'Tony w sumie', ico: 'dumbbell', c: '#af52de', steps: [25, 100, 250, 500, 1000, 2500, 5000], word: n => `${tonsText(n)} podniesione`, unit: 't' },
  { id: 'fullweek', name: 'Pełny tydzień', ico: 'calendar', c: '#5856d6', steps: [1, 5, 12, 26, 52], word: n => `${n} ${pl(n, 'pełny tydzień', 'pełne tygodnie', 'pełnych tygodni')} planu`, unit: 'tygodnie' },
  { id: 'comeback', name: 'Powrót', ico: 'heart', c: '#ff2d55', steps: [1, 3, 5, 10], word: n => (n === 1 ? 'Pierwszy powrót po przerwie' : `${n} ${pl(n, 'powrót', 'powroty', 'powrotów')} po przerwie`), unit: 'powroty' },
  { id: 'weight', name: 'Cel wagi', ico: 'scale', c: '#0f9f7a', steps: [1, 2, 3, 5], word: n => (n === 1 ? 'Cel wagi osiągnięty' : `${n} ${pl(n, 'cel', 'cele', 'celów')} wagi`), unit: 'cele' },
  { id: 'challenge', name: 'Wyzwania miesiąca', ico: 'flag', c: '#ff9500', steps: [1, 3, 6, 12, 24], word: n => (n === 1 ? 'Pierwsze wyzwanie' : `${n} ${pl(n, 'wyzwanie', 'wyzwania', 'wyzwań')} miesiąca`), unit: 'wyzwania' }
]
export const LADDER = Object.fromEntries(LADDERS.map(l => [l.id, l]))

// every exercise ever logged: the plan's (and extras) + keys from old workouts that left the plan (a plan change must
// not take records or strength steps away)
const allGroups = () => historyGroups().map(x => x.g)

// ---- the history as dated events: [{ date, v }] = the value reached on that date (rising) ----
function workoutsEvents(list) { return list.map((s, i) => ({ date: s.date, v: i + 1 })) }

// weeks in a row with the week goal (a break doesn't break it, like the Start streak); best streak with dates
function streakEvents(list, need) {
  if (!list.length) return []
  const per = new Map()
  for (const s of list) { const m = mondayOf(s.date); per.set(m, (per.get(m) || 0) + 1) }
  const out = [], pauses = prefs.pauses || [], today = iso(new Date()), nowMon = mondayOf(today)
  let cur = 0, best = 0
  for (let m = mondayOf(list[0].date); m <= nowMon; m = addDays(m, 7)) {
    const n = per.get(m) || 0, to = addDays(m, 7)
    if (n >= need) cur++
    else if (m === nowMon) continue // this week can still be reached
    else if (!pauses.some(p => p.from < to && (p.to || today) >= m)) cur = 0
    if (cur > best) { best = cur; out.push({ date: lastIn(list, m), v: best }) }
  }
  return out
}
const lastIn = (list, mon) => { const to = addDays(mon, 7); let d = mon; for (const s of list) if (s.date >= mon && s.date < to) d = s.date; return d }

// Strength steps must not come from the start-up noise, so for every exercise:
// • the start = the BEST of its first 4 weeks (at least SETTLE workouts): the first ones are light – learning the
//   movement, a beginner, someone back at the gym, a new exercise, and the coach starting below the real working
//   weight – it counts only from the workout after that;
// • a value counts only once it is held: the lower of two workouts in a row (one lucky day or a typo isn't a step);
// • light weeks, comeback steps and workouts during an injury break of that exercise are left out.
// A returning lifter can't re-earn steps by getting back to old numbers: steps only rise above the best value so far.
export const SETTLE = 3, SETTLE_DAYS = 28
/** how many of the first workouts form the start: all in the first 4 weeks, at least SETTLE */
const settled = vals => { if (!vals.length) return SETTLE; const end = addDays(vals[0].date, SETTLE_DAYS); return Math.max(SETTLE, vals.filter(x => x.date < end).length) }
function liftSeries(list, g, inPause = pauseCheck()) {
  const vals = []
  for (const s of list) {
    if (s.deload || s.offApp || s.ramp?.[g.key] || inPause(s.date, g.key)) continue
    const v = strengthVal(g, s.ex?.[g.key])
    if (v != null && v > 0) vals.push({ date: s.date, v })
  }
  const k = settled(vals)
  if (vals.length <= k) return null
  const base = Math.max(...vals.slice(0, k).map(x => x.v))
  return { base, vals: vals.slice(k).map((x, i, a) => ({ date: x.date, v: Math.min(x.v, i ? a[i - 1].v : base), raw: x.v })) }
}
// strength since start: every workout vs each exercise's settled start, average of the last 4 (like strengthTrend)
function strengthEvents(list) {
  // per exercise: how many of its first workouts are the start (see settled)
  const firstAt = {}, need = {}, inPause = pauseCheck()
  for (const s of list) {
    if (s.deload || s.offApp) continue
    for (const g of entriesOf(s.day, s)) {
      if (s.ramp?.[g.key] || inPause(s.date, g.key) || !(strengthVal(g, s.ex?.[g.key]) > 0)) continue
      if (!firstAt[g.key]) firstAt[g.key] = addDays(s.date, SETTLE_DAYS) // end of its start weeks
      if (s.date < firstAt[g.key]) need[g.key] = (need[g.key] || 0) + 1
    }
  }
  const seen = {}, base = {}, prev = {}, per = [], out = []
  for (const s of list) {
    if (s.deload || s.offApp) continue
    const rel = []
    for (const g of entriesOf(s.day, s)) {
      const v = s.ramp?.[g.key] || inPause(s.date, g.key) ? null : strengthVal(g, s.ex?.[g.key])
      if (v == null || !(v > 0)) continue
      const n = seen[g.key] = (seen[g.key] || 0) + 1
      if (n <= Math.max(SETTLE, need[g.key] || 0)) { base[g.key] = Math.max(base[g.key] || 0, v); prev[g.key] = base[g.key]; continue }
      rel.push(Math.min(v, prev[g.key]) / base[g.key]); prev[g.key] = v
    }
    if (!rel.length) continue
    per.push(rel.reduce((a, b) => a + b, 0) / rel.length)
    const w = per.slice(-4), pct = (w.reduce((a, b) => a + b, 0) / w.length - 1) * 100
    if (per.length >= 2) out.push({ date: s.date, v: Math.round(pct * 10) / 10 })
  }
  return rising(out)
}
// one exercise vs its own settled start (see above); per exercise
function liftEvents(list) {
  const byKey = new Map(), inPause = pauseCheck()
  for (const g of allGroups()) {
    const sr = liftSeries(list, g, inPause)
    if (!sr) continue
    const ev = sr.vals.map(x => ({ date: x.date, v: Math.round((x.v / sr.base - 1) * 1000) / 10 }))
    byKey.set(g.key, { g, ev: rising(ev) })
  }
  return byKey
}
function recordEvents(list) {
  const all = []
  for (const g of allGroups()) for (const e of recordsOf(g.key, g)) if (e.kind !== 'r') all.push(e.date)
  return all.sort().map((date, i) => ({ date, v: i + 1 }))
}
function tonsEvents(list) { let t = 0; return list.map(s => ({ date: s.date, v: Math.round((t += volumeOf(s)) / 100) / 10 })) }
// weeks with as many DIFFERENT trainings as the plan has (count, not which ones: a new plan or program gets new
// training indices, and old weeks must still count); workouts without a plan don't count
function fullWeekEvents(list) {
  const need = visiblePlans().length, per = new Map(), out = []
  if (!need) return out
  for (const s of list) { if (s.day == null || s.day < 0) continue; const m = mondayOf(s.date); if (!per.has(m)) per.set(m, { days: new Set(), last: s.date }); const w = per.get(m); w.days.add(s.day); w.last = s.date }
  let n = 0
  for (const [, w] of [...per].sort((a, b) => a[0].localeCompare(b[0]))) if (w.days.size >= need) out.push({ date: w.last, v: ++n })
  return out
}
// a finished comeback: the last step of a ramp (100 %, or below it after a very long break) or the first normal workout
// after a run of ramped ones; a run of them = one return
function comebackEvents(list) {
  let n = 0, open = false, got = false; const out = []
  for (const s of list) {
    if (s.deload || s.offApp) continue
    const r = Object.values(s.ramp || {}), full = r.some(v => v >= 0.999)
    if (!got && (full || (open && !r.length))) { out.push({ date: s.date, v: ++n }); got = true }
    if (r.length) open = true
    else { open = false; got = false }
  }
  return out
}
/** keeps every weight goal once reached (Start/Waga change it later); call once after the data is loaded */
export function initBadges() {
  watch(() => [weights.value.length, weights.value.at(-1)?.kg, prefs.goalKg], () => {
    // remember when the goal was set (a changed goal starts from today)
    if (prefs.goalKg > 0 && prefs.goalSet?.kg !== prefs.goalKg) setPref('goalSet', { kg: prefs.goalKg, date: iso(new Date()) })
    const h = goalHit(weights.value, smooth)
    if (h && !(prefs.goalHits || []).some(x => Math.abs(x.kg - h.kg) < 0.05)) setPref('goalHits', [...(prefs.goalHits || []), h])
  }, { immediate: true })
  // every step earned goes into the account (prefs.badges = { 'ladder:step': date }, synced with the profile → the
  // database later): a step never disappears, even when old workouts are deleted or the history comes from elsewhere
  watch(() => [dataRev.value, prefs.goalHits?.length, JSON.stringify(prefs.challenges || {})], () => { keepEarned() }, { immediate: true })
}
/** adds steps earned from the history that the account doesn't hold yet; returns how many */
export function keepEarned() {
  const have = prefs.badges || {}, add = {}
  for (const e of earned(badges(null, { kept: false }))) if (!have[e.id]) add[e.id] = e.date
  if (!Object.keys(add).length) return 0
  setPref('badges', { ...have, ...add })
  return Object.keys(add).length
}
function weightEvents() { return (prefs.goalHits || []).map((h, i) => ({ date: h.date, v: i + 1 })).sort((a, b) => a.date.localeCompare(b.date)) }

const rising = ev => { const out = []; let top = -Infinity; for (const e of ev) if (e.v > top) { top = e.v; out.push(e) } return out }

// ---- monthly challenge: the person picks the level, the target comes from their own last months ----
// dNew: the words when there's no recent history yet (new user, back after months off): the target comes from the plan
export const LEVELS = [{ v: 'easy', t: 'Lekkie', d: 'mniej niż zwykle – np. po kontuzji albo w gorący miesiąc', dNew: 'na spokojny start' }, { v: 'normal', t: 'Jak zwykle', d: 'tyle, ile średnio robisz w miesiącu', dNew: 'według planu do końca miesiąca' }, { v: 'hard', t: 'Ambitne', d: 'więcej niż w Twoim najlepszym miesiącu', dNew: 'więcej niż plan' }]
export const monthKey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1)
const monthCount = (list, m) => list.filter(s => s.date.startsWith(m)).length
/** targets for the month `m` from the months before it (workouts per month) */
export function challengeTargets(m = monthKey(), list = sorted().filter(counted)) {
  const [y, mo] = m.split('-').map(Number), prev = []
  for (let k = 1; k <= 12; k++) { const d = new Date(y, mo - 1 - k, 1); prev.push(monthCount(list, monthKey(d))) }
  const recent = prev.slice(0, 3).filter(n => n > 0)
  const perWeek = visiblePlans().length || 3
  // no recent months (new user, back after a long break): the plan's workouts for the rest of THIS month – someone
  // starting on the 20th can't do a whole month's plan
  let weeks = 4
  if (!recent.length && m === monthKey()) { const now = new Date(), end = new Date(y, mo, 0).getDate(); weeks = (end - now.getDate() + 1) / 7 }
  const base = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : perWeek * weeks
  // the best month counts only for someone training lately (back after months off, an old record isn't "hard")
  const best = recent.length ? Math.max(0, ...prev) : 0
  const easy = Math.max(2, Math.round(base * 0.75))
  const normal = Math.max(easy + 1, Math.round(base))
  const hard = Math.max(normal + 1, best + 1, Math.ceil(base * 1.25))
  // this month: never more than what's done + one workout a day until its end (picked on the 30th, 13 is impossible)
  if (m === monthKey()) {
    const now = new Date(), cap = monthCount(list, m) + new Date(y, mo, 0).getDate() - now.getDate() + 1
    return { easy: Math.min(easy, cap), normal: Math.min(normal, cap), hard: Math.min(hard, cap), base: Math.round(base * 10) / 10, best, fresh: !recent.length }
  }
  return { easy, normal, hard, base: Math.round(base * 10) / 10, best, fresh: !recent.length }
}
/** the challenge of month `m` (picked or not) and how far it is */
export function challengeOf(m = monthKey(), list = sorted().filter(counted)) {
  const c = prefs.challenges?.[m]
  const done = monthCount(list, m)
  return c ? { m, lvl: c.lvl, target: c.target, done, ok: done >= c.target, left: Math.max(0, c.target - done) } : { m, lvl: null, target: null, done, ok: false, left: null }
}
function challengeEvents(list) {
  const out = []; let n = 0
  for (const m of Object.keys(prefs.challenges || {}).sort()) {
    const c = prefs.challenges[m], ms = list.filter(s => s.date.startsWith(m))
    if (c?.target && ms.length >= c.target) out.push({ date: ms[c.target - 1].date, v: ++n })
  }
  return out
}

// ---- the whole picture ----
function ladderOf(l, ev, extra = {}, kept = null) {
  const value = ev.length ? ev.at(-1).v : 0
  // a step earned once stays (also kept with the account: prefs.badges), even if the history changes later
  const tiers = l.steps.map(n => ({ n, name: l.word(n), date: ev.find(e => e.v >= n)?.date || kept?.[l.id + ':' + n] || null }))
  const got = tiers.filter(t => t.date), next = tiers.find(t => !t.date) || null
  const prevN = got.length ? got.at(-1).n : 0
  return { ...l, value, tiers, got: got.length, next: next ? { ...next, left: Math.max(0, Math.round((next.n - value) * 10) / 10), pct: Math.max(0, Math.min(1, (value - prevN) / (next.n - prevN))) } : null, ...extra }
}
/** every ladder with its tiers (date earned or null) and the next step; without = a workout to leave out (what's new) */
export function badges(without = null, { kept = true } = {}) {
  const K = kept ? prefs.badges || {} : null
  const E = ladderEvents(without, prefs.streakWeek || visiblePlans().length || 1, prefs.pauses || [], prefs.goalHits || [], prefs.challenges || {}, visiblePlans().join())
  return [
    ladderOf(LADDER.workouts, E.workouts, {}, K),
    ladderOf(LADDER.streak, E.streak, {}, K),
    ladderOf(LADDER.gains, E.gains, {}, K),
    ladderOf(LADDER.lifts, E.lifts, E.liftsExtra, K),
    ladderOf(LADDER.prs, E.prs, {}, K),
    ladderOf(LADDER.tonnes, E.tonnes, {}, K),
    ladderOf(LADDER.fullweek, E.fullweek, {}, K),
    ladderOf(LADDER.comeback, E.comeback, {}, K),
    ladderOf(LADDER.weight, E.weight, {}, K),
    ladderOf(LADDER.challenge, E.challenge, {}, K)
  ]
}
// the history as events for every ladder – the heavy part (6 years ≈ 150 ms in node, ×4 on a phone). Computed once per
// data change / day and shared by Start, Profil, Odznaki and keepEarned (which used to compute it all again).
// The arguments are only the cache key: everything else the events read (settings) goes in there.
const ladderEvents = memo((without, need) => {
  const list = sorted().filter(s => s.id !== without && counted(s)).reverse()
  const lifts = liftEvents(list)
  let bestLift = null
  for (const x of lifts.values()) if (!bestLift || x.ev.at(-1).v > bestLift.ev.at(-1).v) bestLift = x
  // the lift closest to its next step = the one to chase
  let chase = null
  for (const x of lifts.values()) {
    const v = x.ev.at(-1).v, nx = LADDER.lifts.steps.find(n => n > v)
    if (nx != null && (!chase || nx - v < chase.left)) chase = { name: x.g.label || x.g.name, key: x.g.key, left: Math.round((nx - v) * 10) / 10, step: nx, v }
  }
  const liftAll = [...lifts.values()].flatMap(x => x.ev.map(e => ({ ...e, key: x.g.key })))
  return {
    workouts: workoutsEvents(list), streak: streakEvents(list, need), gains: strengthEvents(list),
    // per step: the first date ANY exercise reached it
    lifts: rising(liftAll.sort((a, b) => a.date.localeCompare(b.date))),
    liftsExtra: { best: bestLift ? { name: bestLift.g.label || bestLift.g.name, v: bestLift.ev.at(-1).v } : null, chase },
    prs: without ? recordEventsWithout(without, list) : recordEvents(list), tonnes: tonsEvents(list), fullweek: fullWeekEvents(list),
    comeback: comebackEvents(list), weight: weightEvents(), challenge: challengeEvents(list)
  }
})
// records without one workout: the records of the others, counted again without it
function recordEventsWithout(id, list) {
  const all = []
  for (const g of allGroups()) for (const e of recordsOf(g.key, g)) if (e.id !== id && e.kind !== 'r') all.push(e.date)
  return all.sort().map((date, i) => ({ date, v: i + 1 }))
}
/** every step earned so far, newest first: [{ id, n, name, date, c, ico }] */
/** a step as a short label on the medal: 10, +25%, 50 t */
export const stepLabel = (l, n) => (l.unit === '%' ? '+' + n + '%' : l.unit === 't' ? tonsText(n) : String(n))
export const earned = list => list.flatMap(l => l.tiers.map((t, i) => ({ t, i })).filter(x => x.t.date).map(({ t, i }) => ({ id: l.id + ':' + t.n, ladder: l.id, n: t.n, tier: i + 1, lbl: stepLabel(l, t.n), name: t.name, date: t.date, c: l.c, ico: l.ico, title: l.name })))
  .sort((a, b) => b.date.localeCompare(a.date))
/** steps this workout earned (compared with the history without it) */
export function newWith(id) {
  const before = new Set(earned(badges(id, { kept: false })).map(e => e.id))
  return earned(badges(null, { kept: false })).filter(e => !before.has(e.id))
}
/** the step closest to being reached (for Start): the ladder whose next step is nearest by share */
export function nextUp(list = badges()) {
  const open = list.filter(l => l.next && l.id !== 'weight' && l.id !== 'challenge' && (l.id !== 'comeback' || l.got))
  return open.sort((a, b) => b.next.pct - a.next.pct)[0] || null
}

// weight goal reached: kept once reached (the goal may change later). 7-day average crossed the goal coming from the
// side where the log started. Called after a weigh-in / on start.
// `since` = the day the goal was set: only a crossing AFTER it counts, measured from where the average was then
// (a goal set after losing weight, e.g. 80 → back up to 85, must not count the old way down through 85)
export function goalHit(weightsList, smooth, goalKg = prefs.goalKg, since = prefs.goalSet?.kg === prefs.goalKg ? prefs.goalSet?.date : null) {
  if (!(goalKg > 0) || weightsList.length < 2) return null
  const s = smooth(weightsList), from = since ? s.filter(p => p.date <= since).at(-1) || s[0] : s[0]
  const side = Math.sign(from.avg - goalKg)
  if (!side) return null // set exactly at the goal: nothing to reach
  const hit = s.find(p => p.date > (since ? from.date : '') && Math.sign(p.avg - goalKg) !== side)
  return hit ? { kg: goalKg, date: hit.date } : null
}

// screens: recomputed only when finished workouts or the badge settings change (dataRev), never on each set tapped in
// an open workout (Ionic keeps Start / Profil alive under the workout)
export const badgeKey = () => [dataRev.value, JSON.stringify(prefs.badges || {}), (prefs.goalHits || []).length, JSON.stringify(prefs.challenges || {}),
  JSON.stringify(prefs.pauses || []), prefs.streakWeek, prefs.units, visiblePlans().length, iso(new Date())].join('|')
export function useBadges() {
  const r = shallowRef(badges())
  watch(badgeKey, () => { r.value = badges() })
  return r
}
