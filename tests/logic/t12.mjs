// Edge cases from the Dec 15 2026 review: long histories (speed), typos in body weight, impossible dates / future
// clocks in synced data, imported dates, protein for big bodies.
const { store, recRule, plan } = await import('./b.mjs')
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : '') } else console.log('ok  ', m) }

// --- records: the running summary gives exactly what the old "compare with every earlier set" rule gave
const oldRecordOf = (x, prev, g) => {
  if (!recRule.isWork(x) || !prev.length) return null
  const as = plan.isAssisted(g)
  const ws = prev.map(p => p.w), bestW = as ? Math.min(...ws) : Math.max(...ws)
  if (as ? x.w < bestW : x.w > bestW) return { kind: 'w', prev: bestW }
  if (g.unit !== 'kg' || x.t === 'd' || !(x.r > 0) || !prev.some(p => p.w === x.w)) return null
  const bestR = Math.max(0, ...prev.filter(p => (as ? p.w <= x.w : p.w >= x.w)).map(p => p.r || 0))
  return x.r > bestR ? { kind: 'r', prev: bestR } : null
}
let seed = 7
const rnd = k => { seed = (seed * 16807) % 2147483647; return seed % k }
const groups = [{ unit: 'kg', name: 'Wyciskanie' }, { unit: 'kg', name: 'Podciąganie nachwytem (wspomagane)' }, { unit: 'reps', name: 'Allahy' }, { unit: 's', name: 'Wiszenie' }]
let same = 0, total = 0, recs = 0
for (const g of groups) {
  const prev = [], P = recRule.prevSets()
  for (let i = 0; i < 1500; i++) {
    const x = { w: 20 + (i / 60 | 0) * 2.5 + rnd(4) * 2.5, r: rnd(14), d: rnd(10) > 0, ...(rnd(8) === 0 ? { t: 'd' } : rnd(9) === 0 ? { t: 'w' } : {}) }
    const a = JSON.stringify(oldRecordOf(x, prev, g)), b = JSON.stringify(recRule.recordOf(x, P, g)), c = JSON.stringify(recRule.recordOf(x, prev, g))
    total++; if (a === b && a === c) same++; if (a !== 'null') recs++
    if (recRule.isWork(x)) { prev.push(x); recRule.addPrev(P, x) }
  }
}
ok(same === total && recs > 50, `records: running summary = old rule on ${total} random sets (${recs} records)`, { same, total })
ok(recRule.recordOf({ w: 60, r: 8, d: true }, [], groups[0]) === null, 'records: first time is never a record (summary)')
ok(JSON.stringify(recRule.bestRecord([{ w: 60, r: 9, d: true }], recRule.prevSets([{ w: 60, r: 8, d: true }]), groups[0])) === '{"kind":"r","prev":8,"w":60,"r":9}', 'records: bestRecord takes a summary too')

// --- speed: 6 years of training (≈1250 workouts) – all statistics of Postępy, reports and badges stay fast
{
  const { stats, badgesM, reportM } = await import('./b.mjs')
  const S = store.state.sessions, saved = { ...S }
  for (const k of Object.keys(S)) delete S[k]
  const start = new Date('2020-12-01T18:00')
  let c = 0
  for (let d = 0; d < 6 * 365; d++) {
    const dt = new Date(start.getTime() + d * 864e5), day = { 1: 0, 2: 1, 4: 2, 5: 3 }[dt.getDay()]
    if (day == null) continue
    const ex = {}
    for (const g of plan.entriesOf(day)) ex[g.key] = [0, 1, 2].map(i => ({ w: 40 + (d / 30 | 0) * 0.5 + (i ? 0 : 2.5), r: 6 + (d % 3), d: true }))
    const id = 'perf' + (++c); S[id] = { id, date: store.iso(dt), day, ex, started: dt.getTime(), finished: true, updated: dt.getTime() + 3e6 }
  }
  const t0 = performance.now()
  stats.overview(null); stats.prBoard(); stats.recentPRs(5, null); badgesM.badges(); reportM.report('y', '2026')
  const ms = performance.now() - t0
  ok(ms < 6000, `speed: Postępy + records + badges + year report for ${c} workouts in ${Math.round(ms)} ms (was ~60 s)`)
  for (const k of Object.keys(S)) delete S[k]
  Object.assign(S, saved)
}

// --- body weight: one typo must not turn the pace and the calorie advice upside down
{
  const { weight: W } = await import('./b.mjs')
  const NOW = Date.parse('2026-12-15T12:00')
  const D = k => store.iso(new Date(NOW - k * 864e5))
  const mk = f => { const a = []; for (let k = 42; k >= 0; k -= 2) a.push({ date: D(k), kg: +f(k).toFixed(1) }); return a }
  const steady = mk(k => 100 + k * 0.5 / 7) // losing 0,5 kg a week
  const log = [{ from: D(45), kcal: 2500 }]
  const e0 = W.energy(steady, log, 'cut', 0.5, NOW)
  const typoLast = steady.map(p => p.date === D(0) ? { ...p, kg: 118 } : p)
  const typoMid = steady.map(p => p.date === D(20) ? { ...p, kg: 82.1 } : p)
  ok(W.oddDates(steady).size === 0, 'weight: a steady log has no odd weigh-ins')
  ok(W.oddDates(typoLast).has(D(0)) && W.oddDates(typoMid).has(D(20)), 'weight: typos (118 last, 82,1 in the middle) are odd')
  const e1 = W.energy(typoLast, log, 'cut', 0.5, NOW), e2 = W.energy(typoMid, log, 'cut', 0.5, NOW)
  ok(Math.abs(e1.tdee - e0.tdee) <= 100 && Math.abs(e1.suggest - e0.suggest) <= 100, 'weight: a typo on the last day leaves burn + advice as they were', { e0: [e0.tdee, e0.suggest], e1: [e1.tdee, e1.suggest] })
  ok(Math.abs(e2.tdee - e0.tdee) <= 100, 'weight: a typo in the middle leaves the burn as it was', [e0.tdee, e2.tdee])
  const p1 = W.paceToday(typoLast, NOW, 14, log)
  ok(p1 && p1.kg < -0.3, 'weight: pace still "losing" with a typo on the last day', p1?.kg)
  const sm = W.smooth(typoLast)
  ok(sm.at(-1).odd && Math.abs(sm.at(-1).avg - sm.at(-2).avg) < 0.5, 'weight: 7-day average skips the odd weigh-in, the row is marked', sm.at(-1))
  // a real drop (illness, -4 kg) is confirmed by the next weigh-ins and counts again
  const drop = mk(k => (k <= 10 ? 96 : 100))
  ok(!W.oddDates(drop).has(D(10)) && !W.oddDates(drop).has(D(0)), 'weight: a real, lasting change is not odd once the next weigh-ins agree')
  // only the newest one so far: not confirmed yet → left out until the next weigh-in
  const drop1 = mk(k => (k === 0 ? 95 : 100))
  ok(W.oddDates(drop1).has(D(0)), 'weight: a single new far-off weigh-in waits for the next one')
  // normal day-to-day swings (±1,5 kg) are never odd
  const swing = mk(k => 90 + (k % 4 ? 1.5 : -1.5))
  ok(W.oddDates(swing).size === 0, 'weight: ±1,5 kg day-to-day swings are not odd')
  // first weigh-ins of a diet: 4 kg of water off in the first week is real
  const start = [{ date: D(20), kg: 110 }, { date: D(18), kg: 107 }, { date: D(16), kg: 106 }, { date: D(14), kg: 105.8 }]
  ok(W.oddDates(start).size === 0, 'weight: a fast first week of a diet is not odd')
  // the typo check before saving
  const { oddFor } = (await import('./b.mjs')).weightQuickM
  {
    ok(oddFor(118, D(0), steady.slice(0, -1)) != null && oddFor(100.4, D(0), steady.slice(0, -1)) == null, 'weight: saving 118 among ~100 asks first, 100,4 does not')
  }
}

// --- data from another phone with a wrong clock, impossible dates
{
  const { sanitizeM: S } = await import('./b.mjs')
  const set = { w: 50, r: 5, d: true }
  ok(S.isDay('2026-12-15') && !S.isDay('2026-13-45') && !S.isDay('2026-02-31') && S.isDay('2028-02-29') && !S.isDay('2027-02-29'), 'sanitize: only real calendar days')
  ok(S.cleanSession('f1', { date: '2099-01-01', day: 0, ex: { a: [set] } }) === null, 'sanitize: a workout dated years ahead is refused')
  const far = Date.now() + 5 * 365 * 864e5
  ok(S.cleanSession('f2', { date: '2026-12-01', day: 0, ex: { a: [set] }, updated: far }).updated === 1, 'sanitize: an edit time years ahead counts as the oldest')
  ok(S.cleanSession('f3', { date: '2026-12-01', day: 0, ex: { a: [set] }, updated: Date.now() + 36e5 }).updated > 1, 'sanitize: an hour ahead (clock a bit off) is kept')
  ok(S.cleanDeleted({ g1: far }).g1 === 1 && S.cleanWeight('2026-12-01', { kg: 80, t: far }).t === 1 && S.cleanWeight('2099-01-01', { kg: 80, t: 1 }) === null, 'sanitize: deletions / weigh-ins from the future can\'t win')
  // merge: a copy from a phone set to 2031 never overwrites or deletes today's edit
  const { state } = store, keep = { ...state.sessions }, keepDel = { ...state.deleted }
  const S0 = { id: 'm1', date: '2026-12-01', day: 0, ex: { a: [{ w: 55, r: 5, d: true }] }, finished: true, started: Date.parse('2026-12-01T18:00'), updated: Date.now() - 1000 }
  state.sessions.m1 = { ...S0 }
  store.mergeSessions({ m1: { ...S0, ex: { a: [{ w: 999, r: 5, d: true }] }, updated: Date.parse('2031-01-01') } }, { m1: Date.parse('2031-01-01') })
  ok(state.sessions.m1?.ex.a[0].w === 55, 'merge: a 2031 edit / deletion from a phone with a wrong clock loses to today\'s edit', state.sessions.m1)
  store.mergeSessions({ m2: { ...S0, id: 'm2', updated: Date.parse('2031-01-01') } })
  ok(!!state.sessions.m2, 'merge: a workout this phone doesn\'t have is still added')
  for (const k of Object.keys(state.sessions)) delete state.sessions[k]
  Object.assign(state.sessions, keep); for (const k of Object.keys(state.deleted)) delete state.deleted[k]; Object.assign(state.deleted, keepDel)
}

// --- imported / pasted dates
{
  const { csv, weight: W, i18n } = await import('./b.mjs')
  const at = (t, y, m, d, h = 18) => { const x = new Date(t); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d && x.getHours() === h }
  ok(at(csv.parseWhen('01.11.2026 18:00'), 2026, 11, 1), 'csv: 01.11.2026 = 1 November (was read as 11 January)')
  ok(at(csv.parseWhen('25/11/2026 18:00'), 2026, 11, 25), 'csv: 25/11/2026 = 25 November')
  ok(csv.parseWhen('31.02.2026') === null, 'csv: 31.02 is no day')
  ok(at(csv.parseWhen('2026-11-01 18:00:00'), 2026, 11, 1) && at(csv.parseWhen('1 Nov 2026, 18:00'), 2026, 11, 1), 'csv: Strong / Hevy dates as before')
  const L = W.parseList('31.02 90; 29.10 108,0; 5.12.2026 1026')
  ok(L.length === 1 && L[0].date.endsWith('-10-29') && L[0].kg === 108, 'weights paste: 31.02 skipped (not 3 March), "1026" no weight (not 102 kg)', L)
  const was = i18n.lang
  i18n.setLang('en', false)
  const U = W.parseList('12/05/2026 80; 25/11/2026 81')
  ok(U.length === 2 && U[0].date === '2026-12-05' && U[1].date === '2026-11-25', 'weights paste in English: 12/05 = 5 December, 25/11 = 25 November', U)
  ok(at(csv.parseWhen('11/01/2026 6:00 PM'), 2026, 11, 1), 'csv in English: 11/01/2026 6:00 PM = 1 November, 18:00')
  i18n.setLang(was, false)
}

// --- protein for big bodies
{
  const { weight: W } = await import('./b.mjs')
  const p = W.protein(150, 'fat', null, 180), q = W.protein(150, 'fat'), r = W.protein(80, 'muscle', null, 180), g = W.protein(150, 'fat', 95, 180)
  ok(p.how === 'adjusted' && p.hi <= 300 && p.lo >= 180, 'protein: 150 kg at 180 cm counts from an adjusted weight (not 270–380 g)', p)
  ok(q.how === 'weight' && q.lo === 270, 'protein: without a height nothing changes')
  ok(r.how === 'weight' && r.lo === 130 && r.hi === 180, 'protein: a normal body (80 kg, 180 cm) unchanged', r)
  ok(g.how === 'goal' && g.base === 95, 'protein: a lower goal weight on a cut still wins', g)
}

// --- strength level (Dec 15 2026): only the classic barbell lifts, ratio of the estimated max to body weight
{
  const { strengthM: L, catalog: C } = await import('./b.mjs')
  const nm = (id, sel) => C.compose(C.byId[id], sel).name
  ok(L.liftOf('Wyciskanie sztangi na ławce płaskiej') === 'bench' && L.liftOf(nm('squat', { eq: 'bb' })) === 'squat' && L.liftOf(nm('deadlift', { eq: 'bb' })) === 'deadlift' &&
    L.liftOf('Wyciskanie sztangi siedząc z oparciem') === 'ohp', 'level: bench, back squat, deadlift and the barbell press count')
  ok(!L.liftOf('Przysiad Zerchera') && !L.liftOf('Martwy ciąg rumuński') && !L.liftOf(nm('deadlift', { eq: 'bb', v: 'rack' })) && !L.liftOf(nm('bench-press', { eq: 'db' })) && !L.liftOf(nm('bench-press', { eq: 'bb', angle: 'incline' })),
    'level: Zercher, RDL, rack pull, dumbbells and incline don\'t (other standards)')
  const a = L.levelOf('bench', 101.3, 80), b = L.levelOf('bench', 120, 80), e = L.levelOf('squat', 250, 100), f = L.levelOf('bench', 101.3, 80, 'f')
  ok(a.name === 'Średniozaawansowany' && a.next.name === 'Zaawansowany' && Math.abs(a.next.kg - 18.7) < 0.1, 'level: 80 kg man, 101 kg bench → intermediate, 19 kg to advanced', a)
  ok(b.lvl === 3 && e.lvl === 4 && !e.next && f.lvl === 4, 'level: exactly on a threshold counts; the top level has no next; women\'s standards lower', { b, e, f })
  ok(L.levelOf('bench', 100, 0) === null && L.levelOf('curl', 50, 80) === null, 'level: no body weight / other exercise → nothing')
}

// --- Postępy: week goal, the period's weekly average, records = the Rekordy list (also exercises no longer in the plan)
{
  const { stats, prefsM } = await import('./b.mjs')
  stats.enableStatsCache(false)
  const S = store.state.sessions, saved = { ...S }, keepWeek = prefsM.prefs.streakWeek
  for (const k of Object.keys(S)) delete S[k]
  const now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7), 18)
  const add = (dt, w) => { const id = 'wk' + Object.keys(S).length; S[id] = { id, date: store.iso(dt), day: 0, ex: { 'Stare ćwiczenie': [{ w, r: 8, d: true }] }, started: dt.getTime(), finished: true, updated: dt.getTime() + 3e6 } }
  for (let k = 1; k <= 10; k++) for (const off of [0, 2]) add(new Date(mon.getTime() - k * 7 * 864e5 + off * 864e5), 20 + (10 - k) * 2.5 + off)
  for (let j = 0; j < 4; j++) add(new Date(mon.getTime() - 8 * 7 * 864e5 + 4 * 864e5), 10)
  ok(stats.weekAvg(28) === 2 && Math.abs(stats.weekAvg(null) - 2.4) < 1e-9 && Math.abs(stats.weekAvg(91) - 2.4) < 1e-9, 'Postępy: weekly average follows the period (4 weeks = 2, all = 2,4; 3 months start at the first workout)', [stats.weekAvg(28), stats.weekAvg(91), stats.weekAvg(null)])
  const board = stats.prBoard(null).reduce((x, r) => x + r.n, 0)
  ok(board >= 19 && stats.overview(null).prs === board, 'Postępy: record count = the Rekordy list, exercises no longer in the plan included', [stats.overview(null).prs, board])
  prefsM.prefs.streakWeek = 3
  const g3 = stats.weekGoal()
  prefsM.prefs.streakWeek = 0
  ok(g3 === 3 && stats.weekGoal() === plan.visiblePlans().length, 'Postępy: week goal = the streak setting, 0 = every training of the plan', [g3, stats.weekGoal()])
  prefsM.prefs.streakWeek = keepWeek
  for (const k of Object.keys(S)) delete S[k]
  Object.assign(S, saved)
  stats.enableStatsCache(true)
}

// --- badges: the ladder events are computed once per data change and shared (Start used to compute them twice)
{
  const { stats, badgesM } = await import('./b.mjs')
  const S = store.state.sessions, saved = { ...S }
  for (const k of Object.keys(S)) delete S[k]
  const t = new Date('2024-01-01T18:00')
  for (let d = 0, c = 0; d < 700; d++) {
    const dt = new Date(t.getTime() + d * 864e5), day = { 1: 0, 2: 1, 4: 2, 5: 3 }[dt.getDay()]
    if (day == null) continue
    const ex = {}
    for (const g of plan.entriesOf(day)) ex[g.key] = [0, 1].map(i => ({ w: 30 + (d / 20 | 0) * 0.5 + (i ? 0 : 2.5), r: 6 + (d % 3), d: true }))
    const id = 'bd' + (++c); S[id] = { id, date: store.iso(dt), day, ex, started: dt.getTime(), finished: true, updated: dt.getTime() + 3e6 }
  }
  stats.enableStatsCache(false)
  const plain = JSON.stringify(badgesM.badges(null, { kept: false }))
  stats.enableStatsCache(true); store.dataRev.value++
  const cached = JSON.stringify(badgesM.badges(null, { kept: false }))
  const t0 = performance.now(); badgesM.badges(); const again = performance.now() - t0
  ok(plain === cached && again < 15, `badges: cached ladders = computed ones, the second screen reuses them (${again.toFixed(1)} ms)`)
  store.dataRev.value++
  for (const k of Object.keys(S)) delete S[k]
  Object.assign(S, saved)
}

// --- the plan's week vs the streak's minimum; challenge targets never below what's already done this month
{
  const { stats, prefsM, customM, badgesM } = await import('./b.mjs')
  const keepPlan = customM.custom.data, keepWeek = prefsM.prefs.streakWeek
  customM.custom.data = null; prefsM.prefs.streakWeek = 1
  ok(customM.planPerWeek() === plan.visiblePlans().length && stats.weekGoal() === 1, 'week: Regularność follows the plan (4), the streak keeps its own minimum (1)', [customM.planPerWeek(), stats.weekGoal()])
  customM.custom.data = { perWeek: 3, days: [] }; prefsM.prefs.streakWeek = 0
  ok(customM.planPerWeek() === 3 && stats.weekGoal() === 3, 'week: a ready program (FBW: 2 trainings, 3× a week) → 3 for both', [customM.planPerWeek(), stats.weekGoal()])
  customM.custom.data = keepPlan; prefsM.prefs.streakWeek = keepWeek
  const now = new Date(), y = now.getFullYear(), mo = now.getMonth()
  const day = (mOff, d) => store.iso(new Date(y, mo + mOff, d, 12))
  const mk = dates => dates.map((date, i) => ({ id: 'c' + i, date, ex: { a: [{ w: 1, d: true }] } }))
  const today = now.getDate(), thisMonth = Array.from({ length: Math.min(8, today) }, (_, i) => day(0, i + 1))
  // started on the 20th of last month (4 workouts there) and already did up to 8 this month
  const t1 = badgesM.challengeTargets(badgesM.monthKey(), mk([day(-1, 20), day(-1, 22), day(-1, 25), day(-1, 27), ...thisMonth]))
  ok(t1.fresh && t1.easy > thisMonth.length && t1.easy < t1.normal && t1.normal < t1.hard, 'challenge: a part first month isn\'t "your usual month"; every level is above what\'s done', t1)
  // three full months of 12, the current month already has some → the usual level still asks for more
  const full = [-3, -2, -1].flatMap(o => Array.from({ length: 12 }, (_, i) => day(o, 1 + i * 2)))
  const t2 = badgesM.challengeTargets(badgesM.monthKey(), mk([...full, ...thisMonth]))
  ok(!t2.fresh && t2.normal > thisMonth.length && t2.easy < t2.normal && t2.normal < t2.hard, 'challenge: mid-month the levels add the days left to what\'s done', t2)
  const t3 = badgesM.challengeTargets(day(-1, 1).slice(0, 7), mk(full))
  ok(t3.normal === 12 && t3.easy === 9 && t3.hard === 15, 'challenge: a past month keeps the plain usual numbers (12 → 9 / 12 / 15)', t3)
}

// --- ready programs: muscles that had too few weekly sets got an exercise (FBW chest, 5×5 hamstrings, PHUL abs)
{
  const { programsM: P, catalog: C } = await import('./b.mjs')
  const prog = id => P.PROGRAMS.find(x => x.id === id)
  const hits = (id, day, m) => prog(id).plan.find(d => d.name === day).ex.some(e => C.compose(C.byId[e.id], e.sel).main.includes(m))
  ok(hits('fbw', 'Całe ciało A', 'chest') && hits('fbw', 'Całe ciało B', 'chest'), 'programs: FBW trains chest on both days')
  ok(hits('5x5', 'Siła A', 'hamstrings'), 'programs: 5×5 A has hamstrings work (not only the single deadlift set)')
  ok(hits('phul', 'Dół – siła', 'abs') && hits('phul', 'Dół – masa', 'abs'), 'programs: PHUL trains abs twice a week')
}

globalThis.T12 = { n, fails }
