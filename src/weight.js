// Body weight log. One entry per day: date -> { kg, t } (t = when changed; deleted days keep { del: true, t } so deletes sync).
// Stored on the phone (IndexedDB key `weights`) and, when the GitHub backup is connected, in the same secret gist (file gym-weights.json).
import { cleanWeight } from './sanitize'
import { reactive, computed } from 'vue'
import { get, set } from './db'
import { canSync, readFile, writeFile, onConnected } from './sync'
import { iso } from './store'
import { toU, fromU, isLb } from './units'
import { prefs } from './prefs'
import { lang } from './i18n'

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
  // day.month (Polish, also day-month); with "/" in English month/day (12/05 = 5 December), unless the first number
  // can only be a day. Impossible days (31.02) are skipped, not moved to March; "1026" is no weight (typo), not 102.
  for (const m of String(text).matchAll(/(\d{1,2})([.\-/])(\d{1,2})(?:\2(\d{2,4}))?\s*[:=\-–]?\s*(\d{2,3}(?:[.,]\d+)?)(?![\d.,]*\d)/g)) {
    const us = m[2] === '/' && lang === 'en' && +m[1] <= 12
    const dd = us ? +m[3] : +m[1], mm = us ? +m[1] : +m[3]
    let y = m[4] ? +m[4] : now.getFullYear()
    if (y < 100) y += 2000
    let d = new Date(y, mm - 1, dd)
    if (!m[4] && d > now) d = new Date(y - 1, mm - 1, dd)
    if (d.getMonth() !== mm - 1 || d.getDate() !== dd) continue
    const v = +m[5].replace(',', '.'), lo = isLb() ? 66 : 30, hi = isLb() ? 660 : 300 // typed in the shown unit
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
// A weigh-in far off the ones around it – a typo (118 instead of 101) or a scale on a soft carpet. It stays in the log
// and the chart (marked), but no average, pace or calorie advice uses it: one such number used to turn "losing 0,5 kg a
// week" into "gaining" and cut the advice by 1000 kcal. Compared with the median of the real weigh-ins in the 10 days
// before AND the 10 days after: a real change (illness, a new diet) is confirmed by the next weigh-ins and counts again.
export const ODD_KG = 3, ODD_PCT = 0.03, ODD_DAYS = 10
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const oddCache = new WeakMap()
/** dates of weigh-ins that are far off their neighbours (see above). Always judged in kg (the screen list in lb gives
 *  the same dates); cached per list and cheat days. */
export function oddDates(list) {
  const src = list === weightsU.value ? weights.value : list, key = JSON.stringify(prefs.cheatDays || [])
  const hit = oddCache.get(src)
  if (hit && hit.key === key) return hit.out
  const real = src.filter(p => !waterFrom(p.date)), out = new Set(), win = ODD_DAYS * 864e5 + 36e5
  for (const p of real) {
    const d = day(p.date)
    const before = real.filter(q => q !== p && day(q.date) < d && d - day(q.date) <= win).map(q => q.kg)
    const after = real.filter(q => q !== p && day(q.date) > d && day(q.date) - d <= win).map(q => q.kg)
    const off = a => { const m = median(a); return { diff: p.kg - m, lim: Math.max(ODD_KG, ODD_PCT * m) } }
    if (before.length >= 2) {
      const b = off(before)
      if (Math.abs(b.diff) <= b.lim) continue
      if (after.length < 2) { out.add(p.date); continue }
      const a = off(after)
      if (Math.abs(a.diff) > a.lim && Math.sign(a.diff) === Math.sign(b.diff)) out.add(p.date)
    } else if (after.length >= 2) {
      // the very first weigh-ins: only a clear typo (the first week of a diet really drops 2–4 kg of water)
      const a = off(after)
      if (Math.abs(a.diff) > 2 * a.lim) out.add(p.date)
    }
  }
  oddCache.set(src, { key, out })
  return out
}
const dry = list => { const odd = oddDates(list), out = list.filter(p => !waterFrom(p.date) && !odd.has(p.date)); return out.length ? out : list }
// 7-day moving average for each logged day (average of entries in the 7 days up to that day). A week with only
// water weigh-ins (after cheat days) teaches nothing new: it keeps the last real average (`held`, the chart skips it)
export function smooth(list) {
  let prev = null
  const odd = oddDates(list)
  return list.map((p, i) => {
    const from = day(p.date) - 6 * 864e5
    const win = list.slice(0, i + 1).filter(q => day(q.date) >= from), real = win.filter(q => !waterFrom(q.date) && !odd.has(q.date))
    const mean = a => a.reduce((s, q) => s + q.kg, 0) / a.length
    const held = !real.length && prev != null
    const avg = real.length ? mean(real) : held ? prev : mean(win)
    if (real.length) prev = avg
    return { ...p, water: !!waterFrom(p.date), odd: odd.has(p.date), avg, held }
  })
}
// Pace over the last `days` days from AVERAGES of weigh-ins: the average of the last half of the window against the
// average of the first half, divided by the days between them (each half needs 3 weigh-ins, so two odd days can't carry it). Without that, a line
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
  if (A.length >= 3 && B.length >= 3 && mean(B, 'x') - mean(A, 'x') >= 5) {
    b = (mean(B, 'y') - mean(A, 'y')) / (mean(B, 'x') - mean(A, 'x')); a = mean(B, 'y') - b * mean(B, 'x'); how = 'avg'
  } else {
    const sl = []
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[j].x - pts[i].x >= 1) sl.push((pts[j].y - pts[i].y) / (pts[j].x - pts[i].x))
    const med = v => { const s2 = [...v].sort((u, w) => u - w), m = s2.length >> 1; return s2.length % 2 ? s2[m] : (s2[m - 1] + s2[m]) / 2 }
    b = med(sl); a = med(pts.map(p => p.y - b * p.x)); how = 'line'
  }
  const mx = mean(pts, 'x'), sxx = pts.reduce((q, p) => q + (p.x - mx) ** 2, 0)
  const se = Math.sqrt(pts.reduce((q, p) => q + (p.y - (a + b * p.x)) ** 2, 0) / Math.max(1, pts.length - 2) / sxx)
  return { kg: b * 7, lo: (b - se) * 7, hi: (b + se) * 7, level: a, n: pts.length, span: Math.round(-pts[0].x), from: pts[0].x, pct: (b * 7) / a * 100, how, since: null }
}
// pace for today: null when the last weigh-in is over `fresh` days old (an old pace would pass for the current one);
// `level` moves along the line to today, `level0` = at the last weigh-in, `ago` = days since it
/** today's body weight as every screen shows it (Start tile, Waga page): the trend's level when there is a pace,
 *  else the last weigh-in. pace = paceToday(list) when the caller already has it */
export function weightNow(list, pace = paceToday(list)) { return list.length ? (pace ? pace.level : list.at(-1).kg) : null }
export function paceToday(list, now = Date.now(), fresh = 14, log = prefs.kcalOn === false ? null : prefs.kcalLog) {
  const p = stepPace(list, log) || pace(list)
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
// the first days of a new diet drop mostly glycogen + water (far less than 7700 kcal a kg, Heymsfield 2012, Hall):
// when a stretch starts at an intake change and its first week sits clearly (> 0,4 kg) above the line through the rest,
// that week is left out (needs 3+ weeks after it). No visible early drop → nothing is left out. list = real weigh-ins.
function skipEarly(list, start, end) {
  if (end - start - EARLY_DAYS * 864e5 < 21 * 864e5) return { start, early: false }
  const cut = start + EARLY_DAYS * 864e5, X = q => (day(q.date) - end) / 864e5
  const head = list.filter(q => day(q.date) >= start - 36e5 && day(q.date) < cut - 36e5), rest = list.filter(q => day(q.date) >= cut - 36e5 && day(q.date) <= end + 36e5)
  const f = head.length >= 2 && rest.length >= 4 ? fitLine(rest.map(q => ({ x: X(q), y: q.kg }))) : null
  return f && head.reduce((a, q) => a + q.kg - (f.a + f.b * X(q)), 0) / head.length > 0.4 ? { start: cut, early: true } : { start, early: false }
}
// Pace while eating the SAME logged intake: a line through every real weigh-in since the current intake step started
// (up to KCAL_DAYS). With a steady intake this is the truest current pace and the very line the burn comes from, so the
// verdict, ETA, forecast and calorie advice all agree. Needs the step to run 21+ days with 5+ weigh-ins over 14+ days.
export function stepPace(list, log) {
  list = dry(list)
  if (!list.length || !log?.length) return null
  const end = day(list[list.length - 1].date), steps = [...log].sort((a, b) => a.from.localeCompare(b.from))
  const cur = steps.filter(e => day(e.from) <= end + 36e5).at(-1)
  if (!cur) return null
  let start = Math.max(day(cur.from), end - KCAL_DAYS * 864e5), early = false
  if (start === day(cur.from)) ({ start, early } = skipEarly(list, start, end))
  if (end - start < 21 * 864e5 - 36e5) return null
  const pts = list.filter(q => day(q.date) >= start - 36e5).map(q => ({ x: (day(q.date) - end) / 864e5, y: q.kg }))
  if (pts.length < 5 || -pts[0].x < 14) return null
  const f = fitLine(pts)
  if (!f) return null
  return { kg: f.b * 7, lo: (f.b - f.se) * 7, hi: (f.b + f.se) * 7, level: f.a, n: pts.length, span: Math.round(-pts[0].x), from: pts[0].x,
    pct: (f.b * 7) / f.a * 100, how: 'kcal', since: iso(new Date(start)), early }
}
// 12+ weeks of losing (a line through the last LONG_CUT_DAYS, ≥ 0,2 %/week down): a 1–2 week break at maintenance can
// ease hunger and fatigue without fat coming back (Peos 2021 ICECAP diet break; no body-composition gain, Siedler 2023)
export function longCut(list) {
  if (list.length < 8) return false
  const end = day(list[list.length - 1].date)
  if (end - day(list[0].date) < LONG_CUT_DAYS * 864e5) return false
  const pts = list.filter(q => day(q.date) >= end - LONG_CUT_DAYS * 864e5).map(q => ({ x: (day(q.date) - end) / 864e5, y: q.kg }))
  const f = fitLine(pts)
  return !!f && -pts[0].x >= LONG_CUT_DAYS - 14 && f.b * 7 / f.a * 100 <= -0.2
}
// least-squares line through weigh-ins { x: day, y: kg } → slope b (kg/day), its standard error, a = kg at x = 0
export function fitLine(pts) {
  const n = pts.length, mx = pts.reduce((q, p) => q + p.x, 0) / n, my = pts.reduce((q, p) => q + p.y, 0) / n
  const sxx = pts.reduce((q, p) => q + (p.x - mx) ** 2, 0)
  if (n < 3 || !sxx) return null
  const b = pts.reduce((q, p) => q + (p.x - mx) * (p.y - my), 0) / sxx, a = my - b * mx
  const se = Math.sqrt(pts.reduce((q, p) => q + (p.y - (a + b * p.x)) ** 2, 0) / Math.max(1, n - 2) / sxx)
  return { a, b, se }
}
export const KCAL_DAYS = 56, EARLY_DAYS = 7, LONG_CUT_DAYS = 84
// list in kg. Burn (TDEE) = average intake − what the weight change stores/releases, over the LONGEST stretch with a
// known intake (up to KCAL_DAYS): more days = water swings, skipped days and cheat days matter less. The weight change
// there = a straight line through every real (not water) weigh-in, so gaps don't decide it. Needs a current pace
// (paceToday), 14+ days with a known intake and 4+ weigh-ins over 10+ days in that stretch (else the 4-week pace).
// `range` = ± kcal of the burn from the weigh-in scatter; `rough` = wider than ±200 → advice is a first step only.
export const SURPLUS = [100, 200, 300]
// bulk = burn + a small kcal surplus (Helms 2023: a ~5 % surplus built as much muscle as ~15 %, the bigger one added fat);
// cut = a pace in % of body weight a week (Garthe 2011: 0,7 % kept more lean mass than 1,4 %)
// opts.female → the lowest advice is 1200 kcal instead of 1500 (common clinical floor without medical supervision)
export function energy(list, log, goal = 'cut', paceGoal = null, now = Date.now(), surplus = 100, opts = {}) {
  list = dry(list)
  const p = paceToday(list, now, 14, log)
  if (!p) return { need: 'weight' }
  const end = day(list[list.length - 1].date), first = [...(log || [])].map(e => e.from).sort()[0]
  let start = Math.max(end - KCAL_DAYS * 864e5, first ? day(first) : end)
  let early = false
  if (first && start === day(first)) ({ start, early } = skipEarly(list, start, end))
  const days = []
  for (let t = start; t <= end + 36e5; t += 864e5) days.push(iso(new Date(t)))
  const known = days.map(d => intakeOn(log, d)).filter(v => v != null)
  const current = intakeOn(log, iso(new Date(now)))
  if (known.length < 14) return { need: 'kcal', known: known.length, current }
  const avgIn = known.reduce((a, b) => a + b, 0) / known.length
  const pts = list.filter(q => day(q.date) >= start - 36e5).map(q => ({ x: (day(q.date) - end) / 864e5, y: q.kg }))
  const f = pts.length >= 4 && -pts[0].x >= 10 ? fitLine(pts) : null
  const kgWeek = f ? f.b * 7 : p.kg, seWeek = f ? f.se * 7 : (p.hi - p.lo) / 2
  const tdee = avgIn - kgWeek * 7700 / 7, range = r50(seWeek * 7700 / 7)
  const add = goal === 'bulk' ? (surplus || 100) : goal === 'maintain' ? 0 : -p.level * (paceGoal ?? 0.5) / 100 * 7700 / 7
  const targetKg = add * 7 / 7700, pct = targetKg / p.level * 100
  let suggest = goal === 'bulk' ? Math.round((tdee + add) / 10) * 10 : r50(tdee + add), floored = false
  const floor = Math.max(opts.female ? 1200 : 1500, tdee - 1000) // never more than ~1000 kcal under the burn
  if (suggest < floor) { suggest = r50(floor); floored = true }
  return { avgIn: r50(avgIn), tdee: r50(tdee), range, rough: range > 200, suggest, current, diff: current == null ? null : suggest - current,
    pct, targetKg, known: known.length, kgWeek, n: pts.length, floored, pace: p,
    cheats: (prefs.cheatDays || []).filter(c => day(c) >= start - 36e5 && day(c) <= end + 36e5).length, early: !!early,
    longCut: goal === 'cut' && longCut(list) }
}

// protein a day for someone who trains: ~1,6 g/kg is where extra protein stops adding muscle on average, up to ~2,2
// (Morton 2018); in a deficit more helps keep muscle (Helms 2014: 2,3–3,1 g/kg of lean mass; Refalo 2025: more = better
// kept lean mass) → 1,8–2,5 g/kg on a cut or a recomposition. Counted from the target weight when cutting toward one
// (with a lot of fat, body weight overstates the need). → { lo, hi, perKg: [lo, hi], base } in grams, or null
// Big bodies: grams per kg of TOTAL weight overshoot (body fat needs no protein; ISSN gives the cut range per kg of
// fat-free mass). With a BMI over 30 the count starts from an adjusted weight – the weight at BMI 25 plus 40 % of the
// rest (the usual clinical "adjusted body weight"); a lower goal weight on a cut still wins. 150 kg at 180 cm:
// 270–380 g a day before, ~210–290 g now. `how`: 'weight' | 'goal' | 'adjusted'.
export function protein(kgNow, focus, goalKg = null, heightCm = null) {
  if (!(kgNow > 0)) return null
  const lean = focus === 'fat' || focus === 'recomp'
  let base = kgNow, how = 'weight'
  const h = heightCm >= 120 && heightCm <= 230 ? heightCm / 100 : null
  if (h && kgNow / (h * h) > 30) { const ref = 25 * h * h; base = ref + 0.4 * (kgNow - ref); how = 'adjusted' }
  if (focus === 'fat' && goalKg > 0 && goalKg < base) { base = goalKg; how = 'goal' }
  const perKg = lean ? [1.8, 2.5] : [1.6, 2.2]
  const r10 = v => Math.round(v / 10) * 10
  return { lo: r10(base * perKg[0]), hi: r10(base * perKg[1]), perKg, base: Math.round(base), how }
}
