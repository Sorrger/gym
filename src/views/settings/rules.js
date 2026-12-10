import { isLb, stepU, LB } from '../../units'
// option lists and number steppers shared by the Settings sections
import { prefs, DEFAULT_PREFS } from '../../prefs'
import { setPref } from '../../account'
import { pulseOutline, batteryHalfOutline, playForwardOutline, timerOutline, flameOutline, discOutline, layersOutline, leafOutline, refreshOutline } from 'ionicons/icons'

const num = v => String(v).replace('.', ',')
export const COACH = [
  { v: 'set', t: 'Ustawiaj', s: 'Apka sama wpisuje ciężar', d: 'Apka sama wpisuje dziś sugerowany ciężar i powtórzenia – bez okienka. Dlaczego tak: pod „Ostatnio…”.' },
  { v: 'auto', t: 'Okienko', s: 'Okienko przy każdym ćwiczeniu', d: 'Po otwarciu ćwiczenia apka pokazuje okienko, ile dziś dźwignąć.' },
  { v: 'chip', t: 'Na dotyk', s: 'Tylko gdy ją otworzysz', d: 'Podpowiedź tylko pod „Ostatnio…” – otwierasz ją, kiedy chcesz.' },
  { v: 'off', t: 'Wyłączone', s: 'Ciężary z ostatniego razu', d: 'Bez podpowiedzi. Ciężary i tak wpisują się z ostatniego treningu.' }]
// switches of the Trening page; i/c = icon and its colour
export const TOGGLES = [
  { k: 'live', t: 'Rady w trakcie serii', d: 'Pod serią: „za ciężko” albo „za lekko”', i: pulseOutline, c: '#ff9500' },
  { k: 'rir', t: 'Zapas powtórzeń', d: 'Po serii zaznaczasz, ile powtórzeń jeszcze by weszło', i: batteryHalfOutline, c: '#34c759' },
  { k: 'autoNext', t: 'Przejdź dalej sam', d: 'Po ostatniej serii apka sama otwiera następne ćwiczenie', i: playForwardOutline, c: '#0a84ff' },
  { k: 'restTimer', t: 'Minutnik przerwy', d: 'Odlicza przerwę po odhaczeniu serii', i: timerOutline, c: '#30b0c7' },
  { k: 'restAuto', t: 'Przerwa według ćwiczenia', d: 'Dłuższa przy wielostawowych i ciężkich seriach, krótsza przy izolacjach', i: timerOutline, c: '#30b0c7' },
  { k: 'warmup', t: 'Rozgrzewka przy sztandze', d: 'Serie rozgrzewkowe przed pierwszą serią', i: flameOutline, c: '#ff3b30' },
  { k: 'plates', t: 'Talerze na stronę', d: 'Co założyć na każdą stronę gryfu', i: discOutline, c: '#8e8e93' },
  { k: 'setTypes', t: 'Rodzaje serii', d: 'Rozgrzewkowa, drop set (od razu lżej, bez przerwy), do upadku – dotknij numer serii', i: layersOutline, c: '#5856d6' },
  { k: 'deload', t: 'Lżejszy tydzień', d: 'Co kilka tygodni apka sama ustawia lżejsze treningi', i: leafOutline, c: '#0a84ff' },
  { k: 'comeback', t: 'Powrót po przerwie', d: 'Po przerwie lub kontuzji kilka lżejszych treningów', i: refreshOutline, c: '#30b0c7' }]
export const toggle = k => TOGGLES.find(x => x.k === k)
export const NUMS = [
  { k: 'rirUp', t: 'Zapas do dodania ciężaru', d: 'W każdej serii zostaje tyle powtórzeń → od razu więcej kg', min: 1, max: 5, step: 1, fmt: v => v + '+' },
  { k: 'repsGain', t: 'Powtórzeń więcej co trening', d: 'Ile dokładać na serię, aż dojdziesz do góry zakresu', min: 1, max: 3, step: 1, fmt: v => '+' + v },
  { k: 'stepKg', t: 'Krok ciężaru', d: 'Ile kg dodać (hantle i maszyny z własnym krokiem mają swój)', opts: [1, 1.25, 2, 2.5, 5], fmt: v => (isLb() ? num(Math.round(stepU(v) * LB * 100) / 100) + ' lb' : num(v) + ' kg') },
  { k: 'failN', t: 'Zejdź z ciężaru po', d: 'Tylu treningach z rzędu poniżej zakresu', min: 1, max: 3, step: 1, fmt: v => v + (v === 1 ? ' trening' : ' treningi') },
  { k: 'dropPct', t: 'Zejdź o', d: 'O ile lżej, gdy utkniesz albo seria była za ciężka', min: 5, max: 20, step: 5, fmt: v => v + '%' }]
export const DELOAD_NUMS = [
  { k: 'deloadEvery', t: 'Co ile tygodni', d: 'Wcześniej, gdy wyniki stoją', min: 4, max: 12, step: 1, fmt: v => v + ' tyg.' },
  { k: 'deloadPct', t: 'O ile lżej', d: 'Ciężary w lżejszym tygodniu', min: 5, max: 30, step: 5, fmt: v => v + '%' }]
export const COMEBACK_PACE = [
  { v: 'slow', t: 'Ostrożnie', s: 'O jeden trening dłużej, od lżejszego', d: 'Zaczyna ok. 10% lżej i dochodzi o jeden trening dłużej. Dobre po kontuzji albo gdy wolisz bez ryzyka.' },
  { v: 'normal', t: 'Normalnie', s: 'Jak w badaniach', d: 'Przerwa 2–4 tygodnie: 90% → 100%. Do 8 tygodni: od 80% przez 3 treningi. Do 4 miesięcy: od 70% przez 4. Do 8 miesięcy: od 60% przez 5. Dłużej: od 50–55% przez 6 i kończy na 80–90% (część siły uciekła). Krótszy niż zwykle odstęp między treningami nie jest przerwą. Kontuzja lekka 80%, średnia 60%, poważna 50%.' },
  { v: 'fast', t: 'Szybko', s: 'Krócej i od cięższego', d: 'Zaczyna ok. 10% ciężej i o jeden trening krócej. Krótka przerwa (2–4 tyg.) w ogóle bez lżejszych treningów.' }]
export const COMEBACK_GAP = { k: 'comebackGap', t: 'Przerwa od', d: 'Tyle dni bez żadnego treningu', min: 7, max: 42, step: 7, fmt: v => v + ' dni' }
export const REST_MULTI = { k: 'restMulti', t: 'Wielostawowe', d: 'Wyciskania, przysiady, wiosła, martwe; ciężkie serie (do 6 powt.) +30 s', min: 60, max: 300, step: 15, fmt: v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') }
export const REST_ISO = { k: 'restIso', t: 'Izolowane', d: 'Uginania, prostowania, unoszenia, rozpiętki, łydki', min: 45, max: 240, step: 15, fmt: v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') }
export const REST = { k: 'restSec', t: 'Czas przerwy', d: 'W trakcie zmienisz o −15 / +15 s', min: 30, max: 300, step: 15, fmt: v => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') }
export const GOALS = [
  { v: 'cut', t: 'Redukcja', d: 'Powoli w dół: 0,2–0,7 % wagi na tydzień, mięśnie zostają.' },
  { v: 'maintain', t: 'Utrzymanie', d: 'Waga stabilna: zmiana do ±0,25 % na tydzień.' },
  { v: 'bulk', t: 'Masa', d: 'Powoli w górę: mała nadwyżka, ok. 100–300 kcal dziennie (do ok. 0,35 % wagi na tydzień), mało tłuszczu.' }]
// preferences that "Przywróć domyślne zasady treningu" resets (look, language, weight goal stay)
export const RULES = ['rirUp', 'repsGain', 'stepKg', 'failN', 'dropPct', 'deloadEvery', 'deloadPct', 'deloadHalf', 'coach', 'live', 'rir', 'warmup', 'plates', 'autoNext', 'deload', 'restTimer', 'restSec', 'restAuto', 'restMulti', 'restIso', 'setTypes', 'bigJump', 'goalCoach', 'comeback', 'comebackPace', 'comebackAuto', 'comebackGap']
export const rulesDefault = () => RULES.every(k => prefs[k] === DEFAULT_PREFS[k])
export const resetRules = () => RULES.forEach(k => setPref(k, DEFAULT_PREFS[k]))

// a stepper either walks through `opts` or from min to max by `step`
export function canStep(t, d) {
  const v = prefs[t.k]
  if (t.opts) { const i = t.opts.indexOf(v); return d < 0 ? i > 0 || i < 0 : i < t.opts.length - 1 }
  return d < 0 ? v > t.min : v < t.max
}
export function step(t, d) {
  if (!canStep(t, d)) return
  const v = prefs[t.k]
  if (t.opts) { const i = t.opts.indexOf(v); setPref(t.k, t.opts[i < 0 ? t.opts.indexOf(2.5) : i + d]); return }
  setPref(t.k, Math.round((v + d * t.step) * 100) / 100)
}

// ready-made sets of the training rules; anything else = 'custom' (switches changed one by one)
const BASE = () => Object.fromEntries(RULES.map(k => [k, DEFAULT_PREFS[k]]))
export const PRESETS = [
  { v: 'basic', t: 'Podstawowy', s: 'To, co najważniejsze', d: 'Proste minimum: apka sama wpisuje ciężary, liczy przerwę i co kilka tygodni daje lżejszy tydzień.',
    p: () => ({ ...BASE(), coach: 'set', live: false, rir: false, warmup: true, plates: false, autoNext: true, deload: true, restTimer: true, setTypes: false }) },
  { v: 'advanced', t: 'Zaawansowany', s: 'Wszystko włączone', d: 'Wszystko włączone: rady w trakcie serii, zapas powtórzeń, talerze na stronę i rodzaje serii.',
    p: () => ({ ...BASE(), coach: 'set', live: true, rir: true, warmup: true, plates: true, autoNext: true, deload: true, restTimer: true, setTypes: true }) }]
export const modeOf = () => PRESETS.find(m => { const p = m.p(); return RULES.every(k => prefs[k] === p[k]) })?.v || 'custom'
export const applyPreset = v => { const p = PRESETS.find(m => m.v === v)?.p(); if (p) RULES.forEach(k => setPref(k, p[k])) }
