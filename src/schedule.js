// What to train and when: today's suggestion, trainings marked as done outside the app, workouts added afterwards
import { PLAN, FREE, entriesOf, WEEKDAY_TO_DAY, visiblePlans } from './plan'
import { prefs } from './prefs'
import { setPref, account } from './account'
import { state, sorted, iso, hasData, prefill, saveNow, forget, markRamp } from './store'
import { newId, V } from './schema'
import { pauseOn } from './pause'
import { isBreak, usualGap } from './comeback'

export function lastDoneOf(day) { return sorted().find(s => s.day === day && hasData(s)) || null }
// which plan to do now, from the plan's weekdays (week = Mon–Sun):
// 1) today's scheduled plan if not done this week yet ("Dziś")
// 2) else a plan of this week whose day already passed and wasn't done – earliest first ("Zaległy"),
//    e.g. Pull skipped on Tuesday → Wednesday or the weekend suggests Pull
// 3) else the next scheduled plan not done yet this week, or Push of next week ("Następny")
// A missed training is carried only within its week: a new week starts again from that week's schedule.
// "Pomiń" (prefs.skips) = treated as done for that week; so is a training whose day fell in a break. Without weekdays (own plan): the next training after the
// last one done or skipped; after a break as long as the comeback gap the plan starts again from its first training.
// Workouts without a plan (FREE) never move the rotation.
// Done this week = done on any day this week (order can change). A plan done today doesn't count as missed.
export function suggestion(now = new Date()) {
  const today = iso(now), wd = (now.getDay() + 6) % 7 // 0 = Monday
  const monday = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - wd))
  const doneWeek = new Set(Object.values(state.sessions).filter(s => s.date >= monday && s.date <= today && (hasData(s) || s.offApp)).map(s => s.day))
  // skipped on purpose this week: not suggested again
  for (const k of prefs.skips || []) if (k.date >= monday && k.date <= today) doneWeek.add(k.day)
  const sched = Object.entries(WEEKDAY_TO_DAY).map(([js, day]) => ({ wd: (+js + 6) % 7, day })).sort((a, b) => a.wd - b.wd)
  // no fixed weekdays (own plan): just the next training in order after the last one done
  if (!sched.length) {
    const vis = visiblePlans(), done = sorted().find(s => s.day !== FREE && (hasData(s) || s.offApp))
    // a skip newer than the last workout moves the rotation on too
    const skip = [...(prefs.skips || [])].filter(k => !done || k.date >= done.date).sort((a, b) => (a.date < b.date ? 1 : -1))[0]
    const last = skip || done
    // a long break (as long as the comeback gap): start the plan from its first training again
    const gap = done ? Math.round((new Date(today + 'T12:00').getTime() - new Date(done.date + 'T12:00').getTime()) / 864e5) : 0
    // nothing done today → the next training in order is today's ("Dziś"); after one today it's "Następny"
    const kind = done?.date === today ? 'next' : 'today'
    const trainedOn = [...new Set(sorted().filter(s => hasData(s) || s.offApp).map(s => s.date))]
    if (!skip && isBreak(gap, usualGap(trainedOn))) return { day: vis[0] ?? 0, kind, restart: true }
    const k = last ? vis.findIndex(i => i > last.day) : 0
    return { day: vis[k < 0 ? 0 : k] ?? 0, kind }
  }
  const todays = sched.find(x => x.wd === wd)
  if (todays && !doneWeek.has(todays.day)) return { day: todays.day, kind: 'today' }
  // a training whose day fell in a break (injury, illness, trip) isn't carried as missed – the break skipped it
  const dateOf = w => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - wd + w))
  // …nor one from before the person started using the app (a new user isn't behind on day one)
  // start = when this phone's profile was made, or the first workout if that's older (imported history)
  const made = account.created ? iso(new Date(account.created)) : null, first = sorted().at(-1)?.date
  const since = made && first && first < made ? first : made
  const missed = sched.find(x => x.wd < wd && !doneWeek.has(x.day) && !pauseOn(dateOf(x.wd)) && (!since || dateOf(x.wd) >= since))
  if (missed) return { day: missed.day, kind: 'missed' }
  const upcoming = sched.find(x => x.wd > wd && !doneWeek.has(x.day))
  return { day: (upcoming || sched[0]).day, kind: 'next' }
}
export const suggestedDay = () => suggestion().day
/** "Pomiń": the training isn't done this week on purpose – the suggestion moves on (weights, streak and plan stay) */
export function skipDay(day, now = new Date()) {
  const date = iso(now)
  setPref('skips', [...(prefs.skips || []).filter(k => k.date >= iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60))), { day, date }])
}
export function unskip(day, now = new Date()) {
  const wd = (now.getDay() + 6) % 7, monday = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - wd))
  setPref('skips', (prefs.skips || []).filter(k => !(k.day === day && k.date >= monday)))
}

// a training done without logging it in the app (forgot the phone, before installing it)
// Stored as an empty finished session { offApp: true } on that plan's scheduled day, so it travels with the backup
// file. It counts as a workout (streak, Regularność, the challenge, Historia shows it as a mark) but has no sets, tonnes
// or records, and it stops the plan from being suggested as missed.
// date: the day it was done (picked by the user); default = the plan's scheduled day this week, or today if that's later.
export function markDoneOff(day, date = null, now = new Date()) {
  if (!date) {
    const wd = (now.getDay() + 6) % 7
    const js = +Object.keys(WEEKDAY_TO_DAY).find(k => WEEKDAY_TO_DAY[k] === day)
    const back = js >= 0 ? Math.max(0, wd - ((js + 6) % 7)) : 0
    date = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() - back))
  }
  const id = 'off' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  state.sessions[id] = { id, date, day, plan: PLAN[day]?.key, ex: {}, started: 0, finished: true, updated: Date.now(), offApp: true, made: Date.now(), how: 'offapp' }
  saveNow()
  return state.sessions[id]
}
// "Dodaj zrobiony trening" with sets: a finished workout on a past day, sets prefilled from last time (unticked).
// Opens in edit mode; the user ticks what was done. Left without any ticked set → removed (dropEmptyManual).
export function addPastSession(day, date) {
  const now = Date.now(), started = new Date(date + 'T18:00:00').getTime()
  const s = { id: newId(now), v: V.session, date, day, plan: PLAN[day]?.key, ex: {}, started, finished: true, updated: now, manual: true, made: now, how: 'later' }
  entriesOf(day).forEach(g => { s.ex[g.key] = prefill(g, g.sets || 1, false, s.id, date) })
  markRamp(s)
  state.sessions[s.id] = s
  saveNow()
  return s
}
export function dropEmptyManual() {
  let n = 0
  for (const s of Object.values(state.sessions)) if (s.manual && s.finished && !hasData(s)) { forget(s.id); n++ }
  if (n) saveNow()
}
export const offMarks = () => Object.values(state.sessions).filter(s => s.offApp)
