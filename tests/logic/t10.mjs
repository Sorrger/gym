// Data from outside (backup file, CSV, cloud, later the database) can't break or take over the app (sanitize.js):
// special keys, absurd numbers, wrong types, huge sizes, colours that are really CSS.
const { sanitizeM: Z, store, prefsM, plan, idb, privacyM: PV } = await import('./b.mjs')
const { state } = store
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : '') } else if (process.env.VERBOSE) console.log('ok  ', m) }
const evil = JSON.parse('{"__proto__": {"hacked": true}, "constructor": 1, "good-1": {"date": "2026-12-01", "day": 0, "started": 1764600000000, "ex": {"Bench": [{"w": 60, "r": 8, "d": true}]}}}')

const ss = Z.cleanSessions(evil)
ok(Object.keys(ss).join() === 'good-1' && !({}).hacked && Object.getPrototypeOf(ss) === Object.prototype, 'special keys (__proto__, constructor) never get in')
ok(Z.cleanSession('x1', { date: '2026-12-01', day: 1e9, ex: {} }) === null, 'a training number of a billion is refused (used to freeze the app)')
ok(Z.cleanSession('x1', { date: 'yesterday', ex: {} }) === null && Z.cleanSession('x1', { date: '2026-12-01', ex: 'boom' }) === null, 'no date / wrong ex → not a workout')
ok(Z.cleanSession('a/b', { date: '2026-12-01', ex: {} }) === null && Z.cleanSession('x'.repeat(200), { date: '2026-12-01', ex: {} }) === null, 'odd or huge ids refused')
const s = Z.cleanSession('x2', { date: '2026-12-01', day: 0, notes: 'n'.repeat(10000), ex: { A: [{ w: 'heavy', r: 8, d: 1 }, { w: 50, r: -3, d: true, t: 'zz', junk: { deep: 1 } }, ...Array(200).fill({ w: 10, r: 5, d: true })] } })
ok(s.notes.length === Z.LIMITS.str, 'long text is cut, not stored whole', s.notes.length)
ok(s.ex.A.length <= Z.LIMITS.setsPerEx && s.ex.A[0].w === 50 && s.ex.A[0].r == null && s.ex.A[0].t == null && s.ex.A[0].junk == null, 'sets: bad weight dropped, bad reps/type removed, nested junk removed, count capped', s.ex.A.slice(0, 2))
ok(Z.cleanSession('x3', { date: '2026-12-01', day: 0, ex: {}, future: 'kept', hr: 140 }).future === 'kept', 'unknown simple fields from a newer app version are kept')

const dels = Z.cleanDeleted(JSON.parse('{"__proto__": 5, "a-1": 123, "b": "x", "c": 1e20}'))
ok(JSON.stringify(dels) === '{"a-1":123}', 'deleted map: only ids with a time', dels)

const P = Z.cleanPrefs(JSON.parse('{"__proto__": {"x": 1}, "restSec": "abc", "stepKg": 2.5, "units": "lb", "nope": 1, "badges": {"workouts:10": "2026-01-01"}, "goalKg": 80}'), prefsM.DEFAULT_PREFS)
ok(P.restSec === undefined && P.stepKg === 2.5 && P.units === 'lb' && P.nope === undefined && P.badges['workouts:10'] && !Object.prototype.hasOwnProperty.call(P, '__proto__'), 'settings: only known keys of the right kind', P)

const pl = Z.cleanPlan({ t: 5, days: [{ name: 'x'.repeat(500), color: 'red; background:url(https://evil.example)', ex: [['Bench', '3 × 8']] }, ...Array(50).fill({ name: 'd' })] })
ok(pl.days.length === Z.LIMITS.days && pl.days[0].name.length === 60 && pl.days[0].color === undefined, 'plan: colour must be a colour, names and day count capped')
ok(Z.cleanPlan('nope') === null && Z.cleanPlan({ days: 'x' }) === null, 'plan: wrong shape refused')

ok(Z.cleanWeight('2026-12-01', { kg: 80.2, t: 1, x: '<script>' })?.x === undefined && Z.cleanWeight('2026-12-01', { kg: 9000 }) === null && Z.cleanWeight('../x', { kg: 80 }) === null, 'weights: real numbers on real days only')

// through the real door: mergeSessions keeps the app alive with a poisoned file
const before = plan.PLAN.length, keep = { ...state.sessions }
const added = store.mergeSessions({ ...evil, 'bad-day': { date: '2026-12-02', day: 999999999, started: 1764700000000, ex: {} } }, {})
ok(added === 1 && plan.PLAN.length <= 20 && !({}).hacked, 'merging a poisoned backup adds only the good workout, the plan list stays small', [added, plan.PLAN.length, before])
for (const k of Object.keys(state.sessions)) if (!(k in keep)) delete state.sessions[k]

// iPhone drops the storage connection now and then: a failed save is retried by itself, not only at the next change
{ const id = 'retry-1'
  state.sessions[id] = { id, date: '2026-12-03', day: 0, ex: { A: [{ w: 50, r: 8, d: true }] }, started: 1764800000000, finished: true, updated: 1764800000001 }
  const warn = console.warn; console.warn = () => {}
  idb.fail.next = 2
  await store.saveNow(true)
  ok(!idb.mem.has('s:' + id), 'retry: the first save failed (simulated)')
  await new Promise(r => setTimeout(r, 3300)) // retries after 1 s (fails again) and 2 s
  ok(idb.mem.has('s:' + id), 'retry: the workout is on disk after the automatic retries, with no further change')
  console.warn = warn
  delete state.sessions[id]; await store.saveNow(true) }

// the cloud gate: without consent health data never leaves the phone; photos never at all
{ const P = { goal: 'cut', goalKg: 75, pauses: [{ why: 'injury', area: ['shoulder'] }], kcalLog: [{ kcal: 2000 }], badges: { 'workouts:10': 'd', 'weight:1': 'd' }, units: 'kg' }
  const prof = { nick: 'D', info: { sex: 'm', height: 180, focus: 'fat', color: '#fff' }, prefs: P }
  const off = PV.forCloud('profile', prof, false)
  ok(off.prefs.goalKg === undefined && off.prefs.pauses === undefined && off.prefs.kcalLog === undefined && off.prefs.goal === undefined && off.prefs.units === 'kg', 'no consent: weight goal, breaks, calories stay on the phone, other settings go', off.prefs)
  ok(off.info.height === undefined && off.info.sex === undefined && off.info.color === '#fff' && off.nick === 'D', 'no consent: height / sex / goal out of the profile, the rest stays')
  ok(off.prefs.badges['weight:1'] === undefined && off.prefs.badges['workouts:10'], 'no consent: the weight-goal badge stays on the phone')
  ok(prof.prefs.goalKg === 75 && prof.info.height === 180, 'the phone\'s own data is not changed by the gate')
  ok(PV.forCloud('weights', { '2026-12-01': { kg: 80 } }, false) === null && PV.forCloud('measures', {}, false) === null, 'no consent: weight and measurements never leave')
  ok(PV.forCloud('photos', {}, true) === null && PV.forCloud('photos', {}, false) === null, 'photos never leave, even with consent')
  const w = PV.forCloud('sessions', { id: 'a', ex: {}, pain: { Bench: true } }, false)
  ok(w.pain === undefined && w.id === 'a', 'no consent: pain marks are cut from workouts, the workout goes')
  ok(PV.forCloud('weights', { x: 1 }, true)?.x === 1 && PV.forCloud('profile', prof, true).prefs.goalKg === 75, 'with consent: everything except photos')
  ok(!PV.healthConsent({}) && PV.healthConsent({ healthSync: { v: PV.CONSENT_V, at: 1 } }) && !PV.healthConsent({ healthSync: { v: PV.CONSENT_V, at: 1, off: true } }) && !PV.healthConsent({ healthSync: { v: 0, at: 1 } }), 'consent: only for the current list, withdrawn = none')
  ok(PV.HEALTH.prefs.every(k => k in prefsM.DEFAULT_PREFS), 'every health setting on the list really exists (the list is not stale)', PV.HEALTH.prefs.filter(k => !(k in prefsM.DEFAULT_PREFS)))
  ok(prefsM.DEFAULT_PREFS.healthSync === null, 'consent is off by default')
  ok(PV.HEALTH_LIST_PL.length === PV.HEALTH_LIST_EN.length && PV.CONSENT_TEXT.pl.body.includes('cofniesz') && PV.CONSENT_TEXT.en.body.includes('Withdraw'), 'consent screen: every item listed in both languages, says how to withdraw')
  const c = PV.giveConsent('pl'); ok(PV.healthConsent({ healthSync: c }) && !PV.healthConsent({ healthSync: PV.withdrawConsent(c) }) && PV.withdrawConsent(c).at === c.at, 'consent record: given → valid, withdrawn → not, the original time is kept as proof')
  ok(Z.cleanPrefs({ healthSync: c }, prefsM.DEFAULT_PREFS).healthSync?.v === PV.CONSENT_V, 'the consent record survives the sync filter (same answer on every phone)') }

globalThis.T10 = { n, fails }
