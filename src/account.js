// The person using the app – on this phone only: nickname, "O mnie" details and every setting (prefs).
// No accounts, no sign-in, no cloud (owner's decision, Dec 16 2026 – NOTES "Local only"): everything stays on the
// phone, and moving to a new phone = the backup file (Ustawienia → Kopia zapasowa, or the welcome screen).
//   IndexedDB `profile`: { v, nick, created, updated, info?: { sex, level, focus, gym, height, color }, prefs }
import { reactive } from 'vue'
import { get, set } from './db'
import { prefs, setPrefsLocal, prefsData, DEFAULT_PREFS } from './prefs'
import { cleanPrefs, safeKey } from './sanitize'

export const account = reactive({ nick: '', created: 0, updated: 0, info: {}, loaded: false })

// "O mnie" fields of the profile (all optional)
/** body for the figures (body map, report, animations) and the Polish word forms; '' = not set = male figure */
export const SEXES = [{ v: 'm', t: 'Mężczyzna' }, { v: 'f', t: 'Kobieta' }]
export const isFemale = () => account.info?.sex === 'f'
/** Polish word form by the user's sex: gw('zrobiłeś', 'zrobiłaś') */
export const gw = (m, f) => (isFemale() ? f : m)
export const LEVELS = [{ v: 'new', t: 'Początkujący', s: 'Do roku treningu' }, { v: 'mid', t: 'Średni', s: '1–3 lata' }, { v: 'pro', t: 'Zaawansowany', s: 'Ponad 3 lata' }]
export const FOCUS = [{ v: 'strength', t: 'Siła', s: 'Większe ciężary' }, { v: 'muscle', t: 'Masa', s: 'Więcej mięśni' }, { v: 'fat', t: 'Redukcja', s: 'Mniej tłuszczu' }, { v: 'recomp', t: 'Rekompozycja', s: 'Mniej tłuszczu, więcej mięśni' }, { v: 'fit', t: 'Forma', s: 'Zdrowie, kondycja' }]
// [0] = the theme's accent (the default, stored as ''), the rest are fixed colours
export const AVATAR_COLORS = ['var(--accent)', '#7346f5', '#0a84ff', '#30b0c7', '#34c759', '#ff9500', '#ff3b30', '#ff2d55', '#8e8e93']
const cleanInfo = i => (i && typeof i === 'object' && !Array.isArray(i) ? Object.fromEntries(Object.entries(i).filter(([k, v]) => safeKey(k, 20) && (v == null || typeof v !== 'object')).map(([k, v]) => [k, typeof v === 'string' ? v.slice(0, 60) : v])) : {})

// a profile that could not be read must not be replaced by a fresh empty one (like state.loadError for workouts)
let readFailed = false
const save = () => (readFailed ? Promise.resolve() : set('profile', accountData()).catch(() => {}))
/** wait for the profile to be on disk (before a reload) */
export const flushAccount = save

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
  /** @type {any} */
  let a = null
  try { a = await get('profile') } catch { readFailed = true }
  if ((!a || typeof a !== 'object') && !readFailed) { a = { v: 1, created: Date.now(), updated: Date.now() }; await set('profile', a).catch(() => {}) }
  a = a || {}
  setPrefsLocal(a.prefs)
  Object.assign(account, { nick: String(a.nick || '').slice(0, 40), created: a.created || Date.now(), updated: a.updated || 0, info: cleanInfo(a.info), loaded: true })
}
export const accountData = () => ({ v: 1, nick: account.nick, created: account.created, updated: account.updated, prefs: prefsData(), ...(Object.keys(account.info || {}).length ? { info: cleanInfo(account.info) } : {}) })

export function setNick(nick) {
  account.nick = String(nick || '').trim().replace(/\s+/g, ' ').slice(0, 24)
  account.updated = Date.now()
  save()
}
/** from a backup file. Badge steps, weight goals reached and challenges only ever grow (union of both). The rest –
 *  name, "O mnie", settings – comes from the file when it is newer than this phone's, and always on a phone with no
 *  workouts yet (`fresh`: the welcome answers of a new phone must not win over the person's real profile).
 *  → true when something changed */
export function importAccount(a, fresh = false) {
  if (!a || typeof a !== 'object') return false
  const theirs = cleanPrefs(a.prefs, DEFAULT_PREFS)
  const grown = mergeGrowing({ badges: prefs.badges, goalHits: prefs.goalHits, challenges: prefs.challenges }, theirs)
  const older = a.created > 0 && a.created < (account.created || Infinity) // started using the app earlier
  if (fresh || (a.updated || 0) > (account.updated || 0)) {
    account.nick = String(a.nick || '').slice(0, 40); account.info = cleanInfo(a.info)
    setPrefsLocal({ ...theirs, ...grown.out })
    account.updated = a.updated || Date.now()
  } else if (grown.remoteHadMore) Object.assign(prefs, grown.out)
  else if (!older) return false
  if (older) account.created = a.created
  save()
  return true
}
// save the whole profile form at once (Edytuj profil)
export function saveProfile({ nick, info }) {
  account.nick = String(nick || '').trim().replace(/\s+/g, ' ').slice(0, 24)
  const clean = {}
  for (const [k, v] of Object.entries(info || {})) if (v !== '' && v != null) clean[k] = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 40) : v
  account.info = clean; account.updated = Date.now(); save()
}
// one "O mnie" field; empty value removes it
export function setInfo(k, v) {
  const info = { ...account.info }
  if (v === '' || v == null) delete info[k]; else info[k] = typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 40) : v
  account.info = info; account.updated = Date.now(); save()
}
// training goal lives in the profile (info.focus); the weight goal (prefs.goal) follows it
export const GOAL_OF = { fat: 'cut', muscle: 'bulk', recomp: 'maintain', strength: 'maintain', fit: 'maintain' }
const FOCUS_OF = { cut: 'fat', bulk: 'muscle', maintain: 'fit' }
export function setFocus(v) { setInfo('focus', v); if (v && GOAL_OF[v]) setPref('goal', GOAL_OF[v]) }
// the profile goal, or one guessed from an older weight goal
export const focusNow = () => { const f = account.info?.focus; return f && GOAL_OF[f] === prefs.goal ? f : FOCUS_OF[prefs.goal] || f || '' }
// change one preference (saved with the profile; goes into the backup file)
export function setPref(k, v) { prefs[k] = v; account.updated = Date.now(); save() }
export const initials = n => (String(n || '').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || '?').toUpperCase()
