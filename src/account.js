// Account on this phone. Today: local only – a random id + nickname, no sign-in.
// Later (planned): sign-in (Google) and an own database instead of the GitHub gist. The shape is plain JSON so it can
// become a row in a "profiles" table 1:1, and `uid` is what the phone's data gets attached to on the first sign-in.
//   { uid, nick, created, updated, provider: 'local' | 'google' | 'apple', email?, info?: { name, level, focus, gym, height, color } }
import { reactive } from 'vue'
import { get, set } from './db'
import { canSync, readFile, writeFile, onConnected } from './sync'
import { prefs, setPrefsLocal, prefsData } from './prefs'

export const account = reactive({ uid: '', nick: '', created: 0, updated: 0, provider: 'local', email: '', info: {}, loaded: false })

// "O mnie" fields of the profile (all optional); a database row later
export const LEVELS = [{ v: 'new', t: 'Początkujący', s: 'Do roku treningu' }, { v: 'mid', t: 'Średni', s: '1–3 lata' }, { v: 'pro', t: 'Zaawansowany', s: 'Ponad 3 lata' }]
export const FOCUS = [{ v: 'strength', t: 'Siła', s: 'Większe ciężary' }, { v: 'muscle', t: 'Masa', s: 'Więcej mięśni' }, { v: 'fat', t: 'Redukcja', s: 'Mniej tłuszczu' }, { v: 'fit', t: 'Forma', s: 'Zdrowie, kondycja' }]
export const AVATAR_COLORS = ['#7346f5', '#0a84ff', '#30b0c7', '#34c759', '#ff9500', '#ff3b30', '#ff2d55', '#8e8e93']
const cleanInfo = i => (i && typeof i === 'object' && !Array.isArray(i) ? JSON.parse(JSON.stringify(i)) : {})

// sign-in options shown in Profil; `ready: false` = shown as "wkrótce"
export const PROVIDERS = [
  { id: 'google', name: 'Google', ready: false },
  { id: 'apple', name: 'Apple', ready: false }
]

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12))
const save = () => set('profile', accountData()).catch(() => {})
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
      if ((r.updated || 0) > (account.updated || 0)) { account.nick = r.nick || ''; account.info = cleanInfo(r.info); setPrefsLocal(r.prefs); account.updated = r.updated } else if ((account.updated || 0) > (r.updated || 0)) up = true
      save()
    }
    if (up) await writeFile(FILE, accountData())
  } catch {}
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
export const accountData = () => ({ v: 1, uid: account.uid, nick: account.nick, created: account.created, updated: account.updated, provider: account.provider, prefs: prefsData(), ...(Object.keys(account.info || {}).length ? { info: cleanInfo(account.info) } : {}), ...(account.email ? { email: account.email } : {}) })

export function setNick(nick) {
  account.nick = String(nick || '').trim().replace(/\s+/g, ' ').slice(0, 24)
  account.updated = Date.now()
  save(); syncAccount()
}
// from the Kopia file (or later the server): keep this phone's id, take the newer nickname
export function importAccount(a) {
  if (!a || typeof a !== 'object') return false
  if ((a.updated || 0) <= (account.updated || 0)) return false
  account.nick = a.nick; account.info = cleanInfo(a.info); setPrefsLocal(a.prefs); account.updated = a.updated; save(); return true
}
// one "O mnie" field; empty value removes it
export function setInfo(k, v) {
  const info = { ...account.info }
  if (v === '' || v == null) delete info[k]; else info[k] = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 40) : v
  account.info = info; account.updated = Date.now(); save(); syncAccount()
}
// change one preference (per account; goes to the backup like the nickname)
export function setPref(k, v) { prefs[k] = v; account.updated = Date.now(); save(); syncAccount() }
export const initials = n => (String(n || '').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase()

// placeholder for the future: returns a message for the UI until a backend exists
export async function signIn(provider) {
  return { ok: false, message: `Logowanie przez ${PROVIDERS.find(p => p.id === provider)?.name || provider} będzie wkrótce. Na razie wszystko zostaje na tym telefonie (i w Twojej kopii).` }
}
