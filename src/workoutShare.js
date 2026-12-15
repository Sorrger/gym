// One workout, ready to share: the numbers (workoutData), a text for the share sheet (workoutText)
// and the story picture (workoutSvg in story.js). Pure functions over the stored session.
import { PLAN, COLORS, entriesOf, fmtVal, unitOfKey } from './plan'
import { workoutMinutes } from './store'
import { setCounts } from './metrics'
import { volumeOf, fmtTon } from './stats'
import { musclesOf } from './muscles'
import { sessionRecords, recVal, recWas } from './views/workout/records'
import { kindOf } from './origin'
import { isWork } from './recordRule'
import { newWith } from './badges'
import { t, LOC } from './i18n'

// best working set: "60 kg × 8" (most reps at the top weight), "30 s", "12 powt."; done without values = ✓
function bestText(r) {
  if (r.max == null) return '✓'
  if (r.unit !== 'kg') return fmtVal(r.max, r.unit)
  const reps = r.work.filter(x => x.w === r.max && x.r != null).map(x => x.r)
  return fmtVal(r.max, 'kg') + (reps.length ? ' × ' + Math.max(...reps) : '')
}

// the plan's exercises of a workout + anything stored that is no longer in the plan (renamed / removed later)
function groupsOf(s) {
  const groups = entriesOf(s.day, s), known = new Set(groups.map(g => g.key))
  return [...groups, ...Object.keys(s.ex || {}).filter(k => !known.has(k)).map(k => ({ key: k, name: k, label: null, unit: unitOfKey(k, s.ex[k]) }))]
}
/** the numbers of ONE workout – the same on Start (last workout), Historia, the workout page, its summary and the share
 *  picture: minutes, sets ticked / planned (warm-ups never), tonnes, records (light weeks never) */
export function workoutNumbers(s, now = Date.now()) {
  const c = setCounts(s), rows = sessionRecords(s, groupsOf(s)).filter(r => r.done)
  return { minutes: workoutMinutes(s, now), sets: c.n, planned: c.t, vol: volumeOf(s), records: rows.filter(r => r.pr).length, rows }
}

/** @param {any} s session */
export function workoutData(s, now = Date.now()) {
  const plan = PLAN[s.day] || { name: t('Trening'), key: '' }
  const N = workoutNumbers(s, now), rows = N.rows, minutes = N.minutes
  const main = new Set(), help = new Set()
  rows.forEach(r => { const m = musclesOf(r.name); m.main.forEach(x => main.add(x)); m.help.forEach(x => help.add(x)) })
  main.forEach(x => help.delete(x))
  return {
    name: plan.name, color: COLORS[plan.key] || '', date: s.date,
    dateText: new Date(s.date + 'T12:00').toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long' }),
    minutes, sets: N.sets, vol: N.vol, records: N.records, deload: !!s.deload,
    // records first: a share picture is where a record lives
    ex: rows.map(r => ({ name: r.name + (r.label ? ' · ' + r.label : ''), best: bestText(r), n: r.work.filter(isWork).length || (s.ex?.[r.key] || []).filter(x => x.d).length, pr: r.pr }))
      .sort((a, b) => (b.pr ? 1 : 0) - (a.pr ? 1 : 0)),
    // only workouts logged live in the app can be shared (origin.js); records with what they beat
    live: kindOf(s) === 'live',
    recs: rows.filter(r => r.pr).map(r => ({ name: r.name + (r.label ? ' · ' + r.label : ''), now: recVal(r), was: recWas(r) })),
    badges: N.sets ? newWith(s.id).map(e => ({ title: e.title, name: e.name })) : [],
    main: [...main], help: [...help]
  }
}

/** share-sheet text of a workout */
export function workoutText(D) {
  const nums = [D.minutes ? D.minutes + ' min' : '', D.sets + ' ' + t('serii'), D.vol ? fmtTon(D.vol) : '',
    D.records ? t('Rekordy') + ': ' + D.records : ''].filter(Boolean).join(' · ')
  const lines = ['Inch Up · ' + D.name + ' · ' + D.dateText, nums, '',
    ...D.ex.map((e, i) => (i + 1) + '. ' + e.name + ' – ' + e.best + (e.pr ? ' (' + t('rekord') + ')' : ''))]
  return lines.filter((l, i) => l || i === 3).join('\n').trim()
}
