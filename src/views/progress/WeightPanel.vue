<!-- body weight: numbers, goal, pace + estimates, calories, target, chart, weeks, log (inside Postępy → Ciało) -->
<template>
  <div class="wpanel">
        <div v-if="cheatNow" class="card cheat">
          <span class="c-ico"><ion-icon :icon="pizzaOutline" /></span>
          <div><b>Po cheat day</b><p>{{ cheatNow }}</p></div>
          <button class="c-x press" @click="unCheat" aria-label="Usuń cheat day">Usuń</button>
        </div>
        <!-- summary: verdict + trend weight + pace, one card -->
        <div class="card hero" :class="verdict ? ['verdict', verdict.cls] : ''">
          <div v-if="verdict" class="h-v"><span class="v-ico"><Ico :name="verdict.ico" /></span><div><b>{{ verdict.title }}</b><p>{{ verdict.text }}</p></div></div>
          <div class="h-now num">
            <div><small>{{ P ? 'Waga według trendu' : 'Ostatni pomiar' }}</small><b>{{ list.length ? fmtKg(r1(weightNow(weights, P))) : '–' }}<i v-if="list.length"> {{ wu() }}</i></b></div>
            <p v-if="list.length">{{ P ? 'Ostatni pomiar ' + fmtKg(last.kg) + ' ' + wu() + ' · ' + ago(last.date) + (last.water ? ' (woda)' : '') : ago(last.date) }}</p>
            <p v-else>Zapisuj wagę rano, na czczo</p>
          </div>
          <div class="stats4">
            <div><small>Na tydzień</small><b :class="wk == null ? '' : tone(wk)">{{ wk == null ? '–' : signK(wk) }}<i v-if="wk != null"> {{ wu() }}</i></b></div>
            <div><small>% wagi / tydz.</small><b :class="wk == null ? '' : tone(wk)">{{ P ? signPct(P.pct) : '–' }}</b></div>
            <div><small>Od startu</small><b :class="tone(total)">{{ list.length > 1 ? sign(total) : '–' }}<i v-if="list.length > 1"> {{ wu() }}</i></b></div>
          </div>
        </div>
        <div class="card chart-card">
          <div class="card-title">Wykres <span class="leg"><i class="dot"></i>pomiar <i class="ln"></i>średnia 7 dni<template v-if="P"> <i class="ln dash"></i>prognoza</template></span></div>
          <div v-show="shown.length" class="chart-wrap"><canvas ref="cv"></canvas></div>
          <p v-if="P && shown.length" class="c-note">Przerywana linia = obecne tempo przedłużone o 4 tygodnie, pas = realny zakres.</p>
          <button v-if="shown.length" class="c-more press" @click="bigOpen = true"><ion-icon :icon="expandOutline" /> Powiększ i analizuj</button>
          <div v-if="!shown.length" class="empty">Brak pomiarów{{ list.length ? ' w tym okresie' : '' }}.<br>Dodaj pierwszy przyciskiem poniżej.</div>
        </div>
        <div class="btns row2">
          <button class="btn block primary-btn press" @click="add"><ion-icon :icon="add_" /> Dodaj dzisiejszą wagę</button>
          <button class="btn block plain press" @click="markCheat"><ion-icon :icon="pizzaOutline" /> Cheat day</button>
        </div>
        <!-- goal type + target weight in one card -->
        <div class="card goalcard">
          <button class="goal press" @click="pickGoal">
            <span>Twój cel</span>
            <b>{{ goalName }}</b>
            <small>{{ goalHint }}</small>
            <ion-icon :icon="chevronForward" class="chev" />
          </button>
          <button v-if="list.length" class="target press" @click="setTarget">
            <template v-if="prefs.goalKg">
              <div class="t-top"><b>Cel {{ fmtKg(r1(toU(prefs.goalKg))) }} {{ wu() }}</b><span class="num">{{ target.left > 0.05 ? 'zostało ' + fmtKg(r1(target.left)) + ' ' + wu() : 'cel osiągnięty!' }}</span></div>
              <div class="bar"><i :style="{ width: target.pct + '%' }"></i></div>
              <small>{{ target.eta }}</small>
            </template>
            <template v-else><div class="t-top t-empty"><b>Ustaw cel wagi</b><span>np. 80 kg – pokażę postęp i kiedy go osiągniesz</span></div></template>
          </button>
        </div>
        <!-- calories: a steady daily intake (counted elsewhere) + the weight trend → burn → how much to eat; protein at the end -->
        <div v-if="list.length && prefs.kcalOn" class="card kcal">
          <div class="card-title">Kalorie i białko</div>
          <template v-if="!prefs.kcalLog.length">
            <p class="k-intro">Wpisz, ile średnio jesz kcal dziennie (liczysz w innej apce). Gdy jesz podobnie przez ok. 2 tygodnie, policzę Twoje spalanie i powiem, ile jeść, żeby iść w dobrym tempie.</p>
            <button class="btn block soft-btn press" @click="setKcal">Wpisz kalorie</button>
          </template>
          <template v-else>
            <div class="k-two num">
              <button class="press" @click="setKcal"><small>Jesz średnio</small><b>{{ E.current ?? '–' }}<i> kcal</i></b><em>{{ kcalSince }} · zmień</em></button>
              <div><small>Spalasz</small><b>{{ E.tdee ? 'ok. ' + E.tdee : '–' }}<i v-if="E.tdee"> kcal</i></b><em>{{ E.tdee ? (E.range ? '± ' + E.range + ' · ' : '') + 'z ' + E.known + ' dni' : 'liczę…' }}</em></div>
            </div>
            <template v-if="E.tdee">
              <div v-if="prefs.goal !== 'maintain'" class="k-pace">
                <small>{{ prefs.goal === 'bulk' ? 'Nadwyżka dziennie' : 'Tempo, które chcesz' }}</small>
                <div v-if="prefs.goal === 'bulk'" class="seg3"><button v-for="o in SURPLUS" :key="o" class="press" :class="{ on: (prefs.surplus || 100) === o }" @click="setPref('surplus', o)">+{{ o }} kcal</button></div>
                <div v-else class="seg3"><button v-for="o in paceOpts" :key="o" class="press" :class="{ on: paceNow === o }" @click="setPref('paceGoal', o)">{{ fmtKg(o) }} %</button></div>
              </div>
              <p v-if="prefs.goal === 'bulk'" class="k-note k-hint">Trenujesz ponad rok? +100 wystarczy – większa nadwyżka to głównie tłuszcz. Początkujący budują mięśnie szybciej i mogą wziąć +200–300.</p>
              <div class="k-advice" :class="{ same: Math.abs(E.diff ?? 0) < 100 }">
                <b class="num">Jedz ok. {{ E.suggest }} kcal dziennie</b>
                <p>{{ adviceText }}</p>
                <small>Trzymaj 2–3 tygodnie i zajrzyj znowu – liczba sama się poprawi.<template v-if="E.floored"> Mniej nie radzę – za duży deficyt zabiera mięśnie i siłę.</template></small>
              </div>
              <p v-if="E.longCut" class="k-note">Redukcja trwa już ponad 12 tygodni. Możesz zrobić 1–2 tygodnie przerwy: jedz ok. {{ E.tdee }} kcal (tyle, ile spalasz). Mniej głodu i zmęczenia, a tłuszcz nie wraca – potem wróć do redukcji.</p>
              <p v-if="E.rough" class="k-note k-warn">Pomiary mocno skaczą albo jest ich mało, więc to tylko przybliżenie. Waż się częściej (najlepiej codziennie rano) – liczba będzie pewniejsza.</p>
              <p v-if="E.cheats" class="k-note">Cheat day w tym okresie: {{ E.cheats }} – spalanie jest pewnie trochę wyższe (tego jedzenia nie ma w kaloriach).</p>
              <p v-if="E.tdee - E.suggest > 500" class="k-note k-warn">Deficyt ponad 500 kcal dziennie: mięśnie raczej nie urosną (da się je utrzymać), a siła może stać – na redukcji to normalne. Trzymaj ciężary i jedz dużo białka.</p>
            </template>
            <p v-else class="k-note">{{ E.need === 'kcal' ? 'Zbieram dane: ' + E.known + ' z 14 dni z kaloriami w ostatnich tygodniach.' : 'Spalanie policzę, gdy będzie tempo wagi (4 pomiary z co najmniej tygodnia).' }}</p>
          </template>
          <div v-if="prot" class="e-row prot"><span>Białko dziennie<small>{{ prot.perKg.map(fmtKg).join('–') }} g na kg · {{ prot.base }} kg{{ prot.how === 'goal' ? ' (waga docelowa)' : prot.how === 'adjusted' ? ' (skorygowana do wzrostu)' : '' }}</small></span><b class="num">{{ prot.lo }}–{{ prot.hi }} g</b></div>
        </div>
        <!-- where the pace leads (estimates) -->
        <div v-if="P" class="card est">
          <div class="card-title">Prognoza</div>
          <p class="e-how">Tempo {{ signK(P.kg) }} {{ wu() }}/tydz. (realnie {{ signK(P.lo) }} do {{ signK(P.hi) }}) – {{ P.how === 'kcal' ? 'linia przez ' + cnt(P.n, 'pomiar', 'pomiary', 'pomiarów') + ' od ' + fmtShort(P.since) + ', od kiedy jesz tyle samo' : P.how === 'avg' ? 'średnia z ostatnich 2 tyg. vs 2 tyg. wcześniej' : 'linia przez ' + cnt(P.n, 'pomiar', 'pomiary', 'pomiarów') + ' z ostatnich 4 tyg.' }}.</p>
          <div class="e-row" v-for="w in [4, 12]" :key="w"><span>Za {{ w }} {{ w < 5 ? 'tygodnie' : 'tygodni' }}<small>{{ fmtDate(iso(new Date(Date.now() + w * 7 * 864e5))) }}</small></span>
            <b class="num">ok. {{ fmtKg(r1(P.level + P.kg * w)) }} {{ wu() }}<i>{{ fmtKg(r1(P.level + P.lo * w)) }}–{{ fmtKg(r1(P.level + P.hi * w)) }}</i></b></div>
          <div v-if="!E.tdee" class="e-row"><span>{{ kcal < 0 ? 'Deficyt' : 'Nadwyżka' }} kalorii<small>szacunek: 1 kg tłuszczu ≈ 7700 kcal</small></span><b class="num">ok. {{ Math.abs(kcal) }} kcal/dzień</b></div>
          <p class="e-how">Szacunek przy obecnym tempie. Przy długiej redukcji ciało oszczędza energię, więc waga zwykle spada wolniej niż w prognozie.</p>
        </div>

        <!-- history: everything per day/week, folded so the page stays short -->
        <button v-if="list.length" class="card hist-t press" :class="{ open: histOpen }" @click="histOpen = !histOpen">
          <span><b>Historia pomiarów</b><small class="num">{{ cnt(list.length, 'pomiar', 'pomiary', 'pomiarów') }}</small></span>
          <ion-icon :icon="chevronForward" class="chev" />
        </button>
        <template v-if="histOpen || !list.length">
        <!-- details for the chosen period -->
        <div v-if="shown.length > 1" class="card det num">
          <div><small>Najniżej</small><b>{{ fmtKg(r1(det.min)) }}</b></div>
          <div><small>Najwyżej</small><b>{{ fmtKg(r1(det.max)) }}</b></div>
          <div><small>Średnio</small><b>{{ fmtKg(r1(det.avg)) }}</b></div>
          <div><small>30 dni</small><b :class="det.m30 == null ? '' : tone(det.m30)">{{ det.m30 == null ? '–' : sign(det.m30) }}</b></div>
          <div><small>Pomiarów</small><b>{{ shown.length }}</b></div>
          <div><small>W tym tyg.</small><b>{{ det.week }}<i>/7</i></b></div>
        </div>
        <div class="card weeks" v-if="weeksList.length > 1">
          <div class="card-title">Tygodnie <span class="leg">średnia · zmiana</span></div>
          <div v-for="w in weeksList" :key="w.from" class="wk-row num">
            <span>{{ w.label }}</span>
            <b>{{ fmtKg(r1(w.avg)) }} {{ wu() }}</b>
            <small :class="w.d == null ? '' : tone(w.d)">{{ w.d == null ? '' : sign(w.d) }}</small>
          </div>
        </div>
        <div class="card" v-if="list.length">
          <div class="card-title">Pomiary</div>
          <button class="row press" v-for="r in rows" :key="r.date" @click="edit(r)">
            <div class="r-left"><b class="num">{{ fmtDate(r.date) }}</b><span>{{ dayName(r.date) }}</span></div>
            <div class="r-right num">
              <small v-if="r.water" class="wtag">woda</small>
              <small v-else-if="r.odd" class="wtag odd" title="Odstaje od pomiarów obok – nie liczę go do średniej i tempa">sprawdź</small>
              <small v-else-if="r.d" :class="{ ok: r.d < 0, bad: r.d > 0 }">{{ sign(r.d) }}</small>
              <b>{{ fmtKg(r1(r.kg)) }}</b><small>{{ wu() }}</small>
            </div>
          </button>
        </div>
        <div class="btns">
          <button class="btn block plain press" @click="paste"><ion-icon :icon="clipboardOutline" /> Wklej stare pomiary</button>
        </div>
        </template>
        <p class="note">Waga skacze z dnia na dzień o 1–2 kg (woda, sól, jedzenie). Patrz na <b>średnią 7 dni</b> i tempo, nie na pojedynczy pomiar.
          <template v-if="cloud.token"> Pomiary idą też do kopii na GitHubie.</template></p>
    <WeightChartSheet :open="bigOpen" :list="list" :P="P" :steps="steps" :goal="prefs.goalKg ? r1(toU(prefs.goalKg)) : null" @close="bigOpen = false" />
  </div>
</template>

<script setup>
import { cnt } from '../../plural'
import { LOC, t } from '../../i18n'
import Ico from '../Ico.vue'
import { prefs } from '../../prefs'
import { setPref, FOCUS, GOAL_OF, focusNow, setFocus, isFemale, account } from '../../account'
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { IonIcon } from '@ionic/vue'
import { weightChart, dnum } from './weightChart'
import WeightChartSheet from './WeightChartSheet.vue'
import { add as add_, clipboardOutline, scale, flag, chevronForward, pizzaOutline, expandOutline } from 'ionicons/icons'
import { iso, fmtKg, fmtDate, fmtShort, ago } from '../../store'
import { cloud } from '../../cloud'
import { weights as weightsKg, weightsU as weights, setWeight, delWeight, parseList, smooth, paceToday, weightNow, daysSince, kcalPerDay, energy, WATER_DAYS, protein, SURPLUS } from '../../weight'
import { wu, toU, fromU } from '../../units'
import { askWeight, parseKg, okWeight } from '../../weightQuick'
import { ask } from '../../dialog'

const props = defineProps({ period: { type: Number, default: null } }) // days shown in the chart + details (Postępy period), null = all

const list = computed(() => smooth(weights.value))
const last = computed(() => list.value[list.value.length - 1])
const avg7 = computed(() => last.value?.avg ?? null)
// change since the start: average now against the average of the first week of weigh-ins (averages, not single days)
const total = computed(() => {
  if (list.value.length < 2) return 0
  const end = new Date(list.value[0].date + 'T12:00').getTime() + 6 * 864e5, first = list.value.filter(p => new Date(p.date + 'T12:00').getTime() <= end)
  return last.value.avg - first.reduce((a, p) => a + p.kg, 0) / first.length
})
const P = computed(() => paceToday(weights.value))
const since = computed(() => daysSince(weights.value))
// calories (always worked out in kg)
const E = computed(() => energy(weightsKg.value, prefs.kcalLog, prefs.goal, prefs.paceGoal, Date.now(), prefs.surplus, { female: isFemale() }))
const paceOpts = [0.3, 0.5, 0.7]
const paceNow = computed(() => prefs.paceGoal ?? 0.5)
const kcalSince = computed(() => { const e = [...prefs.kcalLog].sort((a, b) => a.from.localeCompare(b.from)).at(-1); return e ? 'od ' + fmtShort(e.from) : '' })
const lastKg = computed(() => weightsKg.value.at(-1)?.kg || 0)
const prot = computed(() => protein(paceToday(weightsKg.value)?.level || lastKg.value, focusNow(), prefs.goalKg, +account.info?.height || null))
const adviceText = computed(() => {
  const e = E.value; if (!e.tdee) return ''
  const goal = prefs.goal === 'maintain' ? 'żeby trzymać wagę' : prefs.goal === 'bulk' ? 'żeby przybierać ok. ' + fmtKg(r1(toU(e.targetKg) * 30 / 7)) + ' ' + wu() + ' na miesiąc' : 'żeby chudnąć ok. ' + fmtKg(r1(Math.abs(toU(e.targetKg)))) + ' ' + wu() + ' na tydzień'
  if (e.diff == null) return goal + '.'
  if (Math.abs(e.diff) < 100) return 'Tyle, ile teraz – ' + goal + '.'
  return (e.diff > 0 ? 'O ' + e.diff + ' kcal więcej' : 'O ' + -e.diff + ' kcal mniej') + ' niż teraz – ' + goal + '.'
})
async function setKcal() {
  const today = iso(new Date()), ago = n => iso(new Date(Date.now() - n * 864e5))
  const cur = E.value.current
  const r = await ask({ icon: scale, title: 'Ile jesz dziennie?', message: 'Średnio, w kcal – tak jak liczysz w swojej apce do kalorii.', input: { mode: 'numeric', step: 50, value: cur ? String(cur) : '', placeholder: 'np. 2400' },
    choices: [{ key: 'from', label: 'Od kiedy tak jesz?', value: prefs.kcalLog.length ? today : ago(14), options: [{ value: today, label: 'Od dziś' }, { value: ago(7), label: 'Od tygodnia' }, { value: ago(14), label: 'Od 2 tyg.' }, { value: ago(28), label: 'Od miesiąca' }] }],
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, ...(prefs.kcalLog.length ? [{ text: 'Wyczyść kalorie', role: 'clear', kind: 'danger' }] : []), { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'clear') return setPref('kcalLog', [])
  if (r.role !== 'ok') return
  const v = Math.round(+String(r.value || '').replace(/[^\d]/g, ''))
  if (!(v >= 800 && v <= 8000)) return ask({ icon: scale, title: 'Nie rozumiem liczby', message: 'Wpisz kalorie na dzień, np. 2400.', buttons: [{ text: 'OK', role: 'ok', kind: 'primary' }] })
  const from = r.picks.from
  setPref('kcalLog', [...prefs.kcalLog.filter(e => e.from < from), { from, kcal: v }])
}
const wk = computed(() => P.value?.kg ?? null)
const kcal = computed(() => (P.value ? kcalPerDay(fromU(P.value.kg)) : 0))
const signK = v => { const r = Math.round(v * 100) / 100; return (r > 0 ? '+' : r < 0 ? '−' : '±') + fmtKg(Math.abs(r)) }
const signPct = v => { const r = Math.round(v * 100) / 100; return (r > 0 ? '+' : r < 0 ? '−' : '±') + fmtKg(Math.abs(r)) + ' %' }
const range = computed(() => props.period)
const shown = computed(() => {
  if (!range.value) return list.value
  const from = iso(new Date(Date.now() - range.value * 864e5))
  return list.value.filter(p => p.date >= from)
})
const rows = computed(() => list.value.map((p, k) => ({ ...p, d: k ? +(p.kg - list.value[k - 1].kg).toFixed(1) : null })).reverse())

const sign = v => { const r = Math.round(v * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '±') + fmtKg(Math.abs(r)) }
const dayName = s => new Date(s + 'T12:00').toLocaleDateString(LOC(), { weekday: 'long' })

// verdict for the chosen goal (Ustawienia / here): cut = slow cut keeping muscle (0,2–0,7 %/week),
// maintain = within ±0,25 %/week, bulk = lean gain (0,1–0,5 %/week)
const r1 = v => Math.round(v * 10) / 10
// details of the shown period
const det = computed(() => {
  const v = shown.value.map(p => p.kg), today = iso(new Date())
  const ago30 = iso(new Date(Date.now() - 30 * 864e5)), old = list.value.filter(p => p.date <= ago30).at(-1)
  const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7))
  return { min: Math.min(...v), max: Math.max(...v), avg: v.reduce((a, b) => a + b, 0) / v.length,
    m30: old && last.value ? last.value.avg - old.avg : null, week: list.value.filter(p => p.date >= iso(mon) && p.date <= today).length }
})
// last 8 Mon–Sun weeks with measurements: average and change vs the week before
const weeksList = computed(() => {
  const by = {}
  for (const p of list.value) { const d = new Date(p.date + 'T12:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); (by[iso(d)] ||= []).push(p.kg) }
  const ks = Object.keys(by).sort()
  return ks.map((k, i) => ({ from: k, avg: by[k].reduce((a, b) => a + b, 0) / by[k].length, prev: i ? ks[i - 1] : null }))
    .map(w => ({ ...w, d: w.prev ? w.avg - by[w.prev].reduce((a, b) => a + b, 0) / by[w.prev].length : null, label: fmtShort(w.from) + ' – ' + fmtShort(iso(new Date(new Date(w.from + 'T12:00').getTime() + 6 * 864e5))) }))
    .slice(-8).reverse()
})
// target weight progress + ETA at the current pace
const target = computed(() => {
  const g = toU(prefs.goalKg), now = P.value?.level ?? avg7.value ?? last.value?.kg
  if (!g || now == null) return { left: 0, pct: 0, eta: '' }
  const start = list.value[0].kg, left = Math.abs(now - g)
  const pct = Math.max(0, Math.min(100, Math.round(start === g ? 100 : (start - now) / (start - g) * 100)))
  let eta
  if (left <= 0.05) eta = 'Gratulacje – trzymaj wagę.'
  else if (wk.value == null) eta = 'Termin pokażę, gdy będzie tempo (4 pomiary z co najmniej tygodnia).'
  else if (Math.sign(g - now) !== Math.sign(wk.value) || Math.abs(wk.value) < 0.02) eta = 'Przy obecnym tempie waga nie idzie w stronę celu.'
  else { const w = left / Math.abs(wk.value), d = new Date(Date.now() + w * 7 * 864e5); eta = 'Przy obecnym tempie: ok. ' + Math.ceil(w) + ' tyg. – około ' + fmtDate(iso(d)) }
  return { left, pct, eta }
})
async function setTarget() {
  const r = await ask({ icon: scale, title: 'Cel wagi', message: 'Ile chcesz ważyć? Zostaw puste, żeby usunąć cel.', input: { mode: 'decimal', step: 0.5, value: prefs.goalKg ? fmtKg(r1(toU(prefs.goalKg))) : '', placeholder: 'np. 80' },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role !== 'ok') return
  const v = String(r.value || '').trim() ? parseKg(r.value) : null
  setPref('goalKg', v == null ? null : fromU(v))
}
const WEIGHT_WAY = { cut: 'waga w dół', maintain: 'waga stała', bulk: 'waga w górę' }
const goalName = computed(() => FOCUS.find(o => o.v === focusNow())?.t || 'Redukcja')
const goalHint = computed(() => WEIGHT_WAY[prefs.goal] || '')
// same goal as Profil → Edytuj profil; set once there, changed here only when it changes
async function pickGoal() {
  const r = await ask({ icon: flag, title: 'Twój cel', message: 'Ten sam cel co w profilu. Od niego zależy ocena tempa i kalorie.',
    choices: [{ key: 'f', label: 'Cel', list: true, value: focusNow(), options: FOCUS.map(o => ({ value: o.v, label: o.t, sub: WEIGHT_WAY[GOAL_OF[o.v]] })) }],
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'ok' && r.picks.f) setFocus(r.picks.f)
}
const tone = v => { const g = prefs.goal; if (g === 'maintain' || Math.abs(v) < 0.05) return ''; return (g === 'bulk' ? v > 0 : v < 0) ? 'ok' : 'bad' }
const verdict = computed(() => {
  if (wk.value == null && since.value > 14) return { ico: 'chart', cls: '', title: 'Dawno bez pomiaru', text: 'Ostatnia waga jest sprzed ' + since.value + ' dni. Zważ się, żeby policzyć aktualne tempo.' }
  if (wk.value == null) return list.value.length ? { ico: 'chart', cls: '', title: 'Zbieram dane', text: 'Tempo pokażę po 4 pomiarach z co najmniej tygodnia. Najlepiej waż się codziennie rano.' } : null
  const pct = P.value.pct
  if (prefs.goal === 'maintain') {
    if (pct < -0.25) return { ico: 'bolt', cls: 'warn', title: 'Waga spada', text: 'Chcesz utrzymać wagę – dorzuć ok. 100–200 kcal dziennie.' }
    if (pct > 0.25) return { ico: 'up', cls: 'warn', title: 'Waga rośnie', text: 'Chcesz utrzymać wagę – ok. 100–200 kcal mniej albo więcej kroków.' }
    return { ico: 'check', cls: 'good', title: 'Waga stabilna', text: 'Trzymasz wagę. Siła na treningu dalej może rosnąć.' }
  }
  if (prefs.goal === 'bulk') {
    if (pct > 0.5) return { ico: 'warn', cls: 'warn', title: 'Za szybko w górę', text: 'Ponad 0,5 % wagi na tydzień – przybywa głównie tłuszczu, mięśnie szybciej nie rosną. Zjedz ok. 200 kcal mniej.' }
    if (pct > 0.35) return { ico: 'bolt', cls: 'warn', title: 'Dość szybko', text: 'Szybciej niż trzeba. Mięśnie rosną wolno – ok. 100 kcal mniej da czystszą masę.' }
    if (pct >= 0.05) return { ico: 'check', cls: 'good', title: 'Idealne tempo', text: 'Powoli w górę – mięśnie rosną, tłuszczu przybywa niewiele. Pilnuj progresu na treningu.' }
    if (pct >= -0.1) return { ico: 'pause', cls: '', title: 'Waga stoi', text: 'Przy małej nadwyżce waga rośnie bardzo powoli – to w porządku, jeśli siła rośnie. Jeśli przez 4 tygodnie stoi i waga, i siła – dorzuć ok. 100 kcal dziennie.' }
    return { ico: 'warn', cls: 'warn', title: 'Waga spada', text: 'Na masie waga nie powinna spadać – jesz poniżej spalania. Dorzuć ok. 200 kcal dziennie.' }
  }
  if (pct < -1) return { ico: 'warn', cls: 'warn', title: 'Za szybko w dół', text: 'Ponad 1 % wagi na tydzień – duże ryzyko utraty mięśni i siły. Dorzuć trochę jedzenia.' }
  if (pct < -0.7) return { ico: 'bolt', cls: 'warn', title: 'Dość szybko', text: 'Szybciej niż trzeba, żeby budować mięśnie. Pilnuj białka i siły – jeśli ciężary spadają, zjedz trochę więcej.' }
  if (pct <= -0.2) return { ico: 'check', cls: 'good', title: 'Idealne tempo', text: 'Powoli w dół – tłuszcz schodzi, a mięśnie dalej mogą rosnąć. Trzymaj kalorie, białko i progres na treningu.' }
  if (pct <= 0.15) return { ico: 'pause', cls: '', title: 'Waga stoi', text: 'Jeśli siła rośnie, to może być rekompozycja (ubywa tłuszczu, przybywa mięśni). Jeśli stoi dłużej niż 3 tygodnie – ok. 100–200 kcal mniej albo więcej kroków.' }
  return { ico: 'up', cls: 'warn', title: 'Waga rośnie', text: 'Średnia idzie w górę. Sprawdź, czy kalorie się zgadzają.' }
})


async function add() { await askWeight() }
// cheat day: the next WATER_DAYS weigh-ins are mostly water – kept in the log, left out of averages and pace
const dayMs = d => new Date(d + 'T12:00').getTime()
const plusDays = (d, n) => iso(new Date(dayMs(d) + n * 864e5))
const cheatNow = computed(() => {
  const today = iso(new Date())
  const c = [...(prefs.cheatDays || [])].sort().reverse().find(d => d <= today && plusDays(d, WATER_DAYS) >= today)
  if (!c) return ''
  return (c === today ? 'Dziś' : fmtShort(c)) + ' – pomiary do ' + fmtShort(plusDays(c, WATER_DAYS)) + ' to głównie woda. Są w historii, ale nie liczą się do średniej i tempa.'
})
async function markCheat() {
  const today = iso(new Date())
  const opts = [0, 1, 2, 3].map(n => { const d = plusDays(today, -n); return { value: d, label: n === 0 ? t('Dziś') : n === 1 ? t('Wczoraj') : new Date(d + 'T12:00').toLocaleDateString(LOC(), { weekday: 'short' }), sub: fmtShort(d) } })
  const r = await ask({ icon: pizzaOutline, title: 'Cheat day', message: 'Po dużym, słonym jedzeniu waga skacze o 1–3 kg przez wodę. Pomiary przez ' + WATER_DAYS + ' kolejne dni zostaną w historii, ale nie zepsują średniej ani tempa.',
    choices: [{ key: 'd', label: 'Kiedy', value: today, options: opts }],
    date: { label: 'Inny dzień…', max: today, min: plusDays(today, -365), clears: 'd' },
    buttons: [{ text: 'Oznacz', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  const day = r.date && r.date <= today && r.date >= plusDays(today, -365) ? r.date : r.picks.d
  if (r.role !== 'ok' || !day) return
  const keep = (prefs.cheatDays || []).filter(d => d !== day && d >= plusDays(today, -365))
  setPref('cheatDays', [...keep, day].sort())
}
function unCheat() {
  const today = iso(new Date())
  setPref('cheatDays', (prefs.cheatDays || []).filter(d => !(d <= today && plusDays(d, WATER_DAYS) >= today)))
}
async function edit(p) {
  const r = await ask({ icon: scale, title: fmtDate(p.date), message: 'Popraw wagę albo usuń pomiar', input: { mode: 'decimal', step: 0.1, value: fmtKg(p.kg) },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, { text: 'Usuń pomiar', role: 'del', kind: 'danger' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'del') return delWeight(p.date)
  if (r.role !== 'ok') return
  const kg = parseKg(r.value)
  if (kg == null) return
  if (!(await okWeight(fromU(kg), p.date))) return edit({ ...p, kg })
  setWeight(p.date, fromU(kg))
}
async function paste() {
  const r = await ask({ icon: clipboardOutline, title: 'Wklej stare pomiary', message: 'Data i waga, np. „29.10 108,0”. Każdy pomiar w nowej linii albo po średniku. Ten sam dzień nadpisze stary pomiar.',
    input: { multi: true, placeholder: '29.10 108,0\n31.10 107,6' }, buttons: [{ text: 'Dodaj', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role !== 'ok') return
  const got = parseList(r.value)
  got.forEach(p => setWeight(p.date, p.kg))
  ask({ icon: scale, title: got.length ? `Dodano ${got.length} ${got.length === 1 ? 'pomiar' : got.length < 5 ? 'pomiary' : 'pomiarów'}` : 'Nic nie rozpoznałem',
    message: got.length ? '' : 'Wpisz np. „29.10 108,0” – dzień.miesiąc i waga.', buttons: [{ text: 'OK', role: 'ok', kind: 'primary' }] })
}

const cv = ref(null)
const histOpen = ref(false)
const bigOpen = ref(false)
let chart = null
// intake steps as vertical lines (full screen, "Kalorie" switch)
const steps = computed(() => [...(prefs.kcalLog || [])].sort((a, b) => a.from.localeCompare(b.from)).map(e => ({ x: dnum(e.from), kcal: e.kcal })))
function draw() {
  if (!cv.value || !shown.value.length) return
  chart?.destroy()
  chart = weightChart(cv.value, { pts: shown.value, all: list.value, P: P.value, goal: prefs.goalKg ? r1(toU(prefs.goalKg)) : null })
}
watch(shown, () => nextTick(draw))
onMounted(() => nextTick(draw))
// drawn while the page was still sliding in → draw again once it is on screen
// redraw when the panel gets its real width (tab switch, rotation)
let ro
onMounted(() => { if (window.ResizeObserver && cv.value?.parentElement) { ro = new ResizeObserver(() => draw()); ro.observe(cv.value.parentElement) } })
onBeforeUnmount(() => ro?.disconnect())
onBeforeUnmount(() => chart?.destroy())
</script>

<style scoped>
.k-warn { color: var(--app-bad); }
.w-sub { margin: -2px 20px 10px; color: var(--app-muted); font-size: 14px; }
.hero { padding: 14px 16px 12px; }
.hero .h-v { display: flex; gap: 10px; align-items: flex-start; padding-bottom: 12px; margin-bottom: 12px; border-bottom: 0.5px solid var(--app-line); }
.hero .h-v .v-ico { font-size: 22px; }
.hero .h-v b { font-size: 16px; }
.hero .h-v p { margin: 2px 0 0; color: var(--app-muted); font-size: 13.5px; line-height: 1.35; }
.hero .h-now small { display: block; font-size: 13px; color: var(--app-muted); }
.hero .h-now b { display: block; font-size: 38px; font-weight: 800; letter-spacing: -1px; line-height: 1.1; margin-top: 1px; }
.hero .h-now b i { font-style: normal; font-size: 18px; font-weight: 600; color: var(--app-muted); letter-spacing: 0; }
.hero .h-now p { margin: 2px 0 0; font-size: 13px; color: var(--app-muted); }
.stats4 { display: grid; grid-template-columns: repeat(3, 1fr); margin: 12px -8px 0; }
.stats4 > div { padding: 0 8px; min-width: 0; }
.stats4 > div + div { border-left: 0.5px solid var(--app-line); }
.stats4 small { display: block; font-size: 12px; color: var(--app-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.stats4 b { display: block; font-size: 18px; font-weight: 700; letter-spacing: -.3px; margin-top: 2px; white-space: nowrap; }
.stats4 b i { font-style: normal; font-size: 13px; color: var(--app-muted); font-weight: 600; }
.ok { color: var(--app-ok); }
.bad { color: var(--app-bad); }
.verdict .h-v { color: inherit; }
.verdict.good .h-v b { color: var(--app-ok); }
.verdict.warn .h-v b { color: #ff9500; }
.v-ico { font-size: 24px; line-height: 1.2; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 10px; letter-spacing: -.2px; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.leg { font-size: 12px; font-weight: 500; color: var(--app-muted); display: flex; align-items: center; gap: 5px; }
.leg .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--app-muted); }
.leg .ln { width: 14px; height: 3px; border-radius: 2px; background: var(--accent); margin-left: 6px; }
.chart-wrap { position: relative; height: 290px; }
.c-more { margin: 8px 0 0; width: 100%; padding: 10px; border-radius: 12px; background: color-mix(in srgb, var(--accent) 12%, transparent); color: var(--accent); font-weight: 600; font-size: 15px; display: flex; align-items: center; justify-content: center; gap: 6px; }
.kcal .k-intro { margin: 0 0 12px; font-size: 14px; color: var(--app-muted); line-height: 1.4; }
.soft-btn { background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); }
.kcal .k-two { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.kcal .k-two > * { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 10px 12px; border-radius: 12px; background: var(--app-field); border: 0; font: inherit; color: inherit; text-align: left; min-width: 0; }
.kcal .k-two small { font-size: 12.5px; color: var(--app-muted); }
.kcal .k-two b { font-size: 21px; font-weight: 700; letter-spacing: -.3px; white-space: nowrap; }
.kcal .k-two b i { font-style: normal; font-size: 13px; color: var(--app-muted); font-weight: 600; }
.kcal .k-two em { font-style: normal; font-size: 11.5px; color: var(--app-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.kcal .k-two button em { color: var(--accent); }
.kcal .k-pace { padding: 12px 0 4px; display: flex; align-items: center; gap: 10px; }
.kcal .k-pace small { font-size: 13px; color: var(--app-muted); flex: none; }
.kcal .k-advice { margin-top: 6px; padding: 12px 14px; border-radius: 14px; background: color-mix(in srgb, var(--accent) 14%, transparent); }
.kcal .k-advice b { font-size: 18px; color: var(--accent); }
.kcal .k-advice.same b { color: var(--app-ok); }
.kcal .k-advice p { margin: 3px 0 0; font-size: 14px; line-height: 1.35; }
.kcal .k-advice small { display: block; margin-top: 6px; font-size: 12px; color: var(--app-muted); line-height: 1.35; }
.kcal .k-hint { margin: 8px 0 2px !important; }
:is(.kcal, .prot) .k-note { margin: 10px 0 0; font-size: 12.5px; color: var(--app-muted); line-height: 1.4; }
:is(.kcal, .prot) .e-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 9px 0; border-top: 0.5px solid var(--app-line); }
.kcal .card-title + .e-row { border-top: 0; }
:is(.kcal, .prot) .e-row span { font-size: 14.5px; display: flex; flex-direction: column; }
:is(.kcal, .prot) .e-row small { font-size: 12px; color: var(--app-muted); margin-top: 1px; }
:is(.kcal, .prot) .e-row b { font-size: 16px; font-weight: 700; display: flex; flex-direction: column; align-items: flex-end; }
:is(.kcal, .prot) .e-row b i { font-style: normal; font-size: 12px; font-weight: 500; color: var(--accent); }
.kcal .e-row b i.k-pm { color: var(--app-muted); }
.kcal .e-row.prot { margin-top: 12px; padding-top: 11px; }
.kcal .e-row.prot b i { color: var(--app-muted); }
.kcal .e-row.prot b { white-space: nowrap; flex: none; }
.leg .ln.dash { background: repeating-linear-gradient(90deg, var(--accent) 0 4px, transparent 4px 7px); }
.c-note { margin: 8px 2px 0; font-size: 12px; color: var(--app-muted); line-height: 1.35; }
.est .e-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 9px 0; border-top: 0.5px solid var(--app-line); }
.est .card-title + .e-row, .est .e-how + .e-row { border-top: 0; }
.est .e-how { margin: -4px 0 4px; font-size: 13px; color: var(--app-muted); line-height: 1.4; }
.est .e-row span { font-size: 14.5px; display: flex; flex-direction: column; min-width: 0; }
.est .e-row small { font-size: 12px; color: var(--app-muted); margin-top: 1px; line-height: 1.3; }
.est .e-row b { font-size: 16px; font-weight: 700; text-align: right; flex: none; display: flex; flex-direction: column; align-items: flex-end; }
.est .e-row b i { font-style: normal; font-size: 12px; font-weight: 500; color: var(--app-muted); }
.est .e-row b.ok { color: var(--app-ok); } .est .e-row b.bad { color: var(--app-bad); }
.empty { color: var(--app-muted); text-align: center; padding: 28px 8px; line-height: 1.4; }
.btns { display: flex; flex-direction: column; gap: 10px; margin: 0 16px 16px; }
.btns.row2 { flex-direction: row; margin-bottom: 12px; }
.btns.row2 .primary-btn { flex: 1.8; }
.btns.row2 .btn { white-space: nowrap; font-size: 15px; padding-left: 10px; padding-right: 10px; gap: 6px; }
.btns.row2 .plain { flex: 1; }
.primary-btn { background: var(--accent); color: #fff; }
.btns ion-icon { font-size: 20px; }
.row { width: 100%; background: none; color: inherit; font: inherit; text-align: left; display: flex; justify-content: space-between; align-items: center; gap: 12px;
  padding: 11px 0; border: 0; border-top: 0.5px solid var(--app-line); min-height: 0; }
.card-title + .row { border-top: 0; }
.row::before { display: none; }
.r-left { display: flex; flex-direction: column; min-width: 0; }
.r-left b { font-size: 15px; font-weight: 600; }
.r-left span { font-size: 13px; color: var(--app-muted); }
.r-right { display: flex; align-items: baseline; gap: 4px; flex: none; }
.r-right b { font-size: 20px; font-weight: 700; }
.r-right small { color: var(--app-muted); }
.r-right small.ok { color: var(--app-ok); margin-right: 8px; }
.r-right small.bad { color: var(--app-bad); margin-right: 8px; }
.note { margin: 4px 22px 0; color: var(--app-muted); font-size: 13px; line-height: 1.4; }
.cheat { display: flex; align-items: center; gap: 12px; margin: 0 16px 10px; }
.cheat .c-ico { width: 34px; height: 34px; border-radius: 10px; flex: none; display: grid; place-items: center; font-size: 19px; color: #ff9500; background: color-mix(in srgb, #ff9500 16%, transparent); }
.cheat div { flex: 1; min-width: 0; }
.cheat b { font-size: 15px; }
.cheat p { margin: 2px 0 0; font-size: 13px; color: var(--app-muted); line-height: 1.35; }
.cheat .c-x { border: 0; background: var(--app-field); color: var(--ion-text-color); font: inherit; font-size: 13px; font-weight: 600; padding: 6px 10px; border-radius: 9px; flex: none; }
.wtag { color: #ff9500 !important; font-weight: 600; }
.wtag.odd { color: #ff3b30 !important; }
.hist-t { display: flex; align-items: center; gap: 8px; width: calc(100% - 32px); margin: 14px 16px 10px; padding: 13px 14px 13px 16px; border: 0; font: inherit; color: inherit; text-align: left; }
.hist-t span { flex: 1; display: flex; flex-direction: column; }
.hist-t b { font-size: 16px; }
.hist-t small { font-size: 13px; color: var(--app-muted); }
.hist-t .chev { color: var(--app-muted); font-size: 18px; transition: transform .2s; }
.hist-t.open .chev { transform: rotate(90deg); }
.goalcard { padding: 0; overflow: hidden; }
.goal { display: flex; align-items: center; gap: 8px; width: 100%; padding: 12px 15px; border: 0; background: none; color: inherit; font: inherit; text-align: left; }
.goal > span { font-size: 14px; color: var(--app-muted); flex: none; }
.goal > b { font-size: 15px; }
.goal > small { flex: 1; text-align: right; font-size: 13px; color: var(--app-muted); }
.goal .chev { color: var(--app-muted); font-size: 16px; }
.seg3 { flex: 1; display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; padding: 2px; border-radius: 10px; background: var(--app-field); }
.seg3 button { border: 0; padding: 7px 4px; border-radius: 8px; font: inherit; font-size: 14px; font-weight: 600; color: var(--ion-text-color); background: transparent; }
.seg3 button.on { background: var(--app-card); color: var(--accent); box-shadow: 0 1px 4px rgba(0,0,0,.12); }
.target { display: block; width: 100%; padding: 12px 15px 14px; border: 0; border-top: 0.5px solid var(--app-line); background: none; text-align: left; font: inherit; color: inherit; }
.t-top { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
.t-top b { font-size: 16px; font-weight: 700; white-space: nowrap; }
.t-top.t-empty { flex-direction: column; align-items: flex-start; gap: 2px; }
.t-top.t-empty span { text-align: left; }
.t-top span { font-size: 13px; color: var(--app-muted); text-align: right; }
.target .bar { height: 8px; border-radius: 4px; background: var(--app-field); margin: 9px 0 6px; overflow: hidden; }
.target .bar i { display: block; height: 100%; border-radius: 4px; background: linear-gradient(90deg, var(--accent-2, var(--accent)), var(--accent)); }
.target small { font-size: 13px; color: var(--app-muted); }
.det { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px 6px; margin: 0 16px 12px; padding: 13px 14px; }
.det div { display: flex; flex-direction: column; }
.det small { font-size: 12px; color: var(--app-muted); }
.det b { font-size: 18px; font-weight: 700; }
.det b i { font-style: normal; font-size: 13px; color: var(--app-muted); font-weight: 500; }
.det b.ok { color: var(--app-ok); } .det b.bad { color: var(--app-bad); }
.weeks .wk-row { display: grid; grid-template-columns: 1fr auto 64px; gap: 10px; align-items: baseline; padding: 9px 16px; border-top: 0.5px solid var(--app-line); font-size: 14.5px; }
.weeks .wk-row span { color: var(--app-muted); }
.weeks .wk-row small { text-align: right; font-weight: 600; color: var(--app-muted); }
.weeks .wk-row small.ok { color: var(--app-ok); } .weeks .wk-row small.bad { color: var(--app-bad); }
</style>
