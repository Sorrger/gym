// Per-account training preferences (Profil → Ustawienia → Trening / Waga). Defaults = how the app always worked.
// Stored with the account (account.js: IndexedDB `profile.prefs`, synced in gym-profile.json, newer `updated` wins).
import { reactive } from 'vue'
import { bindPrefs } from './units.js'
export const DEFAULT_PREFS = {
  coach: 'set',     // weight/rep suggestions: 'set' (filled in quietly + chip) | 'auto' (pop up when an exercise opens + chip) | 'chip' (only the chip) | 'off'
  live: true,       // advice under a set that was clearly too heavy / too light
  rir: true,        // "Zapas" chips (reps in reserve) after ticking a set
  warmup: true,     // warm-up note for barbell lifts
  plates: false,    // plates per side under barbell sets
  plateSet: [25, 20, 15, 10, 5, 2.5, 1.25], // plates the gym has (kg)
  barKg: 20,        // the gym's standard barbell
  units: 'kg',      // shown weight unit: 'kg' | 'lb' (always stored in kg)
  plateSetLb: [45, 35, 25, 10, 5, 2.5], // plates the gym has (lb), used when units = 'lb'
  barLb: 45,        // standard barbell in lb
  autoNext: true,   // jump to the next exercise when one is done
  deload: true,     // automatic lighter week
  deloadEvery: 6,   // … every n weeks of training
  streakWeek: 1,    // trainings a week needed to keep the streak; 0 = every training of the plan
  goal: 'cut',      // body weight goal: 'cut' | 'maintain' | 'bulk'
  // progression rules (Ustawienia → Progresja)
  rirUp: 3,         // every set with at least this many reps in reserve → too light, add weight now (also the top "Zapas" chip, "3+")
  repsGain: 1,      // reps to add per set next time (0 left → +0, plenty left → +1 more)
  stepKg: 2.5,      // weight step for exercises without their own step
  failN: 2,         // workouts in a row below the range before going lighter
  dropPct: 10,      // … by this much
  deloadPct: 10,    // light week: this much lighter
  deloadHalf: true, // light week: half the sets
  bigJump: true,    // next weight too big a jump (small dumbbells) → more reps first, then the jump
  goalCoach: true,  // the coach follows the profile goal (on a cut: hold the weight longer, drop less, no early light week)
  comeback: true,   // lighter workouts after time off / an injury (comeback.js)
  comebackPace: 'normal', // 'slow' | 'normal' | 'fast': how quickly the ramp gets back to the old weights
  comebackAuto: true, // notice a long gap by itself (no break marked)
  comebackAsk: true, // first workout after a marked break: ask before starting lighter (startFlow.js)
  comebackGap: 14,  // days without any training that count as time off
  gearOn: false,    // Mój sprzęt: suggestions and ± only on weights the gym has (dumbbells, plates, machine steps)
  dbSet: [],        // dumbbells the gym has (kg); empty = any
  machines: {},     // machine / cable steps per exercise name: { name: { step, half } }
  mcStep: null,
  gyms: [],         // saved gyms [{ id, name, gear: { plateSet, barKg, …, machines } }]; the active one's gear lives in the keys above
  gymId: '',        // active gym (id from gyms)     // step for every other machine / cable (kg), null = any
  restTimer: false, // rest timer starts by itself after a ticked set
  restSec: 120,     // … this long (one rest for every exercise when restAuto is off)
  restAuto: true,   // rest per exercise: multi-joint restMulti (+30 s for heavy sets ≤ 6 reps), isolation restIso (src/rest.js)
  restMulti: 150,
  restIso: 120,
  weightOn: true,   // body weight tracking (tile on Start, Waga page links); off = hidden everywhere
  // Ustawienia → Funkcje: parts of the app that can be hidden (data stays, only the screens go)
  kcalOn: true,     // calories card on the Waga page
  measuresOn: true, // circumferences (Obwody card + shortcut)
  photosOn: true,   // progress photos (Postępy → Ciało), kept only on the phone
  look: /** @type {object|null} */ (null), // Wygląd (theme.js look): also kept in localStorage for the first paint
  weekOn: true,     // Start: "Ten tydzień" strip
  lastOn: true,     // Start: last workout card
  recordsOn: true,  // record pop-up during a workout + records card on the summary
  howtoOn: true,    // "Jak to zrobić" (body map button on the workout screen, "?" in the plan preview)
  goalKg: null,     // target body weight (Waga page), optional
  cheatDays: [],    // 'YYYY-MM-DD' of cheat days: weigh-ins the next WATER_DAYS days are water, left out of averages and pace
  skips: [],        // trainings skipped on purpose: [{ day, date }] – count as done for that week's suggestion
  pauses: [],       // training breaks (injury, illness, holiday): [{ from, to, why }] – weeks inside don't break the streak
  kcalLog: [],      // what the user eats a day, as steps: [{ from: 'YYYY-MM-DD', kcal }] – each holds until the next one
  paceGoal: null,   // wanted cut pace in % of body weight a week (size only); null = 0,5
  surplus: 100,     // bulk: kcal a day above the burn (100/200/300) – a small surplus builds as much muscle, with less fat
  quietCoach: true, // set once the quiet 'set' coach mode exists; older saved 'auto' moves to it once
  textSize: 'auto',  // interface size: 'auto' (follow the phone's text size) | 'normal' | 'large' | 'xl' (a11y.js)
  numpadOn: true,   // own number keypad for numeric fields instead of the phone keyboard
  badges: {},       // personal badge steps earned { 'ladder:step': date } (badges.js) – never removed
  goalSet: null,    // { kg, date } when the weight goal was set (badges count a goal only after it was set)
  goalHits: [],     // weight goals reached [{ kg, date }] (badges.js) – kept when the goal changes
  challenges: {},   // monthly challenges picked { 'YYYY-MM': { lvl, target } } (badges.js)
  setTypes: false   // mark sets as warm-up / drop set / to failure (tap the set number); warm-ups don't count
}
export const prefs = reactive({ ...DEFAULT_PREFS })
/** parts of the app that Ustawienia → Funkcje can hide */
export const FEATURE_KEYS = ['weightOn', 'kcalOn', 'measuresOn', 'photosOn', 'weekOn', 'lastOn', 'recordsOn', 'howtoOn']
bindPrefs(prefs)
export const setPrefsLocal = p => Object.assign(prefs, JSON.parse(JSON.stringify(DEFAULT_PREFS)), p || {}, p && !p.quietCoach && p.coach === 'auto' ? { coach: 'set' } : {})
export const prefsData = () => JSON.parse(JSON.stringify(prefs)) // plain copy: IndexedDB can't store reactive arrays
// colour class for a weight change per week: 'dn' = good for the goal (green), 'upw' = against it (red)
export const weightTone = v => { if (v == null || Math.abs(v) < 0.05 || prefs.goal === 'maintain') return ''; return (prefs.goal === 'bulk' ? v > 0 : v < 0) ? 'dn' : 'upw' }
// "Zapas" chips: 0 … top, the last one means "top or more"
export const rirTop = () => Math.max(3, prefs.rirUp)
export const rirLabel = q => (q >= rirTop() ? rirTop() + '+' : String(q))
// how the light week works, in words (cards, dialogs, coach)
export const deloadWords = () => [prefs.deloadHalf ? 'połowa serii' : 'te same serie', `ok. ${prefs.deloadPct}% lżej`].join(', ')
// set types (x.t): undefined = working set, 'w' warm-up (not counted anywhere), 'd' drop set, 'f' to failure
/** @type {(undefined | 'w' | 'd' | 'f')[]} */
export const SET_TYPES = [undefined, 'w', 'd', 'f']
export const SET_TYPE_LABEL = { w: 'R', d: 'D', f: 'U' }
export const isWork = x => x.t !== 'w'

// the coach adjusted to the goal (prefs.goalCoach). In an energy deficit strength gains are kept but lean mass gains
// are not (Murphy & Koehler 2022), and keeping the load is what keeps muscle (Helms 2014): on a cut a stall is
// expected – hold the weight one workout longer and go only half as much lighter.
export const cutting = () => prefs.goalCoach !== false && prefs.goal === 'cut'
export const bulking = () => prefs.goalCoach !== false && prefs.goal === 'bulk'
export const failNow = () => prefs.failN + (cutting() ? 1 : 0)
export const dropNow = () => (cutting() ? Math.max(5, Math.round(prefs.dropPct / 2)) : prefs.dropPct)
