// Whole-chain simulation: a lifter follows the coach for weeks (strength model = Epley, reps in reserve logged or not)
// and the run is checked for sense: weights on the steps, no going down while getting stronger, comeback / light week /
// bad day / big dumbbell jumps / injury / lb all fit together.
const { store, plan, coach, prefsM, stats, csv, weight } = await import('./b.mjs')
const { state } = store
const { prefs, DEFAULT_PREFS } = prefsM
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra ?? '') } else console.log('ok  ', m) }
const keep = JSON.parse(JSON.stringify(prefs))
for (const k of Object.keys(DEFAULT_PREFS)) prefs[k] = JSON.parse(JSON.stringify(DEFAULT_PREFS[k]))
prefs.pauses = []
const clear = () => { for (const k of Object.keys(state.sessions)) delete state.sessions[k] }
const addD = (d, k) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + k); return store.iso(x) }
const bench = plan.entriesOf(0).find(x => /ławce płaskiej/.test(x.key))
const lat = plan.entriesOf(0).find(x => /bokiem/.test(x.key))
const day = 0
let id = 0

/** run n workouts of g. opt: S (e1RM), grow per workout, rir (log reserve), gap(i) days before workout i,
 *  at(i, ctx) hook (change S, flag deload, mark pain…), start weight. → log of { i, date, kind, w, t (targets), done } */
function sim(g, opt) {
  clear()
  let S = opt.S, date = opt.from || '2026-01-05'
  const log = []
  for (let i = 0; i < opt.n; i++) {
    if (i) date = addD(date, opt.gap ? opt.gap(i) : 3)
    const s = { id: 'w' + (++id), date, started: Date.parse(date + 'T18:00'), day, ex: {}, finished: false }
    const ctx = { S, s, i, today: 1 }
    opt.at?.(i, ctx); S = ctx.S
    state.sessions[s.id] = s
    store.markRamp(s)
    const gg = plan.entriesOf(day).find(x => x.key === g.key) || g // the plan may have changed (rep range)
    const { lo } = plan.rangeOf(gg.target)
    const sg = coach.suggest(gg, s)
    const pre = store.prefill(gg, s.deload ? store.deloadSets(gg.sets) : gg.sets, !!s.deload, s.id)
    const targets = sg?.sets || pre.map(x => ({ w: x.w ?? opt.w0, r: x.r ?? lo }))
    const sets = targets.map((t, k) => {
      const w = t.w ?? opt.w0
      const can = Math.floor(30 * (S * ctx.today / w - 1)) - (k >= 2 ? 1 : 0)
      const r = Math.max(1, Math.min(can, t.r ?? lo))
      return { w, r, d: true, ...(opt.rir !== false ? { q: Math.max(0, Math.min(3, can - r)) } : {}) }
    })
    s.ex[g.key] = sets; s.finished = true; s.updated = s.started + 3600e3
    if (ctx.pain) s.pain = { [g.key]: true }
    log.push({ i, date, kind: sg?.kind, w: sets[0].w, t: targets.map(x => x.r), done: sets.map(x => x.r), pre: pre[0]?.w, ramp: s.ramp?.[g.key], dl: !!s.deload })
    S *= 1 + (opt.grow ?? 0.004)
  }
  return log
}
const onStep = (w, st) => Math.abs(w / st - Math.round(w / st)) < 1e-6
const show = log => log.map(x => `${x.i}:${x.kind || '-'} ${x.w}×${x.done.join(',')}`).join(' | ')

// 1) steady lifter, reserve logged: only up / same, weights on 2,5 kg, never down, e1RM follows real strength
for (const rir of [true, false]) {
  const L = sim(bench, { S: 80, w0: 60, n: 40, rir })
  const ws = L.map(x => x.w)
  ok(L.every(x => x.kind !== 'down'), `chain ${rir ? 'with' : 'without'} reserve: never "lighter" while getting stronger`, show(L))
  ok(ws.every((w, i) => !i || w >= ws[i - 1]), `chain ${rir ? 'with' : 'without'} reserve: weights only go up`, ws.join(' '))
  ok(ws.every(w => onStep(w, 2.5)), `chain ${rir ? 'with' : 'without'} reserve: every weight on a 2,5 kg step`)
  const e1 = L.at(-1).w * (1 + Math.min(...L.at(-1).done) / 30), S = 80 * 1.004 ** 39
  ok(e1 > S * 0.85 && e1 <= S * 1.01, `chain ${rir ? 'with' : 'without'} reserve: what is lifted tracks real strength (${e1.toFixed(1)} of ${S.toFixed(1)})`)
  ok(L.every(x => x.t.every(r => r >= 6 && r <= 8)), `chain ${rir ? 'with' : 'without'} reserve: targets inside 6-8`, L.map(x => x.t.join(',')).join(' '))
  ok(L.filter((x, i) => i && x.w > L[i - 1].w).length >= 4, `chain ${rir ? 'with' : 'without'} reserve: weight added several times`)
}
// 2) strength stops (plateau): no ping-pong between weights, few drops
{
  const L = sim(bench, { S: 80, w0: 62.5, n: 30, grow: 0 })
  const downs = L.filter(x => x.kind === 'down').length, changes = L.filter((x, i) => i && x.w !== L[i - 1].w).length
  ok(downs <= 2 && changes <= 6, `plateau: at most 2 drops and few weight changes (drops ${downs}, changes ${changes})`, show(L))
}
// 3) one bad day (sleep, illness) → the next workout isn't lighter
{
  const L = sim(bench, { S: 80, w0: 60, n: 20, at: (i, c) => { if (i === 12) c.today = 0.85 } })
  ok(L[13].w >= L[11].w && L[13].kind !== 'down', 'bad day: the workout after it is not lighter', show(L.slice(10, 15)))
}
// 4) six weeks off: 80 / 90 / 100 % ramp, prefill = coach, no jump from the ramp's reserve, back to the old weight soon
{
  let preW
  // detrained strength comes back faster than it was first built ("muscle memory"): +2 % a workout until the old level
  let old = 0
  const L = sim(bench, { S: 80, w0: 60, n: 34, gap: i => (i === 20 ? 42 : 3), at: (i, c) => { if (i === 20) { old = c.S; c.S *= 0.93 } else if (i > 20 && c.S < old) c.S = Math.min(old, c.S * 1.02) } })
  preW = L[19].w
  const R = L.slice(20, 23)
  ok(R.map(x => x.kind).join() === 'comeback,comeback,comeback', 'six weeks off: three comeback workouts', show(R))
  ok(Math.abs(R[0].w - preW * 0.8) <= 2.5 && Math.abs(R[1].w - preW * 0.9) <= 2.5 && R[2].w === preW, `six weeks off: 80 % → 90 % → the old ${preW} kg`, R.map(x => x.w).join(' '))
  ok(R.every(x => x.pre === x.w), 'six weeks off: the new workout is prefilled with the same numbers as the coach says')
  ok(R.every(x => x.ramp), 'six weeks off: the comeback steps are marked (not in strength stats / stuck rule)')
  ok(L[23].kind !== 'up' || L[23].w <= preW + 2.5, 'after the ramp: the 3+ reserve of the light steps does not jump the weight', show(L.slice(22, 25)))
  ok(L.slice(23).every(x => x.kind !== 'down' && x.kind !== 'comeback'), 'after the ramp: normal progression, no drops', show(L.slice(23)))
  ok(L.at(-1).w >= preW, `after the ramp: back at or above ${preW} kg within ~10 workouts (${L.at(-1).w})`)
}
// 5) light week every 6th workout: lighter, half the sets, then the numbers come back
prefs.deloadHalf = true
{
  const L = sim(bench, { S: 80, w0: 60, n: 25, at: (i, c) => { if (i % 8 === 7) c.s.deload = true } })
  const D = L.filter(x => x.dl)
  ok(D.every(x => x.kind === 'deload' && x.done.length === 2 && x.w < L[x.i - 1].w), 'light week: lighter and half the sets', show(D))
  ok(D.every(x => L[x.i + 1] && L[x.i + 1].w >= L[x.i - 1].w), 'light week: the next workout is back on (or above) the weight before it', D.map(x => L[x.i - 1].w + '→' + L[x.i + 1]?.w).join(' '))
}
// 6) a light week that falls inside a comeback ramp: the lighter of the two
{
  const L = sim(bench, { S: 80, w0: 60, n: 24, gap: i => (i === 20 ? 42 : 3), at: (i, c) => { if (i === 21) c.s.deload = true } })
  const pre = L[19].w
  ok(L[21].w <= Math.max(L[20].w, pre * 0.9) && L[21].done.length === 2, 'comeback + light week: not heavier than the comeback step, half the sets', show(L.slice(19, 24)))
}
// 7) small dumbbells (8 → 10 kg = +25 %): reps above the range first, every jump lands near the bottom of the range
prefs.gearOn = true; prefs.dbSet = [2, 4, 6, 8, 10, 12, 14, 16]
{
  const L = sim(lat, { S: 12, w0: 8, n: 45, grow: 0.006 })
  const jumps = L.filter((x, i) => i && x.w > L[i - 1].w)
  ok(jumps.length >= 1 && jumps.every(x => x.done[0] >= 9), 'small dumbbells: after each jump the first set still reaches ~the bottom (9+ of 10-15)', show(jumps))
  ok(L.every(x => prefs.dbSet.includes(x.w)), 'small dumbbells: only dumbbells the gym has')
  ok(L.some(x => x.t.some(r => r > 15)), 'small dumbbells: reps above 15 while building up to the big jump', show(L.slice(0, 12)))
  ok(L.every(x => x.t.every(r => r <= 30)), 'small dumbbells: never more than 30 reps')
  prefs.bigJump = false
  const L2 = sim(lat, { S: 12, w0: 8, n: 12, grow: 0.006 })
  ok(L2.some(x => x.w === 10) && L2.every(x => x.t.every(r => r <= 15)), 'small dumbbells, rule off: jump at the top of the range as before', show(L2))
  prefs.bigJump = true
}
prefs.gearOn = false; prefs.dbSet = []
// 8) medium shoulder injury while training on: 60 % … 100 %, "Bolało" holds a step, never heavier than before the injury during the ramp
{
  let pre = 0
  const L = sim(bench, { S: 80, w0: 60, n: 32, at: (i, c) => {
    if (i === 20) prefs.pauses = [{ from: c.s.date, to: addD(c.s.date, 10), why: 'injury', sev: 'mid', area: ['shoulder'] }]
    if (i >= 20 && i <= 21) c.S *= 0.97
    if (i === 22) c.pain = true
  } })
  pre = L[19].w
  const R = L.slice(20, 27)
  ok(R[0].kind === 'comeback' && Math.abs(R[0].w - pre * 0.6) <= 2.5, `injury: first workout ~60 % of ${pre}`, show(R))
  ok(R[3].w === R[2].w, '"Bolało" on a step → the next workout stays on that step', show(R))
  ok(R.every(x => x.w <= pre), 'injury: never above the weight before it during the ramp', R.map(x => x.w).join(' '))
  ok(L.slice(28).every(x => x.kind !== 'comeback'), 'injury: back to normal progression after the ramp', show(L.slice(26)))
  prefs.pauses = []
}
// 9) lb: every weight on a 5 lb step, light week too
prefs.units = 'lb'
{
  const LB = 0.45359237
  const L = sim(bench, { S: 80, w0: 135 * LB, n: 25, at: (i, c) => { if (i === 15) c.s.deload = true } })
  ok(L.every(x => Math.abs(x.w / LB / 5 - Math.round(x.w / LB / 5)) < 1e-3), 'lb: every weight on a 5 lb step (light week included)', L.map(x => (x.w / LB).toFixed(1)).join(' '))
}
prefs.units = 'kg'
// 10) barbell never below the empty bar (comeback 50 % of a light barbell lift)
{
  prefs.pauses = []
  const L = sim(bench, { S: 32, w0: 25, n: 14, gap: i => (i === 10 ? 70 : 3), at: (i, c) => { if (i === 10) prefs.pauses = [{ from: addD(c.s.date, -60), to: addD(c.s.date, -1), why: 'injury', sev: 'hard', area: [] }] } })
  ok(L.every(x => x.w >= 20), 'barbell: never lighter than the empty 20 kg bar', show(L.slice(9)))
  prefs.pauses = []
}

// 11) illness: 7 days marked (gap 9 days) → one 90 % workout, then normal; 3 days ill → nothing
{
  const L = sim(bench, { S: 80, w0: 60, n: 24, gap: i => (i === 20 ? 9 : 3), at: (i, c) => { if (i === 20) prefs.pauses = [{ from: addD(c.s.date, -8), to: addD(c.s.date, -2), why: 'ill' }] } })
  const pre = L[19].w
  ok(L[20].kind === 'comeback' && Math.abs(L[20].w - pre * 0.9) <= 2.5 && L[21].w === pre && L[22].kind !== 'comeback', `illness 7 days: one workout at ~90 % of ${pre}, back to it, then normal`, show(L.slice(19, 23)))
  prefs.pauses = []
  const L2 = sim(bench, { S: 80, w0: 60, n: 22, gap: i => (i === 20 ? 5 : 3), at: (i, c) => { if (i === 20) prefs.pauses = [{ from: addD(c.s.date, -4), to: addD(c.s.date, -2), why: 'ill' }] } })
  ok(L2[20].kind !== 'comeback', 'illness 3 days: no lighter workout', show(L2.slice(19, 22)))
  prefs.pauses = []
}
// 12) half a year away: starts at 60 %, five steps
{
  const L = sim(bench, { S: 80, w0: 60, n: 22, gap: i => (i === 20 ? 180 : 3) })
  const pre = L[19].w
  ok(L[20].kind === 'comeback' && Math.abs(L[20].w - pre * 0.6) <= 2.5, `half a year away: first workout ~60 % of ${pre}`, show(L.slice(19)))
}
// 13) rep range changed in the plan (6-8 → 10-12, later 10-12 → 4-6): a new weight from the estimated max, then normal
{
  const row = plan.PLAN[0].ex.find(e => e[0] === bench.key), was = row[1]
  const L = sim(bench, { S: 80, w0: 60, n: 26, at: (i, c) => { if (i === 15) row[1] = '3 × 10-12'; if (i === 22) row[1] = '3 × 4-6' } })
  row[1] = was
  const a = L[15], b = L[22]
  ok(a.w < L[14].w && a.t.every(r => r === 10) && a.done.every(r => r >= 10), `range 6-8 → 10-12: lighter (${L[14].w} → ${a.w}) and 10 reps really possible`, show(L.slice(14, 18)))
  ok(L.slice(16, 22).every(x => x.t.every(r => r >= 10 && r <= 12)), 'range 10-12: then normal targets inside 10-12', show(L.slice(16, 22)))
  ok(b.w > L[21].w && b.t.every(r => r === 4) && b.done.every(r => r >= 4), `range 10-12 → 4-6: heavier (${L[21].w} → ${b.w}), 4 reps possible`, show(L.slice(21, 24)))
}
// 14) a break with a hotel-gym workout in the middle (lighter dumbbells): it doesn't count, no comeback (no real gap)
{
  const L = sim(bench, { S: 80, w0: 60, n: 24, gap: i => (i === 20 || i === 21 ? 7 : 3), at: (i, c) => {
    if (i === 20) { prefs.pauses = [{ from: addD(c.s.date, -6), to: addD(c.s.date, 6), why: 'away' }]; c.today = 0.7 }
  } })
  ok(L[21].kind !== 'comeback' && L[21].w >= L[19].w, 'holiday with one light hotel workout → afterwards back on the weight before, no ramp', show(L.slice(19, 23)))
  prefs.pauses = []
}
// 15) the same exercise in two trainings shares one history
{
  clear()
  const s1 = { id: 'x1', date: '2026-03-02', started: Date.parse('2026-03-02T18:00'), day: 3, ex: { [bench.key]: [{ w: 70, r: 8, d: true }, { w: 70, r: 8, d: true }, { w: 70, r: 8, d: true }] }, finished: true }
  state.sessions.x1 = s1
  const sg = coach.suggest(bench, { id: 'x2', date: '2026-03-05', started: Date.parse('2026-03-05T18:00'), day: 0, ex: {} })
  ok(sg.kind === 'up' && sg.sets[0].w === 72.5, 'shared exercise: done in another training → the next one builds on it', JSON.stringify(sg.sets?.[0]))
}

// 16) what to train next: skip, a new week, rotation without weekdays, a long break, workouts without a plan
{
  clear(); prefs.skips = []
  const W = plan.WEEKDAY_TO_DAY, keepW = { ...W }
  const at = (date, d) => { const s = { id: 'q' + (++id), date, started: Date.parse(date + 'T18:00'), day: d, finished: true, ex: { x: [{ w: 1, r: 1, d: true }] } }; state.sessions[s.id] = s }
  const on = d => new Date(d + 'T10:00')
  // Mon Push done, Tue Pull missed, Wednesday: Pull is "Zaległy"; skip it → the next one (Thursday's Legs)
  at('2026-03-02', 0)
  let r = store.suggestion(on('2026-03-04'))
  ok(r.kind === 'missed' && r.day === 1, 'missed Pull on Tuesday → Wednesday suggests it as "Zaległy"', r)
  store.skipDay(1, on('2026-03-04'))
  r = store.suggestion(on('2026-03-04'))
  ok(r.day === 2 && r.kind === 'next', 'skipped Pull → the next training (Legs) is suggested', r)
  r = store.suggestion(on('2026-03-09'))
  ok(r.day === 0 && r.kind === 'today', 'new week → back to the schedule (Monday = Push), the skip only held for its week', r)
  store.unskip(1, on('2026-03-04'))
  ok(store.suggestion(on('2026-03-04')).day === 1, 'skip undone → Pull suggested again')
  // a missed training is not carried into the next week
  ok(store.suggestion(on('2026-03-09')).kind === 'today', 'Friday missed last week → Monday suggests Push, not the old one')
  // rotation (no weekdays)
  for (const k of Object.keys(W)) delete W[k]
  clear(); prefs.skips = []
  at('2026-03-02', 0); at('2026-03-04', 1)
  ok(store.suggestion(on('2026-03-06')).day === 2, 'rotation: after Push, Pull → Legs')
  store.skipDay(2, on('2026-03-06'))
  ok(store.suggestion(on('2026-03-06')).day === 3, 'rotation: Legs skipped → the next one')
  prefs.skips = []
  const free = { id: 'fr', date: '2026-03-05', started: Date.parse('2026-03-05T18:00'), day: plan.FREE, finished: true, ex: { y: [{ w: 1, r: 1, d: true }] } }
  state.sessions.fr = free
  ok(store.suggestion(on('2026-03-06')).day === 2, 'rotation: a workout without a plan in between does not move the order')
  const lb = store.suggestion(on('2026-03-25'))
  ok(lb.day === 0 && lb.restart, 'rotation: 3 weeks without training → start the plan from the first training', lb)
  Object.assign(W, keepW)
}
// 17) a workout without a plan: exercises added on the go get the coach from their own history
{
  clear(); prefs.skips = []
  const s0 = { id: 'b1', date: '2026-03-02', started: Date.parse('2026-03-02T18:00'), day: 0, finished: true, ex: { [bench.key]: [{ w: 60, r: 8, d: true }, { w: 60, r: 8, d: true }, { w: 60, r: 8, d: true }] } }
  state.sessions.b1 = s0
  const f = store.startSession(plan.FREE)
  f.date = '2026-03-05'; f.started = Date.parse('2026-03-05T18:00')
  ok(Object.keys(f.ex).length === 0 && plan.PLAN[f.day].name === 'Trening własny', 'free workout: starts empty')
  store.addExtra(f, { name: bench.key, unit: 'kg', range: [6, 8], main: ['chest'], help: [] })
  const g = plan.entriesOf(f.day, f)[0]
  const sg = coach.suggest(g, f)
  ok(g && sg?.kind === 'up' && sg.sets[0].w === 62.5, 'free workout: the added bench press continues its progression (60 × 8,8,8 → 62,5)', sg?.sets?.[0])
  ok(f.ex[bench.key]?.length === 3 && f.ex[bench.key][0].w === 60, 'free workout: the added exercise is prefilled from its history')
  ok(!plan.visiblePlans().includes(plan.FREE) && plan.PLAN.every(p => p.key !== 'free'), 'free workout: never listed as a training of the plan')
  delete state.sessions[f.id]
}

// 18) exercises only ever done in workouts without a plan still count in Postępy (strength, records, chart link)
{
  clear()
  const mk = (id, date, w, r) => { state.sessions[id] = { id, date, started: Date.parse(date + 'T18:00'), day: plan.FREE, finished: true, extra: [['Wiosłowanie liną', '3 × 10-12', null, 'kg', { m: ['upperback'], h: [] }]], ex: { 'Wiosłowanie liną': [{ w, r, d: true }, { w, r, d: true }, { w, r, d: true }] } } }
  mk('f1', '2026-03-02', 30, 10); mk('f2', '2026-03-05', 35, 10); mk('f3', '2026-03-09', 40, 12); mk('f4', '2026-04-06', 42.5, 12); mk('f5', '2026-04-13', 45, 12) // f1–f3 = its start
  const xg = stats.extraGroups()
  ok(xg.length === 1 && xg[0].key === 'Wiosłowanie liną', 'free-only exercise listed once (stable index for its chart)', xg.map(g => g.key))
  const pg = stats.plansGroups(null).find(x => x.g.key === 'Wiosłowanie liną')
  ok(pg && pg.d === plan.FREE && pg.i === 0, 'free-only exercise is part of the all-trainings numbers', pg && [pg.d, pg.i])
  const gains = stats.gainsOf(stats.plansGroups(null))
  ok(gains.some(e => e.key === 'Wiosłowanie liną' && e.pct > 0), 'its strength gain counts in "Siła od startu"')
  ok(stats.recordsOf('Wiosłowanie liną', xg[0]).length >= 1, 'its records count')
}
// 19) an exercise added during a workout keeps the rep range it has in the plan (no "new range" ping-pong)
{
  clear()
  const f = store.startSession(plan.FREE); f.date = '2026-03-05'
  store.addExtra(f, { name: bench.key, unit: 'kg', range: [8, 12], main: ['chest'], help: [] })
  ok(f.extra[0][1] === bench.target, `added bench press keeps the plan's range (${bench.target}), not the catalogue's 8-12`, f.extra[0][1])
  delete state.sessions[f.id]
}
// 20) the same exercise on a heavy day (6-8) and a light day (10-12): each builds on its own last workout
{
  clear()
  const key = bench.key, S = (id, date, day, w, r, rng) => { state.sessions[id] = { id, date, started: Date.parse(date + 'T18:00'), day, finished: true, rng: { [key]: rng }, ex: { [key]: [0, 1, 2].map(() => ({ w, r, d: true })) } } }
  S('h1', '2026-03-02', 0, 80, 7, '6-8'); S('l1', '2026-03-05', 3, 60, 11, '10-12')
  const sg = coach.suggest({ ...bench }, { id: 'n', date: '2026-03-09', started: Date.parse('2026-03-09T18:00'), day: 0, ex: {} })
  ok(sg.kind === 'same' && sg.sets[0].w === 80 && sg.sets[0].r === 8, 'heavy day after a light day: builds on the last heavy day (80 × 8), no rebase', sg?.sets?.[0])
  const pre = store.prefill(bench, 3, false, null, '2026-03-09')
  ok(pre[0].w === 80, 'heavy day prefill: the last workout in this range (80), not the light day (60)', pre[0])
}
// 21) CSV: a workout without a plan comes back as one, its exercises editable
{
  clear()
  const s0 = { id: 'c1', date: '2026-03-02', started: Date.parse('2026-03-02T18:00'), day: plan.FREE, finished: true, extra: [['Wiosłowanie liną', '3 × 10-12', null, 'kg', { m: [], h: [] }]], ex: { 'Wiosłowanie liną': [{ w: 30, r: 10, d: true }] } }
  const back = Object.values(csv.fromCSV(csv.toCSV([s0])).sessions)[0]
  ok(back?.day === plan.FREE && back.extra?.[0]?.[0] === 'Wiosłowanie liną', 'CSV round trip: free workout stays free with its exercise as an added one', back && [back.day, back.extra])
}

// 22) the goal: on a cut a plateau is held longer and drops are half as big; other goals as before
{
  const run = (goal, on = true) => { prefs.goal = goal; prefs.goalCoach = on; return sim(bench, { S: 80, w0: 62.5, n: 30, grow: 0, at: (i, c) => { if (i >= 3) c.S = 72 } }) }
  const drops = L => L.filter((x, i) => i && x.w < L[i - 1].w).map((x, i) => [L[x.i - 1].w, x.w])
  const cut = run('cut'), keep = run('maintain'), off = run('cut', false)
  const firstDrop = L => L.findIndex((x, i) => i && x.w < L[i - 1].w && x.kind !== 'deload')
  ok(drops(cut).every(([a, b]) => (a - b) / a <= 0.06), 'cut: every drop is about 5 % (not 10)', drops(cut))
  ok(drops(keep).some(([a, b]) => (a - b) / a >= 0.07), 'maintain: the usual ~10 % drop', drops(keep))
  ok(firstDrop(cut) < 0 || firstDrop(cut) > firstDrop(keep), 'cut: the weight is held at least one workout longer before going lighter', [firstDrop(cut), firstDrop(keep)])
  ok(JSON.stringify(drops(off)) === JSON.stringify(drops(keep)), 'goal-aware coach switched off → the same as maintain')
  prefs.goal = 'cut'; prefs.goalCoach = true
}
// 23) the stuck text on a cut explains itself and warns about a deficit that is too fast
{
  clear()
  prefs.goal = 'cut'; prefs.goalCoach = true
  const S = (id, date, reps) => { state.sessions[id] = { id, date, started: Date.parse(date + 'T18:00'), day: 0, finished: true, ex: { [bench.key]: reps.map(r => ({ w: 70, r, d: true })) } } }
  S('a', '2026-03-02', [5, 5, 4]); S('b', '2026-03-05', [5, 5, 4]); S('c', '2026-03-09', [5, 4, 4])
  const sg = coach.suggest(bench, { id: 'n', date: '2026-03-12', started: Date.parse('2026-03-12T18:00'), day: 0, ex: {} })
  ok(sg.kind === 'down' && sg.sets[0].w === 67.5 && /Na redukcji/.test(sg.text), 'cut: 3 workouts stuck → 5 % lighter (70 → 67,5) with the reason', [sg.kind, sg.sets?.[0], sg.text])
  prefs.goal = 'maintain'
  const s2 = coach.suggest(bench, { id: 'n', date: '2026-03-12', started: Date.parse('2026-03-12T18:00'), day: 0, ex: {} })
  ok(s2.kind === 'down' && s2.sets[0].w === 62.5 && !/Na redukcji/.test(s2.text), 'maintain: 2 workouts stuck → 10 % lighter (62,5)', [s2.kind, s2.sets?.[0]])
}

// 24) protein for the goal (Morton 2018 / Helms 2014 / Refalo 2025)
{
  const a = weight.protein(108, 'fat', 90), b = weight.protein(80, 'muscle'), c = weight.protein(80, 'recomp')
  ok(a.base === 90 && a.lo === 160 && a.hi === 230, 'cut toward 90 kg: 1,8–2,5 g/kg of the target weight (160–230 g)', a)
  ok(b.lo === 130 && b.hi === 180, 'bulk 80 kg: 1,6–2,2 g/kg (130–180 g)', b)
  ok(c.lo === 140 && c.hi === 200, 'recomposition 80 kg: 1,8–2,5 g/kg (140–200 g)', c)
  ok(weight.protein(0, 'fat') === null, 'no weight → no protein advice')
}
// 25) diet ↔ training: a bulk that doesn't gain, a cut that loses too fast – the stuck advice says so
{
  const today = new Date(), d = k => store.iso(new Date(today.getFullYear(), today.getMonth(), today.getDate() - k))
  const ws = weight.wstate.entries, keepW = { ...ws }
  for (const k of Object.keys(ws)) delete ws[k]
  for (let k = 27; k >= 0; k -= 3) ws[d(k)] = { kg: 80, t: 1 } // flat
  clear(); prefs.goalCoach = true; prefs.goal = 'bulk'
  const S = (id, k, reps) => { state.sessions[id] = { id, date: d(k), started: Date.now() - k * 864e5, day: 0, finished: true, ex: { [bench.key]: reps.map(r => ({ w: 70, r, d: true })) } } }
  S('a', 6, [5, 5, 4]); S('b', 3, [5, 5, 4])
  let sg = coach.suggest(bench, { id: 'n', date: d(0), started: Date.now(), day: 0, ex: {} })
  ok(sg.kind === 'down' && /Na masie waga nie rośnie/.test(sg.text), 'bulk + weight not going up + stuck → eat ~100–200 kcal more', sg.text)
  for (const k of Object.keys(ws)) delete ws[k]
  for (let k = 27, kg = 90; k >= 0; k -= 3, kg -= 0.4) ws[d(k)] = { kg, t: 1 } // ~1,3 % a week down
  prefs.goal = 'cut'; S('c', 1, [5, 5, 4])
  sg = coach.suggest(bench, { id: 'n', date: d(0), started: Date.now(), day: 0, ex: {} })
  ok(sg.kind === 'down' && /szybciej niż 1%/.test(sg.text), 'cut losing > 1 %/week + stuck → warns about the deficit', sg.text)
  for (const k of Object.keys(ws)) delete ws[k]; Object.assign(ws, keepW)
}

for (const k of Object.keys(keep)) prefs[k] = keep[k]
clear()
globalThis.T7 = { n, fails }
