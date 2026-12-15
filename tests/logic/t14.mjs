// Local only (owner, Dec 16 2026): no accounts, no server, no cloud. Everything stays on the phone and the backup file
// is the only way to another phone – so the reminder, the restore onto a new phone and "nothing goes out" are checked.
const { store, dataToolsM: DT, backupAgeM: BA, accountM: AC, prefsM, weight, idb, legacyM, vaultM: VL } = await import('./b.mjs')
let n = 0, fails = 0
const ok = (c, m, extra) => { n++; if (!c) { fails++; console.log('FAIL', m, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : '') } else console.log('ok  ', m) }

// node has no localStorage: one for this file only
const ls = new Map()
globalThis.localStorage = { getItem: k => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => { ls.set(k, String(v)) }, removeItem: k => { ls.delete(k) }, clear: () => ls.clear() }

// --- the backup reminder: one rule for Start, Profil and Ustawienia → Kopia
{ const now = Date.parse('2026-12-16T12:00'), w = d => ({ date: d })
  const three = [w('2026-12-14'), w('2026-12-10'), w('2026-12-01')]
  ok(!BA.backupDue(three.slice(0, 2), now), 'reminder: not before there are 3 workouts')
  ok(BA.backupDue(three, now) && BA.backupAge(now) === null, 'reminder: 3 workouts and never a copy → time to save one')
  ls.set('lastBackup', '2026-12-05')
  ok(BA.backupAge(now) === 11 && !BA.backupDue(three, now), 'reminder: a copy 11 days old is fine')
  ls.set('lastBackup', '2026-12-02')
  ok(BA.BACKUP_DAYS === 14 && BA.backupAge(now) === 14 && BA.backupDue(three, now), 'reminder: 14 days old and trained since → time again')
  ok(!BA.backupDue([w('2026-11-30'), w('2026-11-28'), w('2026-11-20')], now), 'reminder: nothing trained since the last copy → nothing new to save, no reminder')
  BA.markBackup()
  ok(BA.lastBackup() === store.iso(new Date()) && BA.backupAge() === 0, 'saving a file marks today') }

// --- moving to a new phone with the backup file
const S = store.state.sessions, keepS = { ...S }, keepDel = { ...store.state.deleted }
const keepAcc = { nick: AC.account.nick, created: AC.account.created, updated: AC.account.updated, info: { ...AC.account.info } }
const keepPrefs = prefsM.prefsData(), keepW = { ...weight.wstate.entries }
const keepMem = new Map([...idb.mem].filter(([k]) => ['plan', 'profile', 'weights', 'measures', 'maxtests'].includes(k)))
const clearPhone = () => { for (const k of Object.keys(S)) delete S[k]; for (const k of Object.keys(weight.wstate.entries)) delete weight.wstate.entries[k] }
const sess = { id: 'a1', date: '2026-11-02', day: 0, ex: { Wyciskanie: [{ w: 80, r: 6, d: true }] }, started: Date.parse('2026-11-02T18:00'), finished: true, updated: Date.parse('2026-11-02T19:10') }
const file = { app: 'silownia', v: 2, exported: '2026-11-03T08:00:00.000Z', sessions: { a1: sess }, deleted: {},
  weights: { '2026-11-01': { kg: 82.5, t: 1 } }, measures: {}, maxtests: {}, plan: { v: 2, t: Date.parse('2026-06-01'), days: [{ name: 'Mój Push', ex: [] }] },
  profile: { v: 1, nick: 'Dawid', created: Date.parse('2025-01-10'), updated: Date.parse('2026-11-02'), info: { sex: 'm', height: 182 },
    prefs: { units: 'kg', restSec: 150, badges: { 'workouts:10': '2025-03-01' } } } }
// the new phone: the welcome screen made a fresh profile (lb, a badge step) and a ready program as the plan
clearPhone()
Object.assign(AC.account, { nick: 'Nowy', created: Date.now(), updated: Date.now(), info: {} })
prefsM.prefs.units = 'lb'; prefsM.prefs.badges = { 'streak:2': '2026-12-15' }
idb.mem.set('plan', { v: 2, t: Date.now(), days: [{ name: 'FBW A', ex: [] }], perWeek: 3 })
ls.delete('lastBackup')
{ const r = await DT.importBackup(JSON.stringify(file), () => null)
  ok(BA.lastBackup() === '2026-11-03', 'new phone: the loaded file counts as its last copy (no "no backup yet" right after restoring)', BA.lastBackup())
  ok(r.n === 1 && r.w === 1 && r.reload === true && DT.importedText(r).startsWith('Wczytano 1 trening i 1 pomiar wagi'), 'new phone: the workout and the weigh-in come in, the plan needs a reload', r)
  ok(AC.account.nick === 'Dawid' && AC.account.info.height === 182 && prefsM.prefs.units === 'kg' && prefsM.prefs.restSec === 150, 'new phone: the file\'s name, "O mnie" and settings win over the welcome answers', [AC.account.nick, prefsM.prefs.units, prefsM.prefs.restSec])
  ok(prefsM.prefs.badges['workouts:10'] === '2025-03-01' && !!prefsM.prefs.badges['streak:2'], 'new phone: badge steps from both phones are kept')
  ok(AC.account.created === Date.parse('2025-01-10'), 'new phone: "using the app since" = when the old phone started')
  ok(idb.mem.get('plan')?.days?.[0]?.name === 'Mój Push', 'new phone: the file\'s own plan replaces the welcome program (even though it is older)', idb.mem.get('plan')) }
// the same file once more: this phone has workouts now and newer settings – nothing of them is overwritten
{ AC.account.updated = Date.now(); prefsM.prefs.restSec = 90
  const r = await DT.importBackup(JSON.stringify(file), () => null)
  ok(r.n === 0 && !r.reload && prefsM.prefs.restSec === 90 && AC.account.nick === 'Dawid', 'the same file again: nothing changes, settings edited on this phone stay', r) }
// a workouts-only file (like the old GitHub copy gym-backup.json) onto a new phone: workouts yes, the plan stays
{ clearPhone(); idb.mem.set('plan', { v: 2, t: Date.now(), days: [{ name: 'FBW A', ex: [] }] })
  const r = await DT.importBackup(JSON.stringify({ app: 'silownia', v: 2, sessions: file.sessions, deleted: {} }), () => null)
  ok(r.n === 1 && !r.reload && idb.mem.get('plan').days[0].name === 'FBW A', 'a workouts-only file brings the workouts and keeps this phone\'s plan', r) }
// a full backup from a phone on the basic plan (plan: null) onto a new phone with a ready program → the basic plan too
{ clearPhone()
  const r = await DT.importBackup(JSON.stringify({ ...file, plan: null }), () => null)
  ok(r.reload === true && idb.mem.get('plan').days === null, 'a full backup made on the basic plan: the new phone goes back to the basic plan', idb.mem.get('plan')) }
// files that are not a backup, and the password copy
{ const err = async (text, pass) => { try { await DT.importBackup(text, () => pass); return '' } catch (e) { return e.message } }
  ok(await err('not json') === 'format' && await err(JSON.stringify({ hello: 1 })) === 'format' && /nie jest plik/.test(DT.importError(new Error('format'))), 'not a backup file: refused with a clear message')
  const locked = await VL.lock({ app: 'silownia', v: 2, sessions: { a1: sess } }, 'haslo-1234', 100000)
  ok(await err(locked, null) === 'cancel', 'a locked file without the password: nothing is loaded')
  ok(await err(locked, 'zle-haslo-1') === 'password' && /Złe hasło/.test(DT.importError(new Error('password'))), 'a locked file with a wrong password: refused')
  clearPhone()
  ok((await DT.importBackup(locked, () => 'haslo-1234')).n === 1, 'the right password: the workouts come in') }

// --- nothing about accounts is left in the profile, the old GitHub link is wiped from the phone
{ const pd = AC.accountData()
  ok(!['uid', 'username', 'provider', 'email'].some(k => k in pd) && pd.nick === 'Dawid', 'the profile has no account fields any more (id, @username, sign-in)', Object.keys(pd))
  idb.mem.set('cloud', { token: 'ghp_x', gistId: 'G1' }); idb.mem.set('strava', { a: 1 })
  legacyM.dropLegacy(); await new Promise(r => setTimeout(r, 0))
  ok(!idb.mem.has('cloud') && !idb.mem.has('strava'), 'the old GitHub backup link (its token) and the Strava cache are deleted from the phone') }

// --- nothing leaves the phone: no network calls in the code, the built app may only reach its own site
{ const { readFileSync, readdirSync, statSync } = await import('node:fs')
  const walk = d => readdirSync(d).flatMap(f => { const p = new URL(f, d); return statSync(p).isDirectory() ? walk(new URL(f + '/', d)) : /\.(js|vue)$/.test(f) ? [p] : [] })
  const net = walk(new URL('../../src/', import.meta.url)).filter(p => /\bfetch\(|XMLHttpRequest|new WebSocket|sendBeacon|new EventSource/.test(readFileSync(p, 'utf8')))
  ok(!net.length, 'no module or screen sends anything over the network', net.map(String))
  const vc = readFileSync(new URL('../../vite.config.js', import.meta.url), 'utf8')
  ok(vc.includes('"connect-src \'self\'",') && !/github\.com|googleapis|firebase/i.test(vc.slice(vc.indexOf('const CSP'), vc.indexOf('].join'))), 'CSP: the built app can only talk to its own site (the update check)')
  const L = await import('../../src/legal.js'), txt = JSON.stringify(L.LEGAL)
  ok(!/konto w chmurze|cloud account|Firebase|token GitHub|GitHub token|Google\/Apple/i.test(txt), 'legal texts: no cloud accounts and no GitHub backup promised')
  ok(L.TERMS_DATE === '2026-12-10' && L.LEGAL_DATE > L.TERMS_DATE, 'the privacy text changed without asking everyone to accept the terms again') }

// restore what the other tests left
clearPhone(); Object.assign(S, keepS)
for (const k of Object.keys(store.state.deleted)) delete store.state.deleted[k]
Object.assign(store.state.deleted, keepDel)
Object.assign(weight.wstate.entries, keepW)
Object.assign(AC.account, keepAcc); prefsM.setPrefsLocal(keepPrefs)
for (const k of ['plan', 'profile', 'weights', 'measures', 'maxtests']) { if (keepMem.has(k)) idb.mem.set(k, keepMem.get(k)); else idb.mem.delete(k) }
delete globalThis.localStorage
globalThis.T14 = { n, fails }
