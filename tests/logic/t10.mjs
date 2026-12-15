// Data from outside (backup file, CSV, cloud, later the database) can't break or take over the app (sanitize.js):
// special keys, absurd numbers, wrong types, huge sizes, colours that are really CSS.
const { sanitizeM: Z, store, prefsM, plan, idb, privacyM: PV, errorsM: ER, vaultM: VL, photosM: PH, accountM: AC, schedM: SC, badgesM: BG, reportM: RP, a11yM: AY } = await import('./b.mjs')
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

// the cloud gate: health data never leaves the phone for our cloud (owner's decision), photos never
{ const P = { goal: 'cut', goalKg: 75, pauses: [{ why: 'injury', area: ['shoulder'] }], kcalLog: [{ kcal: 2000 }], badges: { 'workouts:10': 'd', 'weight:1': 'd' }, units: 'kg' }
  const prof = { nick: 'D', info: { sex: 'm', height: 180, focus: 'fat', color: '#fff' }, prefs: P }
  const up = PV.forCloud('profile', prof)
  ok(up.prefs.goalKg === undefined && up.prefs.pauses === undefined && up.prefs.kcalLog === undefined && up.prefs.goal === undefined && up.prefs.units === 'kg', 'weight goal, breaks, calories stay on the phone, other settings go', up.prefs)
  ok(up.info.height === undefined && up.info.sex === undefined && up.info.color === '#fff' && up.nick === 'D', 'height / sex / goal out of the profile, the rest goes')
  ok(up.prefs.badges['weight:1'] === undefined && up.prefs.badges['workouts:10'], 'the weight-goal badge stays on the phone')
  ok(prof.prefs.goalKg === 75 && prof.info.height === 180, 'the phone\'s own data is not changed by the gate')
  ok(PV.forCloud('weights', { '2026-12-01': { kg: 80 } }) === null && PV.forCloud('measures', {}) === null && PV.forCloud('photos', {}) === null, 'weight, measurements and photos never leave')
  const w = PV.forCloud('sessions', { id: 'a', ex: { B: [{ w: 50, r: 8 }] }, pain: { B: true } })
  ok(w.pain === undefined && w.id === 'a' && w.ex.B.length === 1, 'workouts go without the pain marks')
  ok(PV.fromCloud('profile', { prefs: { goalKg: 70, units: 'lb' } }).prefs.goalKg === undefined, 'health fields arriving from the cloud are ignored')
  ok(PV.HEALTH.prefs.every(k => k in prefsM.DEFAULT_PREFS), 'every health setting on the list really exists (the list is not stale)', PV.HEALTH.prefs.filter(k => !(k in prefsM.DEFAULT_PREFS)))
  const { readFileSync } = await import('node:fs'); const rules = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
  const miss = [...PV.HEALTH.prefs, ...PV.HEALTH.info, ...PV.HEALTH.session].filter(k => !rules.includes("'" + k + "'"))
  ok(!miss.length && !/match \/(weights|measures|photos)\//.test(rules), 'database rules refuse every health field too (second lock)', miss) }

// the password-locked backup (Signal-style): everything incl. health data and photos, unreadable without the password
{ const data = { app: 'silownia', sessions: { a: { date: '2026-12-01' } }, weights: { '2026-12-01': { kg: 81.3, t: 1 } }, photos: { days: { '2026-12-01': { front: 'p-1', t: 1 } }, blobs: { 'p-1': btoa('JPEGDATA') } } }
  const text = await VL.lock(data, 'tajne-haslo-1', 100000)
  ok(!text.includes('81.3') && !text.includes('2026-12-01') && !text.includes('silownia'), 'locked file: nothing readable inside (weights, dates, app data)')
  const back = await VL.unlock(JSON.parse(text), 'tajne-haslo-1')
  ok(back.weights['2026-12-01'].kg === 81.3 && back.photos.blobs['p-1'], 'right password: everything comes back, photos too')
  let err = ''; try { await VL.unlock(JSON.parse(text), 'zle-haslo-12') } catch (e) { err = e.message }
  ok(err === 'password', 'wrong password: refused, nothing loaded', err)
  const t2 = JSON.parse(text); t2.data = t2.data.slice(0, -8) + 'AAAAAAAA'
  err = ''; try { await VL.unlock(t2, 'tajne-haslo-1') } catch (e) { err = e.message }
  ok(err === 'password', 'a changed file is detected (not loaded half-broken)', err)
  err = ''; try { await VL.lock(data, 'krotkie') } catch (e) { err = e.message }
  ok(err === 'short', 'a password under 8 characters is refused')
  ok(JSON.parse(text).salt !== JSON.parse(await VL.lock(data, 'tajne-haslo-1', 100000)).salt, 'every file gets its own salt (same password ≠ same file)')
  // photos into the phone: only missing ones, odd ids / poses / dates skipped
  PH.pstate.days = { '2026-12-01': { side: 'old-1', t: 1 } }; PH.pstate.loaded = true
  const added = await PH.importPhotos({ days: { '2026-12-01': { front: 'p-1', side: 'p-2', t: 1 }, 'bad': { front: 'p-3' }, '2026-12-02': { weird: 'p-4', back: '../x' } }, blobs: { 'p-1': btoa('A'), 'p-2': btoa('B'), 'p-3': btoa('C'), 'p-4': btoa('D') } }, VL.blobFrom)
  ok(added === 1 && PH.pstate.days['2026-12-01'].front === 'p-1' && PH.pstate.days['2026-12-01'].side === 'old-1' && idb.mem.has('ph:p-1') && !PH.pstate.days.bad, 'photos: adds the missing one, never replaces, skips odd entries', [added, PH.pstate.days])
  PH.pstate.days = {}; idb.mem.delete('ph:p-1') }

// Start for a brand-new user: nothing is "missed" from before they started; the month challenge fits the days left
{ const keepS = { ...state.sessions }; for (const k of Object.keys(state.sessions)) delete state.sessions[k]
  const keepC = AC.account.created
  const wed = new Date(); wed.setHours(10, 0, 0, 0); while (wed.getDay() !== 3) wed.setDate(wed.getDate() - 1) // a Wednesday
  AC.account.created = wed.getTime() - 3600e3 // account made that morning
  const s1 = SC.suggestion(wed)
  ok(s1.kind !== 'missed', 'new user on day one: Monday\'s training is not shown as missed', s1)
  AC.account.created = wed.getTime() - 30 * 864e5 // using the app for a month
  const s2 = SC.suggestion(wed)
  ok(s2.kind === 'missed', 'someone using the app for a month: Monday\'s training is missed', s2)
  AC.account.created = keepC
  const m = BG.monthKey(), t = BG.challengeTargets(m, []), now = new Date(), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1
  const per = plan.visiblePlans().length || 3
  ok(t.fresh && Math.abs(t.base - per * left / 7) < 0.11 && t.easy < t.normal && t.normal < t.hard, 'no history: the challenge is the plan for the days left in the month, and says so', { t, left, per })
  Object.assign(state.sessions, keepS) }

// bug report by e-mail: the user's words + version + device + errors, nothing else, and short enough for mailto
{ const errs = Array.from({ length: 30 }, (_, i) => ({ t: 1765400000000 + i, at: '#/workout', msg: 'TypeError: x is undefined ' + 'z'.repeat(200) }))
  const r = ER.bugReport('Minutnik zniknął', { errors: errs, version: '2026-12-10', ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1', lang: 'pl', standalone: true, screen: '393×852' })
  ok(r.subject.includes('2026-12-10') && r.body.startsWith('Minutnik zniknął') && r.body.includes('iPhone OS 18_2') && r.body.includes('z ekranu początkowego'), 'bug report: the words, the version, the phone')
  ok(r.body.length <= 1802 && (r.body.match(/TypeError/g) || []).length <= 8, 'bug report: short enough for a mail link, at most 8 errors', r.body.length)
  ok(!/kg|waga|sessions|weights/i.test(r.body.replace('Minutnik zniknął', '')), 'bug report: no workouts or body data inside')
  ok(ER.bugReport('', { errors: [] }).body.startsWith('(bez opisu)'), 'bug report: works without a description') }

// Start's weekly summary: Monday/Tuesday only, last week's workouts / sets / records / biggest gain
{ const keepS = { ...state.sessions }; for (const k of Object.keys(state.sessions)) delete state.sessions[k]
  const mon = new Date(2026, 11, 7, 10) // Monday Dec 7 2026 → last week = Nov 30 – Dec 6
  const key = plan.entriesOf(0, { ex: {} }).find(g => g.unit === 'kg' && !plan.isAssisted(g)).key
  const add = (id, date, w) => { state.sessions[id] = { id, date, day: 0, started: new Date(date + 'T10:00').getTime(), updated: new Date(date + 'T11:00').getTime(), finished: true, ex: { [key]: [{ w, r: 8, d: true }, { w, r: 8, d: true }] } } }
  // its first 4 weeks are the start (stats.SETTLE), then last week's workouts vs the one before it
  add('w-0', '2026-10-26', 55); add('w-1', '2026-11-02', 57.5); add('w-2', '2026-11-09', 57.5)
  add('w-a', '2026-11-25', 60); add('w-b', '2026-12-01', 62.5); add('w-c', '2026-12-04', 65)
  const W = RP.weekSummary(mon)
  ok(W && W.key === '2026-11-30' && W.workouts === 2 && W.sets === 4 && W.diff === 1, 'week summary: last Mon–Sun, its workouts and sets, +1 vs the week before', W)
  ok(W && W.top && W.top.pct > 0, 'week summary: the biggest strength gain of the week', W?.top)
  ok(RP.weekSummary(new Date(2026, 11, 9, 10)) === null, 'week summary: not shown from Wednesday on')
  for (const k of ['w-b', 'w-c']) delete state.sessions[k]
  ok(RP.weekSummary(mon) === null, 'week summary: nothing when last week had no workouts')
  for (const k of Object.keys(state.sessions)) delete state.sessions[k]; Object.assign(state.sessions, keepS) }

// text size: follows the phone (capped), or the user's choice; never smaller than normal
ok(AY.textScale('auto', 1.4) === 1.3 && AY.textScale('auto', 0.8) === 1 && AY.textScale('auto', 1.18) === 1.18, 'text size "like the phone": 1–1.3 × the phone setting')
ok(AY.textScale('normal', 1.3) === 1 && AY.textScale('large') === 1.12 && AY.textScale('xl') === 1.24, 'text size choices: normal / larger / largest')

globalThis.T10 = { n, fails }
