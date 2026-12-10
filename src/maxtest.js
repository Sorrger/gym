// "Test maksów" (Trening → Test maksów): a separate workout to find the real 1-rep max of chosen lifts.
// The app estimates today's max from recent sets, plans the warm-up and the opener, then picks each next attempt from
// how the last one felt. Tests live apart from workouts (IndexedDB key `maxtests`, gist file gym-maxtests.json), so they
// never change the coach, prefills, records, streak or stats. Research + numbers: NOTES.md "Max test".
import { reactive, computed } from 'vue'
import { get, set } from './db'
import { canSync, readFile, writeFile, onConnected } from './sync'
import { musclesOf } from './muscles'
import { isCompound } from './rest'
import { barOf, isAssisted } from './plan'
import { snap, ladder } from './gear'
import { isLb, LB } from './units'

const FILE = 'gym-maxtests.json'
export const RECENT_DAYS = 56 // estimate from the last 8 weeks; older data only with a "stale" warning
export const MAX_ATTEMPTS = 5
export const REST = { warm: 90, warmLast: 120, upper: 180, lower: 240 }
// warm-up ladder (% of the estimated max × reps): light and fast, then fewer reps as it gets heavier (NSCA)
export const WARM = [[0.5, 5], [0.7, 3], [0.8, 2], [0.87, 1]]
export const OPENER = 0.92 // a weight you could do for ~2–3 – a sure first single
// next attempt after a made one, by feel: % on top of the last weight (lower body takes bigger jumps)
export const JUMP = { upper: { easy: 0.05, mid: 0.03, hard: 0.015 }, lower: { easy: 0.075, mid: 0.04, hard: 0.02 } }
// after a miss: back off by this much from the missed weight when nothing was made yet
export const BACK = { upper: 0.05, lower: 0.08 }

export const mxstate = reactive({ entries: {}, loaded: false, error: '' })

const DAY = 864e5
const isoOf = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }

/** legs and hips carry more and get bigger jumps (squat, deadlift, hip thrust, leg press) */
export function isLower(name) {
  const m = musclesOf(name)
  return (m.main || []).some(x => x === 'quads' || x === 'glutes' || x === 'hamstrings')
}
/** a 1RM test makes sense for loaded kg exercises (not assisted machines) */
export const testable = g => g && g.unit === 'kg' && !isAssisted(g)

/** kg → the nearest weight that can be loaded: the gym's real weights if set, else 2,5 kg (5 lb) steps */
export function roundW(g, kg) {
  if (!(kg > 0)) return 0
  if (ladder(g)) return snap(g, kg)
  if (isLb()) return Math.round((kg * LB) / 5) * 5 / LB
  return Math.round(kg / 2.5) * 2.5
}
const minStep = () => (isLb() ? 5 / LB : 2.5)

/** one set → estimated 1-rep max (Epley with reps in reserve); a true single is its own max. Sets over 10 reps say
 *  little about a single, so they are left out */
export function e1Of(x) {
  const r = +x.r, q = +(x.q || 0)
  if (!(x.w > 0) || !(r >= 1) || r > 10) return 0
  return r + q <= 1 ? x.w * (r + q === 1 && q ? 1.033 : 1) : x.w * (1 + (r + q) / 30)
}

/**
 * today's max for one exercise from the workout history (sessions: { id: session }) and earlier tests.
 * → { kg, from: { w, r, q, date } | null, test: { kg, date } | null, stale, reps } or null when there is nothing
 */
export function estimate(key, sessions, tests = doneTests(), now = Date.now()) {
  const since = isoOf(now - RECENT_DAYS * DAY)
  let best = null, old = null
  for (const s of Object.values(sessions || {})) {
    if (!s?.date || !s.ex?.[key]) continue
    for (const x of s.ex[key]) {
      if (!x.d || x.t === 'w' || x.t === 'd') continue
      const e = e1Of(x)
      if (!e) continue
      const c = { kg: e, from: { w: x.w, r: x.r, q: x.q || 0, date: s.date } }
      if (s.date >= since) { if (!best || e > best.kg) best = c }
      else if (!old || s.date > old.from.date || (s.date === old.from.date && e > old.kg)) old = c
    }
  }
  // a test within the same 8 weeks is real data: never estimate below it
  const t = tests.flatMap(tt => (tt.lifts || []).filter(l => l.key === key && l.best > 0).map(l => ({ kg: l.best, date: tt.date })))
    .sort((a, b) => b.date.localeCompare(a.date))[0] || null
  const tRecent = t && t.date >= since ? t : null
  let pick = best || (tRecent ? null : old)
  if (tRecent && (!pick || tRecent.kg >= pick.kg)) pick = { kg: tRecent.kg, from: null }
  if (!pick) return null
  return { kg: Math.round(pick.kg * 10) / 10, from: pick.from, test: t, stale: !best && !tRecent, reps: pick.from ? pick.from.r + pick.from.q : 1 }
}

/** warm-up sets and the opener for an estimated max (kg); bar = empty bar weight for barbell lifts */
export function planFor(g, est) {
  const bar = barOf(g.name || g.key) || 0, out = []
  if (bar && est * 0.45 > bar + 10) out.push({ w: bar, r: 10, rest: 60 })
  WARM.forEach(([p, r], i) => {
    const w = Math.max(bar, roundW(g, est * p))
    if (w > 0 && (!out.length || w > out.at(-1).w)) out.push({ w, r, rest: i === WARM.length - 1 ? REST.warmLast : REST.warm })
  })
  // the opener never goes above ~92% of the estimate (a light lift on a bar: warm-ups under it are dropped instead)
  const open = Math.max(bar, roundW(g, est * OPENER))
  return { warm: out.filter(x => x.w < open), open, rest: isLower(g.name || g.key) ? REST.lower : REST.upper }
}

/**
 * what to do after an attempt. lift: { key, name, est, att: [{ w, ok, feel }] } (the last one is the one just done)
 * → { w, why, end } – end = the app suggests stopping (w is still a fallback if the user wants one more)
 */
export function nextAttempt(lift) {
  const g = { key: lift.key, name: lift.name, unit: 'kg' }, low = isLower(lift.name || lift.key) ? 'lower' : 'upper'
  const att = lift.att || [], last = att.at(-1)
  const made = att.filter(a => a.ok), fails = att.filter(a => !a.ok).length
  const best = made.length ? Math.max(...made.map(a => a.w)) : 0
  const step = minStep()
  if (!last) return { w: planFor(g, lift.est).open, why: 'open', end: false }
  const full = att.length >= MAX_ATTEMPTS
  if (last.ok) {
    if (last.feel === 'hard') return { w: roundW(g, Math.max(last.w + step, last.w * (1 + JUMP[low].hard))), why: 'hard', end: true }
    // two easy singles in a row = the estimate was clearly too low: double the jump
    const easy2 = last.feel === 'easy' && att.at(-2)?.ok && att.at(-2).feel === 'easy'
    const j = JUMP[low][last.feel === 'easy' ? 'easy' : 'mid'] * (easy2 ? 2 : 1)
    const w = roundW(g, Math.max(last.w + step, last.w * (1 + j)))
    return { w, why: last.feel === 'easy' ? 'easy' : 'mid', end: full }
  }
  // missed
  if (!best) {
    // nothing made yet: back off (more after the second miss) – a result is still needed, so stop only after 3 misses
    const w = roundW(g, Math.min(last.w - step, last.w * (1 - BACK[low] * (fails >= 2 ? 2 : 1))))
    return { w: Math.max(barOf(g.name) || step, w), why: 'back', end: full || fails >= 3 }
  }
  // between the best made and the miss, if there is room for one step
  const mid = roundW(g, (best + last.w) / 2)
  if (fails >= 2 || mid <= best || mid >= last.w) return { w: mid > best && mid < last.w ? mid : last.w, why: 'done', end: true }
  return { w: mid, why: 'split', end: full }
}

/** the heaviest made attempt (0 = none) */
export const bestOf = lift => Math.max(0, ...(lift.att || []).filter(a => a.ok).map(a => a.w))

// ---------- storage ----------
/** @type {import('vue').ComputedRef<any[]>} */
export const tests = computed(() => Object.values(mxstate.entries).filter(t => t && !t.del && t.id)
  .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.started || 0) - (a.started || 0)))
export const doneTests = () => tests.value.filter(t => t.finished)
export const openTest = () => tests.value.find(t => !t.finished) || null
/** per exercise: the latest tested max and the best ever { key: { last: { kg, date }, best: { kg, date } } } */
/** @type {import('vue').ComputedRef<Record<string, any>>} */
export const maxBoard = computed(() => {
  /** @type {Record<string, any>} */
  const out = {}
  for (const t of [...doneTests()].reverse()) for (const l of t.lifts || []) {
    const kg = l.best || bestOf(l)
    if (!(kg > 0)) continue
    const o = (out[l.key] ||= { name: l.name, last: null, best: null })
    o.last = { kg, date: t.date }
    if (!o.best || kg > o.best.kg) o.best = { kg, date: t.date }
  }
  return out
})

const save = () => set('maxtests', JSON.parse(JSON.stringify(mxstate.entries))).catch(e => (mxstate.error = e.message))
let pushT = 0
function schedulePush() { clearTimeout(pushT); pushT = setTimeout(push, 3000) }
function touch(t) { t.t = Date.now(); save(); schedulePush() }

// the own-risk + safety notice must be accepted before a test (once per phone, and every test keeps when it was)
export const ACK_KEY = 'maxAck'
export const acked = () => { try { return !!localStorage.getItem(ACK_KEY) } catch { return false } }
export function ack() { try { localStorage.setItem(ACK_KEY, String(Date.now())) } catch {} }

/** a new test with these exercises ([{ key, name, est }]); ack = when the safety notice was accepted */
export function startTest(lifts, now = Date.now(), ackAt = now) {
  const id = 'm' + now.toString(36)
  mxstate.entries[id] = { id, date: isoOf(now), started: now, finished: false, t: now, ack: ackAt,
    lifts: lifts.map(l => ({ key: l.key, name: l.name, est: Math.round(l.est * 10) / 10, warm: 0, att: [], best: 0, done: false })) }
  save(); schedulePush()
  return mxstate.entries[id]
}
export function addAttempt(test, li, w, ok, feel = null) {
  const l = test.lifts[li]
  l.att.push({ w, ok: !!ok, feel: ok ? feel : null })
  l.best = bestOf(l)
  touch(test)
}
export function undoAttempt(test, li) { const l = test.lifts[li]; l.att.pop(); l.best = bestOf(l); touch(test) }
export function setWarm(test, li, n) { test.lifts[li].warm = n; touch(test) }
export function endLift(test, li) { test.lifts[li].done = true; touch(test) }
export function finishTest(test) {
  test.lifts = test.lifts.filter(l => l.att.length)
  if (!test.lifts.length) { delTest(test.id); return false }
  test.finished = true; test.ended = Date.now(); touch(test)
  return true
}
export function delTest(id) { mxstate.entries[id] = { del: true, t: Date.now() }; save(); schedulePush() }

function clean(e) {
  if (e.del) return { del: true, t: e.t }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') || !Array.isArray(e.lifts)) return null
  const lifts = e.lifts.filter(l => l && typeof l.key === 'string').map(l => {
    const att = (Array.isArray(l.att) ? l.att : []).filter(a => a && a.w > 0 && a.w < 1000).map(a => ({ w: +a.w, ok: !!a.ok, feel: ['easy', 'mid', 'hard'].includes(a.feel) ? a.feel : null }))
    return { key: l.key.slice(0, 200), name: String(l.name || l.key).slice(0, 200), est: +l.est || 0, warm: +l.warm || 0, att, best: bestOf({ att }), done: !!l.done }
  })
  return { id: e.id, date: e.date, ack: +e.ack || 0, started: +e.started || 0, ended: +e.ended || 0, finished: !!e.finished, t: +e.t || 0, lifts }
}
function merge(remote) {
  let changed = 0
  for (const [id, e] of Object.entries(remote || {})) {
    if (!e || typeof e !== 'object') continue
    const l = mxstate.entries[id]
    if (l && (e.t || 0) <= (l.t || 0)) continue
    const c = clean({ ...e, id })
    if (c) { mxstate.entries[id] = c; changed++ }
  }
  if (changed) save()
  return changed
}
export const maxtestsData = () => JSON.parse(JSON.stringify(mxstate.entries))
export function importMaxtests(remote) { const n = merge(remote); if (n) schedulePush(); return n }
export async function push() {
  if (!canSync()) return
  try {
    merge(await readFile(FILE))
    await writeFile(FILE, mxstate.entries)
    mxstate.error = ''
  } catch (e) { mxstate.error = e.message }
}
export async function pull() {
  if (!canSync()) return
  try {
    const remote = await readFile(FILE)
    merge(remote)
    if (Object.entries(mxstate.entries).some(([id, e]) => !remote?.[id] || (e.t || 0) > (remote[id].t || 0))) await writeFile(FILE, mxstate.entries)
  } catch (e) { mxstate.error = e.message }
}
let inited = false
export async function initMaxtests() {
  if (inited) return
  inited = true
  try { Object.assign(mxstate.entries, (await get('maxtests')) || {}) } catch (e) { mxstate.error = e.message }
  mxstate.loaded = true
  onConnected(pull)
  setTimeout(pull, 4000)
}
/** compound lifts first – those are the ones worth testing */
export const testOrder = (a, b) => (Number(isCompound(b.name)) - Number(isCompound(a.name))) || (b.est || 0) - (a.est || 0)
