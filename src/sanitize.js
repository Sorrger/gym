// Everything that comes from OUTSIDE the app (a backup file someone sent, a CSV, the cloud copy, later the database)
// passes through here before it touches the app's state: only known shapes, sane sizes and numbers, no special keys
// (__proto__ / constructor / prototype – they could change how a whole object behaves). Unknown simple fields are
// kept (newer app versions may add them, see schema.js), unknown nested objects inside sets are dropped.
export const LIMITS = { file: 250 * 1024 * 1024, sessions: 20000, exPerSession: 60, setsPerEx: 60, str: 4000, key: 160, days: 20, exPerDay: 40, weight: [20, 400] }
const BAD = new Set(['__proto__', 'constructor', 'prototype'])
export const safeKey = (k, max = LIMITS.key) => typeof k === 'string' && k.length > 0 && k.length <= max && !BAD.has(k)
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o)
const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined)
const DATE = /^\d{4}-\d{2}-\d{2}$/
/** 'YYYY-MM-DD' that is a real day (no 2026-13-45, no 31 February) */
export const isDay = d => {
  if (typeof d !== 'string' || !DATE.test(d)) return false
  const [y, m, dd] = d.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, dd))
  return y >= 1970 && t.getUTCMonth() === m - 1 && t.getUTCDate() === dd
}
// Times from another phone whose clock ran ahead: "newer wins" merging would let such a record beat every real
// change for years (found Dec 15 2026: an edit stamped 2031 overwrote today's edit, a 2031 deletion removed it).
// More than 2 days ahead of this phone → the time can't be trusted, so it counts as the oldest possible: such a record
// is still added when this phone doesn't have it, but never beats a real edit (and such a deletion never removes one).
// Workouts and weigh-ins dated after tomorrow are refused.
const AHEAD = 2 * 864e5
const notAhead = t => (t > Date.now() + AHEAD ? 1 : t)
const tomorrow = () => { const d = new Date(Date.now() + 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
export const ID = /^[A-Za-z0-9._~-]{1,80}$/
export const COLOR = /^#[0-9a-fA-F]{3,8}$/

/** a simple value kept as it is: short string, finite number, boolean, null; else undefined */
function plain(v) {
  if (v === null || typeof v === 'boolean') return v
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined
  if (typeof v === 'string') return v.length <= LIMITS.str ? v : v.slice(0, LIMITS.str)
  return undefined
}
/** a plain JSON copy with safe keys only, limited depth (for small nested fields like swap / extra / notes maps) */
function tree(v, depth = 4) {
  if (Array.isArray(v)) return depth ? v.slice(0, 200).map(x => tree(x, depth - 1)).filter(x => x !== undefined) : undefined
  if (isObj(v)) {
    if (!depth) return undefined
    const o = {}
    for (const [k, x] of Object.entries(v)) { if (!safeKey(k)) continue; const c = tree(x, depth - 1); if (c !== undefined) o[k] = c }
    return o
  }
  return plain(v)
}
function cleanSet(x) {
  if (!isObj(x)) return null
  const o = {}
  for (const [k, v] of Object.entries(x)) { if (!safeKey(k, 20)) continue; const p = plain(v); if (p !== undefined) o[k] = p }
  if (o.w != null && num(o.w, -1000, 5000) === undefined) return null
  if (o.r != null && num(o.r, 0, 1000) === undefined) delete o.r
  if (o.q != null && num(o.q, 0, 10) === undefined) delete o.q
  if (o.t != null && !['w', 'd', 'f'].includes(o.t)) delete o.t
  if (o.d != null) o.d = !!o.d
  if (o.at != null && num(o.at, 0, 1e14) === undefined) delete o.at
  if (o.sw != null && num(o.sw, -1000, 5000) === undefined) delete o.sw
  if (o.sr != null && num(o.sr, 0, 1000) === undefined) delete o.sr
  if (o.own != null) o.own = !!o.own
  return o
}
/** one workout from outside → a safe copy, or null when it isn't a workout */
export function cleanSession(id, b) {
  if (!safeKey(id, 80) || !ID.test(id) || !isObj(b) || !isDay(b.date) || b.date > tomorrow()) return null
  const o = /** @type {any} */ ({})
  for (const [k, v] of Object.entries(b)) {
    if (!safeKey(k, 40) || k === 'ex') continue
    const c = tree(v); if (c !== undefined) o[k] = c
  }
  o.date = b.date
  if (o.day != null && !(Number.isInteger(o.day) && o.day >= -1 && o.day < LIMITS.days)) return null
  if (o.how != null && !['live', 'later', 'import', 'offapp'].includes(o.how)) delete o.how
  for (const k of ['started', 'updated', 'ended', 'made', 'v']) if (o[k] != null && num(o[k], 0, 1e14) === undefined) delete o[k]
  for (const k of ['updated', 'made']) if (o[k] != null) o[k] = notAhead(o[k])
  const ex = {}
  if (b.ex != null && !isObj(b.ex)) return null
  for (const [k, sets] of Object.entries(b.ex || {}).slice(0, LIMITS.exPerSession)) {
    if (!safeKey(k) || !Array.isArray(sets)) continue
    ex[k] = sets.slice(0, LIMITS.setsPerEx).map(cleanSet).filter(Boolean)
  }
  o.ex = ex
  return o
}
/** a whole map of workouts { id: workout } → only the good ones */
export function cleanSessions(src) {
  const out = {}
  if (!isObj(src)) return out
  for (const [k, b] of Object.entries(src).slice(0, LIMITS.sessions)) { const c = cleanSession(k, b); if (c) out[k] = c }
  return out
}
/** deleted map { id: time } */
export function cleanDeleted(src) {
  const out = {}
  if (!isObj(src)) return out
  for (const [k, t] of Object.entries(src)) if (safeKey(k, 80) && ID.test(k) && num(t, 0, 1e14) !== undefined) out[k] = notAhead(t)
  return out
}
/** settings from outside: only keys the app knows, of the same kind as the default (null-defaults take simple values) */
export function cleanPrefs(p, defaults) {
  const out = {}
  if (!isObj(p)) return out
  for (const [k, v] of Object.entries(p)) {
    if (!safeKey(k, 40) || !(k in defaults)) continue
    const d = defaults[k]
    if (d === null || d === undefined) { const c = tree(v); if (c !== undefined) out[k] = c; continue }
    if (Array.isArray(d)) { if (Array.isArray(v)) out[k] = tree(v); continue }
    if (typeof d === 'object') { if (isObj(v)) out[k] = tree(v); continue }
    if (typeof v === typeof d && (typeof v !== 'number' || Number.isFinite(v))) out[k] = typeof v === 'string' ? v.slice(0, LIMITS.str) : v
  }
  return out
}
/** an own plan from outside: { t, days: [{ name, note, color, hidden, ex: [[name, target, …] | {…}] }], … } → safe copy or null */
export function cleanPlan(c) {
  if (!isObj(c)) return null
  const o = /** @type {any} */ (tree(c, 6)) || {}
  if (c.days != null) {
    if (!Array.isArray(c.days)) return null
    o.days = c.days.slice(0, LIMITS.days).map(d => {
      if (!isObj(d)) return null
      const x = tree(d, 5) || {}
      if (x.name != null) x.name = String(x.name).slice(0, 60)
      if (x.note != null) x.note = String(x.note).slice(0, 1000)
      if (x.color != null && !COLOR.test(String(x.color))) delete x.color
      if (x.ex != null && !Array.isArray(x.ex)) x.ex = []
      if (x.ex) x.ex = x.ex.slice(0, LIMITS.exPerDay)
      return x
    })
  }
  if (o.t != null && num(o.t, 0, 1e14) === undefined) o.t = 0
  if (o.t) o.t = notAhead(o.t)
  return o
}
/** one body-weight day */
export function cleanWeight(date, e) {
  if (!isDay(date) || !isObj(e) || date > tomorrow()) return null
  const t = notAhead(num(e.t, 0, 1e14) ?? 0)
  if (e.del) return { del: true, t }
  const kg = num(e.kg, LIMITS.weight[0], LIMITS.weight[1])
  return kg === undefined ? null : { kg, t }
}
