// Progression hints (double progression). Work in a rep range, e.g. 6-8:
// • every planned set reached the top (8) at the same weight → add weight, start again at the bottom (6)
// • otherwise stay on the weight and beat last time by 1 rep per set (up to the top)
// • stuck below the bottom of the range (prefs.failN workouts in a row) → go prefs.dropPct % lighter and build back up
// Optional reps in reserve per set (x.q: 0, 1, 2, 3 = "3+") refine it:
// • every set with prefs.rirUp+ left → too light: add weight now, even below the top of the range
// • per set: 0 left → same reps next time, 1-2 left → +1, 3+ left → +2 (unknown → +1)
import { cnt } from './plural'
import { UNITS, HARDER, PULLUP, PULLUP_STAGES, rangeOf, isAssisted, incOf, DEF_REPS, canon } from './plan'
import { sorted, deloadKg, deloadSets } from './store'
import { prefs, rirLabel, deloadWords, failNow, dropNow, cutting, bulking } from './prefs'
import { paceToday, weights } from './weight'
import { fmtWU } from './units'
import { gw } from './account'
import { heavier, lighter, floorOf, gearKind } from './gear'
import { pickHistory, stuck } from './offday'
import { comeback, comebackSets } from './comeback'

const roundTo = (v, st) => Math.round(v / st) * st
// a jump to the next weight is too big when it wouldn't allow the bottom of the range any more (small dumbbells:
// 8 → 10 kg is +25 %); then more reps first, up to MAX_REPS (growth works up to ~30 reps near failure)
export const MAX_REPS = 30
const repsAt = (W, r, w) => Math.floor(30 * (W * (1 + r / 30) / w - 1) + 1e-9) // Epley: reps a set at w would give
// one rep under the bottom right after a jump is normal (8, 7, 6), so lo − 1 is still fine.
// Never "big": a jump ≤ SMALL_JUMP, or – on a bar, cable or machine – one normal step (inc): there the lifter can
// take that step, and Epley is too strict at high reps (face pull 12-15 at 23 kg said 16, 16, 16 – above the range).
// Only dumbbells (fixed pairs, 8 → 10 kg = +25 %) and bigger jumps forced by the gym's own equipment go reps first.
export const SMALL_JUMP = 0.125
export const jumpOk = (W, w, r, lo, g = null, inc = 0) => prefs.bigJump === false || w <= W || w <= W * (1 + SMALL_JUMP) + 1e-9 ||
  (g != null && gearKind(g) !== 'db' && w - W <= inc + 1e-9) || repsAt(W, r, w) >= lo - 1
const needAt = (W, w, lo) => Math.ceil(30 * (w * (1 + (lo - 1) / 30) / W - 1) - 1e-9) // reps at W that make the jump fine
const gain = q => (q == null ? prefs.repsGain : q >= prefs.rirUp ? prefs.repsGain + 1 : q >= 1 ? prefs.repsGain : 0)
const qTxt = sets => (sets.some(x => x.q != null) ? ` (zapas ${sets.map(x => (x.q == null ? '?' : rirLabel(x.q))).join(', ')})` : '')
const repsWord = n => (n === 1 ? 'powtórzenie' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'powtórzenia' : 'powtórzeń')

// done sets of this exercise in earlier workouts, newest first
// unit = the exercise's unit now: sets logged with another unit (plan edited kg ↔ reps) are left out
function history(key, session, max = 4, unit = null) {
  const out = []
  for (const o of sorted()) {
    if (o.deload || o.easy || o.id === session.id || o.date > session.date || (o.date === session.date && o.started >= session.started)) continue
    let done = (o.ex?.[key] || []).filter(x => x.d && x.w != null && x.t !== 'w')
    if (unit && done.length && (unit === 'kg') !== done.some(x => x.r != null)) done = []
    if (done.length) out.push({ date: o.date, sets: done, ramp: !!o.ramp?.[key], rng: o.rng?.[key] })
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
  const picked = pickHistory(history(g.key, session, Math.max(3, failNow() + 1) + 2, g.unit), { unit: g.unit, sets: g.sets, lo, assist: isAssisted(g), name: g.name || g.key })
  // a comeback step was lighter on purpose and told to keep 2-3 reps in reserve: its "Zapas" says nothing about the weight
  const hist = picked.hist[0]?.ramp ? [{ ...picked.hist[0], sets: picked.hist[0].sets.map(({ q, ...x }) => x) }, ...picked.hist.slice(1)] : picked.hist
  const why = picked.skipped ? `Ostatni trening (${dm(picked.skipped.date)}) był słabszy, więc liczę od wcześniejszego – wracasz do swoich ciężarów. `
    : picked.paused ? 'Treningi z przerwy (kontuzja, choroba) nie zmieniają podpowiedzi. ' : ''
  // back after a break / an injury: a few lighter workouts first (comeback.js)
  // in a light week the lighter of the two
  const cb = comeback(g, session.date, sorted(), session.id)
  if (cb && (!session.deload || cb.pct < 1 - prefs.deloadPct / 100)) {
    const tip = comebackTip(g, cb, range)
    if (session.deload) tip.sets = tip.sets.slice(0, deloadSets(g.sets || 1))
    return tip
  }
  // the rep range of this exercise was changed in the plan since last time (e.g. 6-8 → 10-12): a new weight from
  // the estimated max, for the bottom of the new range with ~2 reps in reserve
  // the same exercise in two trainings with different ranges (heavy / light day): build on the last one in this range
  const cur = `${range.lo}-${range.hi}`, sameR = hist[0]?.rng && hist[0].rng !== cur ? hist.filter(h => h.rng === cur) : null
  const rb = !session.deload && sameR && !sameR.length && rebase(g, hist[0], range)
  if (rb) return rb
  const res = suggestFrom(g, session, sameR?.length ? sameR : hist, range)
  if (res && why && res.kind !== 'first' && res.kind !== 'stage') { res.text = why + res.text; res.offday = true }
  return res
}
const dm = d => d.slice(8, 10) + '.' + d.slice(5, 7)
const pctTxt = p => Math.round(p * 100) + '%'

// the comeback step as a suggestion: share of the weight (or reps/seconds) from before the break, bottom of the range
export function comebackTip(g, cb, { lo }) {
  const title = cb.injured ? 'Powrót po kontuzji' : cb.ill ? 'Powrót po chorobie' : 'Powrót po przerwie'
  const stepTxt = cb.pct >= 1 || cb.last ? 'Ostatni krok powrotu' : `Krok ${cb.step + 1} z ${cb.steps}`
  const pain = cb.injured ? (cb.sev === 'hard' ? 'Po poważnej kontuzji ćwicz tę partię tylko za zgodą lekarza lub fizjoterapeuty i trzymaj się ich zaleceń. ' : '') +
    'Ból w trakcie do 3 na 10, który mija do rana, jest w porządku – następnym razem krok dalej. Mocniejszy ból albo nie mija do rana – zaznacz „Bolało”: zostaniesz na tym kroku, a gdy zaboli znowu, wrócisz krok niżej.'
    : cb.ill ? 'Po chorobie organizm jeszcze się regeneruje – jeden lżejszy trening, potem normalnie. Jeśli w ostatnich dniach była gorączka, odpuść jeszcze dzień lub dwa.'
    : cb.long ? 'Po tak długiej przerwie część siły uciekła – powrót kończy się poniżej dawnego ciężaru, a dalej rośniesz normalnie, zwykle szybciej niż za pierwszym razem.'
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

function rebase(g, h, { lo, hi }) {
  const n = g.sets || 1, unit = UNITS[g.unit].short, work = h.sets.filter(working)
  if (!work.length) return null
  if (g.unit !== 'kg') {
    const v = Math.min(hi, Math.max(lo, Math.max(...work.map(x => x.w))))
    return { kind: 'same', title: 'Nowy zakres', short: `${v} ${unit}`, text: `Zakres zmienił się na ${lo}-${hi}. Dziś ${n} × ${v} ${unit}${unit.endsWith('.') ? '' : '.'}`, sets: Array.from({ length: n }, () => ({ w: v })) }
  }
  const assist = isAssisted(g), inc = incOf(g, prefs.stepKg)
  const W = workWeight(work, assist), was = h.rng
  if (assist) return { kind: 'same', title: 'Nowy zakres', short: `${fmtWU(W)} × ${lo}`, text: `Zakres zmienił się z ${was} na ${lo}-${hi}. Zostań na ${fmtWU(W)} i celuj w ${lo}.`, sets: Array.from({ length: n }, () => ({ w: W, r: lo })) }
  const e1 = Math.max(...work.filter(x => x.w === W).map(x => W * (1 + ((x.r ?? lo) + (x.q ?? 0)) / 30)))
  let w = Math.floor(e1 / (1 + (lo + 2) / 30) / inc + 1e-9) * inc
  w = w < W ? lighter(g, W, w, inc) : w > W ? Math.min(heavier(g, W, Math.max(1, Math.round((w - W) / inc)), inc), w) : W
  w = Math.max(floorOf(g) && W >= floorOf(g) ? floorOf(g) : 0, w)
  return { kind: 'same', title: 'Nowy zakres', short: `${fmtWU(w)} × ${lo}`,
    text: `Zakres zmienił się z ${was} na ${lo}-${hi}. Z ${fmtWU(W)} × ${work.map(x => x.r).join(', ')} wychodzi dziś ok. ${fmtWU(w)} × ${lo} – potem normalnie dochodź do ${hi}.`,
    sets: Array.from({ length: n }, () => ({ w, r: lo })) }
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
    let w = assist ? Math.max(0, W - k * inc) : heavier(g, W, k, inc)
    const able = Math.min(...work.map(x => (x.r ?? lo) + (x.q ?? 0))) // reps that were possible, reserve included
    if (!assist && k === 2 && !jumpOk(W, w, able, lo, g, inc)) w = heavier(g, W, 1, inc)
    if (!assist && !jumpOk(W, w, able, lo, g, inc) && Math.min(...reps) < MAX_REPS) {
      const need = Math.min(MAX_REPS, needAt(W, w, lo))
      const target = Array.from({ length: n }, (_, i) => {
        const x = work[i] ?? work[work.length - 1], r = x.r ?? lo
        return Math.min(MAX_REPS, Math.max(r, Math.min(need, r + Math.max(1, gain(x.q)))))
      })
      return { kind: 'same', title: 'Najpierw więcej powtórzeń', short: `${fmtWU(W)} × ${target.join(', ')}`,
        text: `Ostatnio ${lastTxt} – góra zakresu zrobiona, ale ${fmtWU(w)} to duży skok (+${Math.round((w / W - 1) * 100)}%). Zostań na ${fmtWU(W)} i zrób ${target.join(', ')}. Przy ${need} powtórzeniach w każdej serii przejdziesz na ${fmtWU(w)} × ${lo}.`,
        sets: target.map(r => ({ w: W, r })) }
    }
    return { kind: 'up', title: assist ? 'Mniej wspomagania' : 'Dodaj ciężar', short: `${fmtWU(w)} × ${lo}`,
      text: `Ostatnio ${lastTxt} – ${!reps.every(r => r >= hi) ? `za lekko, w każdej serii zostało ${prefs.rirUp}+ powtórzeń` : `wszystkie serie na górze zakresu (${lo}-${hi})`}. Dziś ${fmtWU(w)} i celuj w ${lo}, potem z treningu na trening dochodź do ${hi}.`,
      sets: Array.from({ length: n }, () => ({ w, r: lo })) }
  }
  // stuck: prefs.failN workouts in a row at this weight with a set under the bottom of the range AND no more total reps
  // than the time before (a normal 8, 7, 6 right after adding weight, then 8, 8, 7, is progress – not a reason to go lighter)
  if (reps.some(r => r < lo) && !hist[0].ramp && stuck(hist.filter(h => !h.ramp), lo, assist)) {
    const w = assist ? W + 2 * inc : lighter(g, W, roundTo(W * (1 - dropNow() / 100), inc), inc)
    // on a cut: say why, and warn when the weight drops faster than ~1 % a week (then strength suffers most)
    const p = cutting() ? paceToday(weights.value) : null
 // on a bulk that doesn't gain: the weight stalls for want of food more often than of training
    const pb = bulking() ? paceToday(weights.value) : null
    const bulkTxt = pb && pb.pct < 0.05 ? ` Na masie waga nie rośnie (${String(Math.round(pb.pct * 100) / 100).replace('.', ',')}% tygodniowo) – siła łatwiej ruszy przy ok. 100–200 kcal więcej dziennie.` : ''
    const cut = bulkTxt + (cutting() ? ` Na redukcji siła często stoi – dlatego trzymam ciężar dłużej i schodzę tylko o ${dropNow()}%.` + (p && p.pct < -1 ? ` Waga spada szybciej niż 1% tygodniowo (${String(Math.round(p.pct * 10) / 10).replace('.', ',')}%) – przy takim deficycie siła spada najbardziej, rozważ trochę więcej jedzenia.` : '') : '')
    return { kind: 'down', title: 'Lżej, żeby ruszyć dalej', short: `${fmtWU(w)} × ${lo}`,
      text: `${failNow() === 1 ? 'Trening' : cnt(failNow(), 'trening', 'treningi', 'treningów') + ' z rzędu'} poniżej ${lo} powtórzeń na ${fmtWU(W)}. Zejdź na ${fmtWU(w)}, zrób ${lo}-${hi} czysto i buduj od nowa.` + cut,
      sets: Array.from({ length: n }, () => ({ w, r: lo })) }
  }
  const target = Array.from({ length: n }, (_, i) => {
    const x = work[i] ?? work[work.length - 1]
    // above the top only while building up to a big jump: never ask for fewer reps than were done
    return Math.min(Math.max(hi, x.r ?? lo), Math.max(lo, (x.r ?? lo) + gain(x.q)))
  })
  const left = hi * n - target.reduce((a, b) => a + b, 0)
  return { kind: 'same', title: 'Ten sam ciężar, więcej powtórzeń', short: `${fmtWU(W)} × ${target.join(', ')}`,
    text: `Ostatnio ${lastTxt}. Zostań na ${fmtWU(W)} i zrób ${target.join(', ')}. ` +
      (left > 0 ? `Gdy zrobisz ${n} × ${hi}, dodasz ${fmtWU(assist ? inc : heavier(g, W, 1, inc) - W)}.` : `Jak się uda, następnym razem ${assist ? 'mniej wspomagania' : 'więcej kilogramów'}.`),
    sets: target.map(r => ({ w: W, r })) }
}

// during the workout: after a ticked set, advice for the sets still to do.
// Only for clear cases, a normal drop like 8, 7, 6 says nothing:
//  - 2+ reps under the range, or under it with 0 left → lighter (~10 %, at least one step) and the bottom of the range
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
  // one rep short with no reserve logged is a normal set; 2+ short, or short with 0 left marked, is too heavy
  if ((r < lo && q === 0) || (r <= lo - 2 && (q == null || q === 0))) {
    const w = assist ? last.w + inc : lighter(g, last.w, roundTo(last.w * (1 - prefs.dropPct / 100), inc), inc)
    if (rest.every(x => x.w != null && (assist ? x.w >= w : x.w <= w))) return null
    return { kind: 'down', w, r: lo, short: `${kg(w)} × ${lo}`,
      text: `Za ciężko (${r} z ${lo}-${hi}). ${assist ? 'Więcej pomocy' : 'Kolejne serie'}: ${kg(w)} × ${lo}` }
  }
  if (((q != null && q >= prefs.rirUp && r >= hi) || r >= hi + 3) && !comeback(g, session.date, sorted(), session.id)) {
    const w = assist ? Math.max(0, last.w - inc) : heavier(g, last.w, 1, inc)
    if (!assist && !jumpOk(last.w, w, r + (q ?? 0), lo, g, inc)) return null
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
