// Progression hints (double progression). Work in a rep range, e.g. 6-8:
// • every planned set reached the top (8) at the same weight → add weight, start again at the bottom (6)
// • otherwise stay on the weight and beat last time by 1 rep per set (up to the top)
// • stuck below the bottom of the range (prefs.failN workouts in a row) → go prefs.dropPct % lighter and build back up
// Optional reps in reserve per set (x.q: 0, 1, 2, 3 = "3+") refine it:
// • every set with prefs.rirUp+ left → too light: add weight now, even below the top of the range
// • per set: 0 left → same reps next time, 1-2 left → +1, 3+ left → +2 (unknown → +1)
import { UNITS, HARDER, PULLUP, PULLUP_STAGES, rangeOf, isAssisted, incOf, DEF_REPS, canon } from './plan'
import { sorted, deloadKg, deloadSets } from './store'
import { prefs, rirLabel, deloadWords } from './prefs'
import { fmtWU } from './units'
import { gw } from './account'
import { heavier, lighter } from './gear'
import { pickHistory, stuck } from './offday'
import { comeback, comebackSets } from './comeback'

const roundTo = (v, st) => Math.round(v / st) * st
const gain = q => (q == null ? prefs.repsGain : q >= prefs.rirUp ? prefs.repsGain + 1 : q >= 1 ? prefs.repsGain : 0)
const qTxt = sets => (sets.some(x => x.q != null) ? ` (zapas ${sets.map(x => (x.q == null ? '?' : rirLabel(x.q))).join(', ')})` : '')
const repsWord = n => (n === 1 ? 'powtórzenie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'powtórzenia' : 'powtórzeń')

// done sets of this exercise in earlier workouts, newest first
// unit = the exercise's unit now: sets logged with another unit (plan edited kg ↔ reps) are left out
function history(key, session, max = 4, unit = null) {
  const out = []
  for (const o of sorted()) {
    if (o.deload || o.id === session.id || o.date > session.date || (o.date === session.date && o.started >= session.started)) continue
    let done = (o.ex?.[key] || []).filter(x => x.d && x.w != null && x.t !== 'w')
    if (unit && done.length && (unit === 'kg') !== done.some(x => x.r != null)) done = []
    if (done.length) out.push({ date: o.date, sets: done })
    if (out.length >= max) break
  }
  return out
}

// the working weight of a workout: the weight used for the most sets (a single heavier try or a lighter first set
// doesn't move it); a tie goes to the harder one (heavier, or less help on an assisted machine)
export function workWeight(sets, assist = false) {
  const n = new Map()
  for (const x of sets) n.set(x.w, (n.get(x.w) || 0) + 1)
  let best = null, cnt = 0
  for (const [w, c] of n) if (c > cnt || (c === cnt && (assist ? w < best : w > best))) { best = w; cnt = c }
  return best
}
const working = x => x.t !== 'w' && x.t !== 'd' // warm-up and drop sets are extras, not the working sets

export function suggest(g, session) {
  const range = rangeOf(g.target)
  if (!range) return null
  const { lo } = range
  // a single weaker workout (bad day, first one back after an injury) or workouts during a break don't count
  const picked = pickHistory(history(g.key, session, Math.max(3, prefs.failN + 1) + 2, g.unit), { unit: g.unit, sets: g.sets, lo, assist: isAssisted(g), name: g.name || g.key })
  const hist = picked.hist
  const why = picked.skipped ? `Ostatni trening (${dm(picked.skipped.date)}) był słabszy, więc liczę od wcześniejszego – wracasz do swoich ciężarów. `
    : picked.paused ? 'Treningi z przerwy (kontuzja, choroba) nie zmieniają podpowiedzi. ' : ''
  // back after a break / an injury: a few lighter workouts first (comeback.js)
  const cb = !session.deload && comeback(g, session.date, sorted(), session.id)
  if (cb) return comebackTip(g, cb, range)
  const res = suggestFrom(g, session, hist, range)
  if (res && why && res.kind !== 'first' && res.kind !== 'stage') { res.text = why + res.text; res.offday = true }
  return res
}
const dm = d => d.slice(8, 10) + '.' + d.slice(5, 7)
const pctTxt = p => Math.round(p * 100) + '%'

// the comeback step as a suggestion: share of the weight (or reps/seconds) from before the break, bottom of the range
export function comebackTip(g, cb, { lo }) {
  const title = cb.injured ? 'Powrót po kontuzji' : 'Powrót po przerwie'
  const stepTxt = cb.pct >= 1 ? 'Ostatni krok powrotu' : `Krok ${cb.step + 1} z ${cb.steps}`
  const pain = cb.injured ? (cb.sev === 'hard' ? 'Po poważnej kontuzji ćwicz tę partię tylko za zgodą lekarza lub fizjoterapeuty i trzymaj się ich zaleceń. ' : '') +
    'Ból w trakcie do 3 na 10, który mija do rana, jest w porządku – następnym razem krok dalej. Mocniejszy ból albo nie mija do rana – zaznacz „Bolało”, a zostaniesz na lżejszym.'
    : 'Po przerwie siła szybko wraca – kilka lżejszych treningów chroni stawy i ścięgna, które odzwyczaiły się od ciężaru.'
  const { sets, from, to } = comebackSets(g, cb, lo)
  let short, what
  if (g.unit === 'kg') {
    short = `${fmtWU(to)} × ${lo}`
    what = cb.pct >= 1 ? `wracasz do ciężaru sprzed przerwy: ${fmtWU(to)} × ${lo}` : `${pctTxt(cb.pct)} ciężaru sprzed przerwy (${fmtWU(from)} → ${fmtWU(to)}) × ${lo}`
  } else {
    const unit = UNITS[g.unit].short
    short = `${to} ${unit}`
    what = cb.pct >= 1 ? `wracasz do ${to} ${unit} jak przed przerwą` : `${pctTxt(cb.pct)} tego, co przed przerwą (${from} → ${to} ${unit})`
  }
  return { kind: 'comeback', title, short, note: pain, comeback: cb,
    text: `${stepTxt}: ${what}, zostaw 2–3 powtórzenia w zapasie.`, sets }
}

function suggestFrom(g, session, hist, range) {
  const { lo, hi } = range
  if (session.deload) return deload(g, session, hist, range)
  if (!hist.length) {
    if (g.name === PULLUP && g.stage > 1) {
      const st = PULLUP_STAGES[g.stage - 1]
      const how = g.label === 'Ze wspomaganiem' ? `Na maszynie do podciągania ze wspomaganiem (przeciwwaga pod kolana) dobierz taką pomoc, żeby zrobić ${lo}-${hi} powtórzeń. Im mniej kg, tym trudniej.`
        : g.label === 'Pełne' ? `Zrób tyle pełnych podciągnięć, ile dasz radę (cel ${lo}-${hi} w serii), z pełnym zwisem na dole.` : `Cel ${lo}-${hi} w serii.`
      return { kind: 'stage', title: `Nowy etap ${st.n}/4`, short: `Etap ${st.n}/4`,
        text: `${gw('Przeszedłeś', 'Przeszłaś')} dalej: ${st.title.toLowerCase()}. ${how}` + (st.goal ? ` Następny etap, gdy zrobisz ${st.goal}.` : '') }
    }
    return { kind: 'first', short: `Zakres ${lo}-${hi}`, text: `Pierwszy raz: dobierz ciężar tak, żeby zrobić ${lo}-${hi} ${repsWord(hi)} w każdej serii.` }
  }
  const last = hist[0].sets
  const n = g.sets

  if (g.unit !== 'kg') {
    const unit = UNITS[g.unit].short, plus = g.unit === 's' ? 5 : 1
    const vals = last.map(x => x.w)
    const easy = g.unit !== 's' && last.length >= n && last.every(x => x.q != null && x.q >= prefs.rirUp && x.w >= lo)
    const top = vals.length >= n && (vals.every(v => v >= hi) || easy)
    if (top) {
      const how = HARDER[g.key + '@' + g.stage] || HARDER[g.key] || HARDER[g.name] || HARDER[canon(g.key)] || HARDER[canon(g.name)]
      return { kind: 'up', title: 'Masz cały zakres!', short: how ? 'Utrudnij' : `${hi} ${unit}`,
        text: `Ostatnio: ${vals.join(', ')} ${unit}${qTxt(last)} – ${easy && !vals.every(v => v >= hi) ? `za łatwo, w każdej serii zostało ${prefs.rirUp}+` : `wszystkie serie na górze zakresu (${lo}-${hi})`}.` + (how ? ` Czas utrudnić: ${how}.` : ''), sets: null }
    }
    const target = Array.from({ length: n }, (_, i) => {
      const v = vals[i] ?? vals[vals.length - 1], q = g.unit === 's' ? null : (last[i] ?? last[last.length - 1]).q
      return Math.min(hi, Math.max(lo, v + (g.unit === 's' ? plus : gain(q))))
    })
    return { kind: 'same', title: 'Więcej niż ostatnio', short: target.join(', ') + ' ' + unit,
      text: `Ostatnio: ${vals.join(', ')} ${unit}${unit.endsWith('.') ? '' : '.'}${qTxt(last)} Dziś celuj w ${target.join(', ')} ${unit}${unit.endsWith('.') ? '' : '.'}`, sets: target.map(w => ({ w })) }
  }

  const inc = incOf(g, prefs.stepKg), assist = isAssisted(g)
  const main = last.filter(working).length ? last.filter(working) : last
  const W = workWeight(main, assist)
  const work = main.filter(x => x.w === W)
  // workouts saved before reps were tracked have no reps: don't guess (it could wrongly say "go lighter")
  if (work.every(x => x.r == null)) {
    return { kind: 'same', title: 'Licz powtórzenia', short: `${fmtWU(W)} × ${lo}-${hi}`,
      text: `Ostatnio ${fmtWU(W)} (bez zapisanych powtórzeń). Zostań na tym ciężarze i wpisz, ile powtórzeń zrobisz – od następnego razu podpowiem, kiedy dodać.`,
      sets: Array.from({ length: n }, () => ({ w: W, r: lo })) }
  }
  const reps = work.map(x => x.r ?? lo)
  const lastTxt = `${fmtWU(W)}: ${reps.join(', ')} ${repsWord(reps[reps.length - 1])}${qTxt(work)}`
  const easy = work.length >= n && work.every(x => x.q != null && x.q >= prefs.rirUp && (x.r ?? 0) >= lo) // rirUp+ left in every set, at least the bottom of the range
  const top = work.length >= n && (reps.every(r => r >= hi) || easy)
  if (top) {
    // way above the range (every set 3+ reps over the top) → a double step, otherwise one step
    const k = reps.every(r => r >= hi + 3) ? 2 : 1
    const w = assist ? Math.max(0, W - k * inc) : heavier(g, W, k, inc)
    return { kind: 'up', title: assist ? 'Mniej wspomagania' : 'Dodaj ciężar', short: `${fmtWU(w)} × ${lo}`,
      text: `Ostatnio ${lastTxt} – ${!reps.every(r => r >= hi) ? `za lekko, w każdej serii zostało ${prefs.rirUp}+ powtórzeń` : `wszystkie serie na górze zakresu (${lo}-${hi})`}. Dziś ${fmtWU(w)} i celuj w ${lo}, potem z treningu na trening dochodź do ${hi}.`,
      sets: Array.from({ length: n }, () => ({ w, r: lo })) }
  }
  // stuck: prefs.failN workouts in a row at this weight with a set under the bottom of the range AND no more total reps
  // than the time before (a normal 8, 7, 6 right after adding weight, then 8, 8, 7, is progress – not a reason to go lighter)
  if (reps.some(r => r < lo) && stuck(hist, lo, assist)) {
    const w = assist ? W + 2 * inc : lighter(g, W, roundTo(W * (1 - prefs.dropPct / 100), inc), inc)
    return { kind: 'down', title: 'Lżej, żeby ruszyć dalej', short: `${fmtWU(w)} × ${lo}`,
      text: `${prefs.failN === 1 ? 'Trening' : prefs.failN + ' treningi z rzędu'} poniżej ${lo} powtórzeń na ${fmtWU(W)}. Zejdź na ${fmtWU(w)}, zrób ${lo}-${hi} czysto i buduj od nowa.`,
      sets: Array.from({ length: n }, () => ({ w, r: lo })) }
  }
  const target = Array.from({ length: n }, (_, i) => {
    const x = work[i] ?? work[work.length - 1]
    return Math.min(hi, Math.max(lo, (x.r ?? lo) + gain(x.q)))
  })
  const left = hi * n - target.reduce((a, b) => a + b, 0)
  return { kind: 'same', title: 'Ten sam ciężar, więcej powtórzeń', short: `${fmtWU(W)} × ${target.join(', ')}`,
    text: `Ostatnio ${lastTxt}. Zostań na ${fmtWU(W)} i zrób ${target.join(', ')}. ` +
      (left > 0 ? `Gdy zrobisz ${n} × ${hi}, dodasz ${fmtWU(assist ? inc : heavier(g, W, 1, inc) - W)}.` : `Jak się uda, następnym razem ${assist ? 'mniej wspomagania' : 'więcej kilogramów'}.`),
    sets: target.map(r => ({ w: W, r })) }
}

// during the workout: after a ticked set, advice for the sets still to do.
// Only for clear cases, a normal drop like 8, 7, 6 says nothing:
//  - below the range with 0 (or unknown) left → lighter (~10 %, at least one step) and the bottom of the range
//  - 3+ left at the top of the range, or 3+ reps over it → one step heavier
// Assisted machine: the other way round. Not in a deload week (it is light on purpose). Null when nothing to say
// or the remaining sets already have that weight.
export function live(g, session) {
  if (g.unit !== 'kg' || session.deload) return null
  const arr = session.ex?.[g.key] || []
  let li = -1
  arr.forEach((x, i) => { if (x.d && working(x)) li = i })
  const rest = arr.filter(x => !x.d && working(x))
  const last = arr[li], range = rangeOf(g.target)
  if (!last || last.w == null || !rest.length || !range) return null
  const { lo, hi } = range, r = last.r ?? DEF_REPS, q = last.q, inc = incOf(g, prefs.stepKg), assist = isAssisted(g)
  const kg = v => fmtWU(v)
  if (r < lo && (q == null || q === 0)) {
    const w = assist ? last.w + inc : lighter(g, last.w, roundTo(last.w * (1 - prefs.dropPct / 100), inc), inc)
    if (rest.every(x => x.w != null && (assist ? x.w >= w : x.w <= w))) return null
    return { kind: 'down', w, r: lo, short: `${kg(w)} × ${lo}`,
      text: `Za ciężko (${r} z ${lo}-${hi}). ${assist ? 'Więcej pomocy' : 'Kolejne serie'}: ${kg(w)} × ${lo}` }
  }
  if (((q != null && q >= prefs.rirUp && r >= hi) || r >= hi + 3) && !comeback(g, session.date, sorted(), session.id)) {
    const w = assist ? Math.max(0, last.w - inc) : heavier(g, last.w, 1, inc)
    if (rest.every(x => x.w != null && (assist ? x.w <= w : x.w >= w))) return null
    return { kind: 'up', w, r: lo, short: `${kg(w)} × ${lo}`,
      text: `Za lekko (${r}${q != null && q >= prefs.rirUp ? ', zapas ' + rirLabel(q) : ''}). ${assist ? 'Mniej pomocy' : 'Kolejne serie'}: ${kg(w)} × ${lo}` }
  }
  return null
}

// light week: same exercises, fewer sets and lighter (prefs.deloadHalf / deloadPct), bottom of the range, 3-4 reps left
function deload(g, session, hist, { lo }) {
  const n = deloadSets(g.sets || 1), unit = UNITS[g.unit].short
  const note = `Tydzień lżejszy (deload): ${deloadWords()}, bez dochodzenia do upadku – zostaw 3-4 powtórzenia w zapasie. Mięśnie odpoczywają, siła wraca, a w przyszłym tygodniu wracasz do normalnych ciężarów.`
  if (!hist.length) return { kind: 'deload', title: 'Tydzień lżejszy', short: `${n} × ${lo}`, note, text: `Dziś ${n} × ${lo}, lekko.` }
  const last = hist[0].sets
  if (g.unit !== 'kg') {
    const v = Math.min(lo, Math.max(...last.map(x => x.w)))
    return { kind: 'deload', title: 'Tydzień lżejszy', short: `${n} × ${v} ${unit}`, note, text: `Dziś ${n} × ${v} ${unit}${unit.endsWith('.') ? '' : '.'}`, sets: Array.from({ length: n }, () => ({ w: v })) }
  }
  const assist = isAssisted(g)
  const W = workWeight(last.filter(working).length ? last.filter(working) : last, assist), w = deloadKg(W, g)
  return { kind: 'deload', title: 'Tydzień lżejszy', short: `${fmtWU(w)} × ${lo}`,
    note, text: `Dziś ${n} × ${lo} na ${fmtWU(w)} (zwykle ${fmtWU(W)}).`, sets: Array.from({ length: n }, () => ({ w, r: lo })) }
}

// put the suggested weight/reps into the sets not ticked yet (adds missing planned sets)
export function applySuggestion(arr, sug, unit) {
  if (!sug?.sets) return
  sug.sets.forEach((t, i) => {
    if (!arr[i]) arr.push(unit === 'kg' ? { w: null, r: null, d: false } : { w: null, d: false })
    if (arr[i].d) return
    arr[i].w = t.w
    if (unit === 'kg') arr[i].r = t.r
  })
}
