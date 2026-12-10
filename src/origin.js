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
/** a tick during a live workout also keeps what the app suggested for that set (`sw` / `sr`), or `own` when the app
 *  suggested nothing (first time, own exercise, coach switched off): what the user lifted is then their own choice */
export function stampSuggestion(s, x, si, sug, coachOn = true) {
  delete x.sw; delete x.sr; delete x.own
  if (!x.d || s.finished || kindOf(s) !== 'live' || x.t === 'w') return
  const t = coachOn && sug?.kind !== 'first' && sug?.sets?.length ? sug.sets[Math.min(si, sug.sets.length - 1)] : null
  if (t && t.w != null) { x.sw = t.w; if (t.r != null) x.sr = t.r } else x.own = true
}
/** per exercise: how the ticked sets compare with the suggestion → { over, under, same, own, sw, sr } */
export function vsSuggestion(arr, assisted = false) {
  const out = { over: 0, under: 0, same: 0, own: 0, sw: null, sr: null }
  for (const x of arr || []) {
    if (!x.d || x.t === 'w') continue
    if (x.own) { out.own++; continue }
    if (x.sw == null || x.w == null) continue
    out.sw ??= x.sw; out.sr ??= x.sr ?? null
    const d = assisted ? x.sw - x.w : x.w - x.sw
    if (d > 1e-9) out.over++; else if (d < -1e-9) out.under++; else out.same++
  }
  return out
}
/** a tick during a live workout keeps its time; ticks while editing a finished workout don't (they are not live) */
export function stampTick(s, x, now = Date.now()) {
  if (x.d && !s.finished && kindOf(s) === 'live') x.at = now
  else if (!x.d) delete x.at
}
