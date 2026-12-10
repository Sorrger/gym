// Second set: records, weight log, stats helpers, backup merge, auto-close, settings steppers, time texts, English.
const { plural, store, plan, stats, prefsM, weight, records, rules, now, i18n, en, catalog, muscles, scenes, rig } = await import('./b.mjs')
prefsM.prefs.goalCoach = false // goal-aware coaching has its own tests (t7)
const { state } = store
const { prefs, DEFAULT_PREFS } = prefsM
let fails = 0, n = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra ?? '') } else console.log('ok  ', m) }
const iso = d => store.iso(d)
const dAgo = k => iso(new Date(Date.now() - k * 864e5))
const reset = () => { for (const k of Object.keys(state.sessions)) delete state.sessions[k]; state.ready = true }
let seq = 0
function S(date, day, ex, extra = {}) {
  const id = 'r' + (seq++)
  const started = new Date(date + 'T18:00:00').getTime() + seq
  state.sessions[id] = { id, date, day, ex, started, finished: true, updated: started, ...extra }
  return state.sessions[id]
}
const kg = (vals, r = 8) => vals.map(w => ({ w, r, d: true }))
const BENCH = 'Wyciskanie sztangi na ławce płaskiej'
const gB = { key: BENCH, name: BENCH, unit: 'kg', target: '3 × 6-8' }
const ASSIST = { key: 'Nauka podciągania · Ze wspomaganiem', name: 'Nauka podciągania', label: 'Ze wspomaganiem', unit: 'kg', target: '3 × 6-8' }

// ---------- records ----------
reset()
S(dAgo(9), 0, { [BENCH]: kg([60, 60, 57.5]) })
S(dAgo(5), 0, { [BENCH]: kg([62.5, 60]) })
let today = S(dAgo(0), 0, { [BENCH]: [{ w: 65, r: 6, d: true }, { w: 70, r: 3, d: true, t: 'w' }, { w: 62.5, r: 8, d: false }] })
ok(records.setRecord(today, gB, 0)?.prev === 62.5, 'set record: against the best of earlier workouts')
Object.assign(today.ex[BENCH][2], { d: true, w: 66 })
ok(records.setRecord(today, gB, 2)?.prev === 65, 'set record: counts sets already ticked today, not warm-ups (70 × 3 warm-up)')
Object.assign(today.ex[BENCH][2], { d: false, w: 62.5 })
ok(records.setRecord(today, gB, 1) === null, 'warm-up sets (t=w) are never a record')
let rows = records.sessionRecords(today, [gB])
ok(rows[0].pr && rows[0].max === 65 && rows[0].prev === 62.5, 'summary: 65 after 62.5 = record', rows[0])
reset(); today = S(dAgo(0), 0, { [BENCH]: kg([40]) })
ok(records.setRecord(today, gB, 0) === null && !records.sessionRecords(today, [gB])[0].pr, 'first time ever is not a record')
reset()
S(dAgo(7), 1, { [ASSIST.key]: kg([30, 30]) })
today = S(dAgo(0), 1, { [ASSIST.key]: kg([25, 30]) })
rows = records.sessionRecords(today, [ASSIST])
ok(rows[0].pr && rows[0].max === 25 && rows[0].prev === 30, 'assisted: less help = record', rows[0])
ok(records.setRecord(today, ASSIST, 0)?.prev === 30, 'assisted: record against the least help')
reset()
const later = S(dAgo(0), 0, { [BENCH]: kg([100]) })
const earlierSameDay = S(dAgo(0), 0, { [BENCH]: kg([50]) }, { started: later.started - 3600e3 })
ok(records.setRecord(earlierSameDay, gB, 0) === null, 'a later workout the same day does not count for an earlier one')
today = S(dAgo(0), 0, { [BENCH]: [{ w: 70, r: 5, d: false }] })
ok(!records.sessionRecords(today, [gB])[0].done, 'nothing ticked → not done, no record')

// ---------- stats: warm-ups, volume, streak ----------
reset()
const s1 = S(dAgo(1), 0, { [BENCH]: [{ w: 60, r: 8, d: true }, { w: 40, r: 10, d: true, t: 'w' }, { w: 60, r: 8, d: false }] })
ok(stats.setsOf(s1) === 1, 'set count: only ticked working sets')
ok(stats.volumeOf(s1) === 480, 'volume: 60 × 8, warm-up and unticked left out', stats.volumeOf(s1))
const mon = d => { const x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x }
reset(); ok(stats.weekStreak() === 0, 'streak 0 without workouts')
const thisMon = mon(new Date())
for (const w of [1, 2, 3]) S(iso(new Date(thisMon.getTime() - w * 7 * 864e5 + 864e5)), 0, { [BENCH]: kg([60]) })
ok(stats.weekStreak() === 3, 'streak counts past weeks; an empty current week does not break it', stats.weekStreak())
S(iso(thisMon), 0, { [BENCH]: kg([60]) })
ok(stats.weekStreak() === 4, 'streak +1 with a workout this week')
reset()
S(iso(new Date(thisMon.getTime() - 7 * 864e5)), 0, { [BENCH]: kg([60]) })
S(iso(new Date(thisMon.getTime() - 21 * 864e5)), 0, { [BENCH]: kg([60]) })
ok(stats.weekStreak() === 1, 'a week without training breaks the streak')
reset()
S(dAgo(0), 1, {}, { offApp: true, started: 0 })
ok(stats.weekly(1)[0].n === 1, 'a workout marked as done outside the app counts in the week')

// ---------- backup merge (never loses data) ----------
reset()
const local = S(dAgo(2), 0, { [BENCH]: kg([60]) }, { updated: 2000 })
let added = store.mergeSessions({ [local.id]: { ...local, ex: { [BENCH]: kg([10]) }, updated: 1000 } })
ok(added === 0 && state.sessions[local.id].ex[BENCH][0].w === 60, 'older remote copy does not overwrite a newer local one')
added = store.mergeSessions({ [local.id]: { ...local, ex: { [BENCH]: kg([65]) }, updated: 3000 } })
ok(added === 1 && state.sessions[local.id].ex[BENCH][0].w === 65, 'newer remote copy wins')
added = store.mergeSessions({ x1: { date: dAgo(4), day: 1, ex: {}, updated: 5 }, 'y~draft': { date: dAgo(1), day: 0, ex: {} }, bad: { day: 0 } })
ok(added === 1 && state.sessions.x1 && !state.sessions['y~draft'] && !state.sessions.bad, 'adds new workouts, skips drafts and broken ones')
ok(state.sessions.x1.finished === true && state.sessions.x1.started > 0, 'merged workout without fields gets finished + start time')
store.mergeSessions({})
ok(state.sessions[local.id] && state.sessions.x1, 'an empty backup deletes nothing')
store.mergeSessions({ x9: { date: dAgo(1), day: 7, ex: {}, updated: 1 } })
ok(plan.PLAN[7] && plan.PLAN[7].hidden, 'unknown training index from a backup gets a hidden placeholder')

// ---------- deleted workouts don't come back ----------
reset(); for (const k of Object.keys(state.deleted)) delete state.deleted[k]
const del1 = S(dAgo(3), 0, { [BENCH]: kg([60]) }, { updated: 1000 })
const copy = JSON.parse(JSON.stringify(state.sessions))
store.remove(del1.id)
ok(!state.sessions[del1.id] && state.deleted[del1.id] > 0, 'delete leaves a tombstone')
store.mergeSessions(copy, {})
ok(!state.sessions[del1.id], 'an old backup that still has it does not bring it back')
reset(); for (const k of Object.keys(state.deleted)) delete state.deleted[k]
const other = S(dAgo(2), 1, { [BENCH]: kg([50]) }, { updated: 1000 })
store.mergeSessions({}, { [other.id]: 2000 })
ok(!state.sessions[other.id] && state.deleted[other.id] === 2000, 'deleted on another phone → removed here too')
const edited = S(dAgo(1), 1, { [BENCH]: kg([55]) }, { updated: 5000 })
store.mergeSessions({}, { [edited.id]: 3000 })
ok(!!state.sessions[edited.id], 'a workout changed after the deletion elsewhere is kept')
const remoteNew = { id: 'n1', date: dAgo(1), day: 0, ex: { [BENCH]: kg([70]) }, started: 10, finished: true, updated: 10 }
ok(store.mergeSessions({ n1: remoteNew }, {}) === 1 && state.sessions.n1, 'new workouts still come in with tombstones around')

// ---------- open workouts left for >12 h ----------
reset()
const old = Date.now() - 13 * 3600e3
S(dAgo(1), 0, { [BENCH]: kg([60]) }, { finished: false, started: old, updated: old })
S(dAgo(1), 0, { [BENCH]: [{ w: 60, d: false }] }, { finished: false, started: old, updated: old })
S(dAgo(1), 0, { [BENCH]: [{ w: 62.5, d: false }] }, { finished: false, started: old, updated: old + 60e3 })
S(dAgo(0), 0, {}, { finished: false, started: Date.now(), updated: Date.now() })
const before = Object.keys(state.sessions).length
store.closeStale()
const left = Object.values(state.sessions)
ok(left.length === before - 1, 'only the untouched old workout is dropped', left.length)
ok(left.filter(s => s.finished).length === left.length - 1, 'touched old workouts are closed and kept; a fresh one stays open')

// ---------- finishing ----------
reset()
const empty = S(dAgo(0), 0, { [BENCH]: [{ w: 60, d: false }] }, { finished: false })
ok(!store.finishSession(empty.id) && !state.sessions[empty.id], 'finishing an empty workout discards it')
const full = S(dAgo(0), 0, { [BENCH]: kg([60]) }, { finished: false })
ok(store.finishSession(full.id) && state.sessions[full.id].finished, 'finishing a workout with sets keeps it')
const manual = S(dAgo(1), 0, { [BENCH]: [{ w: 60, d: false }] }, { manual: true })
store.dropEmptyManual()
ok(!state.sessions[manual.id], 'an added past workout with nothing ticked is removed')

// ---------- weight log ----------
const P = weight.parseList('29.10 108,0\n31.10: 107.6; 2.11.2025 107,2 | 5/11 20 | 6.11 350')
ok(P.length === 3 && P[0].kg === 108 && P[1].kg === 107.6 && P[2].date === '2025-11-02', 'paste old weigh-ins: day.month weight, skips impossible values', P)
const fut = new Date(Date.now() + 40 * 864e5)
const pf = weight.parseList(fut.getDate() + '.' + (fut.getMonth() + 1) + ' 100')
ok(pf.length === 1 && pf[0].date < iso(new Date()), 'a date in the future means last year')
const L = [['2026-11-01', 100], ['2026-11-04', 99.6], ['2026-11-08', 99.4], ['2026-11-11', 99], ['2026-11-15', 98.6]].map(([date, k]) => ({ date, kg: k }))
const sm = weight.smooth(L)
ok(Math.abs(sm[1].avg - 99.8) < 1e-9 && Math.abs(sm[2].avg - 99.5) < 1e-9, '7-day average uses only the last 7 days', sm.map(x => x.avg))
const tr = weight.trend(L)
ok(tr < -0.5 && tr > -0.8, 'trend ≈ −0.6 kg/week', tr)
ok(weight.trend(L.slice(0, 3)) === null, 'trend needs 4 weigh-ins over a week')
{ // one odd weigh-in barely moves the robust pace; the estimate range and level make sense
  const D = (d, kg) => ({ date: iso(new Date(Date.UTC(2026, 10, d))), kg })
  const base = [1, 3, 5, 8, 10, 12, 15, 17, 19, 22, 24, 26].map((d, k) => D(d, 100 - 0.07 * (d - 1) + (k % 2 ? 0.3 : -0.3)))
  const p0 = weight.pace(base), p1 = weight.pace([...base, D(27, 96.5)])
  ok(Math.abs(p0.kg + 0.49) < 0.12, 'pace ≈ −0.49 kg/week through day-to-day noise', p0)
  ok(p0.how === 'avg' && Math.abs(p1.kg - p0.kg) < 0.25, 'pace from averages; one very low weigh-in moves it only a little', [p0.kg, p1.kg])
  ok(p0.lo <= p0.kg && p0.kg <= p0.hi && Math.abs(p0.level - 98.25) < 0.5, 'pace range around the value, level near the line', p0)
  ok(weight.kcalPerDay(-0.5) === -550, 'half a kilo a week ≈ 550 kcal a day')
  const last = new Date(Date.UTC(2026, 10, 26, 12)).getTime()
  const t3 = weight.paceToday(base, last + 3 * 864e5), t20 = weight.paceToday(base, last + 20 * 864e5)
  ok(t3 && t3.ago === 3 && Math.abs(t3.level - (t3.level0 + t3.kg / 7 * 3)) < 1e-9, 'pace for today moves the trend weight to today', t3)
  ok(t20 === null && weight.daysSince(base, last + 20 * 864e5) === 20, 'no pace when the last weigh-in is over 2 weeks old')
  // eating 2500 a day while losing ~0,49 kg/week → burn ≈ 2500 + 540; a 0,5 %/week cut needs ≈ burn + target kg × 1100
  const log = [{ from: '2026-10-01', kcal: 2500 }], now = last + 864e5
  const e = weight.energy(base, log, 'cut', 0.5, now)
  ok(Math.abs(e.tdee - 3040) <= 100 && e.current === 2500, 'burn from intake + weight trend', e)
  ok(Math.abs(e.suggest - (e.tdee + e.targetKg * 1100)) <= 60 && e.diff === e.suggest - 2500, 'advice for 0,5 % a week', e)
  ok(weight.energy(base, [{ from: '2026-11-20', kcal: 2500 }], 'cut', null, now).need === 'kcal', 'needs 14 days with a known intake')
  ok(weight.energy(base, log, 'maintain', null, now).suggest === e.tdee, 'maintain = eat the burn')
  ok(weight.energy(base, log, 'cut', 2, now).floored, 'never more than ~1000 kcal under the burn')
  ok(weight.intakeOn([{ from: '2026-11-01', kcal: 2400 }, { from: '2026-11-10', kcal: 2200 }], '2026-11-09') === 2400, 'intake = the step in force that day')
}
{ // gaps + two odd last days: the burn comes from the whole stretch with a known intake, not from the last 2 weigh-ins
  const D = (d, kg) => ({ date: iso(new Date(Date.UTC(2026, 9, d, 12))), kg }) // day 1 = Oct 1, days past 31 roll into Nov/Dec
  const line = d => 108 - (500 * 7 / 7700) / 7 * d // eating 2700 with a 3200 burn → −0,45 kg/week
  const noise = [0.6, -0.4, 0.2, -0.6, 0.5, -0.1, 0.3, -0.5, 0.1]
  const days = [1, 3, 5, 6, 7, 8, 9, 23, 24, 25, 26, 27, 28, 29, 30, 31, 43, 44]
  const list = days.map((d, k) => D(d, +(line(d) + (k >= days.length - 2 ? -0.6 : noise[k % noise.length])).toFixed(1)))
  const now = new Date(Date.UTC(2026, 10, 13, 14)).getTime(), log = [{ from: '2026-10-01', kcal: 2700 }]
  const e = weight.energy(list, log, 'cut', 0.3, now)
  ok(Math.abs(e.tdee - 3200) <= 150 && !e.rough && !e.early && e.n === days.length, 'gaps + 2 low last days: burn still ≈ 3200 from all weigh-ins', e)
  const p = weight.pace(list)
  ok(p.how === 'line', 'pace: a half with only 2 weigh-ins → line through all points, not half-averages', p)
  const short = weight.energy(list, [{ from: '2026-10-25', kcal: 2700 }], 'cut', 0.3, now)
  ok(short.known >= 14 && short.n < e.n, 'intake known for a shorter time → only that stretch counts', short)
  const sparse = [D(1, 100), D(4, 101.8), D(8, 98.4), D(15, 100.9), D(18, 98)]
  const r = weight.energy(sparse, log, 'cut', 0.5, new Date(Date.UTC(2026, 9, 18, 14)).getTime())
  ok(r.tdee && r.rough && r.range > 200, 'few, jumpy weigh-ins → marked as rough', r)
  ok(weight.fitLine([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }]).b === 2, 'line fit slope')
  const bulk = weight.energy(list, log, 'bulk', null, now), b2 = weight.energy(list, log, 'bulk', null, now, 300)
  ok(Math.abs(bulk.suggest - bulk.tdee - 100) <= 30 && Math.abs(b2.suggest - b2.tdee - 300) <= 30, 'bulk: burn + the chosen small surplus (default 100 kcal)', [bulk.tdee, bulk.suggest, b2.suggest])
  ok(Math.abs(bulk.targetKg * 30 / 7 - 0.39) < 0.02, 'bulk: +100 kcal ≈ +0,4 kg a month', bulk.targetKg)
  const cut5 = weight.energy(list, log, 'cut', 0.5, now)
  // one pace everywhere: with a steady logged intake the verdict/ETA pace = the line the burn comes from
  const pt = weight.paceToday(list, now, 14, log)
  ok(pt.how === 'kcal' && Math.abs(pt.kg - e.kgWeek) < 1e-9 && Math.abs(e.tdee - (2700 - pt.kg * 1100)) <= 30, 'pace shown = pace behind the burn', [pt.kg, e.kgWeek, e.tdee])
  ok(weight.paceToday(list, now, 14, [{ from: '2026-11-05', kcal: 2500 }]).how !== 'kcal', 'intake changed under 3 weeks ago → 4-week pace')
  // a new diet: −1,5 kg of glycogen/water in the first days must not count as fat (burn would come out ~+450 too high)
  const water = list.map(p => (p.date <= '2026-10-07' ? p : { ...p, kg: +(p.kg - 1.5).toFixed(1) }))
  const ew = weight.energy(water, log, 'cut', 0.5, now)
  ok(ew.early && Math.abs(ew.tdee - e.tdee) <= 80, 'first week of a new diet (water) left out of the burn', [e.tdee, ew.tdee])
  ok(weight.energy(list, log, 'cut', 2, now, 100, { female: true }).suggest >= 1200 && weight.energy([...list], [{ from: '2026-10-01', kcal: 1300 }], 'cut', 2, now, 100, { female: true }).suggest >= 1200, 'women: never below 1200 kcal')
  const long = Array.from({ length: 30 }, (_, k) => D(1 + k * 3, +(110 - 0.1 * k * 3).toFixed(1)))
  ok(weight.longCut(long) && !weight.longCut(long.slice(-15)) && !weight.longCut(long.map(p => ({ ...p, kg: 100 }))), '12+ weeks of losing → diet-break hint (not shorter, not flat)')
  ok(Math.abs(cut5.tdee - cut5.suggest - cut5.pace.level * 0.005 * 1100) <= 30, 'cut: deficit = chosen % of body weight a week', cut5)
}
weight.wstate.entries = { '2026-11-01': { kg: '100', t: 5 } }
ok(weight.weights.value[0].kg === 100 && typeof weight.smooth(weight.weights.value)[0].avg === 'number', 'a weight stored as text is read as a number')
weight.wstate.entries = { '2026-11-01': { kg: 100, t: 5 } }
ok(weight.importWeights({ '2026-11-01': { kg: 90, t: 1 }, '2026-11-02': { kg: 99, t: 2 }, 'bad': { kg: 1, t: 9 }, '2026-11-03': { kg: 0, t: 9 } }) === 1, 'weight import: only newer/new valid entries')
ok(weight.wstate.entries['2026-11-01'].kg === 100 && weight.wstate.entries['2026-11-02'].kg === 99, 'older remote weight does not overwrite')
weight.importWeights({ '2026-11-02': { del: true, t: 3 } })
ok(weight.wstate.entries['2026-11-02'].del && !weight.weights.value.some(w => w.date === '2026-11-02'), 'a newer delete (tombstone) hides the weigh-in')

// ---------- settings steppers ----------
const step = rules.NUMS.find(t => t.k === 'stepKg'), rirUp = rules.NUMS.find(t => t.k === 'rirUp')
prefs.stepKg = 2.5; rules.step(step, 1); ok(prefs.stepKg === 5, 'kg step walks through its options (2,5 → 5)')
ok(!rules.canStep(step, 1), 'last option: + disabled'); rules.step(step, 1); ok(prefs.stepKg === 5, '+ at the end does nothing')
prefs.stepKg = 3; ok(rules.canStep(step, -1), 'a value outside the options can still be stepped'); rules.step(step, -1); ok(prefs.stepKg === 2.5, '…and snaps back to 2,5')
prefs.rirUp = 1; ok(!rules.canStep(rirUp, -1), 'minimum reached: − disabled'); rules.step(rirUp, -1); ok(prefs.rirUp === 1, 'never below the minimum')
prefs.rirUp = 4; ok(!rules.rulesDefault(), 'changed rule → not default'); rules.resetRules()
ok(rules.rulesDefault() && rules.RULES.every(k => prefs[k] === DEFAULT_PREFS[k]), 'reset puts every training rule back')
ok(rules.REST.fmt(90) === '1:30' && rules.REST.fmt(300) === '5:00', 'rest time shown as m:ss')

// ---------- "… temu" ----------
const T0 = Date.now()
ok(now.agoMin(T0 - 20e3, T0) === 'przed chwilą' && now.agoMin(T0 - 5 * 60e3, T0) === '5 min temu' && now.agoMin(T0 - 3 * 3600e3, T0) === '3 godz. temu', 'time since: just now / min / hours')

// ---------- English ----------
i18n.setLang('en', false)
await i18n.loadLang('en')
const E = s => i18n.tr(s)
const PLx = /[ąćęłńóśźż]/i
ok(E('Postępy') === 'Progress' && E('  Zapisz trening ') === '  Save workout ', 'whole phrases, spaces kept')
ok(E('Ćwiczenie 2 z 9') === 'Exercise 2 of 9' && E('1 trening') === '1 workout' && E('3 treningi') === '3 workouts', 'numbers inside + plural')
ok(E('Za ciężko (5 z 6-8). Kolejne serie: 57,5 kg × 6') === 'Too heavy (5 of 6-8). Next sets: 57.5 kg × 6', 'coach advice, decimal comma → dot')
ok(E('Ostatnio: 10, 9, 9 powt. (zapas 1, 2, 3+) – wszystkie serie na górze zakresu (8-10). Czas utrudnić: schodź wolniej (5 s).') ===
  'Last time: 10, 9, 9 reps (RIR 1, 2, 3+) – all sets at the top of the range (8-10). Time to make it harder: lower more slowly (5 s).', 'nested patterns translate every part')
ok(E('Od następnego treningu – 6 tygodni ciężkich treningów. Połowa serii, ok. 10% lżej, potem wracasz do normy.') === 'From the next workout – 6 weeks of hard training. Half the sets, about 10% lighter, then back to normal.', 'light week notice')
{ const o = E('Ostatni trening (03.12) był słabszy, więc liczę od wcześniejszego – wracasz do swoich ciężarów. Ostatnio 60 kg: 8, 8, 8 powtórzeń – wszystkie serie na górze zakresu (6-8). Dziś 62,5 kg i celuj w 6, potem z treningu na trening dochodź do 8.')
  ok(o.startsWith('Your last workout (03.12) was weaker') && !PLx.test(o), 'coach off-day note + the advice both in English', o) }
{ const o = E('Ból w trakcie do 3 na 10, który mija do rana, jest w porządku – następnym razem krok dalej. Mocniejszy ból albo nie mija do rana – zaznacz „Bolało”: zostaniesz na tym kroku, a gdy zaboli znowu, wrócisz krok niżej.\n\nKrok 1 z 3: 80% ciężaru sprzed przerwy (60 kg → 47,5 kg) × 6, zostaw 2–3 powtórzenia w zapasie.')
  ok(!PLx.test(o) && o.includes('\n\nStep 1 of 3: 80% of the weight before the break (60 kg → 47.5 kg) × 6'), 'comeback note + step: two paragraphs, both in English', o) }
ok(E('Wyciskanie sztangi na ławce płaskiej') !== 'Wyciskanie sztangi na ławce płaskiej', 'exercise names are shown in English')
ok(E('8, 8, 7') === '8, 8, 7' && E('102,8 kg') === '102.8 kg', 'number lists keep their commas, decimals get a dot')
ok(E('Coś zupełnie nowego') === 'Coś zupełnie nowego', 'unknown text stays as it is')
const PL = /[ąćęłńóśźż]/i
ok(Object.entries(en.EN).every(([, v]) => !PL.test(v) || /[Jj]ęzyk/.test(v)), 'no Polish letters in English phrases', Object.entries(en.EN).filter(([, v]) => PL.test(v) && !/[Jj]ęzyk/.test(v)).slice(0, 3))
ok(en.PATTERNS.every(([src]) => { try { new RegExp(src); return true } catch { return false } }), 'every pattern is a valid regex')
ok(plan.PLAN.flatMap(p => p.ex.map(e => e[0])).filter(x => x !== plan.PULLUP).every(x => !PL.test(E(x))), 'every exercise of the basic plan has an English name',
  plan.PLAN.flatMap(p => p.ex.map(e => e[0])).filter(x => PL.test(E(x))))
// language check Dec 10 2026: every Polish number form has English, English says "1 week", not "1 weeks"
ok(['1 ćwiczenie', '4 ćwiczenia', '6 ćwiczeń', '2 serie', '1 seria', '22 rekordy', '3 pomiary', '1 dzień', '14 dni', '4 tygodnie', '2 zdjęcia', '22 minuty'].every(x => !PLx.test(E(x)) && E(x) !== x), 'every Polish count form translated', ['1 ćwiczenie', '4 ćwiczenia', '2 serie', '22 rekordy', '3 pomiary', '14 dni', '2 zdjęcia'].map(E))
ok(E('Wczytano 3 treningi i 2 pomiary wagi i 1 zdjęcie') === 'Loaded 3 workouts, 2 weigh-ins and 1 photo' && E('Przywrócono 1 trening') === 'Restored 1 workout' && E('Wczytać 22 treningi?') === 'Import 22 workouts?', 'backup messages in every form, English singular', [E('Wczytano 3 treningi i 2 pomiary wagi i 1 zdjęcie'), E('Przywrócono 1 trening')])
ok(E('1 tydzień z rzędu') === '1 week in a row' && E('+1 powt.') === '+1 rep' && E('11 serii') === '11 sets', 'English singular after 1 only', [E('1 tydzień z rzędu'), E('+1 powt.')])
ok(E('Zostało 1 powtórzenie do upadku') === '1 rep left before failure' && E('4 tygodnie ciężkich treningów') === '4 weeks of hard training', 'aria + deload reason in every form', [E('Zostało 1 powtórzenie do upadku'), E('4 tygodnie ciężkich treningów')])
{ const { pl, cnt } = plural
  ok(cnt(1, 'seria', 'serie', 'serii') === '1 seria' && cnt(3, 'seria', 'serie', 'serii') === '3 serie' && cnt(12, 'seria', 'serie', 'serii') === '12 serii' && cnt(22, 'seria', 'serie', 'serii') === '22 serie'
    && cnt(114, 'seria', 'serie', 'serii') === '114 serii' && pl(2.5, 'seria', 'serie', 'serii') === 'serii' && cnt(0, 'trening', 'treningi', 'treningów') === '0 treningów', 'Polish plural rule: 1 / 2–4 (not 12–14) / rest; fractions → many') }
i18n.setLang('pl', false)
ok(i18n.tr('Postępy') === 'Postępy', 'Polish: text untouched')

// ---------- exercise catalogue ----------
{
  const C = catalog
  function* combos(b) {
    const axes = Object.keys(b.o), vs = b.v ? b.v.map(v => v[0]) : [undefined]
    const rec = function* (i, s) { if (i === axes.length) { for (const v of vs) yield { ...s, v }; return } for (const k of b.o[axes[i]]) yield* rec(i + 1, { ...s, [axes[i]]: k }) }
    yield* rec(0, {})
  }
  const all = C.BASES.flatMap(b => [...combos(b)].map(s => C.compose(b, s)))
  const byNm = new Map(); let dup = null
  for (const r of all) { if (byNm.has(r.name) && byNm.get(r.name) !== r.id) dup = r.name; byNm.set(r.name, r.id) }
  ok(C.BASES.length >= 110 && byNm.size > 1000, 'catalogue: many bases and combinations', [C.BASES.length, byNm.size])
  ok(new Set(C.BASES.map(b => b.id)).size === C.BASES.length && new Set(C.BASES.map(b => b.pl)).size === C.BASES.length, 'catalogue: unique ids and names')
  ok(C.BASES.every(b => C.GROUPS.some(g => g.k === b.g) && Object.entries(b.o).every(([ax, ks]) => ks.every(k => C.AXES[ax]?.v[k]))), 'catalogue: groups and options exist')
  ok(C.BASES.every(b => Object.keys(b.x || {}).every(k => { const [ax, v] = k.split(':'); return b.o[ax]?.includes(v) })), 'catalogue: every option effect belongs to an option of that exercise')
  ok(all.every(r => [...r.main, ...r.help].every(m => muscles.MUSCLE_NAMES[m]) && r.main.length && !r.main.some(m => r.help.includes(m))), 'catalogue: known muscles, at least one main, main ≠ helping')
  ok(!dup, 'catalogue: one name = one combination', dup)
  ok(all.every(r => !r.name.includes('·') && r.name.length < 90), 'catalogue: names without "·" (part separator) and not too long')
  ok(all.every(r => { const b = C.byName(r.name); return b && C.compose(b.base, b.sel).id === r.id }), 'catalogue: every name leads back to its choice')
  ok(Object.entries(C.ALIASES).every(([nm, [id, sel]]) => C.compose(C.byId[id], sel).name === nm), 'catalogue: plan exercises keep their own names (history continues)')
  ok(plan.PLAN.flatMap(p => p.ex.map(e => e[0])).filter(x => x !== plan.PULLUP).every(x => C.ALIASES[x]), 'catalogue: every basic-plan exercise is in the catalogue')
  const r1 = C.compose(C.byId['bench-press'], { eq: 'db', angle: 'incline' }), r2 = C.compose(C.byId['bench-press'], { width: 'close' })
  ok(r1.name === 'Wyciskanie hantli na ławce skośnej' && r1.main.join() === 'chest' && r1.help.includes('shoulders'), 'incline bench (30°): plan name, chest main, front delts helping')
  ok(r2.name === 'Wyciskanie na ławce – sztanga, wąsko' && r2.main.includes('triceps'), 'close-grip bench: own name, triceps main')
  const cs = C.compose(C.byId['calf-raise'], { pos: 'seat', eq: 'bw' }), pu = C.compose(C.byId['pull-up'], { eq: 'as' })
  ok(cs.unit === 'reps' && pu.unit === 'kg' && pu.assisted && plan.isAssisted({ key: pu.name }), 'unit follows equipment; assisted machine = less is harder')
  ok(C.compose(C.byId['fly'], { eq: 'db', v: 'lowhigh' }).name === 'Rozpiętki – hantle' && C.axesOf(C.byId['fly'], { eq: 'db' }).axes.includes('angle'), 'options shown only where they make sense')
  const ce = C.catalogEN()
  ok(Object.values(ce).every(v => v && !/[ąćęłńóśźż]/i.test(v)), 'catalogue: English for every phrase')
  const seen = new Map(); let clash = null
  const add = (pl, en) => { if (seen.has(pl) && seen.get(pl) !== en) clash = pl; seen.set(pl, en) }
  C.GROUPS.forEach(g => add(g.pl, g.en)); Object.values(C.AXES).forEach(ax => { add(ax.pl, ax.en); Object.values(ax.v).forEach(([a, b]) => add(a, b)) })
  C.BASES.forEach(b => { add(b.pl, b.en); (b.v || []).forEach(v => add(v[1], v[2])) })
  ok(!clash, 'catalogue: one Polish phrase = one English phrase', clash)
  ok(C.GROUPS.every(g => C.BASES.some(b => b.g === g.k)), 'catalogue: every group has exercises')
  const dl = C.compose(C.byId['deadlift'], { v: 'rack' })
  ok(dl.main.includes('upperback') && dl.help.includes('hamstrings') && !C.byId['squat'].o.eq.includes('db') && !C.axesOf(C.byId['curl'], { pos: 'preacher' }).variants, 'variants only where they fit (rack pull, no Zercher with dumbbells)')
  // naming: capital first letter, the rest lowercase except names of people, brands and letters
  const PROPER = /^(T-gryf\w*|Arnolda|JM|Pallof\w*|Svend|Meadows\w*|Z-press|Y|Zottmana|Tate|GHD|V-up|V-uchwyt|Turkish|Smith|Zerchera|Pendlay|Yates|Nordic|Cuban|L-sit|Copenhagen|RKC|OHP|MC|RDL|GHR|TGU|Pec)$/
  const words = t => t.replace(/[(),–:]/g, ' ').split(/\s+/).filter(Boolean)
  const badCase = C.BASES.flatMap(b => [
    ...(b.pl[0] === b.pl[0].toUpperCase() && b.en[0] === b.en[0].toUpperCase() ? [] : [b.pl]),
    ...words(b.pl).slice(1).filter(w => /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(w) && !PROPER.test(w)),
    ...(b.v || []).flatMap(v => words(v[1]).filter(w => /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(w) && !PROPER.test(w))),
  ]).concat(Object.values(C.AXES).flatMap(ax => Object.values(ax.v).map(x => x[0]).filter(w => /^[A-ZĄĆĘŁŃÓŚŹŻ]/.test(w) && !PROPER.test(w))))
  ok(!badCase.length, 'catalogue names: capital only at the start and for proper names', badCase)
  ok(C.BASES.every(b => b.aka && b.akaEn && !/[ąćęłńóśźż]/i.test(b.akaEn)), 'catalogue: gym names in Polish and English for every exercise')
  const seenPl = new Map(); C.BASES.forEach(b => seenPl.set(b.pl.toLowerCase(), (seenPl.get(b.pl.toLowerCase()) || 0) + 1))
  ok([...seenPl.values()].every(n => n === 1) && new Set(C.BASES.map(b => b.en.toLowerCase())).size === C.BASES.length, 'catalogue: no duplicate exercise names (PL / EN)')
  const ruleBad = C.BASES.flatMap(b => [
    ...Object.entries(b.only || {}).flatMap(([k, rule]) => { const [ax, val] = k.split(':'); return [...(b.o[ax]?.includes(val) ? [] : [b.id + ' ' + k]), ...Object.entries(rule).flatMap(([ra, l]) => l.filter(x => !(ra === 'v' ? (b.v || []).map(v => v[0]) : b.o[ra] || []).includes(x)).map(x => b.id + ' ' + ra + ':' + x))] }),
    ...Object.keys(b.uq || {}).filter(k => !b.o.eq.includes(k)).map(k => b.id + ' uq ' + k),
    ...Object.entries(Array.isArray(b.vwhen) ? { eq: b.vwhen } : b.vwhen || {}).flatMap(([ax, l]) => l.filter(x => !b.o[ax]?.includes(x)).map(x => b.id + ' vwhen ' + x)),
    ...(b.r[0] < b.r[1] ? [] : [b.id + ' range']),
  ])
  ok(!ruleBad.length, 'catalogue: option rules, units per equipment and ranges point at real options', ruleBad)
  const db = C.compose(C.byId['db-row'], { pos: 'bench', side: 'both' }), cbc = C.compose(C.byId['curl'], { eq: 'bb', side: 'one' })
  ok(db.sel.side === undefined && db.name === 'Wiosłowanie hantlem jednorącz z podparciem' && !cbc.name.includes('jednostronnie'), 'impossible combinations are not offered (two-arm row on a bench, one-arm barbell curl)')
  ok(all.every(r => !(r.unit === 'kg' && (r.sel.eq === 'bd' || r.sel.eq === 'bw'))), 'catalogue: band and bodyweight are never logged in kg')
  ok(C.BASES.every(b => b.how && b.how.length === 2), 'catalogue: technique cue in both languages')
}

// ---------- own renames: history follows the exercise ----------
{
  const RDL = 'Martwy ciąg rumuński', NEW = 'RDL ze sztangą'
  const pushEx = plan.PLAN.map(p => p.ex)
  const days = plan.PLAN.map(p => ({ name: p.name, note: p.note, ex: p.ex.map(e => (e[0] === RDL ? [NEW, ...e.slice(1)] : e)) }))
  plan.applyPlan({ days, renamed: { [RDL]: NEW } })
  ok(plan.resolveName(RDL) === NEW && plan.canon(NEW) === RDL, 'rename: old name resolves to the new one, the new one remembers its origin')
  ok(plan.incOf({ key: NEW, name: NEW }) === 5, 'rename: built-in rules (kg step) still apply under the new name')
  const s1 = { ex: { [RDL]: kg([80, 80]) } }
  ok(plan.migrateNames(s1) && s1.ex[NEW]?.length === 2 && !s1.ex[RDL], 'rename: stored sets move to the new name')
  const s2 = { ex: { [RDL]: kg([80]), [NEW]: kg([90]) } }
  plan.migrateNames(s2)
  ok(s2.ex[RDL]?.length === 1 && s2.ex[NEW]?.length === 1, 'rename: a workout with both names keeps both (no sets dropped)')
  const days3 = days.map(d => ({ ...d, ex: d.ex.map(e => (e[0] === NEW ? ['RDL v3', ...e.slice(1)] : e)) }))
  plan.applyPlan({ days: days3, renamed: { [RDL]: NEW, [NEW]: 'RDL v3' } })
  ok(plan.resolveName(RDL) === 'RDL v3' && plan.canon('RDL v3') === RDL, 'rename: chains follow to the newest name')
  plan.applyPlan({ days: plan.PLAN.map((p, i) => ({ name: p.name, note: p.note, ex: pushEx[i] })), renamed: { [RDL]: NEW } })
  ok(plan.resolveName(RDL) === RDL, 'rename: a name that is in the plan again is a new exercise (mapping ignored)')
  plan.applyPlan({ days, renamed: { A: 'B', B: 'A' } })
  ok(['A', 'B'].includes(plan.resolveName('A')), 'rename: a loop in the map never hangs')
  plan.applyPlan(null)
  ok(plan.resolveName(RDL) === RDL && !plan.canon(RDL).includes('RDL'), 'rename: default plan has no own renames')
}

// ---------- exercise animations: every catalogue combination draws finite shapes in every phase ----------
{
  const C = catalog, bad = [], none = [], labels = new Set()
  const finite = sh => Object.values(sh.a || {}).every(v => typeof v !== 'number' || Number.isFinite(v)) && (!sh.at || (Number.isFinite(sh.at.x) && Number.isFinite(sh.at.y)))
  for (const b of C.BASES) {
    const sels = [C.fullSel(b)]
    for (const ax of Object.keys(b.o)) for (const val of b.o[ax]) { const s = C.fullSel(b, { ...C.fullSel(b), [ax]: val }); if (s[ax] === val) sels.push(s) }
    for (const val of (b.v || []).map(x => x[0])) { const s = C.fullSel(b, { ...C.fullSel(b), v: val }); if (s.v === val) sels.push(s) }
    for (const sel of sels) {
      const c = C.compose(b, sel)
      const sc = scenes.sceneFor(b.id, sel, { main: c.main, help: c.help })
      if (!sc) { none.push(c.name); continue }
      sc.phases.forEach(p => labels.add(p[1]))
      for (const k of [0, 0.25, 0.5, 0.75, 1]) {
        const parts = sc.rig ? rig.draw(sc, rig.poseAt(sc.frames, k)) : sc.frame(k)
        if (!parts.length || !parts.every(finite)) { bad.push(c.name + ' @' + k); break }
      }
      if (sc.box && !['x', 'y', 'w', 'h'].every(q => Number.isFinite(sc.box[q]))) bad.push(c.name + ' box')
    }
  }
  ok(!bad.length, 'animations: every combination draws finite shapes', bad.slice(0, 5))
  ok(!none.length, 'animations: every catalogue exercise has one', none.slice(0, 5))
  const missing = [...labels].filter(l => l && !en.EN[l])
  ok(!missing.length, 'animations: every phase label has an English text', missing)
}

// rest per exercise: compound longer, heavy compound longer still, isolation shorter; fixed mode = one value
{
  const { isCompound, restFor } = (await import('./b.mjs')).rest, prefs = prefsM.prefs
  const keep = { a: prefs.restAuto, m: prefs.restMulti, i: prefs.restIso, s: prefs.restSec }
  prefs.restAuto = true; prefs.restMulti = 150; prefs.restIso = 120; prefs.restSec = 90
  ok(isCompound('Wyciskanie sztangi na ławce płaskiej') && isCompound('Martwy ciąg rumuński') && isCompound('Przysiad Zerchera') && isCompound('Wiosłowanie hantlem jednorącz z podparciem'), 'compound: presses, RDL, squats, rows')
  ok(!isCompound('Unoszenie hantli bokiem') && !isCompound('Rozpiętki na bramie z dołu do góry') && !isCompound('Prostowanie nóg na maszynie') && !isCompound('Uginanie ramion z hantlami na ławce skośnej') && !isCompound('Wspięcia na palce stojąc'), 'isolation: raises, flyes, extensions, curls, calves')
  ok(restFor({ name: 'Wyciskanie sztangi na ławce płaskiej', target: '3 × 8-10' }) === 150 && restFor({ name: 'Wyciskanie sztangi na ławce płaskiej', target: '3 × 4-6' }) === 180 && restFor({ name: 'Unoszenie hantli bokiem', target: '3 × 4-6' }) === 120, 'rest: compound 2:30, heavy compound 3:00, isolation 2:00')
  prefs.restAuto = false
  ok(restFor({ name: 'Wyciskanie sztangi na ławce płaskiej', target: '3 × 4-6' }) === 90, 'one rest for all when per-exercise rest is off')
  Object.assign(prefs, { restAuto: keep.a, restMulti: keep.m, restIso: keep.i, restSec: keep.s })
}

// max test: estimate from recent sets, warm-up + opener, next attempt by feel, separate storage
{
  const M = (await import('./b.mjs')).maxM, st = store.state
  const near = (a, b, e = 0.01) => Math.abs(a - b) < e
  ok(near(M.e1Of({ w: 100, r: 5 }), 116.667) && M.e1Of({ w: 100, r: 1 }) === 100 && near(M.e1Of({ w: 100, r: 4, q: 1 }), 116.667) && M.e1Of({ w: 50, r: 12 }) === 0, 'max test: Epley with reps in reserve, single = itself, >10 reps ignored')
  const now = Date.parse('2026-12-10T12:00'), B = 'Wyciskanie sztangi na ławce płaskiej', SQ = 'Przysiad Zerchera'
  const S = { a: { id: 'a', date: '2026-11-30', ex: { [B]: [{ w: 90, r: 5, d: true, q: 1 }, { w: 90, r: 4, d: true }, { w: 60, r: 10, d: true, t: 'w' }] } },
    b: { id: 'b', date: '2026-08-01', ex: { [B]: [{ w: 110, r: 3, d: true }] } }, c: { id: 'c', date: '2026-12-01', ex: { [B]: [{ w: 95, r: 3, d: false }] } } }
  const e = M.estimate(B, S, [], now)
  ok(e && near(e.kg, 108, 0.1) && !e.stale && e.from.date === '2026-11-30', 'max test: estimate from the best recent done working set, old and undone sets ignored', e)
  const old = M.estimate(B, { b: S.b }, [], now)
  ok(old && old.stale && near(old.kg, 121, 0.1), 'max test: only old data → used but marked stale', old)
  const withT = M.estimate(B, S, [{ date: '2026-12-05', finished: true, lifts: [{ key: B, best: 115 }] }], now)
  ok(withT.kg === 115 && !withT.from, 'max test: a recent real test is never estimated below', withT)
  ok(M.estimate('Nic', S, [], now) === null, 'max test: no data → no estimate')
  const p = M.planFor({ key: B, name: B, unit: 'kg' }, 100)
  ok(p.warm.length >= 4 && p.warm.every((x, i) => !i || x.w > p.warm[i - 1].w) && p.warm.at(-1).w < p.open && p.open === 92.5 && p.warm.every(x => x.w % 2.5 === 0), 'max test: warm-up rises, ends below the 92% opener, all loadable', p)
  ok(M.planFor({ key: SQ, name: SQ, unit: 'kg' }, 100).rest > p.rest, 'max test: lower body rests longer')
  for (const est of [20, 25, 30, 40, 60]) { const q = M.planFor({ key: B, name: B, unit: 'kg' }, est)
    ok(q.open >= 20 && (q.open <= est * 0.95 || q.open === 20) && q.warm.every(x => x.w < q.open), 'max test: light estimate ' + est + ' kg → opener not above ~92%, never under the empty bar', q) }
  ok(M.nextAttempt({ key: B, name: B, est: 22, att: [{ w: 20, ok: false }] }).w === 20, 'max test: a miss never backs off below the empty bar')
  const L = (name, att, est = 100) => M.nextAttempt({ key: name, name, est, att })
  ok(L(B, []).w === 92.5, 'max test: first attempt = opener')
  ok(L(B, [{ w: 92.5, ok: true, feel: 'easy' }]).w === 97.5 && L(B, [{ w: 92.5, ok: true, feel: 'mid' }]).w === 95, 'max test: upper body +5% easy, +3% medium')
  ok(L(SQ, [{ w: 92.5, ok: true, feel: 'easy' }]).w === 100 && L(SQ, [{ w: 92.5, ok: true, feel: 'easy' }]).w > L(B, [{ w: 92.5, ok: true, feel: 'easy' }]).w, 'max test: lower body jumps more')
  const h = L(B, [{ w: 92.5, ok: true, feel: 'easy' }, { w: 100, ok: true, feel: 'hard' }])
  ok(h.end && h.w > 100, 'max test: "hard" → suggests finishing (one tiny jump still offered)', h)
  const b0 = L(B, [{ w: 92.5, ok: false }])
  ok(b0.w < 92.5 && !b0.end && b0.why === 'back', 'max test: missed opener → lighter', b0)
  const sp = L(B, [{ w: 95, ok: true, feel: 'mid' }, { w: 105, ok: false }])
  ok(sp.why === 'split' && sp.w > 95 && sp.w < 105, 'max test: miss after a make → between the two', sp)
  const two = L(B, [{ w: 95, ok: true, feel: 'mid' }, { w: 105, ok: false }, { w: 100, ok: false }])
  ok(two.end, 'max test: two misses → done')
  ok(L(B, [{ w: 100, ok: true, feel: 'mid' }, { w: 102.5, ok: false }]).end, 'max test: no room between make and miss → done')
  // simulated lifters: true max 70–200 kg, the app's estimate off by −15…+15%; following the suggestions must land
  // close to the true max in a sane number of attempts and never put more than ~5% over the true max on the bar
  let worst = 0, most = 0, over = 0
  for (const name of [B, SQ]) for (let tm = 70; tm <= 200; tm += 13) for (const err of [-0.15, -0.08, 0, 0.08, 0.15]) {
    const att = [], est = tm * (1 + err)
    for (let k = 0; k < 8; k++) {
      const n = M.nextAttempt({ key: name, name, est, att })
      if (n.end && att.some(a => a.ok)) break
      const okk = n.w <= tm, r = n.w / tm
      over = Math.max(over, r)
      att.push({ w: n.w, ok: okk, feel: !okk ? null : r < 0.93 ? 'easy' : r < 0.975 ? 'mid' : 'hard' })
      if (n.end) break
    }
    const best = M.bestOf({ att })
    worst = Math.max(worst, (tm - best) / tm); most = Math.max(most, att.length)
  }
  ok(worst < 0.06 && most <= 7 && over < 1.12, 'max test: simulated lifters end within 6% of their true max in ≤7 attempts', { worst, most, over })
  // storage: separate from workouts, ends only with attempts, junk from a file is cleaned
  const before = JSON.stringify(st.sessions)
  const t = M.startTest([{ key: B, name: B, est: 100 }, { key: SQ, name: SQ, est: 120 }], now)
  M.addAttempt(t, 0, 92.5, true, 'easy'); M.addAttempt(t, 0, 100, false)
  ok(t.lifts[0].best === 92.5 && M.openTest()?.id === t.id, 'max test: best = heaviest made attempt, test open')
  ok(M.finishTest(t) && t.lifts.length === 1 && M.maxBoard.value[B].last.kg === 92.5 && !M.openTest(), 'max test: finish keeps lifts with attempts, shows on the board')
  ok(JSON.stringify(st.sessions) === before, 'max test: workouts untouched')
  const n = M.importMaxtests({ x1: { date: '2026-01-01', lifts: [{ key: B, att: [{ w: 9999, ok: true }, { w: 80, ok: true, feel: 'weird' }] }] }, x2: { date: 'nope', lifts: [] }, x3: null })
  const x = M.mxstate.entries.x1
  ok(n === 1 && x.lifts[0].att.length === 1 && x.lifts[0].best === 80 && x.lifts[0].att[0].feel === null && !M.mxstate.entries.x2, 'max test: import cleans bad entries', x)
  M.delTest(t.id); M.delTest('x1')
  ok(!M.tests.value.length, 'max test: deleted tests are gone (tombstones)')
}

// workout origin: live (tick times) vs typed in later vs import; edits after the end are visible
{
  const O = (await import('./b.mjs')).originM
  ok(O.kindOf({}) === 'live' && O.kindOf({ manual: true }) === 'later' && O.kindOf({ imported: 'strong' }) === 'import' && O.kindOf({ offApp: true }) === 'offapp' && O.kindOf({ how: 'later' }) === 'later', 'origin: old workouts get their kind from the old flags')
  const s = { how: 'live', finished: false, ex: { A: [{ d: true }, { d: false }] } }
  O.stampTick(s, s.ex.A[0], 1000); s.ex.A[1].d = true; O.stampTick(s, s.ex.A[1], 5000)
  const o = O.originOf(s)
  ok(o.ticks && o.ticks.n === 2 && o.ticks.first === 1000 && o.ticks.last === 5000, 'origin: live ticks keep their time', o)
  const late = { how: 'later', finished: true, ex: { A: [{ d: true }] } }
  O.stampTick(late, late.ex.A[0], 9000)
  ok(!late.ex.A[0].at, 'origin: ticks in a workout typed in later get no time')
  const fin = { how: 'live', finished: true, ex: { A: [{ d: true }] } }; O.stampTick(fin, fin.ex.A[0], 9000)
  ok(!fin.ex.A[0].at, 'origin: ticks while editing a finished workout get no time')
  s.ex.A[1].d = false; O.stampTick(s, s.ex.A[1]); ok(!s.ex.A[1].at, 'origin: unticking removes the time')
  ok(O.originOf({ finished: true, ended: 1e6, updated: 1e6 + 60e3 }).edited === null && O.originOf({ finished: true, ended: 1e6, updated: 1e6 + 3600e3 }).edited === 1e6 + 3600e3, 'origin: change an hour after the end = edited, on the summary screen = not')
  const { cleanSession } = (await import('./b.mjs')).sanitizeM
  const c = cleanSession('s1', { date: '2026-12-10', how: 'hack', made: 'x', ex: { A: [{ w: 10, d: true, at: 'y' }, { w: 10, d: true, at: 5 }] } })
  ok(!c.how && !c.made && !c.ex.A[0].at && c.ex.A[1].at === 5, 'origin: a backup file cannot inject a wrong kind or times', c)
}

// workout story slides: summary + every exercise + records; live mark only on live workouts
{
  const { storyM: St } = await import('./b.mjs')
  const D = { name: 'Nogi', dateText: 'czwartek, 10 grudnia', date: '2026-12-10', minutes: 60, sets: 20, vol: 9000, records: 2, main: ['quads'], help: [], live: true,
    ex: Array.from({ length: 11 }, (_, i) => ({ name: 'Ćwiczenie ' + i + ' & <x>', best: '50 kg × 8', n: 3, pr: i < 2 })),
    recs: [{ name: 'Przysiad', now: '55 kg × 8', was: 'było 52,5 kg' }, { name: 'RDL', now: '55 kg × 8', was: '' }] }
  const sl = St.workoutSlides(D, { style: 'dark' })
  ok(sl.map(x => x.k).join() === 'w,all,rec', 'workout story: summary, all exercises, records', sl.map(x => x.k))
  ok(sl.every(x => x.svg.startsWith('<svg') && x.svg.endsWith('</svg>') && !x.svg.includes('<x>') && !/NaN|undefined/.test(x.svg)), 'workout story: valid, escaped SVGs')
  ok((sl[1].svg.match(/Ćwiczenie \d+/g) || []).length === 11 && /<path/.test(sl[1].svg) && sl[1].svg.includes('60 min') && sl[1].svg.includes('podniesione'), 'workout story: every exercise + body figure + time / tonnage on the list slide')
  const big = St.workoutListSvg({ ...D, ex: Array.from({ length: 30 }, (_, i) => ({ name: 'Ćwiczenie ' + i, best: '50 kg × 8', n: 3 })) })
  ok((big.match(/Ćwiczenie \d+/g) || []).length === 26 && big.includes('i jeszcze 4') && !/NaN/.test(big), 'workout story: 30 exercises → two columns of 26 + "i jeszcze 4"')
  ok(sl[0].svg.includes('zapisany na żywo') && !St.workoutSvg({ ...D, live: false }).includes('zapisany na żywo'), 'workout story: live mark only for live workouts')
  ok(St.workoutSlides({ ...D, ex: D.ex.slice(0, 1), recs: [] }).length === 1, 'workout story: one exercise, no records = one slide')
}

// suggested vs lifted: recorded on each live tick; heavier than suggested = own choice; no suggestion = own
{
  const O = (await import('./b.mjs')).originM
  const s = { how: 'live', finished: false }
  const sug = { kind: 'up', sets: [{ w: 60, r: 8 }, { w: 60, r: 8 }] }
  const a = { w: 70, r: 8, d: true }, b = { w: 60, r: 8, d: true }, c = { w: 55, r: 8, d: true }, w = { w: 40, r: 5, d: true, t: 'w' }
  O.stampSuggestion(s, a, 0, sug); O.stampSuggestion(s, b, 1, sug); O.stampSuggestion(s, c, 5, sug); O.stampSuggestion(s, w, 0, sug)
  ok(a.sw === 60 && a.sr === 8 && c.sw === 60 && !w.sw && !w.own, 'suggestion: kept per set (last one for extra sets), not for warm-ups')
  const v = O.vsSuggestion([a, b, c, w])
  ok(v.over === 1 && v.same === 1 && v.under === 1 && v.sw === 60, 'suggestion: one heavier, one as suggested, one lighter', v)
  const own = { w: 50, r: 8, d: true }; O.stampSuggestion(s, own, 0, { kind: 'first' })
  const off = { w: 50, r: 8, d: true }; O.stampSuggestion(s, off, 0, sug, false)
  ok(own.own && off.own && !own.sw, 'suggestion: first time or coach off = own choice')
  const lat = { w: 50, r: 8, d: true }; O.stampSuggestion({ how: 'later', finished: true }, lat, 0, sug)
  ok(!lat.sw && !lat.own, 'suggestion: nothing recorded when typing a workout in later')
  a.d = false; O.stampSuggestion(s, a, 0, null); ok(a.sw == null, 'suggestion: unticking clears it')
  const as = O.vsSuggestion([{ w: 20, sw: 30, d: true }], true); ok(as.over === 1, 'suggestion: assisted – less help than suggested = harder')
}
globalThis.T2 = { n, fails }
