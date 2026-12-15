// Sixth set: monthly / yearly reports (src/report.js)
const { numpadM, flameM, shareM, store, plan, reportM, weight, measuresM, storyM, shapesM, accountM, rig, scenes, catalog, gearM, coach, prefsM } = await import('./b.mjs')
prefsM.prefs.goalCoach = false // goal-aware coaching has its own tests (t7)
prefsM.prefs.comebackAuto = false // fixed-date histories; the gap rule is tested in t5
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
W('2026-09-09', 55, [8, 8, 8]); W('2026-09-16', 57.5, [8, 8, 8]) // the first 2 = finding the weight (stats.CALIB)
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
W('2026-11-11', 60, [8, 8, 8]); r = report('m', '2026-11')
ok(!r.ex.length, 'strength: the first 2 workouts of an exercise only find the weight – no % yet')
W('2026-11-20', 62.5, [8, 8, 8]); r = report('m', '2026-11')
ok(!r.ex.length, 'strength: the first 4 weeks (at least 3 workouts) only find the weight – no % yet (stats.SETTLE)')
W('2026-12-09', 65, [8, 8, 8]); W('2026-12-16', 65, [8, 8, 8]); r = report('m', '2026-12')
ok(r.ex[0]?.pct === Math.round((e1(65, 8) / e1(62.5, 8) - 1) * 1000) / 10, 'strength: after the start, vs its best (62,5 → 65 kg × 8)', r.ex[0]?.pct)
// a new exercise started far too light (40 → 50 → 52,5 → 55 kg in its first 4 weeks): not +44 %, only vs the start's best
clear(); W('2026-11-02', 40, [10, 10, 10]); W('2026-11-09', 50, [10, 10, 10]); W('2026-11-16', 52.5, [10, 10, 10]); W('2026-11-23', 55, [10, 10, 10])
W('2026-12-07', 57.5, [10, 10, 10]); W('2026-12-14', 57.5, [10, 10, 10]); r = report('m', '2026-12')
ok(r.ex[0] && r.ex[0].pct === 4.5, 'strength: too-light first weeks are not counted as progress', r.ex[0]?.pct)
// one lucky day (or a typo) doesn't move it: the middle of the last 3 workouts counts
W('2026-12-21', 80, [10, 10, 10]); r = report('m', '2026-12')
ok(r.ex[0] && r.ex[0].pct === 4.5, 'strength: one spike (57,5 → 80 kg) is not progress', r.ex[0]?.pct)

// light weeks + warm-ups never count
clear(); W('2026-10-28', 60, [8, 8, 8]); W('2026-11-10', 50, [5, 5], { deload: true }); r = report('m', '2026-11')
ok(!r.ex.length, 'strength: a light week alone shows no drop')
// off-app marks and empty months
clear(); state.sessions.off = { id: 'off', date: '2026-11-03', day: 0, finished: true, offApp: true, started: 0, ex: {} }
r = report('m', '2026-11'); ok(r.empty && r.workouts === 1, '"done without the app" counts as a workout (like the streak and the challenge), the report has no numbers', [r.empty, r.workouts])

// year: months chart + list of periods
clear(); W('2026-03-04', 60, [8]); W('2026-03-11', 60, [8]); W('2026-07-01', 65, [8])
r = report('y', '2026'); ok(r.months[2] === 2 && r.months[6] === 1 && r.months.length === 12, 'year: workouts per month')
const L = reportList(); ok(L.months[0] === '2026-07' && L.years[0] === '2026', 'list of reports, newest first')

// one strength scale for every unit (stats.strengthVal): reps and seconds don't blow up the average
const { stats } = await import('./b.mjs')
const hang = plan.entriesOf(1, 'all').find(g => g.unit === 's'), neg = plan.entriesOf(1, 'all').find(g => g.unit === 'reps')
clear()
const P = (date, key, vals) => { const s = { id: 'p' + (++id), date, day: 1, finished: true, ex: { [key]: vals.map(w => ({ w, d: true })) } }; s.started = Date.parse(date + 'T18:00'); state.sessions[s.id] = s }
// start = the first 4 weeks (3 workouts), then two workouts after it (the lower of the two counts)
P('2026-10-01', neg.key, [7, 7]); P('2026-10-08', neg.key, [8, 8]); P('2026-10-15', neg.key, [8, 7]); P('2026-11-05', neg.key, [10, 9]); P('2026-11-12', neg.key, [10, 10])
P('2026-10-01', hang.key, [15]); P('2026-10-08', hang.key, [20]); P('2026-10-15', hang.key, [20]); P('2026-11-05', hang.key, [30]); P('2026-11-12', hang.key, [30])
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
clear(); W('2026-09-20', 60, [8, 8, 8]); W('2026-10-01', 60, [8, 8, 8]); W('2026-11-20', 65, [8, 8, 8]); W('2026-11-27', 65, [8, 8, 8]); W('2026-12-04', 67.5, [8, 8, 8]); W('2026-12-11', 67.5, [8, 8, 8])
const gain = stats.strengthGain(), pg = stats.strength(0).gain, rp = report('y', '2026').avg
ok(gain > 0 && gain === pg && gain === rp, 'one rule: Postępy hero = plan page = yearly report', gain + ' ' + pg + ' ' + rp)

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

// Mój sprzęt: weights the gym has
const pf = prefsM.prefs, keepP = JSON.parse(JSON.stringify(pf))
const DB = { key: 'Wyciskanie hantli na ławce skośnej', name: 'Wyciskanie hantli na ławce skośnej', unit: 'kg', target: '4 × 8-10' }
const BB = { key: bench, name: bench, unit: 'kg', target: '3 × 6-8' }
const MCx = { key: 'Ściąganie drążka szerokim chwytem', name: 'Ściąganie drążka szerokim chwytem', unit: 'kg', target: '3 × 8-10' }
ok(gearM.gearKind(DB) === 'db' && gearM.gearKind(BB) === 'bb' && gearM.gearKind(MCx) === 'mc', 'gear: kinds of equipment')
pf.gearOn = false; ok(gearM.ladder(DB) === null && gearM.heavier(DB, 22, 1, 2.5) === 24.5, 'gear: off = normal steps')
pf.gearOn = true; pf.dbSet = [20, 22.5, 25, 27.5, 30, 32.5]
ok(gearM.heavier(DB, 22.5, 1, 2.5) === 25 && gearM.heavier(DB, 23, 1, 2.5) === 25 && gearM.heavier(DB, 22.5, 2, 2.5) === 27.5, 'gear: dumbbells – next existing, double step')
ok(gearM.lighter(DB, 30, 27, 2.5) === 25 && gearM.lighter(DB, 22.5, 22, 2.5) === 20, 'gear: dumbbells – lighter lands on one that exists')
ok(gearM.heavier(DB, 32.5, 1, 2.5) === 32.5, 'gear: heaviest dumbbell – stays')
pf.plateSet = [20, 10, 5, 2.5]; pf.barKg = 20
ok(gearM.heavier(BB, 60, 1, 2.5) === 65, 'gear: barbell without 1,25 kg plates → +5 kg')
pf.plateSet = [20, 10, 5, 2.5, 1.25]; ok(gearM.heavier(BB, 60, 1, 2.5) === 62.5, 'gear: with 1,25 kg plates → +2,5 kg')
pf.machines = { [MCx.name]: { step: 7 } }
ok(gearM.heavier(MCx, 49, 1, 2.5) === 56 && gearM.snap(MCx, 50) === 49, 'gear: machine stack of 7 kg')
pf.machines = { [MCx.name]: { step: 5, half: true } }
ok(gearM.heavier(MCx, 50, 1, 2.5) === 52.5, 'gear: machine with half plates')
ok(gearM.stepOnLadder(DB, 25, 1) === 27.5 && gearM.stepOnLadder(DB, 25, -1) === 22.5, 'gear: ± buttons follow the dumbbells')
// the coach uses it: all sets at the top → next dumbbell that exists, not +2,5
clear()
const dbs = (w, r) => r.map(x => ({ w, r: x, d: true }))
const H2 = (...ws) => ws.forEach((sets, i) => { const s = { id: 'g' + i, date: '2026-11-1' + i, day: 0, finished: true, ex: { [DB.key]: sets } }; s.started = Date.parse(s.date + 'T18:00'); state.sessions[s.id] = s })
pf.dbSet = [20, 24, 28, 32]
H2(dbs(24, [10, 10, 10, 10]))
const DBg = plan.entriesOf(0, 'all').find(g => g.key === DB.key) || { ...DB, sets: 4 }
const sg = coach.suggest(DBg, { id: 'now', date: '2026-12-02', started: Date.parse('2026-12-02T18:00'), day: 0, ex: {} })
ok(sg.kind === 'same' && sg.sets[0].w === 24 && sg.sets[0].r === 11 && /duży skok/.test(sg.text), 'coach: 24 → 28 kg is +17 % (8-10) → more reps first', JSON.stringify(sg))
pf.bigJump = false
{ const s2 = coach.suggest(DBg, { id: 'now', date: '2026-12-02', started: Date.parse('2026-12-02T18:00'), day: 0, ex: {} })
  ok(s2.kind === 'up' && s2.sets[0].w === 28, 'coach: big-jump rule off → up to the next dumbbell the gym has (24 → 28)', JSON.stringify(s2)) }
pf.bigJump = true
H2(dbs(24, [14, 14, 14, 14]))
{ const s3 = coach.suggest(DBg, { id: 'now', date: '2026-12-02', started: Date.parse('2026-12-02T18:00'), day: 0, ex: {} })
  ok(s3.kind === 'up' && s3.sets[0].w === 28, 'coach: enough reps at 24 → now the jump to 28', JSON.stringify(s3)) }
// a normal step is never a big jump: face pull 12-15, 23 kg × 15, 15, 15 → 25,5 kg × 12, not 23 × 16 (above the range)
{ pf.gearOn = false
  const FP = { key: 'Face pull na wyciągu', name: 'Face pull na wyciągu', unit: 'kg', target: '3 × 12-15', sets: 3 }
  clear(); const s = { id: 'fp', date: '2026-12-01', day: 0, finished: true, ex: { [FP.key]: dbs(23, [15, 15, 15]) } }; s.started = Date.parse('2026-12-01T18:00'); state.sessions.fp = s
  const sf = coach.suggest(FP, { id: 'now', date: '2026-12-08', started: Date.parse('2026-12-08T18:00'), day: 0, ex: {} })
  ok(sf.kind === 'up' && sf.sets[0].w === 25.5 && sf.sets.every(x => x.r === 12), 'coach: 12-15 at the top → +2,5 kg × 12, never 16 reps', JSON.stringify(sf))
  ok(coach.jumpOk(20, 22.5, 8, 6) && !coach.jumpOk(8, 10, 10, 8), 'coach: 20 → 22,5 is a normal step, 8 → 10 kg dumbbells is a big jump')
  // every bar / cable / machine exercise of the plan, any weight 5-150 kg, all sets at the top → never above the range
  const bad = [], seen = new Set()
  for (let d = 0; d < plan.PLAN.length; d++) for (const g0 of plan.entriesOf(d, 'all')) {
    if (g0.unit !== 'kg' || seen.has(g0.key) || plan.isAssisted(g0) || gearM.gearKind(g0) === 'db') continue
    seen.add(g0.key); const rg = plan.rangeOf(g0.target); if (!rg) continue
    for (let w = 5; w <= 150; w += 2.5) {
      clear(); state.sessions.h = { id: 'h', day: d, date: '2026-12-01', started: Date.parse('2026-12-01T18:00'), finished: true, ex: { [g0.key]: Array.from({ length: g0.sets || 3 }, () => ({ w, r: rg.hi, d: true })) } }
      const sg = coach.suggest(g0, { id: 'now', day: d, date: '2026-12-08', started: Date.parse('2026-12-08T18:00'), ex: {} })
      if (sg?.sets?.some(x => x.r > rg.hi)) bad.push(g0.key + ' ' + w)
    }
  }
  ok(seen.size > 10 && !bad.length, 'coach: no bar/cable/machine exercise is ever told to go above its range', bad.slice(0, 5))
  pf.gearOn = true }
ok(store.deloadKg(28, DB) === 24, 'light week: lands on an existing dumbbell')
for (const k of Object.keys(keepP)) pf[k] = keepP[k]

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
// cheat day: the next 3 weigh-ins are water – kept, but left out of averages and pace
{
  const L = [], kg = d => 90 - d * 0.07
  for (let d = 0; d < 28; d++) L.push({ date: store.iso(new Date(Date.UTC(2026, 10, 1 + d, 12))), kg: kg(d) })
  const base = weight.pace(L)
  const spike = L.map((p, i) => (i >= 25 ? { ...p, kg: p.kg + 2.5 } : p))
  const cheat = L[24].date
  prefsM.prefs.cheatDays = []
  const bad = weight.pace(spike)
  prefsM.prefs.cheatDays = [cheat]
  const good = weight.pace(spike)
  ok(bad.kg > base.kg + 0.2 && Math.abs(good.kg - base.kg) < 0.05, 'cheat day: water weigh-ins leave the pace alone', [base.kg, bad.kg, good.kg].map(v => v.toFixed(2)))
  const sm = weight.smooth(spike)
  ok(sm.at(-1).water && Math.abs(sm.at(-1).avg - sm[24].avg) < 0.6 && !sm[24].water, 'cheat day: 7-day average skips water days', sm.slice(-4).map(p => p.avg.toFixed(2)))
  ok(weight.waterFrom(L[24].date) === null && weight.waterFrom(L[27].date) === cheat && weight.waterFrom(store.iso(new Date(Date.UTC(2026, 10, 29, 12)))) === null, 'cheat day: window = the 3 days after')
  { // a week with only water weigh-ins keeps the last real average (no jump up from cheat-day water)
    const W = [['2026-11-24', 106.3], ['2026-11-26', 105.3], ['2026-11-28', 105.4], ['2026-12-02', 106.3], ['2026-12-07', 104.8], ['2026-12-09', 104.6]].map(([date, kg]) => ({ date, kg }))
    prefsM.prefs.cheatDays = ['2026-12-01', '2026-12-04']
    const s = weight.smooth(W)
    ok(s[4].held && Math.abs(s[4].avg - s[3].avg) < 1e-9 && !s[5].held && s[5].avg === 104.6, 'only water in the 7 days → last real average kept, chart skips it', s.map(p => [p.avg.toFixed(2), p.held]))
  }
  prefsM.prefs.cheatDays = []
}

// Wrapped slides of a report: strength, trainings, calendar, best (+ body with weight data)
{
  const r = reportM.report('m', '2026-11')
  const sl = storyM.storySlides(r, { title: 'Listopad 2026', style: 'dark', accent: '#7346f5' })
  ok(sl.length >= 4 && sl.map(x => x.k).slice(0, 4).join() === 'main,count,cal,top', 'slides: four slides in order', sl.map(x => x.k))
  ok(sl.every(x => x.svg.startsWith('<svg') && x.svg.endsWith('</svg>') && !/NaN|undefined/.test(x.svg)), 'slides: every slide is a clean SVG')
  const y = storyM.storySlides(reportM.report('y', '2026'), { title: '2026' })
  const cal = y.find(x => x.k === 'cal').svg
  ok((cal.match(/<circle/g) || []).length >= 365, 'slides: year calendar has a dot for every day', (cal.match(/<circle/g) || []).length)
  ok(!storyM.storySlides(r, { body: false }).some(x => x.k === 'body'), 'slides: body slide can be left out')
}

// several gyms: each keeps its own gear; switching saves and loads, removing the active one loads the next
{
  const pf = prefsM.prefs, keep = JSON.parse(JSON.stringify(pf))
  pf.gyms = []; pf.gymId = ''; pf.plateSet = [20, 10, 5]; pf.dbSet = [10, 12]; pf.machines = { X: { step: 5 } }
  ok(gearM.gymsList().length === 1 && gearM.activeGym().id === 'g1', 'gyms: one implicit gym before any is added')
  const home = gearM.addGym('Dom')
  ok(pf.gymId === home && pf.plateSet.length === 7 && !pf.dbSet.length && !Object.keys(pf.machines).length && pf.gyms.length === 2, 'gyms: a new gym starts with full plates, any dumbbells', JSON.stringify(pf.plateSet))
  pf.dbSet = [5, 7.5]
  gearM.switchGym('g1')
  ok(pf.plateSet.join() === '20,10,5' && pf.dbSet.join() === '10,12' && pf.machines.X?.step === 5, 'gyms: switching back restores the first gym')
  gearM.switchGym(home)
  ok(pf.dbSet.join() === '5,7.5', 'gyms: the second gym kept its own dumbbells')
  gearM.renameGym(home, '  Garaż ')
  ok(gearM.activeGym().name === 'Garaż', 'gyms: rename')
  ok(gearM.removeGym(home) && pf.gymId === 'g1' && pf.dbSet.join() === '10,12' && pf.gyms.length === 1, 'gyms: removing the active gym loads the other one')
  ok(!gearM.removeGym('g1'), 'gyms: the last gym stays')
  for (const k of Object.keys(keep)) pf[k] = keep[k]
}

// one workout to share: numbers, text, story picture
{
  clear()
  const g = plan.entriesOf(0)[0]
  const s = { id: 'w1', date: '2026-12-01', day: 0, started: Date.parse('2026-12-01T18:00'), updated: Date.parse('2026-12-01T19:05'), finished: true,
    ex: { [g.key]: [{ w: 60, r: 8, d: true }, { w: 60, r: 7, d: true }, { w: 40, r: 10, d: true, t: 'w' }] } }
  state.sessions.w1 = s
  const D = shareM.workoutData(s)
  ok(D.minutes === 65 && D.sets === 2 && D.ex.length === 1 && /60.*× 8/.test(D.ex[0].best) && D.main.length, 'share: workout numbers (a warm-up is not a set, like everywhere) + best set', JSON.stringify(D.ex))
  const txt = shareM.workoutText(D)
  ok(txt.startsWith('Inch Up · ' + plan.PLAN[0].name) && txt.includes('1. ' + g.name), 'share: text lists the exercises', txt)
  const svg = storyM.workoutSvg(D, { style: 'light', accent: '#ff5a4f' })
  ok(svg.startsWith('<svg') && svg.includes('TRENING') && !svg.includes('NaN') && !svg.includes('undefined'), 'share: story picture of a workout')
  clear()
}
// streak flame grows with the weeks; next level counts down
ok([0, 1, 3, 4, 7, 8, 15, 16, 25, 26, 80].map(w => flameM.flameLevel(w).lv).join() === '0,1,1,2,2,3,3,4,4,5,5', 'flame: levels by weeks')
ok(flameM.nextFlame(5).name === 'Pożar' && flameM.nextFlame(5).left === 3 && flameM.nextFlame(30) === null, 'flame: next level')
// own keypad: first key replaces the value, one separator, two decimals, −/+ by step
{
  const { pad, press, nudge } = numpadM
  const el = { value: '82,0', placeholder: '', maxLength: -1, dispatchEvent() {}, setSelectionRange() {} }
  Object.assign(pad, { el, mode: 'decimal', step: 0.1, fresh: true })
  for (const k of ['8', '3', 'sep', 'sep', '4', '5', '6']) press(k)
  ok(el.value === '83,45', 'numpad: replace, one comma, two decimals')
  press('del'); nudge(1); ok(el.value === '83,5', 'numpad: delete + step')
  Object.assign(pad, { mode: 'int', step: 1, fresh: true }); el.value = '12'
  press('sep'); press('0'); press('7'); ok(el.value === '7', 'numpad: whole numbers, no leading zero')
  pad.el = null
}
clear()
// anatomy + positions round (Dec 6 2026): shins on the front map, slanted-bench variants are really on a bench
{
  const has = (fig, m) => fig.VIEWS[0].regions.some(r => r.m === m)
  ok(has(M, 'shins') && has(F, 'shins') && has(M, 'calves') && M.VIEWS[1].regions.some(r => r.m === 'calves'), 'body map: shins (tibialis) in front, calves in front (inner head) and back')
  const tib = catalog.compose(catalog.byId['tibialis-raise'], { eq: 'bw' })
  ok(tib.main.includes('shins') && !tib.main.includes('calves'), 'tibialis raise works the shins, not the calves')
  const sc = (id, sel) => { const b = catalog.byId[id], s2 = catalog.fullSel(b, sel); return scenes.sceneFor(id, s2, catalog.compose(b, s2)) }
  for (const [id, sel] of [['crunch', { eq: 'bw', pos: 'incline' }], ['sit-up', { eq: 'bw', pos: 'incline' }], ['leg-raise', { eq: 'bw', pos: 'incline' }], ['reverse-crunch', { eq: 'bw', pos: 'incline' }]]) {
    const s1 = sc(id, sel), flat = sc(id, { ...sel, pos: 'lying' })
    ok(s1.props?.some(p => p.k === 'bench' && p.ang) && s1.frames[0].hy < flat.frames[0].hy - 20, id + ' on a slanted bench: a bench and the body lifted onto it')
  }
  ok(sc('oblique-crunch', { eq: 'bw', pos: 'deg45' }).view === 'f' && sc('oblique-crunch', { eq: 'bw', pos: 'sidelying' }).view === 'f', 'oblique crunch on the 45° bench / lying on the side: front view, not the floor crunch')
}

{ // photo lock: PIN (hashed, never stored plain) + optional face/finger; only a verified user unlocks
  const { lockM } = await import('./b.mjs')
  const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v) }, removeItem: k => { delete mem[k] } }
  const ad = f => { const a = new Uint8Array(37); a[32] = f; return a.buffer }
  const L = lockM.lock
  ok(lockM.uvOk(ad(5)) && !lockM.uvOk(ad(1)), 'photo lock: user-verified flag needed, presence alone is not enough')
  ok(!L.on && !lockM.locked(), 'photo lock: off by default')
  ok(lockM.pinOk('0427') && !lockM.pinOk('427') && !lockM.pinOk('04a7'), 'photo lock: PIN = exactly 4 digits')
  ok(!(await lockM.enableLock('12', false)) && !L.on, 'photo lock: bad PIN does not turn it on')
  await lockM.enableLock('0427', false)
  ok(L.on && L.pin && !L.bio && lockM.locked(), 'photo lock: on with a PIN → locked straight away')
  ok(!mem.photoLock.includes('0427') && JSON.parse(mem.photoLock).pin.hash.length > 20, 'photo lock: PIN stored only as a salted hash')
  ok(!(await lockM.checkPin('1111')) && lockM.locked() && L.err === 'Zły PIN.', 'photo lock: wrong PIN stays locked')
  for (let k = 0; k < 3; k++) await lockM.checkPin('1111')
  await lockM.checkPin('1111')
  ok(L.until > Date.now() && !(await lockM.checkPin('0427')) && lockM.locked(), 'photo lock: 5 wrong PINs → a wait, even the right PIN waits')
  ok(JSON.parse(mem.photoLockTry).wrong === 5 && JSON.parse(mem.photoLockTry).until > Date.now(), 'photo lock: wrong tries and the wait survive a reload')
  L.until = Date.now() + 864e5
  await lockM.checkPin('0427')
  ok(L.until - Date.now() <= 300e3 + 50, 'photo lock: a wait from a clock moved forward is capped at 5 min')
  L.until = 0
  ok((await lockM.checkPin('0427')) && !lockM.locked() && L.wrong === 0 && !mem.photoLockTry, 'photo lock: right PIN unlocks and resets the counter')
  mem.photoLock = 'abc_old_passkey_id'
  ok(JSON.stringify(Object.keys((() => { try { return JSON.parse(mem.photoLock) } catch { return { id: 1 } } })())) === '["id"]', 'photo lock: first version (passkey id only) still read')
  lockM.forgetLock(); ok(!L.on && !lockM.locked() && !mem.photoLock, 'photo lock: forgetLock clears it')
}

{ // technique cue follows the chosen option (incline bench, preacher curl, sumo, Pendlay…)
  const { catalog: C } = await import('./b.mjs')
  const bad = []
  for (const b of C.BASES) for (const [k, v] of Object.entries(b.hw || {})) {
    const real = k.split('+').every(part => { const [ax, val] = part.split(':'); return ax === 'v' ? (b.v || []).some(x => x[0] === val) : (b.o[ax] || []).includes(val) })
    if (!real || !Array.isArray(v) || v.length !== 2 || !v[0] || !v[1]) bad.push(b.id + ' ' + k)
  }
  ok(!bad.length, 'catalog: every option cue points to a real option and has PL + EN', bad)
  const H = (id, sel) => C.howOf(C.byId[id], sel)[0]
  // the cue follows the equipment: machine / cable / band versions of an exercise don't show the free-weight setup
  ok(/maszynie/.test(H('crunch', { eq: 'mc' })) && /górnego wyciągu/.test(H('crunch', { eq: 'cb', pos: 'stand' })) && /Klęcząc/.test(H('crunch', { eq: 'cb', pos: 'kneel' })) && H('crunch', { eq: 'bw' }) === C.byId.crunch.how[0], 'catalog: crunch cue changes with machine / cable / floor')
  ok(/zwisie/.test(H('leg-raise', { pos: 'hang' })) && /hantelek/.test(H('leg-raise', { eq: 'db', pos: 'hang' })) && /butterfly/.test(H('fly', { eq: 'mc' })) && /gumie/.test(H('lateral-raise', { eq: 'bd' })), 'catalog: hanging, weighted, machine and band versions get their own cue')
  ok(/górnej części klatki/.test(H('bench-press', { angle: 'incline' })) && H('bench-press', {}) === C.byId['bench-press'].how[0], 'catalog: incline bench cue = upper chest, flat = the base cue')
  ok(/modlitewniku/.test(H('curl', { pos: 'preacher' })) && /szeroko/i.test(H('deadlift', { stance: 'wide' })) && /podłogi/.test(H('bb-row', { v: 'pendlay' })), 'catalog: preacher, sumo and Pendlay get their own cue')
  ok(/Wąski chwyt/.test(H('upright-row', { width: 'close' })), 'catalog: close-grip upright row no longer says wide grip')
}

{ // tempo: lowering is never faster than lifting; scenes see one-value options (dumbbell leg curl = lying)
  const { catalog: C, scenes: S } = await import('./b.mjs')
  const fast = []
  for (const b of C.BASES) {
    const sc = S.sceneFor(b.id, C.fullSel(b), {}); if (!sc || sc.phases.length !== 4) continue
    const [a, , c] = sc.phases
    if (['Opuść', 'Zejdź', 'Rozciągnij'].includes(a[1]) && a[0] < c[0]) fast.push(b.id)
    else if (!['Rozwiń', 'Odchyl się'].includes(a[1]) && ['Opuść', 'Wróć'].includes(c[1]) && c[0] < a[0]) fast.push(b.id)
  }
  ok(!fast.length, 'anim tempo: the lowering half is the slower one', fast)
  const lc = S.sceneFor('leg-curl', C.fullSel(C.byId['leg-curl'], { eq: 'db' }), {})
  ok(lc && Math.abs(lc.frames[0].t) < 30 || Math.abs(Math.abs(lc.frames[0].t) - 180) < 30, 'anim: dumbbell leg curl is drawn lying (forced option reaches the scene)', lc?.frames[0].t)
}

{ // breaks: edit replaces the same one (same t), old entries without t match by start + reason; delete removes only it
  const { pauseM: P, prefsM } = await import('./b.mjs')
  const keep = prefsM.prefs.pauses
  prefsM.prefs.pauses = [{ from: '2026-11-01', to: '2026-11-05', why: 'injury', sev: 'mid', t: 7 }, { from: '2026-10-01', to: '2026-10-03', why: 'ill' }]
  P.savePause({ from: '2026-11-02', to: '2026-11-09', why: 'ill' }, prefsM.prefs.pauses[0])
  const a = prefsM.prefs.pauses
  ok(a.length === 2 && a.find(x => x.t === 7)?.why === 'ill' && a.find(x => x.t === 7)?.to === '2026-11-09', 'break edit: same break changed, none added', a)
  P.savePause({ from: '2026-10-01', to: '2026-10-04', why: 'ill' }, { from: '2026-10-01', to: '2026-10-03', why: 'ill' })
  ok(prefsM.prefs.pauses.length === 2 && prefsM.prefs.pauses.some(x => x.to === '2026-10-04'), 'break edit: an old break without a time stamp is found by start + reason')
  P.deletePause(prefsM.prefs.pauses.find(x => x.t === 7))
  ok(prefsM.prefs.pauses.length === 1 && prefsM.prefs.pauses[0].from === '2026-10-01', 'break delete: only that break goes')
  // first workout after a finished break: asked once; "normal weights" turns the lighter start off for that break
  const d = k => { const x = new Date(Date.now() - k * 864e5); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }
  prefsM.prefs.pauses = [{ from: d(9), to: d(2), why: 'injury', sev: 'mid', area: ['shoulder'], t: 11 }]
  const q = P.pauseToAsk([])
  ok(q && q.t === 11, 'comeback ask: a finished injury break is asked about')
  ok(!P.pauseToAsk([{ finished: true, date: d(1) }]), 'comeback ask: not when a workout was already done after it')
  prefsM.prefs.comebackAsk = false; ok(!P.pauseToAsk([]), 'comeback ask: off in settings → no question'); prefsM.prefs.comebackAsk = true
  P.answerPause(q, false)
  ok(prefsM.prefs.pauses[0].asked && prefsM.prefs.pauses[0].light === false && !P.pauseToAsk([]), 'comeback ask: "normal weights" saved, asked only once')
  prefsM.prefs.pauses = [{ from: d(4), to: d(2), why: 'away', t: 12 }]
  ok(!P.pauseToAsk([]), 'comeback ask: a short trip (3 days) is not asked about')
  prefsM.prefs.pauses = keep
}

{ // workout length: the end is `ended` (set once at finish); later edits move `updated` but never the time
  const { store: S } = await import('./b.mjs')
  const t0 = Date.parse('2026-12-05T18:00:00')
  const w = { id: 'len1', date: '2026-12-05', day: 0, started: t0, finished: true, updated: t0 + 75 * 6e4, ex: {} }
  S.fillEnded(w); ok(w.ended === t0 + 75 * 6e4 && S.minutesOf(w) === 75, 'length: an older workout gets its end from updated (75 min)')
  S.setEasy(w, true); ok(S.minutesOf(w) === 75 && w.updated > t0 + 75 * 6e4, 'length: marking it lighter moves updated, not the time')
  S.setNote(w, 'X', 'note'); ok(S.minutesOf(w) === 75, 'length: a note added later keeps the time')
  const broken = { started: t0, finished: true, updated: t0 + 30 * 3600e3 }
  S.fillEnded(broken); ok(!broken.ended && S.minutesOf(broken) === 0, 'length: an old workout edited a day later → unknown, not 30 h')
  ok(S.setEnded(broken, '19:10') && S.minutesOf(broken) === 70, 'length: end typed by hand (19:10) → 70 min')
  ok(!S.setEnded(broken, 'xx'), 'length: a wrong time is refused')
  S.state.sessions.len2 = { id: 'len2', date: '2026-12-05', day: 0, started: t0, finished: true, ended: t0 + 60 * 6e4, updated: t0 + 3600e3, ex: { [Object.keys({ a: 1 })[0]]: [{ w: 10, r: 5, d: true }] } }
  S.finishSession('len2'); ok(S.state.sessions.len2.ended === t0 + 60 * 6e4, 'length: saving an edited workout again keeps its end')
  delete S.state.sessions.len2
}

{ // training time: estimate until 3 real workouts of that training, then the user's own p75 ("zwykle do")
  const { store: S } = await import('./b.mjs')
  const keep = { ...S.state.sessions }
  for (const k of Object.keys(S.state.sessions)) delete S.state.sessions[k]
  ok(S.timeOf(0, 20).min === 50 && !S.timeOf(0, 20).own, 'time: no history → 20 sets × 2,5 min = 50 min (estimate)')
  const mk = (id, date, min, day = 0) => { const st = Date.parse(date + 'T18:00'); S.state.sessions[id] = { id, date, day, started: st, ended: st + min * 6e4, updated: st + min * 6e4, finished: true, ex: { a: Array.from({ length: 20 }, () => ({ w: 10, r: 8, d: true })) } } }
  mk('t1', '2026-11-01', 70); mk('t2', '2026-11-04', 75)
  ok(!S.timeOf(0, 20).own, 'time: 2 workouts → still an estimate')
  mk('t3', '2026-11-08', 90)
  const t = S.timeOf(0, 20); ok(t.own && t.min === 85, 'time: 3 workouts (70/75/90) → p75 82,5 rounded up = 85 min', t)
  mk('t4', '2026-11-10', 60); mk('t5', '2026-11-12', 65)
  ok(S.timeOf(0, 20).min === 75, 'time: 60/65/70/75/90 → p75 75 min (one long workout does not drag it)', S.timeOf(0, 20))
  ok(!S.timeOf(1, 20).own && S.timeOf(1, 20).min === 70, 'time: another training → estimate from own median minutes per set (3,5 × 20 = 70)', S.timeOf(1, 20))
  for (const k of Object.keys(S.state.sessions)) delete S.state.sessions[k]
  Object.assign(S.state.sessions, keep)
}

globalThis.T6 = { n, fails }
// phone keyboard: height from the visible viewport, which fields open it
{ const { kbM } = await import('./b.mjs')
  let k = 0, kn = 0; const okk = (c, m) => { k++; if (!c) { kn++; console.log('FAIL', m) } else console.log('ok  ', m) }
  okk(kbM.kbHeight(844, 508) === 336 && kbM.kbHeight(844, 844) === 0 && kbM.kbHeight(844, 800) === 0, 'keyboard: height, none when the view is (almost) full')
  okk(kbM.typesText({ tagName: 'TEXTAREA', dataset: {} }) && kbM.typesText({ tagName: 'INPUT', type: 'search', dataset: {} }), 'keyboard: textarea + search open the keyboard')
  okk(!kbM.typesText({ tagName: 'INPUT', type: 'text', dataset: { numpad: '' } }) && !kbM.typesText({ tagName: 'INPUT', type: 'checkbox', dataset: {} }) && !kbM.typesText(null), 'keyboard: own keypad / checkbox / nothing → no keyboard')
  okk(kbM.scrollNeeded({ top: 600, bottom: 640 }, 508) === 148 && kbM.scrollNeeded({ top: 200, bottom: 240 }, 508) === 0 && kbM.scrollNeeded({ top: 20, bottom: 60 }, 508) === -56, 'keyboard: a field under the keys scrolls up above them, one under the top bar scrolls down, a visible one stays')
  globalThis.T6.n += k; globalThis.T6.fails += kn }
// coming back to the app: the top page left invisible by an interrupted transition is shown again, pages under it stay
{ const { wakeM } = await import('./b.mjs')
  const el = () => { const c = new Set(['ion-page', 'ion-page-invisible']); return { classList: { remove: k => c.delete(k), has: k => c.has(k) } } }
  const under = el(), top = el(), parent = { lastElementChild: top }; under.parentElement = parent; top.parentElement = parent
  const n = wakeM.unhidePages({ querySelectorAll: () => [under, top] })
  const good = n === 1 && !top.classList.has('ion-page-invisible') && under.classList.has('ion-page-invisible')
  globalThis.T6.n++; if (!good) { globalThis.T6.fails++; console.log('FAIL wake: only the top hidden page is shown again') } else console.log('ok   wake: only the top hidden page is shown again') }
// one default look for everyone: classic skin + classic background + Inch Up violet, light/dark like the phone
{ const { themeM: T } = await import('./b.mjs')
  const d = T.DEFAULT_LOOK, inch = T.THEMES.find(t => t.id === 'inchup')
  const good = d.skin === 'classic' && d.style === 'classic' && d.accent === 'violet' && d.mode === 'system' && inch.style === d.style && inch.accent === d.accent && T.ACCENTS.find(a => a.id === 'violet').light === '#7346f5'
  globalThis.T6.n++; if (!good) { globalThis.T6.fails++; console.log('FAIL theme: one classic default look (= the Inch Up colours)') } else console.log('ok   theme: one classic default look (= the Inch Up colours)') }
// prefill of a past workout uses only what came before it; a streak longer than 2 years keeps counting
{ const { store: S, stats: St } = await import('./b.mjs')
  let k = 0, kn = 0; const okk = (c, m, x) => { k++; if (!c) { kn++; console.log('FAIL', m, x ?? '') } else console.log('ok  ', m) }
  const keep = { ...S.state.sessions }; for (const id of Object.keys(S.state.sessions)) delete S.state.sessions[id]
  const G = { key: 'Face pull na wyciągu', name: 'Face pull na wyciągu', unit: 'kg', target: '3 × 12-15', sets: 3 }
  const add = (id, date, w) => { S.state.sessions[id] = { id, day: 1, date, started: Date.parse(date + 'T18:00'), finished: true, ex: { [G.key]: [{ w, r: 12, d: true }] } } }
  add('a', '2026-10-01', 20); add('b', '2026-11-01', 30)
  okk(S.prefill(G, 1, false, null, '2026-10-15')[0].w === 20 && S.prefill(G, 1, false, null, '2026-11-15')[0].w === 30, 'prefill: a past day starts from the workout before it, not a later one')
  for (const id of Object.keys(S.state.sessions)) delete S.state.sessions[id]
  const now = new Date()
  for (let w = 0; w < 130; w++) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - w * 7); const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); add('w' + w, iso, 20) }
  const st = St.weekStreak(1, [])
  okk(st >= 129, 'streak: 130 weeks in a row is not capped at 104', st)
  for (const id of Object.keys(S.state.sessions)) delete S.state.sessions[id]; Object.assign(S.state.sessions, keep)
  globalThis.T6.n += k; globalThis.T6.fails += kn }
