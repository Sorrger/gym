// When this phone's data was last saved to a backup file. Everything lives only on the phone (no accounts, no cloud),
// so this file is the only copy there is. ONE rule for Start's reminder, Profil and Ustawienia → Kopia zapasowa.
import { ref } from 'vue'
import { iso } from './dates'

/** a copy older than this many days is "old" */
export const BACKUP_DAYS = 14
const KEY = 'lastBackup' // device-only (localStorage): the day of the last saved file
// localStorage is not reactive: every screen that reads lastBackup() follows this, so a saved file shows everywhere at once
const tick = ref(0)

/** 'YYYY-MM-DD' of the last backup file, or null */
export const lastBackup = () => { void tick.value; try { return localStorage.getItem(KEY) } catch { return null } }
/** a file was saved today (or, after loading one onto a new phone, the day that file was made) */
export function markBackup(day = iso(new Date())) { try { localStorage.setItem(KEY, day) } catch { /* private mode */ } tick.value++ }
/** whole days since the last backup file, null = never */
export function backupAge(now = Date.now()) {
  const l = lastBackup()
  return l ? Math.max(0, Math.floor((now - Date.parse(l + 'T12:00')) / 864e5)) : null
}
/** time to save a copy: a few workouts, the last copy is old (or none) and something new was trained since.
 *  `done` = workouts with sets (any order – only dates are read) */
export function backupDue(done, now = Date.now()) {
  if (done.length < 3) return false
  const days = backupAge(now), last = lastBackup()
  if (days != null && days < BACKUP_DAYS) return false
  return !last || done.some(s => s.date >= last)
}
