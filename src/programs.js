// Ready training programs + the "pick one for me" interview. Exercises come from the catalogue (base id + choice),
// so names, units and muscles are the same as when picked by hand (plan aliases keep the basic plan's names).
// Research behind the choices: NOTES.md "Research: popular + optimal training plans".
import { byId, compose } from './catalog'
import { DEFAULT_PLAN, PLAN, nSets } from './plan'

const E = (id, sel, t) => ({ id, sel, t })
// shared building blocks
const SQUAT = E('squat', { eq: 'bb' }, '3 × 6-8'), BENCH = E('bench-press', { eq: 'bb', angle: 'flat' }, '3 × 6-8')
const ROW = E('bb-row', { eq: 'bb' }, '3 × 8-10'), OHP = E('ohp', { eq: 'bb', pos: 'stand' }, '3 × 6-8')
const RDL = E('rdl', { eq: 'bb' }, '3 × 8-10'), PULLDOWN = E('lat-pulldown', { eq: 'cb', width: 'normal' }, '3 × 8-12')
const INCLINE_DB = E('bench-press', { eq: 'db', angle: 'incline' }, '3 × 8-10'), DB_OHP = E('ohp', { eq: 'db', pos: 'seat' }, '3 × 8-10')
const CABLE_ROW = E('cable-row', { eq: 'cb' }, '3 × 10-12'), LATERAL = E('lateral-raise', { eq: 'db' }, '3 × 12-15')
const CURL = E('curl', { eq: 'db' }, '2 × 10-12'), HAMMER = E('curl', { eq: 'db', grip: 'neutral' }, '2 × 10-12')
const PUSHDOWN = E('pushdown', { eq: 'cb' }, '2 × 10-12'), OH_EXT = E('overhead-ext', { eq: 'cb' }, '2 × 10-12')
const LEG_PRESS = E('leg-press', { eq: 'mc' }, '3 × 10-12'), LEG_CURL = E('leg-curl', { eq: 'mc', pos: 'seat' }, '3 × 10-12')
const LEG_EXT = E('leg-extension', { eq: 'mc' }, '3 × 10-15'), CALF = E('calf-raise', { eq: 'mc', pos: 'stand' }, '3 × 10-15')
const CRUNCH = E('crunch', { eq: 'cb', pos: 'kneel' }, '2 × 12-15'), LEG_RAISE = E('leg-raise', { eq: 'bw', pos: 'captain' }, '2 × 10-15')
const FACE_PULL = E('face-pull', { eq: 'cb' }, '3 × 12-15'), FLY = E('fly', { eq: 'cb' }, '2 × 12-15')

const set = (e, t) => ({ ...e, t })
/** level: 1 beginner … 3 advanced; goal: muscle | strength | fit */
// Weekly sets per muscle checked Dec 15 2026 (NOTES "Ready programs volume"): FBW B got incline presses (chest was
// ~5 sets/week), 5×5 A a leg curl (hamstrings had only the single deadlift set), PHUL strength-lower day abs.
export const PROGRAMS = [
  { id: 'fbw', name: 'FBW – całe ciało', days: [2, 3], per: 3, level: 1, goal: ['fit', 'muscle'],
    d: 'Dwa treningi A i B na zmianę, 2–3 razy w tygodniu. Każda partia 2–3 razy w tygodniu – najlepszy start.',
    plan: [
      { name: 'Całe ciało A', ex: [SQUAT, BENCH, ROW, LATERAL, CURL, CRUNCH] },
      { name: 'Całe ciało B', ex: [RDL, OHP, PULLDOWN, set(INCLINE_DB, '2 × 8-10'), E('lunge', { eq: 'db' }, '2 × 10-12'), PUSHDOWN, LEG_RAISE] }] },
  { id: 'ul', name: 'Góra / Dół', days: [4], per: 4, level: 2, goal: ['muscle', 'fit'],
    d: 'Dwa treningi góry i dwa dołu. Każda partia 2 razy w tygodniu – najlepszy podział na 4 dni.',
    plan: [
      { name: 'Góra A', ex: [BENCH, set(ROW, '3 × 6-8'), DB_OHP, PULLDOWN, CURL, PUSHDOWN] },
      { name: 'Dół A', ex: [SQUAT, RDL, set(LEG_PRESS, '2 × 10-12'), LEG_CURL, CALF, CRUNCH] },
      { name: 'Góra B', ex: [INCLINE_DB, CABLE_ROW, E('lat-pulldown', { eq: 'cb', grip: 'under', width: 'close' }, '3 × 8-12'), LATERAL, FLY, OH_EXT, E('curl', { eq: 'db', pos: 'incline' }, '2 × 10-12')] },
      { name: 'Dół B', ex: [E('deadlift', { eq: 'bb' }, '3 × 5'), E('split-squat', { eq: 'db' }, '3 × 8-10'), LEG_EXT, E('leg-curl', { eq: 'mc', pos: 'lying' }, '3 × 10-12'), E('calf-raise', { eq: 'mc', pos: 'seat' }, '3 × 12-15'), LEG_RAISE] }] },
  { id: 'phul', name: 'Siła + masa (PHUL)', days: [4], per: 4, level: 2, goal: ['strength', 'muscle'],
    d: 'Góra/Dół z dniami siły (ciężko, 3–5 powtórzeń) i dniami masy (8–12). Dla tych, którym zależy na sile i sylwetce.',
    plan: [
      { name: 'Góra – siła', ex: [set(BENCH, '4 × 3-5'), set(ROW, '4 × 3-5'), set(OHP, '3 × 5-8'), set(PULLDOWN, '3 × 6-10'), CURL, PUSHDOWN] },
      { name: 'Dół – siła', ex: [set(SQUAT, '4 × 3-5'), E('deadlift', { eq: 'bb' }, '3 × 3-5'), set(LEG_PRESS, '3 × 8-10'), LEG_CURL, CALF, LEG_RAISE] },
      { name: 'Góra – masa', ex: [INCLINE_DB, FLY, CABLE_ROW, E('db-row', { eq: 'db' }, '3 × 10-12'), LATERAL, E('curl', { eq: 'db', pos: 'incline' }, '3 × 10-12'), OH_EXT] },
      { name: 'Dół – masa', ex: [E('squat', { eq: 'bb', stance: 'narrow' }, '3 × 8-12'), E('lunge', { eq: 'db' }, '3 × 10-12'), LEG_EXT, LEG_CURL, E('calf-raise', { eq: 'mc', pos: 'seat' }, '3 × 12-15'), CRUNCH] }] },
  { id: 'ulppl', name: 'Góra / Dół + Push / Pull / Nogi', days: [5], per: 5, level: 2, goal: ['muscle', 'fit'],
    d: 'Pięć treningów: góra, dół, push, pull, nogi. Każda partia 2 razy w tygodniu, więcej serii niż przy 4 dniach.',
    plan: [
      { name: 'Góra', ex: [BENCH, set(ROW, '3 × 6-8'), DB_OHP, PULLDOWN, CURL, PUSHDOWN] },
      { name: 'Dół', ex: [SQUAT, RDL, LEG_CURL, CALF, CRUNCH] },
      { name: 'Push', ex: [INCLINE_DB, E('chest-press', { eq: 'mc' }, '3 × 8-12'), LATERAL, FLY, OH_EXT] },
      { name: 'Pull', ex: [E('pull-up', { eq: 'as' }, '3 × 6-10'), CABLE_ROW, FACE_PULL, E('curl', { eq: 'db', pos: 'incline' }, '3 × 10-12'), HAMMER] },
      { name: 'Nogi', ex: [set(LEG_PRESS, '3 × 8-12'), E('hip-thrust', { eq: 'bb' }, '3 × 8-12'), LEG_EXT, E('leg-curl', { eq: 'mc', pos: 'lying' }, '3 × 10-12'), E('calf-raise', { eq: 'mc', pos: 'seat' }, '3 × 12-15'), LEG_RAISE] }] },
  { id: 'ppl', name: 'Push / Pull / Nogi', days: [3, 6], per: 6, level: 2, goal: ['muscle'],
    d: 'Trzy treningi po kolei. Najlepiej 6 dni (każda partia 2 razy w tygodniu); przy 3 dniach – raz.',
    plan: [
      { name: 'Push', ex: [BENCH, DB_OHP, INCLINE_DB, LATERAL, set(PUSHDOWN, '3 × 10-12'), OH_EXT] },
      { name: 'Pull', ex: [E('pull-up', { eq: 'as' }, '3 × 6-10'), ROW, CABLE_ROW, FACE_PULL, set(CURL, '3 × 10-12'), HAMMER] },
      { name: 'Nogi', ex: [SQUAT, RDL, LEG_PRESS, LEG_CURL, set(CALF, '4 × 10-15'), CRUNCH] }] },
  { id: '5x5', name: 'Siła 5×5', days: [3], per: 3, level: 1, goal: ['strength'],
    d: 'Dwa treningi A i B na zmianę, 3 razy w tygodniu. Mało ćwiczeń, ciężkie serie po 5 – ciężar rośnie co trening.',
    plan: [
      { name: 'Siła A', ex: [set(SQUAT, '5 × 5'), set(BENCH, '5 × 5'), set(ROW, '5 × 5'), set(LEG_CURL, '2 × 10-12')] },
      { name: 'Siła B', ex: [set(SQUAT, '5 × 5'), set(OHP, '5 × 5'), E('deadlift', { eq: 'bb' }, '1 × 5'), set(PULLDOWN, '2 × 8-10')] }] }
]
/** the app's basic plan (the owner's), listed next to the ready ones */
export const BASIC = { id: 'basic', name: 'Plan podstawowy', days: [4], per: 4, level: 2, goal: ['muscle', 'fit'],
  d: 'Push, Pull, Nogi i Upper – 4 dni, nacisk na górę ciała.' }

/** body parts to ask about → catalogue muscles */
export const PARTS = [
  { k: 'chest', t: 'Klatka', m: ['chest', 'upperchest'] }, { k: 'back', t: 'Plecy', m: ['lats', 'upperback'] },
  { k: 'shoulders', t: 'Barki', m: ['shoulders', 'sidedelts', 'reardelts'] }, { k: 'arms', t: 'Ręce', m: ['biceps', 'brachialis', 'triceps'] },
  { k: 'legs', t: 'Nogi', m: ['quads', 'hamstrings'] }, { k: 'glutes', t: 'Pośladki', m: ['glutes', 'abductors'] }, { k: 'abs', t: 'Brzuch', m: ['abs', 'obliques'] }]
// a part the program barely trains gets its own exercise on the fitting day (once)
const ADD = { glutes: [E('hip-thrust', { eq: 'bb' }, '3 × 8-12'), /Dół|Nogi|całe/i], arms: [E('curl', { eq: 'db', grip: 'neutral' }, '2 × 10-12'), /Góra|Pull|Siła B|całe ciało B/i],
  shoulders: [E('lateral-raise', { eq: 'cb', side: 'one' }, '2 × 12-15'), /Góra|Push|całe/i], chest: [E('fly', { eq: 'cb' }, '2 × 12-15'), /Góra|Push|całe ciało A/i],
  back: [E('cable-row', { eq: 'cb' }, '2 × 10-12'), /Góra|Pull|całe ciało B/i], abs: [E('leg-raise', { eq: 'bw', pos: 'captain' }, '2 × 10-15'), /Dół|Nogi|całe ciało A/i],
  legs: [E('leg-extension', { eq: 'mc' }, '2 × 12-15'), /Dół|Nogi|całe ciało B/i] }

/**
 * The interview → a program + why. a = { days 2–6, level 1–3, goal 'muscle'|'strength'|'fit', parts: [k] }
 * Rules (research): every muscle ~2×/week; days decide the split; strength goal → fewer reps on the big lifts.
 */
export function suggest(a) {
  const days = Math.min(6, Math.max(2, a.days || 3)), why = []
  let p
  if (days <= 3) p = a.goal === 'strength' && days === 3 ? '5x5' : 'fbw'
  else if (days === 4) p = a.goal === 'strength' ? 'phul' : 'ul'
  else if (days === 5) p = 'ulppl'
  else p = 'ppl'
  const prog = PROGRAMS.find(x => x.id === p)
  why.push(days <= 3 ? (p === '5x5' ? days + ' dni + siła → mało ćwiczeń, ciężkie serie po 5' : days + ' dni → całe ciało: każda partia ' + days + ' razy w tygodniu')
    : days === 4 ? '4 dni → góra i dół 2 razy: każda partia 2 razy w tygodniu' : days === 5 ? '5 dni → góra/dół + push/pull/nogi: każda partia 2 razy w tygodniu' : '6 dni → push/pull/nogi 2 razy: każda partia 2 razy w tygodniu')
  if (a.level === 1) why.push('Początek → max 3 serie na ćwiczenie, technika przed ciężarem')
  if (a.level === 3) why.push('Doświadczenie → jedna seria więcej na pierwszym, najcięższym ćwiczeniu')
  if (a.back === 'long') why.push('Długa przerwa → na start max 3 serie, pierwsze tygodnie zostaw 3–4 powtórzenia w zapasie')
  else if (a.back === 'short') why.push('Krótka przerwa → pierwszy tydzień lżej, zostaw 2–3 powtórzenia w zapasie')
  if (a.time && a.time < 90) why.push('Ok. ' + a.time + ' min → do ' + MAX_EX[a.time] + ' ćwiczeń na trening')
  if (a.parts?.length) why.push('Priorytet: ' + a.parts.map(k => PARTS.find(x => x.k === k)?.t.toLowerCase()).filter(Boolean).join(', ') + ' → więcej serii na te partie')
  return { program: prog, why, opts: { level: a.level, parts: a.parts || [], back: a.back || 'none', time: a.time || 0 } }
}

// ---- building the plan data (customPlan.js format) ----
// time per workout (min) → most exercises (≈ 8–10 min each with rests)
export const MAX_EX = { 45: 5, 60: 6, 75: 7 }
const withSets = (t, n) => t.replace(/^\d+(-\d+)?/, String(n))
/** program → days [{ name, ex: [[name, target, null, unit?]] }] + muscles of the names; opts = { level, parts } */
export function buildDays(prog, opts = {}) {
  const want = new Set((opts.parts || []).flatMap(k => PARTS.find(x => x.k === k)?.m || []))
  const muscles = {}, added = new Set()
  const row = (e, first = false) => {
    const c = compose(byId[e.id], e.sel)
    let n = nSets(e.t)
    const easy = opts.level === 1 || opts.back === 'long'
    const cap = easy ? (e.t.startsWith('5 × 5') ? 5 : 3) : 5
    if (opts.level === 3 && !easy && first) n++ // experienced: one more set on the day's main lift
    if (want.size && c.main.some(m => want.has(m))) n++ // priority part: one set more
    n = Math.min(n, cap)
    muscles[c.name] = [c.main, c.help]
    return [c.name, withSets(e.t, n), null, ...(c.unit !== 'kg' ? [c.unit] : [])]
  }
  // a wanted part with no exercise of its own in the whole program gets one, on the first fitting day
  const mainOf = e => compose(byId[e.id], e.sel).main
  const missing = (opts.parts || []).filter(k => ADD[k] && !prog.plan.some(d => d.ex.some(e => mainOf(e).some(m => (PARTS.find(x => x.k === k)?.m || []).includes(m)))))
  const days = prog.plan.map(d => {
    const lim = MAX_EX[opts.time] || 99
    const ex = d.ex.slice(0, lim).map((e, i) => row(e, i === 0))
    for (const k of missing) if (!added.has(k) && ADD[k][1].test(d.name)) { ex.push(row(ADD[k][0])); added.add(k) }
    return { name: d.name, ex }
  })
  return { days, muscles }
}

/**
 * Plan data for savePlan. Trainings that already have workouts keep their place (hidden, with their names),
 * so the history keeps its labels; the program goes after them. usedDays = day indexes with workouts.
 */
export function planData(prog, opts = {}, usedDays = [], perWeek = 0) {
  const { days, muscles } = buildDays(prog, opts)
  const used = usedDays.filter(d => d >= 0)
  const off = used.length ? Math.max(...used) + 1 : 0
  const out = []
  const total = Math.max(off + days.length, DEFAULT_PLAN.length, PLAN.length)
  for (let i = 0; i < total; i++) {
    const d = days[i - off]
    out.push(d ? { ...d, note: '' } : { name: PLAN[i]?.name || DEFAULT_PLAN[i]?.name || 'Trening ' + (i + 1), ex: PLAN[i]?.ex || DEFAULT_PLAN[i]?.ex || [], hidden: true })
  }
  return { days: out, wd: {}, muscles, program: prog.id, perWeek: perWeek || prog.per }
}
