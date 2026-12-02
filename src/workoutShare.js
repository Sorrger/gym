// One workout, ready to share: the numbers (workoutData), a text for the share sheet (workoutText)
// and the story picture (workoutSvg in story.js). Pure functions over the stored session.
import { PLAN, COLORS, entriesOf, fmtVal, unitOfKey } from './plan'
import { counts } from './store'
import { volumeOf, fmtTon } from './stats'
import { musclesOf } from './muscles'
import { stravaFor } from './strava'
import { sessionRecords } from './views/workout/records'
import { isWork } from './recordRule'
import { t, LOC } from './i18n'

// best working set: "60 kg × 8" (most reps at the top weight), "30 s", "12 powt."; done without values = ✓
function bestText(r) {
  if (r.max == null) return '✓'
  if (r.unit !== 'kg') return fmtVal(r.max, r.unit)
  const reps = r.work.filter(x => x.w === r.max && x.r != null).map(x => x.r)
  return fmtVal(r.max, 'kg') + (reps.length ? ' × ' + Math.max(...reps) : '')
}

/** @param {any} s session */
export function workoutData(s, now = Date.now()) {
  const plan = PLAN[s.day] || { name: t('Trening'), key: '' }
  // plan exercises + anything stored that is no longer in the plan (renamed / removed later)
  const groups = entriesOf(s.day, s), known = new Set(groups.map(g => g.key))
  const extra = Object.keys(s.ex || {}).filter(k => !known.has(k)).map(k => ({ key: k, name: k, label: null, unit: unitOfKey(k, s.ex[k]) }))
  const rows = sessionRecords(s, [...groups, ...extra]).filter(r => r.done)
  const sv = stravaFor(s.id)
  let minutes = 0
  if (sv?.elapsed) minutes = Math.round(sv.elapsed / 60)
  else if (s.started) { const m = Math.round(((s.finished ? s.updated : now) - s.started) / 60000); if (m > 0 && m < 300) minutes = m }
  const main = new Set(), help = new Set()
  rows.forEach(r => { const m = musclesOf(r.name); m.main.forEach(x => main.add(x)); m.help.forEach(x => help.add(x)) })
  main.forEach(x => help.delete(x))
  const c = counts(s)
  return {
    name: plan.name, color: COLORS[plan.key] || '', date: s.date,
    dateText: new Date(s.date + 'T12:00').toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' }),
    minutes, sets: c.n, vol: volumeOf(s), records: rows.filter(r => r.pr).length, deload: !!s.deload,
    hr: sv?.hr ? Math.round(sv.hr) : null, kcal: sv?.kcal ? Math.round(sv.kcal) : null,
    ex: rows.map(r => ({ name: r.name + (r.label ? ' · ' + r.label : ''), best: bestText(r), n: r.work.filter(isWork).length || (s.ex?.[r.key] || []).filter(x => x.d).length, pr: r.pr })),
    main: [...main], help: [...help]
  }
}

/** share-sheet text of a workout */
export function workoutText(D) {
  const nums = [D.minutes ? D.minutes + ' min' : '', D.sets + ' ' + t('serii'), D.vol ? fmtTon(D.vol) : '',
    D.records ? t('Rekordy') + ': ' + D.records : ''].filter(Boolean).join(' · ')
  const hr = [D.hr ? t('śr. tętno') + ' ' + D.hr + ' bpm' : '', D.kcal ? D.kcal + ' kcal' : ''].filter(Boolean).join(' · ')
  const lines = ['Inch Up · ' + D.name + ' · ' + D.dateText, nums, hr, '',
    ...D.ex.map((e, i) => (i + 1) + '. ' + e.name + ' – ' + e.best + (e.pr ? ' (' + t('rekord') + ')' : ''))]
  return lines.filter((l, i) => l || i === 3).join('\n').trim()
}
