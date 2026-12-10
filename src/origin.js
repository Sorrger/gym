// How a workout got into the app – shown on the workout page so it is clear what was logged live and what later.
// 'live' = started in the app that day, sets ticked as they were done (each tick keeps its time in `at`);
// 'later' = "Dodaj zrobiony trening" (typed in afterwards); 'import' = from another app's file; 'offapp' = only marked done.
// Older workouts have no `how`: it is worked out from the flags they always had. `made` = when the entry was created.
// This is a record on the user's own phone, not tamper-proof evidence (the backup file can be edited).
export const EDIT_GRACE = 10 * 60e3 // changes within 10 min after the end (summary screen) are not "edited later"

export function kindOf(s) {
  if (!s) return null
  if (s.how) return s.how
  return s.imported ? 'import' : s.offApp ? 'offapp' : s.manual ? 'later' : 'live'
}
/** → { kind, made, ticks: { n, first, last } | null, edited } */
export function originOf(s) {
  const kind = kindOf(s)
  const at = Object.values(s?.ex || {}).flat().filter(x => x && x.d && x.at > 0).map(x => x.at)
  const ticks = at.length ? { n: at.length, first: Math.min(...at), last: Math.max(...at) } : null
  const made = s?.made || (kind === 'live' ? s?.started : kind === 'later' ? null : null) || null
  const edited = s?.finished && s.ended && s.updated > s.ended + EDIT_GRACE ? s.updated : null
  return { kind, made, ticks, edited }
}
/** a tick during a live workout keeps its time; ticks while editing a finished workout don't (they are not live) */
export function stampTick(s, x, now = Date.now()) {
  if (x.d && !s.finished && kindOf(s) === 'live') x.at = now
  else if (!x.d) delete x.at
}
