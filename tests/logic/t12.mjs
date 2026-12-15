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

globalThis.T12 = { n, fails }
