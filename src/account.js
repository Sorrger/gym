// Account on this phone. Today: local only – a random id + nickname, no sign-in.
// Later (planned): sign-in (Google) and an own database instead of the GitHub gist. The shape is plain JSON so it can
// become a row in a "profiles" table 1:1, and `uid` is what the phone's data gets attached to on the first sign-in.
//   { uid, nick (display name), username? (@handle, unique once accounts exist), created, updated, provider: 'local' | 'google' | 'apple', email?, info?: { sex, level, focus, gym, height, color } }
import { reactive } from 'vue'
import { get, set } from './db'
import { canSync, readFile, writeFile, onConnected } from './sync'
import { prefs, setPrefsLocal, prefsData, DEFAULT_PREFS } from './prefs'
import { cleanPrefs, safeKey } from './sanitize'

export const account = reactive({ uid: '', nick: '', username: '', created: 0, updated: 0, provider: 'local', email: '', info: {}, loaded: false })

// "O mnie" fields of the profile (all optional); a database row later
/** body for the figures (body map, report, animations) and the Polish word forms; '' = not set = male figure */
export const SEXES = [{ v: 'm', t: 'Mężczyzna' }, { v: 'f', t: 'Kobieta' }]
export const isFemale = () => account.info?.sex === 'f'
/** Polish word form by the user's sex: gw('zrobiłeś', 'zrobiłaś') */
export const gw = (m, f) => (isFemale() ? f : m)
export const LEVELS = [{ v: 'new', t: 'Początkujący', s: 'Do roku treningu' }, { v: 'mid', t: 'Średni', s: '1–3 lata' }, { v: 'pro', t: 'Zaawansowany', s: 'Ponad 3 lata' }]
export const FOCUS = [{ v: 'strength', t: 'Siła', s: 'Większe ciężary' }, { v: 'muscle', t: 'Masa', s: 'Więcej mięśni' }, { v: 'fat', t: 'Redukcja', s: 'Mniej tłuszczu' }, { v: 'recomp', t: 'Rekompozycja', s: 'Mniej tłuszczu, więcej mięśni' }, { v: 'fit', t: 'Forma', s: 'Zdrowie, kondycja' }]
export const AVATAR_COLORS = ['#7346f5', '#0a84ff', '#30b0c7', '#34c759', '#ff9500', '#ff3b30', '#ff2d55', '#8e8e93']
const cleanInfo = i => (i && typeof i === 'object' && !Array.isArray(i) ? Object.fromEntries(Object.entries(i).filter(([k, v]) => safeKey(k, 20) && (v == null || typeof v !== 'object')).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 60) : v])) : {})

// sign-in options shown in Profil; `ready: false` = shown as "wkrótce"
export const PROVIDERS = [
  { id: 'google', name: 'Google', ready: false },
  { id: 'apple', name: 'Apple', ready: false }
]

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12))
const save = () => set('profile', accountData()).catch(() => {})
/** wait for the profile to be on disk (before a reload) */
export const flushAccount = save
const FILE = 'gym-profile.json'
// Today the GitHub gist plays the role of the account: one gist = one person. A phone restored from the same gist
// takes over its uid, so every phone of that person has the same id (ready to become the database user id).
export async function syncAccount() {
  if (!canSync() || !account.uid) return
  try {
    const r = await readFile(FILE)
    let up = !r?.uid
    if (r?.uid) {
      if (r.uid !== account.uid) { account.uid = r.uid; account.created = Math.min(r.created || Infinity, account.created || Infinity) }
      // badges, weight goals reached and challenges only ever grow: union of both copies, whichever profile is newer
      const mine = { badges: prefs.badges, goalHits: prefs.goalHits, challenges: prefs.challenges }
      const grown = mergeGrowing(mine, cleanPrefs(r.prefs, DEFAULT_PREFS))
      if ((r.updated || 0) > (account.updated || 0)) { account.nick = String(r.nick || '').slice(0, 40); account.username = cleanUsername(r.username).slice(0, 24); account.info = cleanInfo(r.info); setPrefsLocal({ ...cleanPrefs(r.prefs, DEFAULT_PREFS), ...grown.out }); account.updated = r.updated; if (grown.localHadMore) { account.updated = Date.now(); up = true } } else {
        Object.assign(prefs, grown.out)
        if ((account.updated || 0) > (r.updated || 0) || grown.remoteHadMore) { if (grown.remoteHadMore) account.updated = Date.now(); up = true }
      }
      save()
    }
    if (up) await writeFile(FILE, accountData())
  } catch {}
}

/** union of the parts of prefs that only grow (badge steps, weight goals reached, monthly challenges) */
export function mergeGrowing(a = {}, b = {}) {
  const badges = { ...(b.badges || {}) }
  for (const [k, d] of Object.entries(a.badges || {})) if (!badges[k] || d < badges[k]) badges[k] = d
  const hits = [...(b.goalHits || [])]
  for (const h of a.goalHits || []) if (!hits.some(x => Math.abs(x.kg - h.kg) < 0.05)) hits.push(h)
  hits.sort((x, y) => x.date.localeCompare(y.date))
  const challenges = { ...(a.challenges || {}), ...(b.challenges || {}) }
  const n = o => Object.keys(o.badges || {}).length + (o.goalHits || []).length + Object.keys(o.challenges || {}).length
  const total = Object.keys(badges).length + hits.length + Object.keys(challenges).length
  return { out: { badges, goalHits: hits, challenges }, localHadMore: total > n(b), remoteHadMore: total > n(a) }
}

export async function initAccount() {
  let a = null
  try { a = await get('profile') } catch {}
  if (!a?.uid) { a = { uid: newId(), nick: '', created: Date.now(), updated: Date.now(), provider: 'local' }; await set('profile', a).catch(() => {}) }
  setPrefsLocal(a.prefs)
  const { prefs: _p, ...rest } = a
  Object.assign(account, rest, { info: cleanInfo(rest.info), loaded: true })
  onConnected(syncAccount)
  setTimeout(syncAccount, 3500)
}
export const accountData = () => ({ v: 1, uid: account.uid, nick: account.nick, ...(account.username ? { username: account.username } : {}), created: account.created, updated: account.updated, provider: account.provider, prefs: prefsData(), ...(Object.keys(account.info || {}).length ? { info: cleanInfo(account.info) } : {}), ...(account.email ? { email: account.email } : {}) })

export function setNick(nick) {
  account.nick = String(nick || '').trim().replace(/\s+/g, ' ').slice(0, 24)
  account.updated = Date.now()
  save(); syncAccount()
}
// from the Kopia file (or later the server): keep this phone's id, take the newer nickname
export function importAccount(a) {
  if (!a || typeof a !== 'object') return false
  if ((a.updated || 0) <= (account.updated || 0)) return false
  account.nick = String(a.nick || '').slice(0, 40); account.username = cleanUsername(a.username).slice(0, 24); account.info = cleanInfo(a.info); setPrefsLocal(cleanPrefs(a.prefs, DEFAULT_PREFS)); account.updated = a.updated; save(); return true
}
// @handle: 3-24 of a-z 0-9 . _ (lowercase); '' = ok. Whether it is free gets checked by the server once accounts exist.
export const cleanUsername = u => String(u || '').trim().replace(/^@/, '').toLowerCase()
export function usernameError(u) {
  const v = cleanUsername(u)
  if (!v) return ''
  if (v.length < 3) return 'Za krótka – min. 3 znaki'
  if (v.length > 24) return 'Za długa – max. 24 znaki'
  if (!/^[a-z0-9._]+$/.test(v)) return 'Tylko małe litery, cyfry, kropka i podkreślnik'
  if (/^[._]|[._]$|\.\./.test(v)) return 'Nie może zaczynać ani kończyć się kropką lub podkreślnikiem'
  return ''
}
// save the whole profile form at once (Edytuj profil)
export function saveProfile({ nick, username, info }) {
  account.nick = String(nick || '').trim().replace(/\s+/g, ' ').slice(0, 24)
  account.username = cleanUsername(username)
  const clean = {}
  for (const [k, v] of Object.entries(info || {})) if (v !== '' && v != null) clean[k] = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 40) : v
  account.info = clean; account.updated = Date.now(); save(); syncAccount()
}
// one "O mnie" field; empty value removes it
export function setInfo(k, v) {
  const info = { ...account.info }
  if (v === '' || v == null) delete info[k]; else info[k] = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 40) : v
  account.info = info; account.updated = Date.now(); save(); syncSoon()
}
// training goal lives in the profile (info.focus); the weight goal (prefs.goal) follows it
export const GOAL_OF = { fat: 'cut', muscle: 'bulk', recomp: 'maintain', strength: 'maintain', fit: 'maintain' }
const FOCUS_OF = { cut: 'fat', bulk: 'muscle', maintain: 'fit' }
export function setFocus(v) { setInfo('focus', v); if (v && GOAL_OF[v]) setPref('goal', GOAL_OF[v]) }
// the profile goal, or one guessed from an older weight goal
export const focusNow = () => { const f = account.info?.focus; return f && GOAL_OF[f] === prefs.goal ? f : FOCUS_OF[prefs.goal] || f || '' }
// change one preference (per account; goes to the backup like the nickname)
// a slider or several switches in a row = one upload a few seconds later, not one per change (the phone saves at once)
let syncT = 0
const syncSoon = () => { clearTimeout(syncT); syncT = setTimeout(syncAccount, 3000) }
export function setPref(k, v) { prefs[k] = v; account.updated = Date.now(); save(); syncSoon() }
export const initials = n => (String(n || '').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase()

// placeholder for the future: returns a message for the UI until a backend exists
export async function signIn(provider) {
  return { ok: false, message: `Logowanie przez ${PROVIDERS.find(p => p.id === provider)?.name || provider} będzie wkrótce. Na razie wszystko zostaje na tym telefonie (i w Twojej kopii).` }
}
