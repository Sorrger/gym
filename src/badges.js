// Personal badges: ladders measured only against the person's own history (never against other people).
// Research behind it (doc "Inch Up – rekordy i odznaki"): comparing with one's past self builds pride without a need to
// beat others; badges are information ("you grew"), never a payment; the next step is always shown (goal gradient);
// nothing can be lost (broken streaks demotivate); ladders keep going so they don't wear off after a few weeks.
// Everything is computed from the history (also backwards, like Apple's awards) – nothing is stored except
// the weight goals reached (a goal can change later) and the monthly challenges picked.
import { watch } from 'vue'
import { entriesOf, visiblePlans } from './plan'
import { weights, smooth } from './weight'
import { setPref } from './account'
import { sorted, iso, dataRev } from './store'
import { prefs } from './prefs'
import { plansGroups, recordsOf, strengthVal, volumeOf } from './stats'
import { FLAMES } from './flame'
import { inPause } from './offday'

const counted = s => s.offApp || Object.values(s.ex || {}).some(a => a.some(x => x.d))
const pad = n => String(n).padStart(2, '0')
const mondayOf = date => { const d = new Date(date + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d) }
const addDays = (date, n) => { const d = new Date(date + 'T12:00'); d.setDate(d.getDate() + n); return iso(d) }

/** the ladders: id, name, what the number is, steps (thresholds) and how a step is named */
export const LADDERS = [
  { id: 'workouts', name: 'Regularność', ico: 'dumbbell', c: '#0a84ff', steps: [10, 25, 50, 100, 250, 500, 1000], word: n => `${n} treningów`, unit: 'treningi' },
  { id: 'streak', name: 'Seria', ico: 'flame', c: '#ff6b00', steps: [1, 4, 8, 16, 26, 52, 104], word: n => (FLAMES.find(f => f.from === n)?.name || '') + (FLAMES.find(f => f.from === n) ? ' · ' : '') + `${n} ${n === 1 ? 'tydzień' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'tygodnie' : 'tygodni'} z rzędu`, unit: 'tygodnie' },
  { id: 'strength', name: 'Siła od startu', ico: 'chart', c: '#34c759', steps: [5, 10, 20, 35, 50], word: n => `+${n}% siły`, unit: '%' },
  { id: 'lift', name: 'Siła w ćwiczeniu', ico: 'chart', c: '#30b0c7', steps: [10, 25, 50, 100], word: n => `+${n}% w jednym ćwiczeniu`, unit: '%' },
  { id: 'records', name: 'Rekordzista', ico: 'trophy', c: '#d99a00', steps: [10, 50, 100, 250], word: n => `${n} rekordów`, unit: 'rekordy' },
  { id: 'tons', name: 'Tony w sumie', ico: 'dumbbell', c: '#af52de', steps: [10, 50, 100, 250, 500, 1000], word: n => `${n} t podniesione`, unit: 't' },
  { id: 'fullweek', name: 'Pełny tydzień', ico: 'calendar', c: '#5856d6', steps: [1, 5, 12, 26, 52], word: n => `${n} ${n === 1 ? 'pełny tydzień' : 'pełnych tygodni'} planu`, unit: 'tygodnie' },
  { id: 'comeback', name: 'Powrót', ico: 'heart', c: '#ff2d55', steps: [1, 3, 5, 10], word: n => (n === 1 ? 'Pierwszy powrót po przerwie' : `${n} powrotów po przerwie`), unit: 'powroty' },
  { id: 'weight', name: 'Cel wagi', ico: 'scale', c: '#0f9f7a', steps: [1, 2, 3, 5], word: n => (n === 1 ? 'Cel wagi osiągnięty' : `${n} cele wagi`), unit: 'cele' },
  { id: 'challenge', name: 'Wyzwania miesiąca', ico: 'flag', c: '#ff9500', steps: [1, 3, 6, 12, 24], word: n => (n === 1 ? 'Pierwsze wyzwanie' : `${n} wyzwań miesiąca`), unit: 'wyzwania' }
]
export const LADDER = Object.fromEntries(LADDERS.map(l => [l.id, l]))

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

// strength since start: every workout vs each exercise's first one, average of the last 4 (like strengthTrend), dated
function strengthEvents(list) {
  const first = {}, per = [], out = []
  for (const s of list) {
    if (s.deload || s.offApp) continue
    const rel = []
    for (const g of entriesOf(s.day, s)) {
      const v = s.ramp?.[g.key] || inPause(s.date, g.key) ? null : strengthVal(g, s.ex?.[g.key])
      if (v == null) continue
      if (first[g.key] == null) first[g.key] = v
      rel.push(first[g.key] > 0 ? v / first[g.key] : 1)
    }
    if (!rel.length) continue
    per.push(rel.reduce((a, b) => a + b, 0) / rel.length)
    const w = per.slice(-4), pct = (w.reduce((a, b) => a + b, 0) / w.length - 1) * 100
    if (per.length >= 2) out.push({ date: s.date, v: Math.round(pct * 10) / 10 })
  }
  return rising(out)
}
// one exercise: its own first workout vs later ones (estimated max), per exercise; returns the best exercise's events
function liftEvents(list) {
  const byKey = new Map()
  for (const { g } of plansGroups(null)) {
    let first = null; const ev = []
    for (const s of list) {
      if (s.deload || s.offApp || s.ramp?.[g.key]) continue
      const v = strengthVal(g, s.ex?.[g.key])
      if (v == null) continue
      if (first == null) { first = v; continue }
      if (first > 0) ev.push({ date: s.date, v: Math.round((v / first - 1) * 1000) / 10 })
    }
    if (ev.length) byKey.set(g.key, { g, ev: rising(ev) })
  }
  return byKey
}
function recordEvents() {
  const all = []
  for (const { g } of plansGroups(null)) for (const e of recordsOf(g.key, g)) all.push(e.date)
  return all.sort().map((date, i) => ({ date, v: i + 1 }))
}
function tonsEvents(list) { let t = 0; return list.map(s => ({ date: s.date, v: Math.round((t += volumeOf(s)) / 100) / 10 })) }
// weeks where every visible training of the plan was done
function fullWeekEvents(list) {
  const need = new Set(visiblePlans()), per = new Map(), out = []
  if (!need.size) return out
  for (const s of list) { if (s.day < 0) continue; const m = mondayOf(s.date); if (!per.has(m)) per.set(m, { days: new Set(), last: s.date }); const w = per.get(m); w.days.add(s.day); w.last = s.date }
  let n = 0
  for (const [, w] of [...per].sort((a, b) => a[0].localeCompare(b[0]))) if ([...need].every(d => w.days.has(d))) out.push({ date: w.last, v: ++n })
  return out
}
// a finished comeback: a workout where an exercise was back at 100 % after a lighter ramp (a run of them = one return)
function comebackEvents(list) {
  let n = 0, prev = false; const out = []
  for (const s of list) {
    const full = Object.values(s.ramp || {}).some(v => v >= 0.999)
    if (full && !prev) out.push({ date: s.date, v: ++n })
    prev = full || (prev && !!s.ramp)
  }
  return out
}
/** keeps every weight goal once reached (Start/Waga change it later); call once after the data is loaded */
export function initBadges() {
  watch(() => [weights.value.length, weights.value.at(-1)?.kg, prefs.goalKg], () => {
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
export const LEVELS = [{ v: 'easy', t: 'Lekkie', d: 'mniej niż zwykle – np. po kontuzji albo w gorący miesiąc' }, { v: 'normal', t: 'Jak zwykle', d: 'trochę więcej niż Twoja średnia' }, { v: 'hard', t: 'Ambitne', d: 'więcej niż w Twoim najlepszym miesiącu' }]
export const monthKey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1)
const monthCount = (list, m) => list.filter(s => s.date.startsWith(m)).length
/** targets for the month `m` from the months before it (workouts per month) */
export function challengeTargets(m = monthKey(), list = sorted().filter(counted)) {
  const [y, mo] = m.split('-').map(Number), prev = []
  for (let k = 1; k <= 12; k++) { const d = new Date(y, mo - 1 - k, 1); prev.push(monthCount(list, monthKey(d))) }
  const recent = prev.slice(0, 3).filter(n => n > 0)
  const perWeek = visiblePlans().length || 3
  const base = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : perWeek * 4
  const best = Math.max(0, ...prev)
  const easy = Math.max(2, Math.round(base * 0.75))
  const normal = Math.max(easy + 1, Math.ceil(base * 1.05))
  const hard = Math.max(normal + 1, best + 1, Math.ceil(base * 1.25))
  return { easy, normal, hard, base: Math.round(base * 10) / 10, best }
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
  const list = sorted().filter(s => s.id !== without && counted(s)).reverse()
  const need = prefs.streakWeek || visiblePlans().length || 1
  const lifts = liftEvents(list)
  let bestLift = null
  for (const x of lifts.values()) if (!bestLift || x.ev.at(-1).v > bestLift.ev.at(-1).v) bestLift = x
  // the lift closest to its next step = the one to chase
  let chase = null
  for (const x of lifts.values()) {
    const v = x.ev.at(-1).v, nx = LADDER.lift.steps.find(n => n > v)
    if (nx != null && (!chase || nx - v < chase.left)) chase = { name: x.g.label || x.g.name, key: x.g.key, left: Math.round((nx - v) * 10) / 10, step: nx, v }
  }
  const liftAll = [...lifts.values()].flatMap(x => x.ev.map(e => ({ ...e, key: x.g.key })))
  // per step: the first date ANY exercise reached it
  const liftEv = rising(liftAll.sort((a, b) => a.date.localeCompare(b.date)))
  const out = [
    ladderOf(LADDER.workouts, workoutsEvents(list), {}, K),
    ladderOf(LADDER.streak, streakEvents(list, need), {}, K),
    ladderOf(LADDER.strength, strengthEvents(list), {}, K),
    ladderOf(LADDER.lift, liftEv, { best: bestLift ? { name: bestLift.g.label || bestLift.g.name, v: bestLift.ev.at(-1).v } : null, chase }, K),
    ladderOf(LADDER.records, without ? recordEventsWithout(without) : recordEvents(), {}, K),
    ladderOf(LADDER.tons, tonsEvents(list), {}, K),
    ladderOf(LADDER.fullweek, fullWeekEvents(list), {}, K),
    ladderOf(LADDER.comeback, comebackEvents(list), {}, K),
    ladderOf(LADDER.weight, weightEvents(), {}, K),
    ladderOf(LADDER.challenge, challengeEvents(list), {}, K)
  ]
  return out
}
// records without one workout: the records of the others, counted again without it
function recordEventsWithout(id) {
  const all = []
  for (const { g } of plansGroups(null)) for (const e of recordsOf(g.key, g)) if (e.id !== id) all.push(e.date)
  return all.sort().map((date, i) => ({ date, v: i + 1 }))
}
/** every step earned so far, newest first: [{ id, n, name, date, c, ico }] */
/** a step as a short label on the medal: 10, +25%, 50 t */
export const stepLabel = (l, n) => (l.unit === '%' ? '+' + n + '%' : l.unit === 't' ? n + ' t' : String(n))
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
export function goalHit(weightsList, smooth, goalKg = prefs.goalKg) {
  if (!(goalKg > 0) || weightsList.length < 2) return null
  const s = smooth(weightsList), side = Math.sign(s[0].avg - goalKg)
  if (!side) return null
  const hit = s.find(p => Math.sign(p.avg - goalKg) !== side)
  return hit ? { kg: goalKg, date: hit.date } : null
}
