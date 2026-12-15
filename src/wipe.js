// "Usuń moje dane": everything this app keeps on the phone goes (backup files the user saved stay where they are).
import { clear } from './db'
import { state } from './store'

export async function wipeAll() {
  state.loadError = true // no more saves from this moment
  await clear()
  try { localStorage.clear() } catch {}
  try { sessionStorage.clear() } catch {}
}
