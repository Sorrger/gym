// "Mój sprzęt" (Ustawienia → Trening → Mój sprzęt, optional): the weights the user's gym really has – dumbbells,
// plates + bar, the step of each machine. When it is on, suggestions, the light week and the ± buttons land only on
// weights that exist. Everything in kg (the screens convert to lb).
import { prefs, DEFAULT_PREFS } from './prefs'
import { setPref, account } from './account'
import { barOf, isAssisted, canon } from './plan'

const MC = /maszyn|wyciąg|linkach|bramie|butterfly|smith|suwnic|prasie|ściągan|wypychanie nóg|hack|prostowanie nóg|uginanie nóg|face pull/i
/** which kind of equipment an exercise uses: 'db' dumbbells, 'bb' barbell, 'mc' machine / cable, null = unknown */
export function gearKind(g) {
  const n = String(g.name || g.key || '')
  if (/hantl/i.test(n)) return 'db'
  if (MC.test(n)) return 'mc'
  if (barOf(n) != null) return 'bb'
  return null
}
const nameOf = g => canon(String(g.name || g.key || '').split(' · ')[0])

// every total a bar + pairs of plates can make (plates used in pairs, any number of each)
const cache = new Map()
function barLadder(bar, plates) {
  const k = bar + '|' + plates.join(',')
  if (cache.has(k)) return cache.get(k)
  const q = 0.25, max = Math.round(200 / q), ok = new Uint8Array(max + 1); ok[0] = 1
  for (const p of plates) { const s = Math.round(p / q); if (s > 0) for (let i = s; i <= max; i++) if (ok[i - s]) ok[i] = 1 }
  const out = []
  for (let i = 0; i <= max; i++) if (ok[i]) out.push(Math.round((bar + 2 * i * q) * 100) / 100)
  cache.set(k, out)
  return out
}
function machineLadder(m) {
  const st = +m?.step
  if (!(st > 0)) return null
  const out = []
  for (let w = st; w <= 400 + 1e-9; w += st) { out.push(Math.round(w * 100) / 100); if (m.half) out.push(Math.round((w + st / 2) * 100) / 100) }
  return out
}
/** the weights this exercise can be done with (sorted kg), or null = any weight (switch off / not set / not a kg exercise) */
export function ladder(g) {
  if (!prefs.gearOn || g.unit !== 'kg' || isAssisted(g)) return null
  const kind = gearKind(g)
  if (kind === 'db') return prefs.dbSet?.length ? [...prefs.dbSet].sort((a, b) => a - b) : null
  if (kind === 'bb') { const bar = barOf(String(g.name || g.key || ''), prefs.barKg); return bar != null && prefs.plateSet?.length ? barLadder(bar, prefs.plateSet) : null }
  if (kind === 'mc') return machineLadder(prefs.machines?.[nameOf(g)] || (prefs.mcStep ? { step: prefs.mcStep } : null))
  return null
}
/** the nearest weight that exists */
export function snap(g, w) {
  const L = ladder(g)
  if (!L || w == null) return w
  return L.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a))
}
/** the lightest a barbell exercise can be: the empty bar (no lighter suggestion than that) */
export const floorOf = g => barOf(g.name || g.key) || 0
/** k steps heavier than W: the k-th existing weight above it (no equipment set → W + k × inc) */
export function heavier(g, W, k = 1, inc = 2.5) {
  const L = ladder(g)
  if (!L) return W + k * inc
  const up = L.filter(w => w > W + 1e-9)
  return up.length ? up[Math.min(k, up.length) - 1] : W
}
/** lighter than W, at most `target` (e.g. 10 % less); at least one existing step down */
export function lighter(g, W, target, inc = 2.5) {
  const L = ladder(g)
  if (!L) { const f = floorOf(g); return W <= f ? W : Math.max(f, Math.min(W - inc, target)) }
  const down = L.filter(w => w < W - 1e-9)
  if (!down.length) return W
  const fit = down.filter(w => w <= target + 1e-9)
  return fit.length ? fit[fit.length - 1] : down[down.length - 1]
}
/** the ± buttons: next existing weight in that direction, or null = use the normal step */
export function stepOnLadder(g, W, dir) {
  const L = ladder(g)
  if (!L) return null
  if (W == null) return snap(g, dir > 0 ? L[0] : L[0])
  const next = dir > 0 ? L.find(w => w > W + 1e-9) : [...L].reverse().find(w => w < W - 1e-9)
  return next ?? W
}

// dumbbell presets: even steps between two weights
export function dbRange(from, to, step) {
  const out = []
  for (let w = from; w <= to + 1e-9; w += step) out.push(Math.round(w * 100) / 100)
  return out
}

// ---- several gyms (home, work, travel): each keeps its own plates, bar, dumbbells and machine steps.
// The active gym's gear is the normal prefs keys (everything above reads them); switching saves it into its slot
// and loads the other one.
export const GEAR_KEYS = ['plateSet', 'barKg', 'plateSetLb', 'barLb', 'dbSet', 'mcStep', 'machines']
const copy = v => JSON.parse(JSON.stringify(v ?? null))
const gearNow = () => Object.fromEntries(GEAR_KEYS.map(k => [k, copy(prefs[k])]))
const newId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
/** saved gyms; before the first one is added there is one implicit gym named after the profile */
export function gymsList() {
  if (prefs.gyms?.length) return prefs.gyms
  return [{ id: prefs.gymId || 'g1', name: account.info?.gym || 'Moja siłownia', gear: null }]
}
export const activeGym = () => gymsList().find(g => g.id === prefs.gymId) || gymsList()[0]
// the list with the active gym's slot updated from the live settings
function stored() {
  const act = activeGym()
  return gymsList().map(g => (g.id === act.id ? { ...g, gear: gearNow() } : g))
}
function load(list, id) {
  const to = list.find(g => g.id === id)
  if (!to) return
  for (const k of GEAR_KEYS) setPref(k, copy(to.gear && to.gear[k] !== undefined ? to.gear[k] : DEFAULT_PREFS[k]))
  setPref('gyms', list); setPref('gymId', id)
}
export function switchGym(id) { if (id !== activeGym().id) load(stored(), id) }
/** new gym starting with full plates and any dumbbells / machines */
export function addGym(name) {
  const g = { id: newId(), name: String(name || '').trim().slice(0, 30) || 'Siłownia', gear: null }
  load([...stored(), g], g.id)
  return g.id
}
export function renameGym(id, name) {
  const n = String(name || '').trim().slice(0, 30); if (!n) return
  setPref('gyms', stored().map(g => (g.id === id ? { ...g, name: n } : g)))
  if (!prefs.gymId) setPref('gymId', id)
}
/** the last gym can't be removed; removing the active one switches to the first other */
export function removeGym(id) {
  const list = stored(); if (list.length < 2) return false
  const rest = list.filter(g => g.id !== id)
  if (activeGym().id === id) load(rest, rest[0].id); else setPref('gyms', rest)
  return true
}
