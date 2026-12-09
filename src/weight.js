// Body weight log. One entry per day: date -> { kg, t } (t = when changed; deleted days keep { del: true, t } so deletes sync).
// Stored on the phone (IndexedDB key `weights`) and, when the GitHub backup is connected, in the same secret gist (file gym-weights.json).
import { cleanWeight } from './sanitize'
import { reactive, computed } from 'vue'
import { get, set } from './db'
import { canSync, readFile, writeFile, onConnected } from './sync'
import { iso } from './store'
import { toU, fromU, isLb } from './units'
import { prefs } from './prefs'

const FILE = 'gym-weights.json'
export const wstate = reactive({ entries: {}, loaded: false, syncing: false, error: '' })

export const weights = computed(() => Object.entries(wstate.entries)
  .filter(([, e]) => e && !e.del && +e.kg > 0).map(([date, e]) => ({ date, kg: +e.kg })).sort((a, b) => a.date.localeCompare(b.date)))
// the same list in the shown unit (`kg` then holds lb when the user picked lb) – screens use this one
export const weightsU = computed(() => weights.value.map(p => ({ date: p.date, kg: toU(p.kg) })))

const save = () => set('weights', JSON.parse(JSON.stringify(wstate.entries))).catch(e => (wstate.error = e.message))
/** wait for the weights to be on disk (before a reload) */
export const flushWeights = save
let pushT = 0
function schedulePush() { clearTimeout(pushT); pushT = setTimeout(push, 3000) }

export function setWeight(date, kg) { wstate.entries[date] = { kg: Math.round(kg * 100) / 100, t: Date.now() }; save(); schedulePush() }
export function delWeight(date) { wstate.entries[date] = { del: true, t: Date.now() }; save(); schedulePush() }

// "29.10 108; 31.10 108,0; 2.11 105.8" or one per line; year = this year (or last year if the date would be in the future)
export function parseList(text) {
  const out = []
  const now = new Date()
  for (const m of String(text).matchAll(/(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{2,4}))?\s*[:=\-–]?\s*(\d{2,3}(?:[.,]\d+)?)/g)) {
    let y = m[3] ? +m[3] : now.getFullYear()
    if (y < 100) y += 2000
    let d = new Date(y, +m[2] - 1, +m[1])
    if (!m[3] && d > now) d = new Date(y - 1, +m[2] - 1, +m[1])
    const v = +m[4].replace(',', '.'), lo = isLb() ? 66 : 30, hi = isLb() ? 660 : 300 // typed in the shown unit
    if (v >= lo && v <= hi && !isNaN(d.getTime())) out.push({ date: iso(d), kg: fromU(v) })
  }
  return out
}

function merge(remote) {
  let changed = 0
  for (const [date, raw] of Object.entries(remote || {})) {
    const e = cleanWeight(date, raw)
    if (!e) continue
    const l = wstate.entries[date]
    if (!l || (e.t || 0) > (l.t || 0)) { wstate.entries[date] = e; changed++ }
  }
  if (changed) save()
  return changed
}
// from a backup file (Kopia → Wczytaj z pliku)
export function importWeights(remote) { const n = merge(remote); if (n) schedulePush(); return n }
export async function push() {
  if (!canSync()) return
  try {
    wstate.syncing = true
    const remote = await readFile(FILE)
    merge(remote)
    await writeFile(FILE, wstate.entries)
    wstate.error = ''
  } catch (e) { wstate.error = e.message } finally { wstate.syncing = false }
}
export async function pull() {
  if (!canSync()) return
  try {
    const remote = await readFile(FILE)
    merge(remote)
    // anything newer here than in the gist goes up
    if (Object.entries(wstate.entries).some(([d, e]) => !remote?.[d] || (e.t || 0) > (remote[d].t || 0))) await writeFile(FILE, wstate.entries)
  } catch (e) { wstate.error = e.message }
}

export async function initWeights() {
  try { Object.assign(wstate.entries, (await get('weights')) || {}) } catch (e) { wstate.error = e.message }
  wstate.loaded = true
  onConnected(pull)
  setTimeout(pull, 3000)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(pull, 2500) })
}

// ---- numbers for the screen ----
const day = s => new Date(s + 'T12:00').getTime()
// after a cheat day the body holds water for a few days: those weigh-ins stay in the log and the chart,
// but averages and the pace skip them
export const WATER_DAYS = 3
/** cheat day the weigh-in on `date` is water from (null = a normal weigh-in) */
export function waterFrom(date, cheats = prefs.cheatDays) {
  const d = day(date)
  return (cheats || []).find(c => d > day(c) && d - day(c) <= WATER_DAYS * 864e5 + 36e5) || null
}
const dry = list => { const out = list.filter(p => !waterFrom(p.date)); return out.length ? out : list }
// 7-day moving average for each logged day (average of entries in the 7 days up to that day)
export function smooth(list) {
  return list.map((p, i) => {
    const from = day(p.date) - 6 * 864e5
    const win = dry(list.slice(0, i + 1).filter(q => day(q.date) >= from))
    return { ...p, water: !!waterFrom(p.date), avg: win.reduce((a, q) => a + q.kg, 0) / win.length }
  })
}
// Pace over the last `days` days from AVERAGES of weigh-ins: the average of the last half of the window against the
// average of the first half, divided by the days between them (each half needs 2 weigh-ins). Without that, a line
// through the points (Theil–Sen: median of pair slopes, robust to one odd weigh-in). level = the weight that line
// gives for the last day; lo/hi = pace ± its standard error (about 2 in 3 chance the real pace is inside).
// Needs 4 weigh-ins spread over at least a week.
export function pace(list, days = 28) {
  list = dry(list)
  if (!list.length) return null
  const last = day(list[list.length - 1].date)
  const pts = list.filter(p => day(p.date) >= last - days * 864e5).map(p => ({ x: (day(p.date) - last) / 864e5, y: p.kg }))
  if (pts.length < 4 || -pts[0].x < 7) return null
  const mean = (a, k) => a.reduce((q, p) => q + p[k], 0) / a.length
  const cut = pts[0].x / 2, A = pts.filter(p => p.x < cut), B = pts.filter(p => p.x >= cut)
  let b, a, how
  if (A.length >= 2 && B.length >= 2 && mean(B, 'x') - mean(A, 'x') >= 5) {
    b = (mean(B, 'y') - mean(A, 'y')) / (mean(B, 'x') - mean(A, 'x')); a = mean(B, 'y') - b * mean(B, 'x'); how = 'avg'
  } else {
    const sl = []
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j].x - pts[i].x >= 1) sl.push((pts[j].y - pts[i].y) / (pts[j].x - pts[i].x))
    const med = v => { const s2 = [...v].sort((u, w) => u - w), m = s2.length >> 1; return s2.length % 2 ? s2[m] : (s2[m - 1] + s2[m]) / 2 }
    b = med(sl); a = med(pts.map(p => p.y - b * p.x)); how = 'line'
  }
  const mx = mean(pts, 'x'), sxx = pts.reduce((q, p) => q + (p.x - mx) ** 2, 0)
  const se = Math.sqrt(pts.reduce((q, p) => q + (p.y - (a + b * p.x)) ** 2, 0) / Math.max(1, pts.length - 2) / sxx)
  return { kg: b * 7, lo: (b - se) * 7, hi: (b + se) * 7, level: a, n: pts.length, span: Math.round(-pts[0].x), from: pts[0].x, pct: (b * 7) / a * 100, how }
}
// pace for today: null when the last weigh-in is over `fresh` days old (an old pace would pass for the current one);
// `level` moves along the line to today, `level0` = at the last weigh-in, `ago` = days since it
export function paceToday(list, now = Date.now(), fresh = 14) {
  const p = pace(list)
  list = dry(list)
  if (!p) return null
  const ago = Math.max(0, Math.round((day(iso(new Date(now))) - day(list[list.length - 1].date)) / 864e5))
  return ago > fresh ? null : { ...p, ago, level0: p.level, level: p.level + p.kg / 7 * ago }
}
// days since the last weigh-in (null without any)
export const daysSince = (list, now = Date.now()) => (list.length ? Math.round((day(iso(new Date(now))) - day(list[list.length - 1].date)) / 864e5) : null)
// kg per week (see pace) – null until there is enough data
export function trend(list, days = 28) { return pace(list, days)?.kg ?? null }
// ~7700 kcal per kg of body fat: what a weekly change means per day (a rough estimate, water moves the scale too)
export const kcalPerDay = kgWeek => Math.round(kgWeek * 7700 / 7 / 10) * 10

// ---- calories: the user logs a steady daily intake (counted in another app); weight trend + intake → burn → advice ----
// intake on a day = the newest step that started on or before it
export const intakeOn = (log, date) => [...(log || [])].filter(e => e.from <= date).sort((a, b) => a.from.localeCompare(b.from)).at(-1)?.kcal ?? null
const r50 = v => Math.round(v / 50) * 50
// list in kg. Burn (TDEE) = average intake over the pace window minus what the weight change stores/releases.
// Needs a pace (paceToday) and an intake for 14+ days of that window.
export function energy(list, log, goal = 'cut', paceGoal = null, now = Date.now()) {
  list = dry(list)
  const p = paceToday(list, now)
  if (!p) return { need: 'weight' }
  const end = day(list[list.length - 1].date), days = []
  for (let d = Math.ceil(p.from); d <= 0; d++) days.push(iso(new Date(end + d * 864e5)))
  const known = days.map(d => intakeOn(log, d)).filter(v => v != null)
  const current = intakeOn(log, iso(new Date(now)))
  if (known.length < 14) return { need: 'kcal', known: known.length, current }
  const avgIn = known.reduce((a, b) => a + b, 0) / known.length
  const tdee = avgIn - kcalPerDay(p.kg)
  const pct = goal === 'maintain' ? 0 : (goal === 'bulk' ? 1 : -1) * (paceGoal ?? (goal === 'bulk' ? 0.25 : 0.5))
  const targetKg = p.level * pct / 100
  let suggest = r50(tdee + targetKg * 7700 / 7), floored = false
  const floor = Math.max(1500, tdee - 1000) // never more than ~1000 kcal under the burn, never below 1500
  if (suggest < floor) { suggest = r50(floor); floored = true }
  return { avgIn: r50(avgIn), tdee: r50(tdee), suggest, current, diff: current == null ? null : suggest - current, pct, targetKg, known: known.length, floored, pace: p }
}

// protein a day for someone who trains: ~1,6 g/kg is where extra protein stops adding muscle on average, up to ~2,2
// (Morton 2018); in a deficit more helps keep muscle (Helms 2014: 2,3–3,1 g/kg of lean mass; Refalo 2025: more = better
// kept lean mass) → 1,8–2,5 g/kg on a cut or a recomposition. Counted from the target weight when cutting toward one
// (with a lot of fat, body weight overstates the need). → { lo, hi, perKg: [lo, hi], base } in grams, or null
export function protein(kgNow, focus, goalKg = null) {
  if (!(kgNow > 0)) return null
  const lean = focus === 'fat' || focus === 'recomp'
  const base = focus === 'fat' && goalKg > 0 && goalKg < kgNow ? goalKg : kgNow
  const perKg = lean ? [1.8, 2.5] : [1.6, 2.2]
  const r10 = v => Math.round(v / 10) * 10
  return { lo: r10(base * perKg[0]), hi: r10(base * perKg[1]), perKg, base: Math.round(base) }
}
