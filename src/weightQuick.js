// Quick "today's weight" dialog – used on the Weight page and from the Start tile (one tap, no page change).
import { scale } from 'ionicons/icons'
import { ask } from './dialog'
import { weights, setWeight, waterFrom, ODD_KG, ODD_PCT } from './weight'
import { iso } from './store'
import { toU, fromU, isLb } from './units'

export const fmtKg = v => String(Math.round(v * 10) / 10).replace('.', ',')
// typed body weight in the shown unit → that number (null when it can't be a body weight)
export const parseKg = v => { const n = +String(v || '').replace(',', '.').replace(/[^\d.]/g, ''); const lo = isLb() ? 66 : 30, hi = isLb() ? 660 : 300; return n >= lo && n <= hi ? Math.round(n * 10) / 10 : null }
// A number far from the usual weight (a typo like 118 instead of 101) asks once before it is saved.
// kg = the new weight in kg; true = save it. Same limit as the calculations (weight.js oddDates).
export function oddFor(kg, date, list = weights.value) {
  const near = list.filter(p => p.date !== date && !waterFrom(p.date) && Math.abs(Date.parse(p.date + 'T12:00') - Date.parse(date + 'T12:00')) <= 14 * 864e5).map(p => p.kg).sort((a, b) => a - b)
  if (near.length < 2) return null
  const m = near.length >> 1, med = near.length % 2 ? near[m] : (near[m - 1] + near[m]) / 2
  return Math.abs(kg - med) > Math.max(ODD_KG, ODD_PCT * med) ? med : null
}
export async function okWeight(kg, date) {
  const med = oddFor(kg, date)
  if (med == null) return true
  const diff = toU(kg) - toU(med), U = isLb() ? 'lb' : 'kg'
  const r = await ask({ icon: scale, color: '#ff9500', title: 'Na pewno ' + fmtKg(toU(kg)) + ' ' + U + '?',
    message: 'To o ' + fmtKg(Math.abs(diff)) + ' ' + U + (diff > 0 ? ' więcej' : ' mniej') + ' niż zwykle (ok. ' + fmtKg(toU(med)) + ' ' + U + '). Może literówka?',
    buttons: [{ text: 'Popraw', role: 'fix', kind: 'primary' }, { text: 'Tak, zapisz', role: 'ok', kind: 'soft' }] })
  return r.role === 'ok'
}
// returns 'saved' | 'details' | null
export async function askWeight({ details = false, value = null } = {}) {
  const today = iso(new Date()), list = weights.value
  const cur = list.find(p => p.date === today), last = list[list.length - 1]
  const buttons = [{ text: 'Zapisz', role: 'ok', kind: 'primary' }]
  if (details) buttons.push({ text: 'Wykres i szczegóły', role: 'details', kind: 'soft' })
  buttons.push({ text: 'Anuluj', role: 'cancel', kind: 'plain' })
  const r = await ask({ icon: scale, title: 'Dzisiejsza waga', message: cur ? 'Dziś już zapisane – możesz poprawić.' : (isLb() ? 'W funtach, rano na czczo, np. 181,6' : 'W kilogramach, rano na czczo, np. 82,4'),
    input: { mode: 'decimal', step: 0.1, value: value ?? (cur ? fmtKg(toU(cur.kg)) : ''), placeholder: last ? fmtKg(toU(last.kg)) : '0,0' }, buttons })
  if (r.role === 'details') return 'details'
  if (r.role !== 'ok') return null
  const kg = parseKg(r.value)
  if (kg == null) { await ask({ icon: scale, title: 'Nie rozumiem liczby', message: isLb() ? 'Wpisz wagę w lb, np. 181,6' : 'Wpisz wagę w kg, np. 82,4', buttons: [{ text: 'OK', role: 'ok', kind: 'primary' }] }); return null }
  if (!(await okWeight(fromU(kg), today))) return askWeight({ details, value: fmtKg(kg) })
  setWeight(today, fromU(kg))
  return 'saved'
}
