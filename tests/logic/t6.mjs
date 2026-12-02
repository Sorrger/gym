// Sixth set: monthly / yearly reports (src/report.js)
const { store, plan, reportM, weight, measuresM, storyM, shapesM, accountM, rig, scenes, catalog } = await import('./b.mjs')
const { state } = store
const { report, periodOf, defaultMonth, lastMonth, reportList } = reportM
let fails = 0, n = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra ?? '') } else console.log('ok  ', m) }
const clear = () => { for (const k of Object.keys(state.sessions)) delete state.sessions[k] }
const bench = plan.PLAN[0].ex[0][0]
let id = 0
const W = (date, kg, reps, extra = {}) => { const s = { id: 'r' + (++id), date, day: 0, finished: true, ex: { [bench]: reps.map(r => ({ w: kg, r, d: true })) }, ...extra }; s.started = Date.parse(date + 'T18:00'); s.updated = s.started + 60 * 6e4; state.sessions[s.id] = s; return s }

// periods
let p = periodOf('m', '2026-02'); ok(p.from === '2026-02-01' && p.to === '2026-02-28' && p.prev === '2026-01' && p.next === '2026-03', 'period: February, neighbours')
p = periodOf('m', '2026-01'); ok(p.prev === '2025-12', 'period: January → previous December')
p = periodOf('y', '2026'); ok(p.from === '2026-01-01' && p.to === '2026-12-31' && p.prev === '2025', 'period: a year')
ok(defaultMonth(new Date(2026, 11, 3)) === '2026-11' && defaultMonth(new Date(2026, 11, 15)) === '2026-12', 'default month: last month in the first week, then the current one')
ok(lastMonth(new Date(2026, 0, 5)) === '2025-12', 'last month across the year')

// strength: last workout before the month vs the best of the last 2 in the month
clear()
W('2026-10-28', 60, [8, 8, 8])
W('2026-11-04', 62.5, [8, 7, 6]); W('2026-11-18', 62.5, [8, 8, 8]); W('2026-11-25', 65, [6, 6, 6])
let r = report('m', '2026-11')
const e = r.ex.find(x => x.key === bench)
const e1 = (w, reps) => w * (1 + reps / 30)
const want = Math.round((Math.max(e1(62.5, 8), e1(65, 6)) / e1(60, 8) - 1) * 1000) / 10
ok(e && e.pct === want, 'strength: best of the last 2 vs the last workout before', e?.pct + ' vs ' + want)
ok(r.workouts === 3 && r.sets === 9, 'totals: workouts + sets in the month only')
ok(r.prev.workouts === 1, 'totals: previous month counted')
ok(r.muscles.chest && r.muscles.chest.pct === e.pct, 'per muscle: chest from the bench press')
ok(r.mins === 180, 'time at the gym', r.mins)

// no workout before the month → first one in the month is the base; one workout only → no strength
clear(); W('2026-11-04', 60, [8, 8, 8]); r = report('m', '2026-11')
ok(!r.ex.length && r.avg == null, 'strength: a single workout gives no change')
W('2026-11-20', 62.5, [8, 8, 8]); r = report('m', '2026-11')
ok(r.ex[0]?.pct > 0, 'strength: first vs last inside the month')

// light weeks + warm-ups never count
clear(); W('2026-10-28', 60, [8, 8, 8]); W('2026-11-10', 50, [5, 5], { deload: true }); r = report('m', '2026-11')
ok(!r.ex.length, 'strength: a light week alone shows no drop')
// off-app marks and empty months
clear(); state.sessions.off = { id: 'off', date: '2026-11-03', day: 0, finished: true, offApp: true, started: 0, ex: {} }
r = report('m', '2026-11'); ok(r.empty && r.workouts === 0, 'off-app marks are not workouts in a report')

// year: months chart + list of periods
clear(); W('2026-03-04', 60, [8]); W('2026-03-11', 60, [8]); W('2026-07-01', 65, [8])
r = report('y', '2026'); ok(r.months[2] === 2 && r.months[6] === 1 && r.months.length === 12, 'year: workouts per month')
const L = reportList(); ok(L.months[0] === '2026-07' && L.years[0] === '2026', 'list of reports, newest first')

// one strength scale for every unit (stats.strengthVal): reps and seconds don't blow up the average
const { stats } = await import('./b.mjs')
const hang = plan.entriesOf(1, 'all').find(g => g.unit === 's'), neg = plan.entriesOf(1, 'all').find(g => g.unit === 'reps')
clear()
const P = (date, key, vals) => { const s = { id: 'p' + (++id), date, day: 1, finished: true, ex: { [key]: vals.map(w => ({ w, d: true })) } }; s.started = Date.parse(date + 'T18:00'); state.sessions[s.id] = s }
P('2026-11-01', neg.key, [8, 8]); P('2026-11-08', neg.key, [10, 9])
P('2026-11-01', hang.key, [20]); P('2026-11-08', hang.key, [30])
let G = stats.gainsOf([{ g: neg, d: 1, i: 0 }, { g: hang, d: 1, i: 1 }])
const gn = G.find(e => e.key === neg.key), gh = G.find(e => e.key === hang.key)
ok(Math.abs(gn.pct - 5.3) < 0.1 && gn.from === 8 && gn.to === 10, 'gains: reps 8 → 10 = +5,3 % (Epley step), raw values kept', JSON.stringify(gn))
ok(Math.abs(gh.pct - 9.1) < 0.1, 'gains: hold 20 → 30 s = +9,1 %', gh.pct)
// assisted: (body weight − help) × Epley, more = stronger
const asg = { key: 'Podciąganie nachwytem (wspomagane)', name: 'Podciąganie nachwytem (wspomagane)', unit: 'kg', target: '3 × 6-8' }
stats.setBodyKg(() => 80)
const a1 = stats.strengthVal(asg, [{ w: 40, r: 8, d: true }]), a2 = stats.strengthVal(asg, [{ w: 30, r: 8, d: true }])
ok(a2 > a1 && Math.abs((a2 / a1 - 1) * 100 - 25) < 0.1, 'assisted: 40 → 30 kg help at 80 kg body = +25 % (not +33 %)')
stats.setBodyKg(() => null)
// drop sets and warm-ups never lift the strength number
ok(stats.strengthVal({ unit: 'kg', target: '3 × 6-8', name: 'x' }, [{ w: 60, r: 8, d: true }, { w: 100, r: 1, d: true, t: 'w' }, { w: 40, r: 20, d: true, t: 'd' }]) === 60 * (1 + 8 / 30), 'strength value: warm-ups and drop sets ignored')
// Postępy headline = the plan pages = the reports: one rule
clear(); W('2026-10-01', 60, [8, 8, 8]); W('2026-11-20', 65, [8, 8, 8])
const gain = stats.strengthGain(), pg = stats.strength(0).gain, rp = report('y', '2026').avg
ok(gain === pg && gain === rp, 'one rule: Postępy hero = plan page = yearly report', gain + ' ' + pg + ' ' + rp)

// body: weight + circumferences in the month
weight.wstate.entries = { '2026-11-02': { kg: 90, t: 1 }, '2026-11-05': { kg: 89.6, t: 1 }, '2026-11-20': { kg: 89, t: 1 }, '2026-11-28': { kg: 88.6, t: 1 } }
measuresM.mstate.entries = { '2026-10-20': { v: { waist: 92 }, t: 1 }, '2026-11-25': { v: { waist: 90.5, arm: 40 }, t: 1 } }
r = report('m', '2026-11')
ok(r.weight && r.weight.change === -1, 'weight: first vs last weigh-ins in the month', JSON.stringify(r.weight))
const waist = r.measures.find(m => m.id === 'waist')
ok(waist && waist.change === -1.5 && !r.measures.find(m => m.id === 'arm'), 'circumferences: vs the last one before; one value only = no change')
// story picture: one self-contained SVG, every style, special characters escaped
for (const style of ['dark', 'accent', 'light']) {
  const svg = storyM.storySvg(r, { title: 'Listopad & <2026>', style, accent: '#7346f5' })
  ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && svg.includes('Listopad &amp; &lt;2026&gt;') && !svg.includes('var(--'), 'story: ' + style + ' SVG is self-contained and escaped')
}
weight.wstate.entries = {}; measuresM.mstate.entries = {}

// female figure: same muscle ids on both bodies, every animation still draws, Polish word forms follow the setting
const ids = v => v.regions.map(r => r.m).sort().join()
const M = shapesM.shapesFor(false), F = shapesM.shapesFor(true)
ok(M.VIEWS.every((v, i) => ids(v) === ids(F.VIEWS[i])) && F.VIEWS.every(v => v.hair?.length) && !M.VIEWS[0].hair, 'figure: female map has the same muscles + hair')
accountM.account.info = { sex: 'f' }
ok(accountM.gw('zrobiłeś', 'zrobiłaś') === 'zrobiłaś', 'word forms: female')
ok(storyM.storySvg(r, { title: 'X' }).includes('fill-opacity=".35"'), 'story: female figure has hair')
rig.setFigure(true)
let bad = 0, drawn = 0
for (const b of catalog.BASES) {
  const sel = { eq: (b.o.eq || [''])[0] }, sc = scenes.sceneFor(b.id, sel, catalog.compose(b, sel)); if (!sc?.rig) continue
  drawn++
  for (const k of [0, 0.5, 1]) for (const sh of rig.draw(sc, rig.poseAt(sc.frames, k))) if (JSON.stringify(sh).includes('NaN')) bad++
}
ok(!bad && drawn > 100, 'animations: the female figure draws without broken shapes', bad + ' / ' + drawn)
rig.setFigure(false); accountM.account.info = {}
ok(accountM.gw('zrobiłeś', 'zrobiłaś') === 'zrobiłeś', 'word forms: default male')
clear()
globalThis.T6 = { n, fails }
