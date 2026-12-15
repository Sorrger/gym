// The app's storage on the phone (IndexedDB key → value). Every module reads and writes through here,
// so moving to a separate store per account (or a real database cache) changes only this file.
import { get as idbGet, set as idbSet, del as idbDel, keys as idbKeys, getMany as idbGetMany, setMany as idbSetMany, delMany as idbDelMany, clear as idbClear } from 'idb-keyval'

// Two tabs or windows of the app at once (computer, iPad split view): each keeps its own copy in memory, so a save in
// one overwrote what the other had changed (found Dec 15 2026: units set in one tab came back after a save in the
// other). Every write now tells the other tabs; a tab that was told reloads itself from storage – nothing is lost –
// the moment it is shown or focused again, before anything can be changed in it.
const bc = typeof location !== 'undefined' && typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('inchup-db') : null
let stale = false
if (bc) {
  bc.onmessage = () => { stale = true }
  const check = () => { if (stale && !document.hidden) location.reload() }
  document.addEventListener('visibilitychange', check)
  window.addEventListener('focus', check)
}
const told = r => { try { bc?.postMessage(1) } catch {} return r }

export const get = key => idbGet(key)
export const set = (key, value) => idbSet(key, value).then(told)
export const del = key => idbDel(key).then(told)
export const keys = () => idbKeys()
export const getMany = list => idbGetMany(list)
export const setMany = entries => idbSetMany(entries).then(told)
export const delMany = list => idbDelMany(list).then(told)
export const clear = () => idbClear().then(told)
