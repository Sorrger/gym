// ONE number everywhere (owner, Dec 15 2026: "the same thing counted in different places must not differ").
// A messy 10-month history – warm-ups, drop sets, unticked sets, light weeks (with a heavier set in one), easy days,
// "done without the app" marks, a forgotten-open workout, an open workout today, an exercise that left the plan –
// and every screen's path to the same number must agree: Postępy, reports, Historia's month, Start, the workout page /
// summary / share picture, the weekly summary, the challenge, the badges, the plan pages and the exercise page.
const { store, plan, stats, badgesM, reportM, shareM } = await import('./b.mjs')
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : '') } else console.log('ok  ', m) }

const S = store.state.sessions, saved = { ...S }
for (const k of Object.keys(S)) delete S[k]
stats.enableStatsCache(false)
const now = new Date(), day0 = new Date(now.getFullYear(), now.getMonth(), now.getDate())
const at = (k, h = 18) => new Date(day0.getTime() - k * 864e5 + h * 36e5)
let c = 0, forgot = null
for (let k = 300; k >= 1; k--) {
  const dt = at(k), d = { 1: 0, 2: 1, 4: 2, 5: 3 }[dt.getDay()]
  if (d == null) continue
  const wk = Math.floor((300 - k) / 7), deload = wk % 7 === 6, ex = {}
  plan.entriesOf(d).forEach((g, gi) => {
    const base = g.unit === 'kg' ? 30 + gi * 5 + Math.floor((300 - k) / 14) * 1.25 : 8 + Math.floor((300 - k) / 30)
    const w = deload ? Math.round(base * 0.6) : base
    const sets = [0, 1, 2].map(i => (g.unit === 'kg' ? { w: w + (i ? 0 : 2.5), r: 6 + ((k + i) % 4), d: (k + i) % 11 !== 0 } : { w: w + i, d: true }))
    if (gi === 0) sets.unshift({ w: Math.round(w / 2), r: 10, d: true, t: 'w' }) // warm-up
    if (gi === 1 && k % 3 === 0) sets.push({ w: Math.round(w * 0.7), r: 12, d: true, t: 'd' }) // drop set
    if (deload && gi === 0 && wk === 13) sets.push({ w: base + 40, r: 5, d: true }) // a heavy set in a light week: no record
    ex[g.key] = sets
  })
  if (k > 240) ex['Stare ćwiczenie'] = [{ w: 20 + (300 - k) * 0.5, r: 10, d: true }, { w: 20 + (300 - k) * 0.5, r: 9, d: true }]
  const id = 'm' + (++c), started = dt.getTime(), forgotten = !forgot && k <= 100
  if (forgotten) forgot = id
  S[id] = { id, date: store.iso(dt), day: d, ex, started, finished: true, ended: started + (forgotten ? 26 * 36e5 : (55 + (k % 20)) * 6e4), updated: started + 70 * 6e4,
    ...(deload ? { deload: true } : {}), ...(k % 29 === 0 ? { easy: true } : {}) }
}
// "done without the app" marks (no sets) and an open workout today with a few ticks
for (const k of [45, 120, 200]) { const dt = at(k, 12); S['off' + k] = { id: 'off' + k, date: store.iso(dt), day: 2, offApp: true, finished: true, started: 0, ex: {} } }
const live = plan.entriesOf(0)
S.live = { id: 'live', date: store.iso(day0), day: 0, started: Date.now() - 40 * 6e4, finished: false,
  ex: { [live[0].key]: [{ w: 20, r: 10, d: true, t: 'w' }, { w: 99, r: 8, d: true }, { w: 99, r: 8, d: false }], [live[1].key]: [{ w: 40, r: 8, d: true }] } }

const all = Object.values(S)
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0)
const tot = stats.periodTotals()
const months = [...new Set(all.map(s => s.date.slice(0, 7)))].sort()
const years = [...new Set(all.map(s => s.date.slice(0, 4)))].sort()
const R = months.map(m => reportM.report('m', m)), Y = years.map(y => reportM.report('y', y))
const B = badgesM.badges(null, { kept: false }), L = id => B.find(l => l.id === id)
const nums = all.filter(s => !s.offApp).map(s => ({ s, N: shareM.workoutNumbers(s) }))
const thisMonth = store.iso(now).slice(0, 7)

// --- workouts
const w = tot.workouts
ok(w > 150 && stats.overview(null).workouts === w && sum(R, r => r.workouts) === w && sum(Y, r => r.workouts) === w && L('workouts').value === w,
  'workouts: Postępy = monthly reports = yearly reports = the Regularność badge', [w, stats.overview(null).workouts, sum(R, r => r.workouts), sum(Y, r => r.workouts), L('workouts').value])
ok(sum(stats.weekly(60), x => x.n) === w, 'workouts: the Regularność bars add up to the same number', [sum(stats.weekly(60), x => x.n), w])
ok(badgesM.challengeOf(thisMonth).done === stats.periodTotals(thisMonth + '-01', thisMonth + '-31').workouts, 'workouts this month: the challenge = Start / Historia\'s month')
ok(R.find(r => r.p.key === months[months.length - 2]).workouts === stats.periodTotals(months[months.length - 2] + '-01', months[months.length - 2] + '-31').workouts, 'workouts last month: the monthly report = Historia\'s month')

// --- sets, tonnes, minutes
ok(stats.overview(null).sets === tot.sets && sum(R, r => r.sets) === tot.sets && sum(nums, x => x.N.sets) === tot.sets,
  'sets: Postępy = reports = every workout (warm-ups never, drop sets count)', [stats.overview(null).sets, sum(R, r => r.sets), sum(nums, x => x.N.sets)])
ok(stats.overview(null).vol === tot.vol && sum(R, r => r.vol) === tot.vol && Math.abs(sum(nums, x => x.N.vol) - tot.vol) <= nums.length && L('tonnes').value === Math.round(tot.vol / 100) / 10,
  'tonnes: Postępy = reports = every workout = the tonnes badge', [tot.vol, sum(R, r => r.vol), sum(nums, x => x.N.vol), L('tonnes').value])
ok(sum(R, r => r.mins) === tot.mins && sum(nums, x => x.N.minutes) === tot.mins && forgot && !shareM.workoutNumbers(S[forgot]).minutes,
  'minutes: reports = Historia = every workout; a forgotten-open workout counts nowhere', [sum(R, r => r.mins), sum(nums, x => x.N.minutes), tot.mins])
const one = Object.values(S).find(s => s.finished && !s.offApp && s.ex[live[0].key])
const D = shareM.workoutData(one), N1 = shareM.workoutNumbers(one), C1 = store.counts(one)
ok(D.sets === N1.sets && D.vol === N1.vol && D.records === N1.records && D.minutes === N1.minutes && C1.n === N1.sets && C1.t === N1.planned,
  'one workout: Start / Historia / workout page / summary / share picture show the same numbers', [D.sets, N1.sets, C1])

// --- records
const recs = stats.recordsBetween().length
ok(recs > 50 && stats.overview(null).prs === recs && sum(R, r => r.records.length) === recs && sum(stats.prBoard(null), x => x.n) === recs && sum(nums, x => x.N.records) === recs,
  'records: Postępy = reports = Rekordy = the record count of every workout', [recs, stats.overview(null).prs, sum(R, r => r.records.length), sum(stats.prBoard(null), x => x.n), sum(nums, x => x.N.records)])
const dl = Object.values(S).find(s => s.deload && Object.values(s.ex).some(a => a.some(x => x.r === 5))) // the heavy set (× 5)
ok(dl && !shareM.workoutNumbers(dl).records && !stats.recordsBetween().some(e => e.id === dl.id), 'records: a heavy set in a light week is a record nowhere')
const thirty = store.iso(new Date(Date.now() - 30 * 864e5))
for (const d of plan.visiblePlans()) {
  const keys = new Set(stats.plansGroups(d).map(x => x.g.key))
  const want = stats.recordsBetween(thirty).filter(e => keys.has(e.key)).length
  ok(stats.prCount(d, 30) === want, 'records: plan page ' + plan.PLAN[d].name + ' (30 days) = the same events', [stats.prCount(d, 30), want])
}
const weekKey = reportM.periodOf('w', reportM.mondayOf(now)).prev, WR = reportM.report('w', weekKey)
ok(WR.records.length === stats.recordsBetween(WR.p.from, WR.p.to).length && WR.workouts === stats.periodTotals(WR.p.from, WR.p.to).workouts, 'last week: the weekly summary = the same queries')

// --- strength
const hero = stats.strengthGain(), gs = stats.gainSeries(), all1 = stats.gainsOf(stats.historyGroups())
ok(hero != null && gs.at(-1).v === hero && stats.strengthTrend(16).at(-1) === hero && L('gains').now === hero,
  'Siła od startu: the Postępy number = the end of its line = the badge\'s "now"', [hero, gs.at(-1).v, stats.strengthTrend(16).at(-1), L('gains').now])
ok(L('gains').value === Math.max(...gs.map(x => x.v)), 'Siła od startu badge: the steps = the best the Postępy number ever was', [L('gains').value, Math.max(...gs.map(x => x.v))])
let same = true
for (const { g, d, i } of stats.historyGroups()) {
  const e = stats.gainsOf([{ g, d, i }])[0], inAll = all1.find(x => x.key === g.key), ser = stats.exSeries(g.key, g).pts.at(-1)
  if ((e?.pct ?? null) !== (inAll?.pct ?? null) || (ser?.pct ?? null) !== (e?.pct ?? null)) { same = false; console.log('  differs', g.key, e?.pct, inAll?.pct, ser?.pct) }
}
ok(same && all1.length > 5, 'every exercise: the exercise page % = its % in Postępy / the reports = its badge series')
ok(L('lifts').now === Math.max(0, ...all1.map(e => e.pct)), 'Siła w ćwiczeniu badge "now" = the best exercise today', [L('lifts').now, Math.max(...all1.map(e => e.pct))])
for (const d of plan.visiblePlans()) {
  const keys = new Set(plan.entriesOf(d, 'all').map(g => g.key)), mine = all1.filter(e => keys.has(e.key))
  ok(stats.strength(d).gain === stats.avgPct(mine), 'plan page ' + plan.PLAN[d].name + ': its number = the average of its exercises\' %', [stats.strength(d).gain, stats.avgPct(mine)])
}
const yr = years.at(-1), YR = reportM.report('y', yr)
ok(YR.avg === stats.avgPct(stats.gainsOf(stats.historyGroups(), yr + '-01-01', yr + '-12-31')), 'yearly report = the same rule over its dates')

// --- body weight: Start's tile = the Waga page (the trend, else the last weigh-in)
{ const { weight: W } = await import('./b.mjs')
  const few = [{ date: '2026-12-01', kg: 82.4 }, { date: '2026-12-03', kg: 82.0 }]
  ok(W.weightNow(few) === 82.0 && W.weightNow([]) === null, 'weight today without a trend = the last weigh-in (not a 7-day average on one screen and the last on another)') }

stats.enableStatsCache(true)
for (const k of Object.keys(S)) delete S[k]
Object.assign(S, saved)
globalThis.T13 = { n, fails }
