// Breaks (injury, illness, trip) – prefs.pauses [{ from, to|null, why, t, sev?, area? }]
import { prefs } from './prefs'
import { setPref } from './account'
import { iso } from './store'

const today = () => iso(new Date())
/** the break running today, else null */
export const currentPause = () => (prefs.pauses || []).find(p => p.from <= today() && (!p.to || p.to >= today())) || null
/** end today's break: started today → dropped; else it ends yesterday (past weeks stay frozen) */
export function endPause() {
  const p = currentPause(); if (!p) return
  const y = iso(new Date(Date.now() - 864e5))
  setPref('pauses', (prefs.pauses || []).flatMap(q => (q !== p ? [q] : q.from >= today() ? [] : [{ ...q, to: y }])))
}
