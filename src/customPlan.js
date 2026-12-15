// The phone's own version of the plan (see applyPlan in plan.js), IndexedDB key `plan`. Changes take effect after a
// reload, so every screen and cache starts from the same plan.
import { cleanPlan } from './sanitize'
import { reactive } from 'vue'
import { get, set } from './db'
import { applyPlan, ALT, visiblePlans } from './plan'
import { MUSCLES } from './muscles'

export const custom = reactive({ data: null })
const DEF_MUSCLES = { ...MUSCLES }

function apply(c) {
  custom.data = c && c.days ? c : null
  applyPlan(custom.data)
  for (const k of Object.keys(MUSCLES)) if (!(k in DEF_MUSCLES)) delete MUSCLES[k]
  Object.assign(MUSCLES, DEF_MUSCLES, custom.data?.muscles || {})
  for (const o of Object.values(custom.data?.own || {})) if (!MUSCLES[o.name]) MUSCLES[o.name] = [o.main || [], o.help || []]
  // an alternative nobody described works the same muscles as the exercise it replaces
  for (const [orig, alts] of Object.entries(ALT)) for (const n of alts) if (!MUSCLES[n] && MUSCLES[orig]) MUSCLES[n] = MUSCLES[orig]
}

/** trainings a week the plan is made for: a ready program's days a week (FBW = 2 trainings, 3× a week), else one of
 *  each training. Regularność bars, the challenge targets and the streak's "cały plan" use it. */
export const planPerWeek = () => custom.data?.perWeek || visiblePlans().length || 1

export async function initPlan() {
  try { apply(await get('plan')) } catch { apply(null) }
}

// save (null = default plan), then reload into the new plan
export async function savePlan(c, go) {
  const data = c ? { ...c, v: 2, t: Date.now() } : { v: 2, t: Date.now(), days: null }
  await set('plan', JSON.parse(JSON.stringify(data)))
  if (go) history.replaceState(history.state, '', go) // no hashchange: the router must not start navigating right before the reload
  location.reload()
}

// from a backup file: its plan when newer (`t`), and always on a phone with no workouts yet (`fresh` – a new phone's
// welcome plan must not win over the person's real one; a full backup without an own plan = the basic plan)
// → true = saved, reload into it
export async function importPlan(raw, fresh = false) {
  let c = cleanPlan(raw)
  const local = (await get('plan')) || null
  if (fresh && raw == null && local?.days) c = { v: 2, t: Date.now(), days: null }
  if (c && (fresh || (c.t || 0) > (local?.t || 0))) { await set('plan', c); return true }
  return false
}
export const planData = async () => (await get('plan')) || null
