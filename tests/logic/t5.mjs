// Fifth set: the weight coach (double progression) case by case, live advice, and records (weight + reps).
const { store, plan, coach, stats, records, recRule, prefsM, comebackM: cb } = await import('./b.mjs')
prefsM.prefs.goalCoach = false // goal-aware coaching has its own tests (t7)
const { state } = store
const { prefs, DEFAULT_PREFS } = prefsM
let fails = 0, n = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra ?? '') } else console.log('ok  ', m) }
const keep = JSON.parse(JSON.stringify(prefs))
for (const k of ['rirUp', 'repsGain', 'stepKg', 'failN', 'dropPct']) prefs[k] = DEFAULT_PREFS[k]
prefs.comebackAuto = false // older cases use history weeks before 'now'; the gap rule has its own tests
const bench = plan.PLAN[0].ex[0][0]
const g = plan.entriesOf(0).find(x => x.key === bench) // 3 × 6-8, step 2,5
const clear = () => { for (const k of Object.keys(state.sessions)) delete state.sessions[k] }
let id = 0
const st = (w, r, q, t) => ({ w, r, d: true, ...(q != null ? { q } : {}), ...(t ? { t } : {}) })
const now = () => ({ id: 'now', date: '2026-12-02', started: Date.parse('2026-12-02T18:00'), day: 0, ex: {} })
// history: oldest first
const H = (...ws) => { clear(); ws.forEach((sets, i) => { const s = { id: 'h' + (++id), date: '2026-11-' + String(10 + i * 3).padStart(2, '0'), day: 0, finished: true, ex: { [bench]: sets } }; s.started = Date.parse(s.date + 'T18:00'); state.sessions[s.id] = s }) }
const sug = (...ws) => { H(...ws); return coach.suggest(g, now()) }
const W = 60, sets3 = (...r) => r.map(x => st(W, x))
const plan3 = s => s.sets?.map(x => x.w + '×' + x.r).join(' ')

// --- double progression, case by case
let s = sug(sets3(8, 8, 8)); ok(s.kind === 'up' && plan3(s) === '62.5×6 62.5×6 62.5×6', 'coach: 8,8,8 → +2,5 kg, back to 6', plan3(s))
s = sug(sets3(8, 7, 8)); ok(s.kind === 'same' && plan3(s) === '60×8 60×8 60×8', 'coach: 8,7,8 → same weight, 8,8,8', plan3(s))
s = sug(sets3(8, 8, 7)); ok(s.kind === 'same' && plan3(s) === '60×8 60×8 60×8', 'coach: 8,8,7 → same weight, 8,8,8')
s = sug(sets3(7, 7, 7)); ok(plan3(s) === '60×8 60×8 60×8', 'coach: 7,7,7 → 8,8,8')
s = sug(sets3(6, 6, 6)); ok(plan3(s) === '60×7 60×7 60×7', 'coach: 6,6,6 → +1 rep per set')
s = sug(sets3(8, 7, 6)); ok(s.kind === 'same' && plan3(s) === '60×8 60×8 60×7', 'coach: 8,7,6 after a jump → keep the weight, 8,8,7', plan3(s))
s = sug(sets3(6, 5, 4)); ok(s.kind === 'same' && plan3(s) === '60×7 60×6 60×6', 'coach: 6,5,4 once → no drop yet, never below the bottom', plan3(s))
s = sug(sets3(5, 5, 4), sets3(5, 5, 4)); ok(s.kind === 'down' && plan3(s) === '55×6 55×6 55×6', 'coach: stuck twice (5,5,4 → 5,5,4) → 10 % lighter', plan3(s))
s = sug(sets3(5, 5, 4), sets3(6, 5, 4)); ok(s.kind === 'same', 'coach: below the range but more reps than last time → no drop')
s = sug(sets3(5, 5, 4), [st(57.5, 6), st(57.5, 6), st(57.5, 6)], sets3(5, 5, 4)); ok(s.kind === 'same', 'coach: two bad workouts not in a row at that weight → no drop')
s = sug(sets3(9, 9, 9)); ok(s.kind === 'up' && s.sets[0].w === 62.5, 'coach: over the top → one step')
s = sug(sets3(11, 11, 11)); ok(s.kind === 'up' && s.sets[0].w === 65, 'coach: every set 3+ over the top → two steps')
s = sug(sets3(12, 10, 8)); ok(s.kind === 'up' && s.sets[0].w === 62.5, 'coach: mixed but all at the top → one step')
s = sug(sets3(8, 8)); ok(s.kind === 'same' && plan3(s) === '60×8 60×8 60×8', 'coach: only 2 of 3 sets done → do all 3 first')
s = sug(sets3(8, 8, 8, 8)); ok(s.kind === 'up', 'coach: an extra set does not block adding weight')
// reps in reserve
s = sug([st(W, 6, 3), st(W, 6, 3), st(W, 6, 3)]); ok(s.kind === 'up' && s.sets[0].w === 62.5, 'coach: 3+ left in every set at the bottom → too light, add now')
s = sug([st(W, 7, 0), st(W, 7, 0), st(W, 7, 0)]); ok(plan3(s) === '60×7 60×7 60×7', 'coach: 0 left → same reps again')
s = sug([st(W, 7, 2), st(W, 7, 1), st(W, 7, 0)]); ok(plan3(s) === '60×8 60×8 60×7', 'coach: 2,1,0 left → +1,+1,+0')
s = sug([st(W, 8, 0), st(W, 8, 0), st(W, 8, 0)]); ok(s.kind === 'up', 'coach: top of the range even with 0 left → add')
s = sug([st(W, 5, 3), st(W, 5, 3), st(W, 5, 3)]); ok(s.kind === 'same' && plan3(s) === '60×7 60×7 60×7', 'coach: below the range with 3+ left → +2 reps, no weight yet')
s = sug([st(W, 8, 3), st(W, 8), st(W, 8, 3)]); ok(s.kind === 'up', 'coach: top reached, one unknown zapas → still add')
// sets at different weights: the working weight = most sets
s = sug([st(60, 8), st(60, 8), st(65, 3)]); ok(s.kind === 'same' && plan3(s) === '60×8 60×8 60×8', 'coach: one heavier try (65×3) does not move the working weight', plan3(s))
s = sug([st(55, 8), st(60, 8), st(60, 8)]); ok(s.kind === 'same' && s.sets[0].w === 60, 'coach: ramp 55 → 60, 60 → work at 60')
s = sug([st(60, 8), st(62.5, 6), st(62.5, 6)]); ok(s.kind === 'same' && plan3(s) === '62.5×7 62.5×7 62.5×7', 'coach: moved up mid-workout → the new weight counts')
s = sug([st(62.5, 6), st(60, 8), st(57.5, 10)]); ok(s.sets[0].w === 62.5, 'coach: reverse pyramid (one set each) → the heaviest')
s = sug([st(W, 8), st(W, 8), st(W, 8), st(45, 12, null, 'd')]); ok(s.kind === 'up', 'coach: a drop set does not count')
s = sug([st(40, 10, null, 'w'), st(W, 8), st(W, 8), st(W, 8)]); ok(s.kind === 'up' && s.sets[0].w === 62.5, 'coach: a warm-up set does not count')
s = sug([st(40, 10, null, 'w'), st(40, 10, null, 'w'), st(W, 8), st(W, 8), st(W, 8)]); ok(s.kind === 'up' && s.sets[0].w === 62.5, 'coach: more warm-ups than working sets still ignored')
s = sug([st(W, 5, null, 'f'), st(W, 5, null, 'f'), st(W, 5, null, 'f')], [st(W, 5, null, 'f'), st(W, 5, null, 'f'), st(W, 5, null, 'f')]); ok(s.kind === 'down', 'coach: sets marked "to failure" count as working sets')
// deload weeks are skipped in history
H(sets3(8, 8, 8)); const dl = { id: 'dl', date: '2026-11-25', started: Date.parse('2026-11-25T18:00'), day: 0, deload: true, finished: true, ex: { [bench]: [st(55, 6), st(55, 6)] } }; state.sessions.dl = dl
s = coach.suggest(g, now()); ok(s.kind === 'up' && s.sets[0].w === 62.5, 'coach: a light week in between is ignored')
// assisted machine: less help = harder
const AK = 'Nauka podciągania · Ze wspomaganiem', ag = { key: AK, name: 'Nauka podciągania', label: 'Ze wspomaganiem', unit: 'kg', target: '3 × 6-8', sets: 3, stage: 2 }
const SA = (...ws) => { clear(); ws.forEach((sets, i) => { const x = { id: 'a' + i, date: '2026-11-1' + i, started: i + 1, day: 1, finished: true, ex: { [AK]: sets } }; state.sessions[x.id] = x }) }
SA([st(25, 8), st(25, 8), st(25, 8)]); s = coach.suggest(ag, { id: 'n', date: '2026-12-02', started: 99, day: 1, ex: {} }); ok(s.kind === 'up' && s.sets[0].w === 20, 'coach assisted: 8,8,8 → 5 kg less help', s.sets?.[0])
SA([st(25, 5), st(25, 5), st(25, 4)], [st(25, 5), st(25, 5), st(25, 4)]); s = coach.suggest(ag, { id: 'n', date: '2026-12-02', started: 99, day: 1, ex: {} }); ok(s.kind === 'down' && s.sets[0].w > 25, 'coach assisted: stuck → more help', s.sets?.[0])
SA([st(25, 8), st(25, 8), st(20, 4)]); s = coach.suggest(ag, { id: 'n', date: '2026-12-02', started: 99, day: 1, ex: {} }); ok(s.sets[0].w === 25, 'coach assisted: one try with less help does not move the working weight')

// --- live advice during the workout
const L = arr => coach.live(g, { id: 'now', ex: { [bench]: arr } })
const open = (w = 60) => ({ w, r: 6, d: false })
ok(L([st(40, 5, null, 'w'), open()]) === null, 'live: a warm-up set below the range says nothing (was: "lighter, 35 kg")')
ok(L([st(20, 12, null, 'w'), open()]) === null, 'live: a light warm-up says nothing')
ok(L([st(60, 8), st(40, 12, null, 'd'), open()]) === null, 'live: a drop set says nothing')
ok(L([st(60, 4, 0), open()])?.w === 55, 'live: 4 reps, 0 left → lighter 55')
ok(L([st(60, 4), open()])?.w === 55, 'live: 4 reps, zapas unknown → lighter')
ok(L([st(60, 4, 2), open()]) === null, 'live: 4 reps but 2 left → nothing (stopped early, not too heavy)')
ok(L([st(60, 11), open()])?.w === 62.5, 'live: 3 over the top → heavier')
ok(L([st(60, 8, 3), open()])?.w === 62.5, 'live: top + 3 left → heavier')
ok(L([st(60, 6, 3), open()]) === null, 'live: bottom + 3 left → nothing during the workout')
ok(L([st(60, 4, 0), st(60, 4, 0)]) === null, 'live: nothing left to do → nothing')
ok(L([st(60, 4, 0), open(55)]) === null, 'live: the next sets already have the lighter weight → nothing')
ok(L([st(60, 4, 0), st(60, 8, null, 'w'), { w: 60, r: 6, d: false, t: 'w' }]) === null, 'live: only unticked warm-ups left → nothing')

// --- records (one rule everywhere)
const R = (x, prev) => recRule.recordOf(x, prev, g)
const P = [st(60, 8), st(60, 7), st(57.5, 10)]
ok(R(st(62.5, 3), P)?.kind === 'w', 'record: heavier than ever = weight record, any reps')
ok(R(st(60, 9), P)?.kind === 'r' && R(st(60, 9), P).prev === 8, 'record: 60 × 9 after 60 × 8 = reps record (was 8)')
ok(R(st(60, 8), P) === null, 'record: equal = no record')
ok(R(st(57.5, 9), P) === null, 'record: 57,5 × 9 when 60 × 8 and 57,5 × 10 exist = no record')
ok(R(st(57.5, 11), P)?.kind === 'r', 'record: 57,5 × 11 beats 57,5 × 10 = reps record')
ok(R(st(55, 12), P) === null, 'record: a lighter weight never done before = no record (not a fair comparison)')
ok(R(st(65, 1, null, 'w'), P) === null, 'record: warm-up sets never count')
ok(R(st(60, 12, null, 'd'), P) === null, 'record: a drop set never makes a reps record')
ok(R(st(62.5, 3), []) === null, 'record: the first time is never a record')
ok(R({ w: 60, d: true }, P) === null, 'record: no reps written → no reps record')
const PA = [st(25, 8), st(25, 6)]
ok(recRule.recordOf(st(20, 4), PA, ag)?.kind === 'w', 'record assisted: less help = record')
ok(recRule.recordOf(st(25, 9), PA, ag)?.kind === 'r', 'record assisted: more reps with the same help = reps record')
ok(recRule.recordOf(st(30, 12), PA, ag) === null, 'record assisted: more help = no record')
const hang = { key: 'Nauka podciągania · Wiszenie', name: 'Nauka podciągania', label: 'Wiszenie', unit: 's' }
ok(recRule.recordOf({ w: 35, d: true }, [{ w: 30, d: true }], hang)?.kind === 'w' && recRule.recordOf({ w: 30, d: true }, [{ w: 30, d: true }], hang) === null, 'record seconds: longer = record, same = no')
// best record of a workout: weight first, else the most reps
const B = recRule.bestRecord([st(60, 9), st(62.5, 4), st(60, 10)], P, g)
ok(B.kind === 'w' && B.w === 62.5, 'record: a weight record wins over a reps record in the same workout')
ok(recRule.bestRecord([st(60, 9), st(60, 10)], P, g).r === 10, 'record: the best reps record of the workout')
// pop-up while training: against earlier workouts and today's ticked sets
H(sets3(8, 8, 8)); const t = now(); t.ex[bench] = [st(60, 9), { w: 60, r: 9, d: false }, { w: 60, r: 6, d: false }]
ok(records.setRecord(t, g, 0)?.kind === 'r', 'pop-up: first 60 × 9 → reps record')
t.ex[bench][1].d = true
ok(records.setRecord(t, g, 1) === null, 'pop-up: second 60 × 9 the same day → no second record')
ok(records.setRecord(t, g, 2) === null, 'pop-up: an unticked set is never a record')
clear(); ok(records.setRecord(t, g, 0) === null, 'pop-up: no history → no record')
// summary + Postępy count the same
H(sets3(8, 8, 8)); const fin = now(); fin.ex[bench] = [st(60, 9), st(60, 8), st(60, 8)]; fin.finished = true
const row = records.sessionRecords(fin, [g])[0]
ok(row.pr && row.rec.kind === 'r' && records.recVal(row) === '60 kg × 9' && records.recWas(row) === 'było 60 kg × 8', 'summary: reps record shown as 60 kg × 9, było 60 kg × 8', [records.recVal(row), records.recWas(row)])
state.sessions.fin = { ...fin, id: 'fin' }
const ev = stats.recordsOf(bench, g); ok(ev.length === 1 && ev[0].kind === 'r' && ev[0].id === 'fin', 'Postępy: the same record is counted once', ev)
H(sets3(8, 8, 8), sets3(8, 8, 8), [st(62.5, 6), st(62.5, 6), st(62.5, 5)], [st(62.5, 7), st(62.5, 6), st(62.5, 6)], [st(62.5, 7), st(62.5, 7), st(62.5, 6)])
ok(stats.recordsOf(bench, g).map(e => e.kind).join() === 'w,r', 'Postępy: 60 → 62,5 (weight record) → 62,5 × 7 (reps record) → 62,5 × 7 again (nothing)', stats.recordsOf(bench, g))
// light week never makes a record, and the warm-ups in history are ignored
H(sets3(8, 8, 8)); state.sessions.dl2 = { id: 'dl2', date: '2026-11-30', started: Date.parse('2026-11-30T18:00'), day: 0, deload: true, finished: true, ex: { [bench]: [st(60, 9)] } }
ok(stats.recordsOf(bench, g).length === 0, 'Postępy: a record in a light week does not count')
H([st(100, 1, null, 'w'), st(60, 8), st(60, 8)], sets3(8, 8, 8, 8)); ok(stats.recordsOf(bench, g).length === 0, 'Postępy: a heavy warm-up typed by mistake is not the best')
ok(store.series(bench).every(p => p.w === 60), 'series: warm-ups left out of the chart line')

// --- one weaker workout (bad day / first one back after an injury) doesn't pull the next suggestion down
s = sug(sets3(8, 8, 8), sets3(5, 5, 5)); ok(s.kind === 'up' && plan3(s) === '62.5×6 62.5×6 62.5×6' && /słabszy/.test(s.text), 'offday: 8,8,8 then a weak 5,5,5 → still +2,5 kg from 8,8,8', [plan3(s), s.text])
s = sug(sets3(8, 8, 7), [st(50, 8), st(50, 8), st(50, 8)]); ok(s.kind === 'same' && plan3(s) === '60×8 60×8 60×8', 'offday: lighter 50 kg once → back to 60 kg', plan3(s))
s = sug(sets3(8, 8, 8), [st(W, 8)]); ok(s.kind === 'up' && s.sets[0].w === 62.5, 'offday: stopped after 1 set → counted from the full workout before', plan3(s))
s = sug(sets3(8, 8, 8), sets3(7, 7, 7)); ok(s.kind === 'same' && plan3(s) === '60×8 60×8 60×8' && !/słabszy/.test(s.text), 'offday: 7,7,7 after 8,8,8 is a normal day (≈3 %) → not skipped', plan3(s))
s = sug(sets3(8, 8, 8), sets3(6, 6, 6), sets3(5, 5, 5)); ok(!/słabszy/.test(s.text) && s.sets[0].w === 60 && plan3(s) === '60×6 60×6 60×6', 'offday: two weaker in a row = a real drop → build on the last one', plan3(s))
s = sug(sets3(5, 5, 4), sets3(5, 5, 4), [st(55, 6), st(55, 6), st(55, 6)]); ok(!/słabszy/.test(s.text) && s.sets[0].w === 55, 'offday: the lighter weight the coach asked for is not skipped', plan3(s))
s = sug(sets3(8, 8, 8), sets3(5, 5, 5), sets3(8, 8, 8)); ok(s.kind === 'up' && !/słabszy/.test(s.text), 'offday: weak one in the middle, good one last → normal', plan3(s))
// workouts during a break don't count (unless there is nothing else); the comeback ramp has its own tests
prefs.comeback = false
prefs.pauses = [{ from: '2026-11-12', to: '2026-11-14', why: 'ill' }]
s = sug(sets3(8, 8, 7), [st(40, 8), st(40, 8), st(40, 8)]); ok(plan3(s) === '60×8 60×8 60×8' && /przerwy/.test(s.text), 'pause: the light workout during the break is ignored', [plan3(s), s.text])
prefs.pauses = [{ from: '2026-11-01', to: null, why: 'injury' }]
s = sug([st(40, 8), st(40, 8), st(40, 8)]); ok(s.sets[0].w === 42.5 && !/przerwy/.test(s.text), 'pause: only break workouts → build on them anyway', plan3(s))
prefs.pauses = []
prefs.comeback = true
// a new workout is prefilled the same way (coach off)
H(sets3(8, 8, 8), sets3(5, 5, 5))
const pf = store.prefill(g, 3, false); ok(pf.map(x => x.w + '×' + x.r).join(' ') === '60×8 60×8 60×8', 'offday: new workout prefilled from the good workout', pf)
H(sets3(8, 8, 7), [st(50, 8), st(50, 8), st(50, 8)])
ok(store.prefill(g, 3, false)[0].w === 60, 'offday: prefill skips the one light workout too')
SA([st(25, 8), st(25, 8), st(25, 7)], [st(40, 6), st(40, 6), st(40, 6)]); s = coach.suggest(ag, { id: 'n', date: '2026-12-02', started: 99, day: 1, ex: {} })
ok(s.sets[0].w === 25 && /słabszy/.test(s.text), 'offday assisted: one workout with much more help → back to 25 kg help', s.sets?.[0])

// --- comeback after a break / an injury (comeback.js): lighter steps per exercise, then normal
const at = (date, sets, extra = {}) => { const s = { id: 'c' + (++id), date, day: 0, finished: true, ex: { [bench]: sets }, ...extra }; s.started = Date.parse(date + 'T18:00'); state.sessions[s.id] = s }
const nowOn = date => ({ id: 'now', date, started: Date.parse(date + 'T19:00'), day: 0, ex: {} })
clear(); at('2026-10-01', sets3(8, 8, 8))
prefs.pauses = [{ from: '2026-10-05', to: '2026-10-08', why: 'ill' }]
s = coach.suggest(g, nowOn('2026-10-10')); ok(s.kind !== 'comeback' && s.sets[0].w === 62.5, 'comeback: a few days ill → no ramp, normal progression', plan3(s))
prefs.pauses = [{ from: '2026-10-05', to: '2026-11-05', why: 'away' }]
s = coach.suggest(g, nowOn('2026-11-06')); ok(s.kind === 'comeback' && plan3(s) === '47.5×6 47.5×6 47.5×6', 'comeback: a month away → 80% × bottom of the range', plan3(s))
at('2026-11-06', [st(47.5, 6), st(47.5, 6), st(47.5, 6)])
s = coach.suggest(g, nowOn('2026-11-09')); ok(s.kind === 'comeback' && s.sets[0].w === 55, 'comeback: next step 90%', plan3(s))
at('2026-11-09', [st(55, 6), st(55, 6), st(55, 6)])
s = coach.suggest(g, nowOn('2026-11-12')); ok(s.kind === 'comeback' && s.sets[0].w === 60 && /Ostatni krok/.test(s.text), 'comeback: last step = the weight before the break', plan3(s))
at('2026-11-12', sets3(7, 6, 6))
s = coach.suggest(g, nowOn('2026-11-15')); ok(s.kind === 'same' && s.sets[0].w === 60, 'comeback: done → normal double progression again', plan3(s))
// injury: only the hurt area gets the ramp, and severity decides how slow
clear(); at('2026-10-01', sets3(8, 8, 8))
prefs.pauses = [{ from: '2026-10-05', to: '2026-10-09', why: 'injury', sev: 'mid', area: ['shoulder'] }]
s = coach.suggest(g, nowOn('2026-10-10')); ok(s.kind === 'comeback' && s.sets[0].w === 35 && /Bolało/.test(s.note), 'comeback: medium shoulder injury → bench 60% + pain rule', [plan3(s), s.note])
prefs.pauses = [{ from: '2026-10-05', to: '2026-10-09', why: 'injury', sev: 'mid', area: ['shoulder'], light: false }]
s = coach.suggest(g, nowOn('2026-10-10')); ok(s.kind !== 'comeback' && s.sets[0].w >= 60, 'comeback: a break marked "don\'t start lighter" keeps the weights', plan3(s))
prefs.pauses = [{ from: '2026-10-05', to: '2026-10-09', why: 'injury', sev: 'mid', area: ['knee'] }]
s = coach.suggest(g, nowOn('2026-10-10')); ok(s.kind !== 'comeback', 'comeback: knee injury does not slow the bench press')
prefs.pauses = [{ from: '2026-10-05', to: '2026-10-09', why: 'injury', sev: 'hard', area: [] }]
s = coach.suggest(g, nowOn('2026-10-10')); ok(s.sets[0].w === 30 && /lekarza/.test(s.note), 'comeback: serious injury, no area → whole body, 50% + see a doctor/physio', plan3(s))
// a painful workout holds the step back
prefs.pauses = [{ from: '2026-10-05', to: '2026-10-09', why: 'injury', sev: 'light', area: ['chest'] }]
at('2026-10-10', [st(47.5, 6), st(47.5, 6), st(47.5, 6)], { pain: { [bench]: true } })
s = coach.suggest(g, nowOn('2026-10-13')); ok(s.sets[0].w === 47.5 && s.comeback.step === 0, 'comeback: "Bolało" → stay on the lighter step', plan3(s))
at('2026-10-13', [st(47.5, 6), st(47.5, 6), st(47.5, 6)])
s = coach.suggest(g, nowOn('2026-10-16')); ok(s.sets[0].w === 55, 'comeback: a good workout after a painful one → the next step', plan3(s))
at('2026-10-16', [st(55, 6), st(55, 6), st(55, 6)], { pain: { [bench]: true } })
s = coach.suggest(g, nowOn('2026-10-19')); ok(s.sets[0].w === 47.5, 'comeback: it hurt a second time → one step back', plan3(s))
// the owner's case: hurt after Tuesday, a light 50 % workout on Saturday inside the break → Monday builds on Tuesday, not Saturday
clear(); at('2026-11-10', sets3(8, 8, 8)); at('2026-11-14', [st(30, 8), st(30, 8), st(30, 8)])
prefs.pauses = [{ from: '2026-11-11', to: '2026-11-15', why: 'injury', sev: 'light', area: ['chest'] }]
s = coach.suggest(g, nowOn('2026-11-17')); ok(s.sets[0].w >= 45 && s.sets[0].w <= 60, 'comeback: a light workout during the injury break does not set the weights – the ramp starts from before it', plan3(s))
prefs.pauses = [{ from: '2026-11-11', to: '2026-11-15', why: 'injury', sev: 'light', area: ['chest'], light: false }]
s = coach.suggest(g, nowOn('2026-11-17')); ok(s.sets[0].w >= 60, 'comeback off for that break + a light workout in it → builds on Tuesday (60 kg or more)', plan3(s))
prefs.pauses = []
s = coach.suggest(g, nowOn('2026-11-17')); ok(s.sets[0].w >= 60, 'no break marked: one 50 % workout is an off day → builds on Tuesday (60 kg or more)', plan3(s))
// "lżejszy trening / gorszy dzień" marked by hand: ignored for the next weights even twice in a row
clear(); at('2026-11-10', sets3(8, 8, 8)); at('2026-11-12', sets3(5, 5, 5), { easy: true }); at('2026-11-14', sets3(5, 5, 5), { easy: true })
s = coach.suggest(g, nowOn('2026-11-17')); ok(s.sets[0].w >= 60, 'easy: two marked lighter workouts don\'t pull the weights down', plan3(s))
clear(); at('2026-11-10', sets3(8, 8, 8)); at('2026-11-12', sets3(5, 5, 5)); at('2026-11-14', sets3(5, 5, 5))
s = coach.suggest(g, nowOn('2026-11-17')); ok(s.sets[0].w <= 60 && !(s.kind === 'up'), 'easy: the same two unmarked = a real drop (control)', plan3(s))
// during an open injury break the hurt part is already on the first step; the live "too light" stays quiet
prefs.pauses = [{ from: '2026-10-05', to: null, why: 'injury', sev: 'light', area: ['chest'] }]
clear(); at('2026-10-01', sets3(8, 8, 8))
s = coach.suggest(g, nowOn('2026-10-07')); ok(s.kind === 'comeback' && s.sets[0].w === 47.5, 'comeback: training during an injury break → first step', plan3(s))
const ls = { id: 'now', date: '2026-10-07', started: 1, day: 0, ex: { [bench]: [st(47.5, 12, 3), { w: 47.5, r: 6, d: false }] } }
ok(coach.live(g, ls) == null, 'comeback: no "too light, add weight" advice during the ramp')
H(sets3(8, 8, 8)); { const d = k => { const x = new Date(); x.setDate(x.getDate() - k); return store.iso(x) }; prefs.pauses = [{ from: d(15), to: d(3), why: 'injury', sev: 'light', area: ['chest'] }] }
ok(store.prefill(g, 3, false)[0].w === 47.5, 'comeback: a new workout is prefilled with the comeback step')
prefs.pauses = []

// --- comeback: every case (Dec 5 2026 review)
const allEx = plan.PLAN.flatMap((d, i) => plan.entriesOf(i))
const legs = allEx.find(x => /Zercher/i.test(x.key))
const repsEx = allEx.find(x => x.unit === 'reps' && x.target)
const atK = (date, key, sets, extra = {}) => { const s = { id: 'k' + (++id), date, day: 0, finished: true, ex: { [key]: sets }, ...extra }; s.started = Date.parse(date + 'T18:00'); state.sessions[s.id] = s }
const cbOn = () => { prefs.comeback = true; prefs.comebackPace = 'normal'; prefs.comebackAuto = true; prefs.comebackGap = 14 }
cbOn()
// a long gap without a marked break: noticed by itself (setting), or only when marked
clear(); prefs.pauses = []; at('2026-10-01', sets3(8, 8, 8))
s = coach.suggest(g, nowOn('2026-11-15')); ok(s.kind === 'comeback' && s.sets[0].w === 47.5 && s.comeback.steps === 3, 'comeback: 6 weeks without training, nothing marked → noticed, 80%', plan3(s))
prefs.comebackAuto = false
s = coach.suggest(g, nowOn('2026-11-15')); ok(s.kind !== 'comeback', 'comeback: "notice by itself" off and nothing marked → normal', plan3(s))
prefs.pauses = [{ from: '2026-10-20', to: '2026-11-01', why: 'away' }]
s = coach.suggest(g, nowOn('2026-11-15')); ok(s.kind === 'comeback' && s.sets[0].w === 47.5, 'comeback: "notice" off but a break marked inside the gap → ramp by the real gap', plan3(s))
cbOn(); prefs.pauses = []
s = coach.suggest(g, nowOn('2026-10-11')); ok(s.kind !== 'comeback', 'comeback: 10 days off → normal (under 2 weeks)', plan3(s))
prefs.comebackGap = 7
s = coach.suggest(g, nowOn('2026-10-11')); ok(s.kind === 'comeback' && s.sets[0].w === 55, 'comeback: gap setting 7 days → 10 days off = 90%', plan3(s))
cbOn()
s = coach.suggest(g, nowOn('2027-01-15')); ok(s.kind === 'comeback' && s.sets[0].w === 42.5 && s.comeback.steps === 4, 'comeback: over 8 weeks off → 70%, 4 steps', plan3(s))
// pace
prefs.comebackPace = 'slow'; s = coach.suggest(g, nowOn('2026-11-15')); ok(s.sets[0].w === 42.5 && s.comeback.steps === 4, 'comeback pace slow: 6 weeks → 70%, one step more', plan3(s))
prefs.comebackPace = 'fast'; s = coach.suggest(g, nowOn('2026-11-15')); ok(s.sets[0].w === 55 && s.comeback.steps === 2, 'comeback pace fast: 6 weeks → 90%, one step less', plan3(s))
s = coach.suggest(g, nowOn('2026-10-22')); ok(s.kind !== 'comeback', 'comeback pace fast: 3 weeks off → no lighter workouts at all', plan3(s))
cbOn()
ok(JSON.stringify(cb.ramp([0.6, 5], 'normal')) === '[0.6,0.7,0.8,0.9,1]' && JSON.stringify(cb.ramp([0.5, 6], 'slow')) === '[0.4,0.5,0.6,0.7,0.8,0.9,1]' && JSON.stringify(cb.ramp([0.8, 3], 'fast')) === '[0.9,1]', 'comeback: ramp shapes (normal / slow / fast)')
// switched off → never, even with an injury
prefs.comeback = false; prefs.pauses = [{ from: '2026-10-05', to: '2026-10-09', why: 'injury', sev: 'hard', area: [] }]
s = coach.suggest(g, nowOn('2026-10-10')); ok(s.kind !== 'comeback', 'comeback off in settings → no ramp even after a serious injury', plan3(s))
cbOn()
// knee injury, bench trained during the break: no gap for the bench, its workouts during the break count as normal
clear(); at('2026-10-01', sets3(8, 8, 8)); at('2026-10-06', sets3(8, 8, 8)); at('2026-10-10', sets3(8, 8, 8)); at('2026-10-14', sets3(8, 8, 8))
atK('2026-10-01', legs.key, [st(60, 8), st(60, 8), st(60, 8)])
prefs.pauses = [{ from: '2026-10-04', to: '2026-10-25', why: 'injury', sev: 'mid', area: ['knee'] }]
s = coach.suggest(g, nowOn('2026-10-27')); ok(s.kind !== 'comeback' && s.sets[0].w === 62.5, 'comeback: bench trained through a knee injury → normal progression, break workouts count', plan3(s))
s = coach.suggest(legs, { ...nowOn('2026-10-27'), ex: {} }); ok(s.kind === 'comeback' && s.sets[0].w === 35 && s.comeback.injured, 'comeback: the knee exercise after that break → 60%', s.sets?.[0])
// injury + long gap: the stricter number, the pain note stays
clear(); at('2026-08-01', sets3(8, 8, 8)); prefs.pauses = [{ from: '2026-08-03', to: '2026-10-05', why: 'injury', sev: 'light', area: ['chest'] }]
s = coach.suggest(g, nowOn('2026-10-06')); ok(s.sets[0].w === 42.5 && s.comeback.injured && /Bolało/.test(s.note), 'comeback: light injury but 2 months off → 70% (stricter) with the pain rule', [plan3(s), s.note])
// an old injury no longer matters (other parts trained every week, the bench not since)
clear(); at('2026-01-01', sets3(8, 8, 8)); for (let d = new Date('2026-01-02T12:00'); d < new Date('2026-11-30'); d.setDate(d.getDate() + 7)) atK(store.iso(d), legs.key, [st(60, 8)])
prefs.pauses = [{ from: '2026-01-05', to: '2026-02-01', why: 'injury', sev: 'hard', area: [] }]
s = coach.suggest(g, nowOn('2026-12-01')); ok(s.kind !== 'comeback', 'comeback: injury over half a year ago → ignored', plan3(s))
prefs.pauses = [{ from: '2026-09-05', to: '2026-10-01', why: 'injury', sev: 'hard', area: [] }]; clear(); at('2026-09-01', sets3(8, 8, 8)); for (let d = new Date('2026-09-02T12:00'); d < new Date('2026-11-30'); d.setDate(d.getDate() + 7)) atK(store.iso(d), legs.key, [st(60, 8)])
s = coach.suggest(g, nowOn('2026-12-01')); ok(s.kind === 'comeback' && s.sets[0].w === 30, 'comeback: injury 2 months ago, the bench not done since → still starts at 50%', plan3(s))
// the workout being done today doesn't count as a step yet; another one earlier today does
clear(); prefs.pauses = []; at('2026-10-01', sets3(8, 8, 8))
const today = { id: 'today', date: '2026-11-15', started: Date.parse('2026-11-15T18:00'), day: 0, finished: false, ex: { [bench]: [st(47.5, 6), st(47.5, 6), { w: 47.5, r: 6, d: false }] } }
state.sessions.today = today
s = coach.suggest(g, today); ok(s.kind === 'comeback' && s.comeback.step === 0, 'comeback: ticking sets today does not move today to the next step', s.comeback)
ok(coach.suggest(g, { ...nowOn('2026-11-15'), id: 'later' }).comeback.step === 1, 'comeback: a second workout the same day → next step')
delete state.sessions.today
// hurt in today's workout, break saved after it: that workout is the "before", not a comeback step
clear(); at('2026-10-01', sets3(8, 8, 8)); at('2026-10-04', sets3(8, 8, 8))
prefs.pauses = [{ from: '2026-10-04', to: '2026-10-10', why: 'injury', sev: 'mid', area: ['chest'], t: Date.parse('2026-10-04T20:00') }]
s = coach.suggest(g, nowOn('2026-10-12')); ok(s.kind === 'comeback' && s.sets[0].w === 35 && s.comeback.step === 0, 'comeback: break marked after the workout where it happened → that one is the "before", first step', s.comeback)
prefs.pauses = []
// reps exercise and an assisted machine
if (repsEx) { clear(); atK('2026-10-01', repsEx.key, [{ w: 12, d: true }, { w: 12, d: true }]); s = coach.suggest(repsEx, nowOn('2026-11-15')); ok(s.kind === 'comeback' && s.sets[0].w === 10, 'comeback: reps exercise → 80% of the reps (12 → 10)', s.sets?.[0]) }
clear(); atK('2026-10-01', AK, [st(30, 8), st(30, 8), st(30, 8)]); s = coach.suggest(ag, nowOn('2026-11-15'))
ok(s.kind === 'comeback' && s.sets[0].w > 30, 'comeback: assisted machine → more help, not less', s.sets?.[0])
// a past workout added by hand is prefilled for its own day
clear(); at('2026-10-01', sets3(8, 8, 8))
ok(store.prefill(g, 3, false, null, '2026-11-15')[0].w === 47.5 && store.prefill(g, 3, false, null, '2026-10-05')[0].w === 60, 'comeback: prefill of a past day uses that day (gap) – not today')
prefs.pauses = []

for (const k of Object.keys(keep)) prefs[k] = keep[k]
clear()
globalThis.T5 = { n, fails }
