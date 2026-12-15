// Data a phone may still hold from features that are gone: the GitHub backup link (token + gist id – removed
// Dec 16 2026, everything stays on the phone now) and the Strava cache (removed Dec 3 2026). Runs at every start;
// deleting a missing key does nothing. The gist itself stays on the user's GitHub until they delete it there.
import { del } from './db'

export function dropLegacy() {
  for (const k of ['cloud', 'strava']) del(k).catch(() => {})
  try { localStorage.removeItem('stravaGone') } catch { /* private mode */ }
}
