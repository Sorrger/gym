// People simulations: whole plans followed for months by different kinds of people (beginner, advanced, back after a
// break, plan change in the middle, cut → bulk with goal change, irregular with a break, typo spike), the coach
// driving every exercise, the body following a strength model. After EVERY workout the whole picture is checked:
// coach suggestions in range and on steps, badges never lost / dated in order / not from start-up noise, streak and
// challenge numbers sane. VERBOSE=1 prints a summary per person.
const { store, plan, coach, prefsM, badgesM: B, weight, programsM, stats, gearM, schedM } = await import('./b.mjs')
const { state } = store
const { prefs, DEFAULT_PREFS } = prefsM
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra !== undefined ? JSON.stringify(extra).slice(0, 600) : '') } else if (process.env.VERBOSE) console.log('ok  ', m) }
const keepPrefs = JSON.parse(JSON.stringify(prefs))
const savedS = { ...state.sessions }
const clear = () => { for (const k of Object.keys(state.sessions)) delete state.sessions[k] }
const addD = (d, k) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + k); return store.iso(x) }
const say = (...a) => { if (process.env.VERBOSE) console.log(...a) }

// a seeded random, so every run is the same
let seed = 1
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }

/**
 * one person. p: { name, from, weeks, perWeek, start (e1RM factor 0.3 beginner … 1 advanced), grow(weekIdx),
 * gap(date) extra days off, at(week, date) hooks (plan change, goal change, pause), noise, kg0 body weight, kgWeek }
 */
function person(p) {
  clear(); for (const k of Object.keys(DEFAULT_PREFS)) prefs[k] = JSON.parse(JSON.stringify(DEFAULT_PREFS[k]))
  prefs.pauses = []; prefs.badges = {}; prefs.goalHits = []; prefs.challenges = {}; prefs.goalSet = null
  plan.applyPlan(null)
  for (const k of Object.keys(weight.wstate.entries)) delete weight.wstate.entries[k]
  seed = p.seed || 7
  const S = {}, seen = {}, lost = [], LW = {}, problems = [], monthly = {}
  let date = p.from, id = 0, body = p.kg0 || 80, prevEarned = new Set(), lastWeek = null
  const visible = () => plan.visiblePlans()
  let rot = 0
  const end = addD(p.from, p.weeks * 7)
  while (date < end) {
    const wk = Math.floor((Date.parse(date) - Date.parse(p.from)) / (7 * 864e5))
    if (wk !== lastWeek) { lastWeek = wk; p.at?.(wk, date, S) }
    // body weight: a weigh-in every other day
    body += (p.kgWeek || 0) / 3.5 * (date.endsWith('5') || date.endsWith('0') ? 1 : 1)
    if (Number(date.slice(-2)) % 2) weight.wstate.entries[date] = { kg: Math.round((body + (rnd() - 0.5) * 0.6) * 10) / 10, t: 1 }
    // a goal reached is kept like initBadges does
    if (prefs.goalKg > 0) {
      if (prefs.goalSet?.kg !== prefs.goalKg) prefs.goalSet = { kg: prefs.goalKg, date }
      const h = B.goalHit(weight.weights.value, weight.smooth)
      if (h && !prefs.goalHits.some(x => Math.abs(x.kg - h.kg) < 0.05)) prefs.goalHits.push(h)
    }
    // a challenge every month, the level the person likes
    const m = date.slice(0, 7)
    if (p.challenge && !prefs.challenges[m]) {
      const t = B.challengeTargets(m)
      if (!(t.easy >= 2 && t.easy < t.normal && t.normal < t.hard)) problems.push(`challenge targets ${m} ${JSON.stringify(t)}`)
      prefs.challenges[m] = { lvl: p.challenge, target: t[p.challenge] }
    }
    const skip = p.gap?.(date, wk) || 0
    if (skip) { date = addD(date, skip); continue }
    const days = visible(); const day = days[rot++ % days.length]
    const s = { id: p.name + (++id), date, started: Date.parse(date + 'T18:00'), day, ex: {}, finished: false }
    if (p.deload?.(wk)) s.deload = true
    if (p.offApp?.(wk, id)) { s.offApp = true; s.finished = true; state.sessions[s.id] = s; ; date = addD(date, Math.round(7 / p.perWeek)); continue }
    state.sessions[s.id] = s
    store.markRamp(s)
    for (const g of plan.entriesOf(day, s)) {
      const r = plan.rangeOf(g.target) || { lo: 8, hi: 12 }
      seen[g.key] = (seen[g.key] || 0) + 1
      if (g.unit !== 'kg' || plan.isAssisted(g)) {
        const k = seen[g.key]; const v = g.unit === 'kg' ? Math.max(5, 40 - k) : Math.min(r.hi, r.lo + Math.floor(k / 3))
        s.ex[g.key] = Array.from({ length: g.sets || 3 }, () => ({ w: v, r: g.unit === 'kg' ? r.lo + 1 : null, d: true }))
        if (g.unit !== 'kg') s.ex[g.key].forEach(x => { delete x.r })
        continue
      }
      if (S[g.key] == null) S[g.key] = (p.base?.(g) ?? 60) * p.start
      // learning a movement: the first 3 times at 60 / 75 / 90 %
      const learn = seen[g.key] <= 3 && p.learns ? [0.6, 0.75, 0.9][seen[g.key] - 1] : 1
      const today = learn * (1 + (rnd() - 0.5) * (p.noise ?? 0.04)) * (s.ramp?.[g.key] ? 0.85 : 1)
      const sg = coach.suggest(g, s)
      const pre = store.prefill(g, s.deload ? store.deloadSets(g.sets) : g.sets, !!s.deload, s.id)
      // first time: a beginner picks something light, someone who knows the lift types the real working weight
      const first = Math.round(S[g.key] * (p.knows ? 1 / (1 + (r.lo + 2) / 30) : 0.6) / 2.5) * 2.5
      const targets = sg?.sets || pre.map(x => ({ w: x.w ?? first, r: x.r ?? r.lo }))
      if (sg?.sets?.some(x => x.r > r.hi) && gearM.gearKind(g) !== 'db') problems.push(`above range ${g.key} ${r.lo}-${r.hi}: ${sg.short}`)
      if (targets.some(x => !(x.w >= 0))) problems.push(`bad weight ${g.key} ${JSON.stringify(targets)}`)
      // weight jumps: an "up" suggestion never goes more than ~12,5 % + 2,5 kg, or one plan step (RDL 5 kg), above last time
      if (sg?.kind === 'up' && sg.sets && LW[g.key]) { const mw = Math.max(...sg.sets.map(x => x.w || 0)); if (mw > Math.max(LW[g.key] * 1.125 + 2.5, LW[g.key] + plan.incOf(g)) + 1e-9) problems.push(`big jump ${g.key} ${LW[g.key]} → ${mw}`) }
      s.ex[g.key] = targets.map((t, k) => {
        const w = t.w ?? 20
        const can = Math.floor(30 * (S[g.key] * today / Math.max(1, w) - 1)) - (k >= 2 ? 1 : 0)
        return { w, r: Math.max(1, Math.min(can, t.r ?? r.lo)), d: true }
      })
      if (p.typo?.(id, g)) s.ex[g.key][0].w *= 10
      LW[g.key] = p.typo?.(id, g) ? LW[g.key] : Math.max(...s.ex[g.key].map(x => x.w))
    }
    s.finished = true; s.updated = s.started + 3600e3
    
    // the body gets stronger
    for (const k of Object.keys(S)) S[k] *= 1 + (p.grow(wk) * (s.deload ? 0.3 : 1))
    // badges after this workout, kept like the app keeps them
    const all = B.badges()
    for (const e of B.earned(B.badges(null, { kept: false }))) if (!prefs.badges[e.id]) prefs.badges[e.id] = e.date
    const now = new Set(B.earned(all).map(e => e.id))
    for (const x of prevEarned) if (!now.has(x)) lost.push(x + ' @' + date)
    prevEarned = now
    for (const l of all) {
      const ds = l.tiers.map(t => t.date).filter(Boolean)
      if (ds.some((d, i) => i && d < ds[i - 1])) problems.push(`${l.id}: steps dated out of order ${ds.join(',')}`)
      if (ds.some(d => d > date)) problems.push(`${l.id}: step from the future`)
      if (!Number.isFinite(l.value) || (l.next && (!(l.next.left >= 0) || !(l.next.pct >= 0 && l.next.pct <= 1)))) problems.push(`${l.id}: bad numbers ${l.value} ${JSON.stringify(l.next)}`)
    }
    monthly[m] = B.earned(all).length
    date = addD(date, Math.max(1, Math.round(7 / p.perWeek) + (rnd() < 0.15 ? 1 : 0)))
  }
  const all = B.badges(), byId = Object.fromEntries(all.map(l => [l.id, l]))
  const real = Object.values(S).length ? Object.entries(S) : []
  return { all, byId, lost, problems, monthly, S, real, earned: B.earned(all), streakNow: stats.weekStreak(prefs.streakWeek || 1, prefs.pauses) }
}
const brief = r => Object.values(r.byId).map(l => `${l.id} ${l.value}${l.got ? ' [' + l.tiers.filter(t => t.date).map(t => t.n).join(',') + ']' : ''}`).join(' · ')
const tierOf = (r, id, step) => r.byId[id].tiers.find(t => t.n === step)?.date || null
const weeksTo = (r, id, step, from) => { const d = tierOf(r, id, step); return d ? Math.round((Date.parse(d) - Date.parse(from)) / (7 * 864e5)) : null }
const common = (r, who) => {
  ok(!r.problems.length, `${who}: coach + badge numbers sane after every workout`, r.problems.slice(0, 6))
  ok(!r.lost.length, `${who}: no badge step ever disappears`, r.lost.slice(0, 6))
}

// 1) beginner: 3×/week for 6 months, everything light at first, fast gains that slow down, learns every movement
{ const from = '2026-05-04'
  const r = person({ name: 'beg', from, weeks: 26, perWeek: 3, start: 0.45, learns: true, grow: wk => (wk < 8 ? 0.018 : wk < 16 ? 0.008 : 0.004), challenge: 'normal' })
  say('BEGINNER', brief(r)); common(r, 'beginner')
  const w25 = weeksTo(r, 'lifts', 25, from), w100 = weeksTo(r, 'lifts', 100, from)
  ok(w25 == null || w25 >= 4, 'beginner: +25 % in one exercise not before week 4 (learning weeks don\'t count)', w25)
  ok(w100 == null || w100 >= 12, 'beginner: +100 % in one exercise not in the first 3 months', w100)
  ok(r.byId.gains.value < 150, 'beginner: overall strength step within what the body really gained', r.byId.gains.value)
  ok(r.byId.workouts.value >= 70 && tierOf(r, 'workouts', 50), 'beginner: ~78 workouts → "50 workouts"', r.byId.workouts.value)
  ok(r.byId.challenge.value >= 3, 'beginner: monthly "as usual" challenges get done when training steadily', r.byId.challenge.value) }

// 2) advanced: 4×/week, slow progress, a light week every 6th, 6 months
{ const from = '2026-05-04'
  const r = person({ name: 'adv', from, weeks: 26, perWeek: 4, start: 1.4, knows: true, grow: () => 0.0012, deload: wk => wk % 6 === 5, noise: 0.03, challenge: 'hard' })
  say('ADVANCED', brief(r)); common(r, 'advanced')
  ok(r.byId.lifts.value < 25, 'advanced: slow progress = small strength steps (no fake +25 %)', r.byId.lifts.value)
  ok(r.byId.streak.got >= 4, 'advanced: steady weeks build the streak', r.byId.streak.value)
  ok(Object.values(r.byId).every(l => l.next), 'advanced: after half a year every ladder still has a next step', Object.values(r.byId).filter(l => !l.next).map(l => l.id))
  ok(r.byId.fullweek.value >= 5, 'advanced: full plan weeks counted', r.byId.fullweek.value) }

// 3) back after a long break: 3 months, 4 months off, then 3 months (comeback ramps)
{ const from = '2026-01-05'
  const r = person({ name: 'ret', from, weeks: 46, perWeek: 3, start: 1, knows: true, grow: () => 0.003, gap: (d, wk) => (wk >= 13 && wk < 30 ? 7 : 0),
    at: (wk, d, S) => { if (wk === 30) for (const k of Object.keys(S)) S[k] *= 0.85 } }) // 4 months off: 15 % weaker, then gets it back
  say('RETURNER', brief(r)); common(r, 'returner')
  const after = r.earned.filter(e => e.date >= '2026-08-03' && /lifts|gains/.test(e.ladder))
  ok(after.every(e => e.date >= addD('2026-08-03', 28)), 'returner: getting back to old weights earns no strength step in the first 4 weeks', after.filter(e => e.date < addD('2026-08-03', 28)).map(e => e.id + ' ' + e.date))
  ok(r.byId.comeback.value >= 1, 'returner: the comeback is a badge', r.byId.comeback.value) }

// 3b) very long breaks: 8 months and 2 years off (Dec 2026). The ramp starts lower and ends below the old weight
// (strength really is lower), the comeback is a badge, nothing earned disappears, no strength step for getting back,
// and the month challenge after the return isn't measured against an old record.
for (const [who, from, train, off, lose, start, end] of [['8 months', '2025-01-06', 16, 35, 0.8, 0.55, 0.9], ['2 years', '2023-01-02', 12, 104, 0.72, 0.5, 0.8]]) {
  const back = addD(from, (train + off) * 7)
  const r = person({ name: 'long' + off, from, weeks: train + off + 16, perWeek: 3, start: 1, knows: true, grow: () => 0.003, challenge: 'hard',
    gap: (d, wk) => (wk >= train && wk < train + off ? 7 : 0),
    at: (wk, d, S) => { if (wk === train + off) for (const k of Object.keys(S)) S[k] *= lose } })
  say('LONG BREAK ' + who, brief(r)); common(r, who + ' off')
  const ss = Object.values(state.sessions).sort((a, b) => a.date.localeCompare(b.date))
  const first = ss.find(s => s.date >= back), ramps = ss.filter(s => s.date >= back && s.ramp).map(s => Math.min(...Object.values(s.ramp)))
  const ramped = Object.values(first?.ramp || {})
  ok(ramped.length && ramped.every(v => v <= start + 0.001), `${who} off: the first workout back starts at ≤ ${start * 100} % of the old weights`, first?.ramp)
  ok(ramps.length >= 6 && Math.max(...ramps) <= end + 0.001 && Math.max(...ramps) >= end - 0.001, `${who} off: the ramp ends at ${end * 100} %, below the old weight`, ramps)
  // the steps after the ramp: the coach goes on from the ramp's last weight, reps stay in the range (not crushed)
  const after = ss.filter(s => s.date >= back && !s.ramp && !s.deload).slice(0, 6)
  const low = []
  for (const s of after) for (const [k, sets] of Object.entries(s.ex)) { const g = plan.entriesOf(s.day, s).find(x => x.key === k); const rg = g && plan.rangeOf(g.target); if (g?.unit === 'kg' && rg && !plan.isAssisted(g) && sets.some(x => x.r < rg.lo - 2)) low.push(k + ' ' + s.date) }
  ok(low.length <= 2, `${who} off: after the ramp the weights fit the real (lower) strength`, low.slice(0, 6))
  const strength = r.earned.filter(e => e.date >= back && /lifts|gains/.test(e.ladder))
  ok(strength.every(e => e.date >= addD(back, 28)), `${who} off: getting back earns no strength step in the first 4 weeks`, strength.map(e => e.id + ' ' + e.date))
  ok(r.byId.comeback.value >= 1, `${who} off: the comeback is a badge even when the ramp ends below 100 %`, r.byId.comeback.value)
  const t = B.challengeTargets(back.slice(0, 7))
  ok(t.hard <= Math.ceil(t.base * 1.25) + 1, `${who} off: the first month back isn't measured against an old record`, t)
}

// 3c) a weak phase: 8 normal weeks, then 4 weeks ~12 % weaker (stress, sleep, a hard cut), then strong again.
// The coach may go lighter (stuck rule) but not crash, gets back to the old weights after, and nothing is lost.
{ const from = '2026-03-02'
  const r = person({ name: 'weak', from, weeks: 22, perWeek: 3, start: 1, knows: true, grow: () => 0.002,
    at: (wk, d, S) => { if (wk === 8) for (const k of Object.keys(S)) S[k] *= 0.88; if (wk === 12) for (const k of Object.keys(S)) S[k] /= 0.88 } })
  say('WEAK PHASE', brief(r)); common(r, 'weak phase')
  const ss = Object.values(state.sessions).filter(s => !s.deload).sort((a, b) => a.date.localeCompare(b.date))
  const bench = k => ss.filter(s => s.ex[k]?.length).map(s => ({ d: s.date, w: Math.max(...s.ex[k].map(x => x.w)) }))
  const key = Object.keys(r.S).find(k => /ławce płaskiej/.test(k)), b = bench(key)
  const before = Math.max(...b.filter(x => x.d < addD(from, 56)).map(x => x.w)), low = Math.min(...b.filter(x => x.d >= addD(from, 56)).map(x => x.w)), end = b.at(-1).w
  ok(low >= before * 0.8, 'weak phase: the coach goes lighter at most ~20 %, no crash', { before, low })
  ok(end >= before, 'weak phase: 10 weeks later back at (or above) the old weight', { before, end })
  ok(!ss.some(s => s.ramp), 'weak phase: weaker workouts are not mistaken for a break', ss.filter(s => s.ramp).map(s => s.date)) }

// 3d) training every ~2 weeks (and every 10–13 days): that's the person's rhythm, not a break each time – no endless
// comeback ramps (before, every gap of 14+ days started lighter, at 90 %), the plan rotation goes on (not
// back to the first training every time), and the strength still counts for badges.
for (const [who, every] of [['every 2 weeks', 14], ['every 10–13 days', 11.5]]) {
  const from = '2026-01-05'
  const r = person({ name: 'rare' + every, from, weeks: 40, perWeek: 7 / every, start: 1, knows: true, grow: () => 0.004 })
  say('RARE ' + who, brief(r)); common(r, who)
  const ss = Object.values(state.sessions).sort((a, b) => a.date.localeCompare(b.date))
  ok(!ss.some(s => s.ramp), `${who}: no comeback ramps – that rhythm isn't a break`, ss.filter(s => s.ramp).map(s => s.date))
  ok(new Set(ss.map(s => s.day)).size >= 2, `${who}: the plan rotation goes on`, [...new Set(ss.map(s => s.day))])
  ok(Object.keys(r.S).length && r.byId.lifts.value > 0, `${who}: strength progress counts`, r.byId.lifts.value)
  // the next suggestion after a normal gap is not a "restart" of the plan
  const t = new Date(addD(ss.at(-1).date, Math.round(every)) + 'T10:00')
  ok(!schedM.suggestion(t).restart, `${who}: a usual gap doesn't restart the plan`, schedM.suggestion(t)) }

// 4) plan change in the middle: default plan 8 weeks, then a ready program (new exercises, new training numbers)
{ const from = '2026-05-04', P = programsM.PROGRAMS
  const prog = P.find(x => x.per >= 4) || P[0]
  const r = person({ name: 'chg', from, weeks: 20, perWeek: 4, start: 0.9, learns: true, grow: () => 0.004,
    at: wk => { if (wk === 8) plan.applyPlan({ days: programsM.buildDays(prog, {}).days }) } })
  say('PLAN CHANGE', prog.id, brief(r)); common(r, 'plan change')
  ok(r.byId.prs.value > 0 && r.byId.workouts.value >= 60, 'plan change: records and workouts of the old plan still count', [r.byId.prs.value, r.byId.workouts.value])
  plan.applyPlan(null) }

// 5) cut then bulk: goal 76 kg from 82, reached, then goal 80 (bulking back): both goals once, no false hit
{ const from = '2026-03-02'
  let phase = 0
  const r = person({ name: 'cut', from, weeks: 30, perWeek: 3, start: 1, knows: true, grow: wk => (wk < 14 ? 0.0005 : 0.003), kg0: 82,
    get kgWeek() { return phase ? 0.6 : -0.45 },
    at: (wk, d) => { if (wk === 0) prefs.goalKg = 76; if (wk === 16) { phase = 1; prefs.goalKg = 80 } } })
  say('CUT→BULK', brief(r), JSON.stringify(prefs.goalHits)); common(r, 'cut → bulk')
  const hits = prefs.goalHits
  ok(hits.length === 2 && hits[0].kg === 76 && hits[1].kg === 80 && hits[1].date > addD(from, 16 * 7), 'cut → bulk: 76 reached on the cut, 80 only after it was set and reached going up', hits) }

// 6) irregular: 1–2×/week, a 3-week break marked as a break, some workouts marked done without the app
{ const from = '2026-05-04'
  const r = person({ name: 'irr', from, weeks: 26, perWeek: 1.6, start: 0.8, grow: () => 0.003, challenge: 'easy',
    gap: (d, wk) => (wk % 5 === 4 && rnd() < 0.5 ? 6 : 0),
    at: wk => { if (wk === 10) prefs.pauses = [{ from: addD(from, 70), to: addD(from, 91), why: 'rest' }] },
    offApp: (wk, i) => i % 9 === 0 })
  say('IRREGULAR', brief(r)); common(r, 'irregular')
  ok(r.byId.streak.value <= 26, 'irregular: streak never longer than the weeks trained', r.byId.streak.value) }

// 7) a typo: one bench set typed 10× heavier, then normal again
{ const from = '2026-05-04'
  const r = person({ name: 'typo', from, weeks: 12, perWeek: 3, start: 1, knows: true, grow: () => 0.002, typo: (i, g) => i === 20 && /ławce płaskiej/.test(g.key) })
  say('TYPO', brief(r)); common(r, 'typo')
  ok(r.byId.lifts.value < 25, 'typo: one 10× set is not a strength step', r.byId.lifts.value) }

// 8) the bodyweight / seconds / assisted exercises and every unit stay sane in all of the above (checked inside)

// ---- bug hunt Dec 10 2026: plural words, a challenge that can still be done, exercises removed from the plan ----
{
  const L = B.LADDER
  ok(L.weight.word(5) === '5 celów wagi' && L.weight.word(2) === '2 cele wagi' && L.comeback.word(3) === '3 powroty po przerwie' && L.comeback.word(5) === '5 powrotów po przerwie'
    && L.challenge.word(3) === '3 wyzwania miesiąca' && L.challenge.word(24) === '24 wyzwania miesiąca' && L.challenge.word(12) === '12 wyzwań miesiąca' && L.fullweek.word(52) === '52 pełne tygodnie planu' && L.fullweek.word(5) === '5 pełnych tygodni planu', 'badge steps: Polish plurals')
  clear()
  const now = new Date(), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1
  const t = B.challengeTargets(B.monthKey())
  ok(t.easy <= left && t.normal <= left && t.hard <= left, 'challenge of this month never above one workout a day until its end', { t, left })
  // an exercise done months ago and later removed from the plan keeps its records in the report and the records board
  const mk = (id, date, w) => { state.sessions[id] = { id, date, day: 0, ex: { 'Stare ćwiczenie X': [{ w, r: 8, d: true }, { w, r: 8, d: true }] }, started: new Date(date + 'T18:00').getTime(), finished: true, updated: 1 } }
  mk('r1', '2026-03-02', 40); mk('r2', '2026-03-09', 45); mk('r3', '2026-03-16', 50); mk('r4', '2026-03-30', 52.5) // r1–r3 = its start
  const { reportM } = await import('./b.mjs')
  const R = reportM.report('m', '2026-03')
  ok(R.records.some(r => r.name === 'Stare ćwiczenie X') && R.ex.some(e => e.key === 'Stare ćwiczenie X' && e.day == null), 'report keeps an exercise no longer in the plan', R.records.map(r => r.name))
  ok(stats.prBoard().some(x => x.key === 'Stare ćwiczenie X'), 'records board keeps an exercise no longer in the plan')
  clear()
}
for (const k of Object.keys(DEFAULT_PREFS)) prefs[k] = JSON.parse(JSON.stringify(DEFAULT_PREFS[k]))
for (const k of Object.keys(keepPrefs)) prefs[k] = keepPrefs[k]
plan.applyPlan(null); clear(); Object.assign(state.sessions, savedS)
for (const k of Object.keys(weight.wstate.entries)) delete weight.wstate.entries[k]
globalThis.T9 = { n, fails }
