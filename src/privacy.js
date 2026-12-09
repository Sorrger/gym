// The one gate for anything that will leave the phone for OUR cloud (the future database, sync.js). Health data
// (GDPR art. 9, Washington My Health My Data Act) leaves only with the user's explicit, separate consent for this
// exact list (prefs.healthSync = { v, at }); without it everything health-related stays on the phone and the
// cloud gets the workouts only. Body photos never leave. The user's own GitHub backup is not "our cloud" (the user
// sends it to their own account) and doesn't go through here.
// When a new health-related field or record is added to the app, add it HERE (tests/logic/t10.mjs checks the list).
export const CONSENT_V = 1 // bump when the list below grows → consent is asked again

/** what counts as health data, by place */
export const HEALTH = {
  kinds: ['weights', 'measures', 'photos'], // whole record types (photos: never, even with consent)
  never: ['photos'],
  session: ['pain'], // fields inside a workout (pain marked on an exercise)
  prefs: ['goal', 'goalKg', 'goalSet', 'goalHits', 'paceGoal', 'cheatDays', 'kcalLog', 'pauses'], // weight goal, eating, breaks (injury / illness)
  info: ['sex', 'height', 'focus'], // profile details that say something about health
  badges: ['weight:'] // badge steps that reveal a reached weight goal
}
/** the words shown on the consent screen – one line per data type, nothing bundled (no marketing, no other purpose) */
export const HEALTH_LIST_PL = ['waga ciała i cel wagi', 'obwody ciała', 'kalorie i dni „cheat”', 'przerwy z powodu kontuzji (miejsce, stopień) lub choroby', 'zaznaczony ból przy ćwiczeniu', 'płeć, wzrost i cel treningowy z profilu']

/** the consent screen (GDPR art. 9(2)(a) explicit consent + art. 7, MHMDA): its own screen, not part of the terms, a
 *  switch that starts OFF, the app works fully without it, withdrawal as easy as giving it. Changing this text or
 *  the list → bump CONSENT_V. Stored as prefs.healthSync = { v, at, lang } (proof of who agreed to what, when). */
export const CONSENT_TEXT = {
  pl: { title: 'Dane o zdrowiu w chmurze', body: 'Czy zapisywać w Twoim koncie Inch Up (serwery Google Firebase w UE) także te dane o zdrowiu? Dzięki temu będą na każdym Twoim telefonie i nie stracisz ich razem z telefonem. Służą tylko do działania apki dla Ciebie: nie sprzedajemy ich, nie używamy do reklam i nikomu nie przekazujemy. Bez tej zgody apka działa tak samo, a te dane zostają tylko w tym telefonie. Zgodę cofniesz w każdej chwili w Ustawienia → Prywatność – wtedy usuniemy je z chmury. Zdjęcia sylwetki nigdy nie trafiają do chmury.', yes: 'Tak, zapisuj je w chmurze', no: 'Nie, zostaw je w telefonie' },
  en: { title: 'Health data in the cloud', body: 'Should your Inch Up account (Google Firebase servers in the EU) also store this health data? Then it is on every phone of yours and isn’t lost with a phone. It is used only to make the app work for you: we don’t sell it, don’t use it for ads and don’t pass it on. Without this consent the app works the same and this data stays on this phone only. Withdraw any time in Settings → Privacy – we then delete it from the cloud. Body photos never go to the cloud.', yes: 'Yes, store it in the cloud', no: 'No, keep it on the phone' }
}
export const HEALTH_LIST_EN = ['body weight and weight goal', 'body measurements', 'calories and cheat days', 'breaks for injury (where, how bad) or illness', 'pain marked on an exercise', 'sex, height and training goal from the profile']
/** the record kept when the user taps "yes" / withdraws */
export const giveConsent = (lang = 'pl') => ({ v: CONSENT_V, at: Date.now(), lang })
export const withdrawConsent = c => ({ ...(c || {}), off: true, offAt: Date.now() })

/** is there a valid consent for the current list? (withdrawn = off: true) */
export const healthConsent = prefs => !!(prefs?.healthSync && prefs.healthSync.v === CONSENT_V && !prefs.healthSync.off)

const without = (o, keys) => { if (!o || typeof o !== 'object') return o; const c = { ...o }; for (const k of keys) delete c[k]; return c }

/** a record ready for the cloud, or null when it must stay on the phone
 *  kind: 'sessions' | 'weights' | 'measures' | 'photos' | 'profile' | 'plan' | 'badges' */
export function forCloud(kind, data, consent) {
  if (HEALTH.never.includes(kind)) return null
  if (HEALTH.kinds.includes(kind)) return consent ? data : null
  if (consent) return data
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
/** withdrawing consent: what the cloud must delete (the whole health record types + the health fields elsewhere) */
export const toDeleteOnWithdraw = () => ({ kinds: HEALTH.kinds.filter(k => !HEALTH.never.includes(k)), fields: { sessions: HEALTH.session, profile: [...HEALTH.prefs.map(k => 'prefs.' + k), ...HEALTH.info.map(k => 'info.' + k)] } })
