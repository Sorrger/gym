// Personal badges (badges.js): every ladder from the person's own history, steps dated backwards, what one workout
// adds, the step to chase, the weight goal, the monthly challenge.
const { store, prefsM, badgesM: B, weight } = await import('./b.mjs')
const { state } = store
const { prefs, DEFAULT_PREFS } = prefsM
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra ?? '') } else console.log('ok  ', m) }
const keep = JSON.parse(JSON.stringify(prefs))
for (const k of Object.keys(DEFAULT_PREFS)) prefs[k] = JSON.parse(JSON.stringify(DEFAULT_PREFS[k]))
prefs.pauses = []; prefs.comebackAuto = false
const saved = { ...state.sessions }
const clear = () => { for (const k of Object.keys(state.sessions)) delete state.sessions[k] }
const L = (list, id) => list.find(l => l.id === id)
const FP = 'Face pull na wyciągu'
const day = (d, k) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0') }
const add = (id, date, w, r = 12, extra = {}) => { state.sessions[id] = { id, day: 1, date, started: Date.parse(date + 'T18:00'), finished: true, ex: { [FP]: [{ w, r, d: true }, { w, r, d: true }, { w, r, d: true }] }, ...extra } }

clear()
{ const b = B.badges()
  ok(B.LADDERS.length === 10 && b.every(l => l.value === 0 && l.got === 0), 'empty history: 10 ladders, nothing earned')
  ok(L(b, 'workouts').next.n === 10 && L(b, 'workouts').next.left === 10, 'empty: next = 10 workouts, 10 left') }

// 12 weekly workouts, the face pull going 20 → 31 kg (one Monday a week)
const mon0 = '2026-08-03'
for (let i = 0; i < 12; i++) add('w' + i, day(mon0, 7 * i), 20 + i)
{ const b = B.badges(), w = L(b, 'workouts'), st = L(b, 'streak'), lift = L(b, 'lifts'), rec = L(b, 'prs'), t = L(b, 'tonnes')
  ok(w.value === 12 && w.tiers[0].date === day(mon0, 63) && !w.tiers[1].date && w.next.n === 25 && w.next.left === 13, '12 workouts: "10" dated on the 10th, next 25 (13 left)', w.tiers.slice(0, 2))
  ok(st.tiers.find(x => x.n === 8).date && !st.tiers.find(x => x.n === 16).date, 'best streak 12 weeks kept (8 earned, 16 not) even though it ended since', st.value)
  ok(lift.value >= 25 && lift.value < 50 && lift.tiers.find(x => x.n === 25).date && !lift.tiers.find(x => x.n === 50).date && lift.best?.name === FP, 'one exercise: 20 → 31 kg counted from the best of the first 3 (22 kg), held twice → +25 %, not +50 %', lift.best)
  ok(rec.value === 11 && rec.tiers[0].date === day(mon0, 70), '11 weight records: "10 records" dated on the 11th workout', rec.value)
  ok(Math.abs(t.value - 3 * 12 * (20 + 31) * 12 / 2 / 1000) < 0.1, 'tons = all kg × reps', t.value)
  const later = [state.sessions.w10, state.sessions.w11]; delete state.sessions.w10; delete state.sessions.w11
  ok(B.newWith('w9').some(e => e.id === 'workouts:10'), 'the 10th workout brings "10 workouts"')
  delete state.sessions.w9
  ok(!B.newWith('w8').some(e => e.id === 'workouts:10'), 'the 9th brings nothing of that ladder')
  add('w9', day(mon0, 63), 29); state.sessions.w10 = later[0]; state.sessions.w11 = later[1]
  ok(!B.earned(b).some(e => e.ladder === 'comeback'), 'no comeback without a break') }

// steps go into the account and stay even if the history loses workouts
prefs.badges = {}
{ const n0 = B.keepEarned(), kept = { ...prefs.badges }
  ok(n0 > 3 && kept['workouts:10'] === day(mon0, 63) && B.keepEarned() === 0, 'earned steps kept in the account once (prefs.badges)', kept)
  const gone = ['w0', 'w1', 'w2'].map(id => state.sessions[id]); ['w0', 'w1', 'w2'].forEach(id => delete state.sessions[id])
  ok(L(B.badges(), 'workouts').tiers[0].date === day(mon0, 63) && !L(B.badges(null, { kept: false }), 'workouts').tiers[0].date, 'workouts deleted → "10 workouts" still there from the account')
  gone.forEach(x => { state.sessions[x.id] = x }); prefs.badges = {} }

// nothing is lost: a weaker workout later doesn't take steps away
add('weak', day(mon0, 84), 15)
ok(L(B.badges(), 'lifts').tiers.find(x => x.n === 25).date, 'a weaker workout later keeps the strength step')

// comeback: lighter ramp steps then back at 100 % = one return
add('r1', day(mon0, 120), 25, 12, { ramp: { [FP]: 0.8 } }); add('r2', day(mon0, 124), 28, 12, { ramp: { [FP]: 0.9 } }); add('r3', day(mon0, 128), 31, 12, { ramp: { [FP]: 1 } })
ok(L(B.badges(), 'comeback').value === 1, 'finished comeback ramp = 1 return')

// step to chase on Start: some ladder with a next step
ok(!!B.nextUp(), 'Start: a next step to chase')

// weight goal: 7-day average crosses 85 kg coming from 90
{ const list = Array.from({ length: 20 }, (_, i) => ({ date: day('2026-10-01', i), kg: 90 - i * 0.4 }))
  const h = B.goalHit(list, weight.smooth, 85)
  ok(h && h.kg === 85 && h.date > '2026-10-10', 'weight goal reached once the 7-day average passes it', h)
  ok(!B.goalHit(list, weight.smooth, 70), 'goal not reached yet → nothing')
  prefs.goalHits = [h]; ok(L(B.badges(), 'weight').value === 1, 'reached goal = "Cel wagi" step'); prefs.goalHits = [] }

// monthly challenge from the person's own months
clear()
for (let i = 0; i < 8; i++) add('o' + i, day('2026-09-01', i * 3), 20)      // September: 8
for (let i = 0; i < 10; i++) add('p' + i, day('2026-10-01', i * 3), 20)     // October: 10
for (let i = 0; i < 12; i++) add('q' + i, day('2026-11-01', i * 2), 20)     // November: 12
{ const t = B.challengeTargets('2026-12')
  ok(t.base === 10 && t.easy < t.normal && t.normal < t.hard && t.normal === 10 && t.hard === 13, 'targets: easy < usual (= avg 10) < ambitious (best 12 → 13)', t)
  prefs.challenges = { '2026-11': { lvl: 'normal', target: 11 } }
  const c = B.challengeOf('2026-11')
  ok(c.ok && c.done === 12 && L(B.badges(), 'challenge').value === 1, 'November challenge 11 done with 12 → challenge step', c)
  prefs.challenges = { '2026-11': { lvl: 'hard', target: 13 } }
  ok(!B.challengeOf('2026-11').ok && B.challengeOf('2026-11').left === 1, 'not reached → 1 left') }

// ---- plan / goal / settings changes must not break anything ----
const { accountM, plan: P } = await import('./b.mjs')
clear()
// an exercise that left the plan: its records and strength still count
const OLD = 'Wyciskanie na maszynie Hammer'
for (let i = 0; i < 12; i++) state.sessions['x' + i] = { id: 'x' + i, day: 0, date: day('2026-03-02', 7 * i), started: 1, finished: true, ex: { [OLD]: [{ w: 40 + 5 * i, r: 10, d: true }] } }
{ const b = B.badges()
  ok(L(b, 'prs').value === 11 && L(b, 'lifts').value > 50, 'exercise no longer in the plan: its 11 records and +% still count', [L(b, 'prs').value, L(b, 'lifts').value]) }
// full week: counted by how many different trainings, so a new program (new training numbers) keeps old weeks
clear()
const nPlans = P.visiblePlans().length
for (let k = 0; k < nPlans; k++) state.sessions['f' + k] = { id: 'f' + k, day: 20 + k, date: day('2026-04-06', k), started: 1, finished: true, ex: { [FP]: [{ w: 20, r: 12, d: true }] } }
ok(L(B.badges(), 'fullweek').value === 1, 'full week with trainings of an older plan (other numbers) still counts')
state.sessions.free = { id: 'free', day: -1, date: day('2026-04-13', 0), started: 1, finished: true, ex: { [FP]: [{ w: 20, r: 12, d: true }] } }
ok(L(B.badges(), 'fullweek').value === 1, 'workouts without a plan never make a full week')
// weight goal set later counts only from then, from where the average was
{ const down = Array.from({ length: 20 }, (_, i) => ({ date: day('2026-01-01', i), kg: 90 - i * 0.5 }))  // 90 → 80,5
  const up = Array.from({ length: 20 }, (_, i) => ({ date: day('2026-01-21', i), kg: 81 + i * 0.4 }))     // 81 → 88,6
  const list = [...down, ...up]
  ok(!B.goalHit(list.slice(0, 22), weight.smooth, 85, '2026-01-21'), 'new goal 85 set at the bottom: the old way down through 85 does not count')
  const h = B.goalHit(list, weight.smooth, 85, '2026-01-21')
  ok(h && h.date > '2026-01-21', 'goal 85 reached on the way up after it was set', h)
  ok(!B.goalHit(list, weight.smooth, 85, '2026-02-09'), 'goal set when already past it: nothing to reach') }
// two phones: badges, weight goals and challenges are joined, never overwritten by the newer profile
{ const m = accountM.mergeGrowing({ badges: { 'workouts:10': '2026-01-05', 'streak:4': '2026-02-01' }, goalHits: [{ kg: 85, date: '2026-02-01' }], challenges: { '2026-11': { lvl: 'easy', target: 6 } } },
    { badges: { 'workouts:10': '2026-01-07', 'tonnes:10': '2026-03-01' }, goalHits: [], challenges: { '2026-12': { lvl: 'hard', target: 14 } } })
  ok(Object.keys(m.out.badges).length === 3 && m.out.badges['workouts:10'] === '2026-01-05' && m.out.goalHits.length === 1 && Object.keys(m.out.challenges).length === 2 && m.localHadMore && m.remoteHadMore, 'two phones: union of badges (earliest date), goals, challenges', m) }
// start-up noise: a beginner / someone back at the gym / a new exercise – light first workouts, big jumps
clear()
{ const NEW = 'Wyciskanie hantli na ławce skośnej'
  const w = [8, 12, 16, 17, 17.5, 18], add2 = (i, kg) => { state.sessions['n' + i] = { id: 'n' + i, day: 0, date: day('2026-05-04', 7 * i), started: 1, finished: true, ex: { [NEW]: [{ w: kg, r: 10, d: true }] } } }
  w.forEach((kg, i) => add2(i, kg))
  const lv = L(B.badges(), 'lifts').value
  ok(lv < 15 && !L(B.badges(), 'lifts').tiers[1].date, 'learning 8 → 16 kg in the first 3 workouts is the start, not +100 %: +' + lv + ' %', lv)
  // one lucky (or mistyped) workout doesn't make a step: 18 → 30 once, then 18 again
  add2(6, 30); add2(7, 18)
  ok(L(B.badges(), 'lifts').value < 15, 'one spike (18 → 30 → 18) is not a step', L(B.badges(), 'lifts').value)
  // held twice it counts
  add2(8, 21); add2(9, 21)
  ok(L(B.badges(), 'lifts').value >= 10, 'held on two workouts in a row → counts', L(B.badges(), 'lifts').value)
  // first workouts only: nothing yet
  clear(); [8, 12, 16].forEach((kg, i) => add2(i, kg))
  ok(L(B.badges(), 'lifts').value === 0 && L(B.badges(), 'gains').value === 0, 'only the first 3 workouts of an exercise: no strength step yet') }
// back after a long break: getting back to the old numbers is not a new step
clear()
{ for (let i = 0; i < 8; i++) add('b' + i, day('2025-09-01', 7 * i), 30 + i)        // up to 37 kg
  const before = L(B.badges(), 'lifts').value
  for (let i = 0; i < 6; i++) add('c' + i, day('2026-03-02', 7 * i), 25 + 2 * i)      // months off: 25 → 35 kg again
  ok(L(B.badges(), 'lifts').value === before, 'after a break: back to old weights (25 → 35) earns nothing new', [before, L(B.badges(), 'lifts').value]) }

// lb users: tonnes shown as thousands of lb, same steps
prefs.units = 'lb'
ok(B.stepLabel(B.LADDER.tonnes, 50) === '110,2k lb' && B.amountText(B.LADDER.tonnes, 10) === '22k lb', 'lb: tonnes as k lb', B.stepLabel(B.LADDER.tonnes, 50))
prefs.units = 'kg'

clear(); Object.assign(state.sessions, saved)
for (const k of Object.keys(keep)) prefs[k] = keep[k]
globalThis.T8 = { n, fails }
