// The one gate for anything that will leave the phone for OUR cloud (the future database, sync.js).
// Owner's decision (Dec 9 2026): health data NEVER goes to our cloud – no consent switch, no exceptions. The cloud
// gets the workouts, the plan and the ordinary settings; weight, measurements, calories, injury / illness breaks,
// pain marks, sex / height / goal and body photos stay on the phone only. (The user's own GitHub backup is not "our
// cloud" – the user sends it to their own account – and doesn't go through here.)
// When a new health-related field or record is added to the app, add it HERE (tests/logic/t10.mjs checks the list).

/** what counts as health data, by place */
export const HEALTH = {
  kinds: ['weights', 'measures', 'photos'], // whole record types: never uploaded
  session: ['pain'], // fields inside a workout (pain marked on an exercise)
  prefs: ['goal', 'goalKg', 'goalSet', 'goalHits', 'paceGoal', 'surplus', 'cheatDays', 'kcalLog', 'pauses'], // weight goal, eating, breaks (injury / illness)
  info: ['sex', 'height', 'focus'], // profile details that say something about health
  badges: ['weight:'] // badge steps that reveal a reached weight goal
}

const without = (o, keys) => { if (!o || typeof o !== 'object') return o; const c = { ...o }; for (const k of keys) delete c[k]; return c }

/** a record ready for the cloud, or null when it must stay on the phone (the phone's own data is never changed)
 *  kind: 'sessions' | 'weights' | 'measures' | 'photos' | 'profile' | 'plan' | 'badges' */
export function forCloud(kind, data) {
  if (HEALTH.kinds.includes(kind)) return null
  if (kind === 'sessions') return without(data, HEALTH.session)
  if (kind === 'profile') {
    const p = without(data, [])
    if (p?.prefs) {
      p.prefs = without(p.prefs, HEALTH.prefs)
      if (p.prefs.badges) p.prefs.badges = Object.fromEntries(Object.entries(p.prefs.badges).filter(([k]) => !HEALTH.badges.some(b => k.startsWith(b))))
    }
    if (p?.info) p.info = without(p.info, HEALTH.info)
    return p
  }
  return data
}
/** a record coming back FROM our cloud: health fields there are ignored (they can only be local) */
export const fromCloud = (kind, data) => forCloud(kind, data)
