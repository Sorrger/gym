// One-time removal of the old Strava link (the integration is gone): the local cache and the two files it kept
// in the backup gist – the sign-in token and the heart-rate data. Runs until the gist has been emptied once.
import { del } from './db'
import { canSync, readFile, writeFile, onConnected } from './sync'

const DONE = 'stravaGone'
export function dropStrava() {
  del('strava').catch(() => {})
  let done = false
  try { done = !!localStorage.getItem(DONE) } catch { /* private mode */ }
  if (done) return
  const run = async () => {
    if (done || !canSync()) return
    try {
      for (const f of ['strava-auth.json', 'strava.json']) {
        const cur = await readFile(f)
        if (cur && Object.keys(cur).length) await writeFile(f, {})
      }
      done = true
      try { localStorage.setItem(DONE, '1') } catch { /* ignore */ }
    } catch (e) { console.warn(e) }
  }
  onConnected(run)
  setTimeout(run, 4000)
}
