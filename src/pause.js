// Breaks (injury, illness, trip) – prefs.pauses [{ from, to|null, why, t, sev?, area?, light? }] (light: false = don't start lighter after it)
import { prefs } from './prefs'
import { setPref } from './account'
import { iso, fmtShort } from './store'
import { AREAS, SEVERITY } from './injury'

const today = () => iso(new Date())
/** the break running today, else null */
export const currentPause = () => (prefs.pauses || []).find(p => p.from <= today() && (!p.to || p.to >= today())) || null
/** end today's break: started today → dropped; else it ends yesterday (past weeks stay frozen) */
export function endPause() {
  const p = currentPause(); if (!p) return
  const y = iso(new Date(Date.now() - 864e5))
  setPref('pauses', (prefs.pauses || []).flatMap(q => (q !== p ? [q] : q.from >= today() ? [] : [{ ...q, to: y }])))
}

export const WHY = [{ v: 'injury', t: 'Kontuzja' }, { v: 'ill', t: 'Choroba' }, { v: 'away', t: 'Wyjazd' }, { v: 'other', t: 'Inne' }]
/** the break covering this (past or today) date, else null */
export const pauseOn = date => (date > today() ? null : (prefs.pauses || []).find(p => p.from <= date && (p.to || today()) >= date) || null)
/** breaks touching [from, to] (ISO dates), oldest first */
export const pausesIn = (from, to) => (prefs.pauses || []).filter(p => p.from <= to && p.from <= today() && (p.to || today()) >= from).sort((a, b) => a.from.localeCompare(b.from))
/** "Kontuzja · średnia · Kolano" / "Choroba" / "Przerwa" */
export function pauseLabel(p) {
  if (p.why === 'injury') {
    const sev = SEVERITY.find(x => x.k === p.sev)?.t, area = (p.area || []).map(k => AREAS.find(a => a.k === k)?.t).filter(Boolean)
    return ['Kontuzja', sev && sev.toLowerCase(), area.join(', ')].filter(Boolean).join(' · ')
  }
  return WHY.find(x => x.v === p.why && x.v !== 'other')?.t || 'Przerwa'
}
/** "3.12–5.12" / "od 3.12" (still running) */
export const pauseDates = p => (p.to ? (p.to === p.from ? fmtShort(p.from) : fmtShort(p.from) + '–' + fmtShort(p.to)) : 'od ' + fmtShort(p.from))

// the same break again: by its time stamp, older entries without one by start + reason
const same = (a, b) => (a.t && b.t ? a.t === b.t : a.from === b.from && a.why === b.why)
/** save a new break, or replace `old` (edit) with `p` */
export function savePause(p, old = null) {
  const rest = (prefs.pauses || []).filter(q => !(old && same(q, old)))
  setPref('pauses', [...rest.slice(-30), { ...p, t: old?.t || p.t || Date.now() }].sort((a, b) => a.from.localeCompare(b.from)))
}
/** delete a break (the weeks it covered count normally again) */
export function deletePause(p) { setPref('pauses', (prefs.pauses || []).filter(q => !same(q, p))) }
