<!-- Test maksów: a separate 1-rep-max session. Setup → warm-up → attempts picked by feel → summary. Saved apart from
     workouts (src/maxtest.js), so it never changes the coach, records or streak. -->
<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>Test maksów</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> Trening</button>
        <h1 class="t-large">Test maksów</h1>
        <p class="sub">{{ test ? (lift ? 'W toku · ' + lift.name : 'Podsumowanie testu') : 'Sprawdź, ile podniesiesz na 1 powtórzenie' }}</p>
      </header>
      <div class="page mx">

        <!-- ===== setup ===== -->
        <template v-if="!test">
          <div class="card info">
            <div class="i-row"><ion-icon :icon="trophyOutline" /><div>
              <b>Jak to działa</b>
              <p>Apka szacuje Twój aktualny max z ostatnich serii, rozpisuje rozgrzewkę i pierwszą próbę (ok. 92% szacunku). Każdą następną próbę dobiera po tym, jak poszła poprzednia. Wynik zapisuje się osobno – nie zmienia planu, podpowiedzi ani rekordów.</p>
            </div></div>
            <p class="tip">Najlepiej co 8–12 tygodni, wypoczęty(-a), np. po lżejszym tygodniu. Testuj 1–3 ćwiczenia wielostawowe na raz.</p>
          </div>
          <div v-if="paused" class="card warn"><ion-icon :icon="medkitOutline" /><span>Masz teraz przerwę lub kontuzję – test maksów odradzamy, dopóki nie wrócisz do normalnych treningów.</span></div>

          <div class="sec-t">Wybierz ćwiczenia</div>
          <div class="ios-group pick">
            <button v-for="c in shown" :key="c.key" class="row press" :class="{ on: chosen.has(c.key) }" @click="toggle(c)">
              <span class="chk"><ion-icon v-if="chosen.has(c.key)" :icon="checkmark" /></span>
              <div class="grow"><b>{{ c.name }}</b>
                <span v-if="c.est">{{ estTxt(c) }}</span>
                <span v-else class="muted">brak serii z ostatnich tygodni – wpiszesz swój szacunek</span>
              </div>
              <b v-if="c.est" class="num est">~{{ fmtW(Math.round(c.est.kg)) }} <small>{{ wu() }}</small></b>
            </button>
            <div v-if="!cands.length" class="row empty">Zrób kilka treningów z ciężarami, a apka oszacuje Twoje maksy.</div>
          </div>
          <button v-if="cands.length > shown.length" class="more press" @click="all = true">Pokaż wszystkie ({{ cands.length }})</button>
          <p v-if="chosen.size > 3" class="note">Więcej niż 3 ćwiczenia w jednym teście – kolejne zrobisz już zmęczony(-a), wynik może być niższy.</p>

          <button class="go press" :disabled="!chosen.size" @click="begin">Zacznij test<template v-if="chosen.size"> ({{ chosen.size }})</template></button>
          <p class="legal-n">Test robisz na własne ryzyko. <a href="#/legal/health">Zdrowie i bezpieczeństwo</a></p>

          <template v-if="done.length">
            <div class="sec-t">Twoje maksy</div>
            <div class="ios-group">
              <div v-for="(m, k) in board" :key="k" class="row"><div class="grow"><b>{{ m.name }}</b><span>ostatni test {{ fmtShort(m.last.date) }}<template v-if="m.best.kg > m.last.kg"> · najlepszy {{ fmtW(m.best.kg) }} {{ wu() }}</template></span></div><b class="num est">{{ fmtW(m.last.kg) }} <small>{{ wu() }}</small></b></div>
            </div>
            <div class="sec-t">Historia testów</div>
            <div class="ios-group">
              <button v-for="t in done" :key="t.id" class="row press hist" @click="delAsk(t)">
                <div class="grow"><b>{{ fmtDate(t.date) }}</b><span class="h-l"><span v-for="(l, k) in t.lifts" :key="k"><i>{{ l.name }}</i> <em class="num">{{ l.best ? fmtW(l.best) + ' ' + wu() : '–' }}</em></span></span></div>
                <ion-icon :icon="trashOutline" class="chev" />
              </button>
            </div>
          </template>
        </template>

        <!-- ===== running: one lift at a time ===== -->
        <template v-else-if="lift">
          <div class="steps"><span v-for="(l, i) in test.lifts" :key="i" :class="{ on: i === li, ok: l.done }">{{ +i + 1 }}</span></div>
          <div class="card lift-h">
            <b>{{ lift.name }}</b>
            <span>Szacowany max ~{{ fmtW(Math.round(lift.est)) }} {{ wu() }}<template v-if="lift.best"> · dziś zaliczone {{ fmtW(lift.best) }} {{ wu() }}</template></span>
          </div>

          <!-- warm-up -->
          <div v-if="!lift.att.length" class="card warm">
            <div class="card-title">Rozgrzewka <small>– spokojnie, bez zmęczenia</small></div>
            <button v-for="(s, i) in plan.warm" :key="i" class="w-row press" :class="{ done: i < lift.warm }" @click="tickWarm(i)">
              <span class="chk"><ion-icon v-if="i < lift.warm" :icon="checkmark" /></span>
              <b class="num">{{ fmtW(s.w) }} {{ wu() }} × {{ s.r }}</b>
              <span class="pl">{{ platesOf(s.w) }}</span>
            </button>
            <p class="tip">Przerwa {{ mins(plan.warm[0]?.rest || 90) }}–{{ mins(REST.warmLast) }} między seriami, przed pierwszą próbą {{ mins(plan.rest) }}.</p>
          </div>

          <!-- the attempt -->
          <div class="card att" :class="{ ready: lift.warm >= plan.warm.length || lift.att.length }">
            <div class="card-title">Próba {{ lift.att.length + 1 }}</div>
            <p class="why">{{ whyTxt }}</p>
            <div class="w-big">
              <button class="press" aria-label="Mniej" @click="adj(-1)"><ion-icon :icon="remove" /></button>
              <b class="num">{{ fmtW(w) }}<small> {{ wu() }}</small></b>
              <button class="press" aria-label="Więcej" @click="adj(1)"><ion-icon :icon="add" /></button>
            </div>
            <p v-if="platesOf(w)" class="pl c">{{ platesOf(w) }}</p>
            <template v-if="!feelFor">
              <div class="two">
                <button class="press ok" @click="feelFor = true">Zaliczone</button>
                <button class="press bad" @click="miss">Nie wyszło</button>
              </div>
            </template>
            <template v-else>
              <p class="q">Jak poszło?</p>
              <div class="three">
                <button class="press" @click="made('easy')"><b>Lekko</b><span>zostało 2+ w zapasie</span></button>
                <button class="press" @click="made('mid')"><b>Średnio</b><span>ok. 1 w zapasie</span></button>
                <button class="press" @click="made('hard')"><b>Ciężko</b><span>na granicy</span></button>
              </div>
              <button class="link press" @click="feelFor = false">Wróć</button>
            </template>
          </div>

          <div v-if="lift.att.length" class="card list">
            <div class="card-title">Próby</div>
            <div v-for="(a, i) in lift.att" :key="i" class="a-row num"><span>{{ +i + 1 }}.</span><b>{{ fmtW(a.w) }} {{ wu() }}</b><span :class="a.ok ? 'okc' : 'badc'">{{ a.ok ? FEEL[a.feel] || 'zaliczone' : 'nie wyszło' }}</span></div>
            <button class="link press" @click="undo">Cofnij ostatnią próbę</button>
          </div>

          <button class="go press" :class="{ soft: !nxt.end }" @click="endCur">{{ li < test.lifts.length - 1 ? 'Zakończ to ćwiczenie – następne' : 'Zakończ ćwiczenie' }}</button>
          <button class="link press stop" @click="quit">Przerwij test</button>
        </template>

        <!-- ===== summary ===== -->
        <template v-else>
          <div class="card sum">
            <div class="card-title">Wyniki</div>
            <div v-for="(l, i) in test.lifts" :key="i" class="s-row">
              <div class="grow"><b>{{ l.name }}</b><span>{{ l.att.length ? cnt(l.att.length, 'próba', 'próby', 'prób') + ' · szacunek ' + fmtW(Math.round(l.est)) + ' ' + wu() : 'bez prób' }}</span></div>
              <div class="r"><b class="num">{{ l.best ? fmtW(l.best) + ' ' + wu() : '–' }}</b>
                <small v-if="l.best && prevOf(l)" :class="l.best > prevOf(l) ? 'okc' : ''">{{ diffTxt(l.best - prevOf(l)) }} od ostatniego testu</small>
                <small v-else-if="l.best" :class="l.best >= l.est ? 'okc' : ''">{{ diffTxt(l.best - l.est) }} od szacunku</small></div>
            </div>
          </div>
          <button class="go press" @click="save">Zapisz test</button>
          <button class="link press stop" @click="quit">Odrzuć test</button>
        </template>
      </div>
    </ion-content>
    <RestBar v-if="rest.end.value" :rest="rest" style="--c: #ff9f0a; --c-ink: #d97a00" />
  </ion-page>
</template>

<script setup>
import { computed, ref, watch, onMounted } from 'vue'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { chevronBack, checkmark, trophyOutline, medkitOutline, trashOutline, add, remove, warningOutline } from 'ionicons/icons'
import { useScrolled } from '../useScrolled'
import { state, fmtDate, fmtShort } from '../store'
import { historyGroups } from '../stats'
import { barOf, platesPerSide, PLATES, fmtNum } from '../plan'
import { fmtW, wu, toU, fromU, barU, plateSetU, isLb, LB } from '../units'
import { stepOnLadder, ladder } from '../gear'
import { currentPause } from '../pause'
import { ask } from '../dialog'
import { cnt } from '../plural'
import { t as tr } from '../i18n'
import { mxstate, initMaxtests, estimate, testable, planFor, nextAttempt, roundW, openTest, doneTests, maxBoard, startTest, addAttempt,
  undoAttempt, setWarm, endLift, finishTest, delTest, testOrder, acked, ack, REST } from '../maxtest'
import RestBar from './workout/RestBar.vue'
import { useRest } from './workout/useRest'
import { unlockAudio } from './workout/beep'

const { scrolled, onScroll } = useScrolled()
const ionRouter = useIonRouter()
const goBack = () => (ionRouter.canGoBack() ? ionRouter.back() : ionRouter.navigate('/tabs/train', 'back', 'replace'))
const rest = useRest()
onMounted(() => initMaxtests())

const FEEL = { easy: 'lekko', mid: 'średnio', hard: 'ciężko' }
const mins = s => (s % 60 ? fmtNum(Math.round(s / 6) / 10) : s / 60) + ' min'
const diffTxt = d => (d > 0 ? '+' : d < 0 ? '−' : '±') + fmtW(Math.abs(d)) + ' ' + wu()
const paused = computed(() => !!currentPause())

// ---------- setup ----------
const cands = computed(() => {
  void state.sessions; void mxstate.entries
  const seen = new Set(), out = []
  for (const { g } of historyGroups()) {
    if (!testable(g) || seen.has(g.key)) continue
    seen.add(g.key)
    out.push({ key: g.key, name: g.label ? g.name + ' · ' + g.label : g.name, est: estimate(g.key, state.sessions) })
  }
  return out.sort((a, b) => (Number(!!b.est) - Number(!!a.est)) || testOrder({ name: a.name, est: a.est?.kg }, { name: b.name, est: b.est?.kg }))
})
const all = ref(false)
const shown = computed(() => (all.value ? cands.value : cands.value.slice(0, 8)))
const chosen = ref(new Map()) // key → est kg
const estTxt = c => {
  const e = c.est
  if (!e.from) return 'z testu ' + fmtShort(e.test.date)
  return 'z ' + fmtW(e.from.w) + ' ' + wu() + ' × ' + e.from.r + (e.from.q ? ' (' + e.from.q + ' w zapasie)' : '') + ', ' + fmtShort(e.from.date) + (e.stale ? ' – dawno, szacunek mniej pewny' : e.reps > 6 ? ' – szacunek z wielu powtórzeń, mniej dokładny' : '')
}
async function toggle(c) {
  const m = new Map(chosen.value)
  if (m.has(c.key)) { m.delete(c.key); chosen.value = m; return }
  let kg = c.est?.kg
  if (!kg) {
    const r = await ask({ icon: trophyOutline, color: '#ff9f0a', title: 'Twój szacowany max', message: 'Ile, jak myślisz, podniesiesz na 1 powtórzenie w ćwiczeniu ' + tr(c.name) + '? Lepiej wpisać trochę za mało niż za dużo.',
      input: { mode: 'decimal', step: 2.5, placeholder: wu() }, buttons: [{ text: 'Dodaj', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
    const v = parseFloat(String(r.value || '').replace(',', '.'))
    if (r.role !== 'ok' || !(v > 0)) return
    kg = fromU(v)
  }
  m.set(c.key, kg); chosen.value = m
}
async function begin() {
  if (!acked()) {
    const r = await ask({ icon: warningOutline, color: '#ff9f0a', title: 'Na własne ryzyko',
      message: 'Próba na 1 powtórzenie to najcięższy ciężar w treningu. Tylko dla osób od 18 lat. Rób ją tylko zdrowy(-a) i wypoczęty(-a), z dobrą techniką, z asekurantem albo na zabezpieczeniach (stojak, ograniczniki). Przy bólu przerwij. Ciężary to szacunki apki, nie polecenie – decyzję, co podnosisz, podejmujesz sam(a). Test robisz na własne ryzyko.',
      buttons: [{ text: 'Mam 18+, rozumiem, biorę to na siebie', role: 'ok', kind: 'primary' }, { text: 'Zdrowie i bezpieczeństwo', role: 'read', kind: 'soft' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
    if (r.role === 'read') { ionRouter.push('/legal/health'); return }
    if (r.role !== 'ok') return
    ack()
  }
  unlockAudio()
  const lifts = cands.value.filter(c => chosen.value.has(c.key)).map(c => ({ key: c.key, name: c.name, est: chosen.value.get(c.key) }))
  startTest(lifts.sort(testOrder))
  chosen.value = new Map()
}
const done = computed(() => { void mxstate.entries; return doneTests() })
const board = computed(() => maxBoard.value)
async function delAsk(t) {
  const r = await ask({ icon: trashOutline, color: '#ff3b30', title: 'Usunąć test z ' + fmtDate(t.date) + '?', message: 'Wyniki tego testu znikną z historii.',
    buttons: [{ text: 'Usuń', role: 'ok', kind: 'danger' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'ok') delTest(t.id)
}

// ---------- running ----------
/** @type {import('vue').ComputedRef<any>} */
const test = computed(() => { void mxstate.entries; return openTest() })
const li = computed(() => test.value ? test.value.lifts.findIndex(l => !l.done) : -1)
const lift = computed(() => (li.value >= 0 ? test.value.lifts[li.value] : null))
const g = computed(() => lift.value && { key: lift.value.key, name: lift.value.name.split(' · ')[0], unit: 'kg' })
const plan = computed(() => (lift.value ? planFor(g.value, lift.value.est) : { warm: [], open: 0, rest: 180 }))
const nxt = computed(() => (lift.value ? nextAttempt({ ...lift.value, name: g.value.name }) : { w: 0, why: 'open', end: false }))
const w = ref(0), feelFor = ref(false)
watch(() => [li.value, lift.value?.att.length, nxt.value.w], () => { w.value = nxt.value.w; feelFor.value = false }, { immediate: true })

const WHY = {
  open: 'Pierwsza próba: ciężar, który zrobił(a)byś 2–3 razy. Powinna wejść bez problemu – jeśli nie, weź mniej albo zakończ.',
  easy: 'Poszło lekko – większy skok.', mid: 'Poszło średnio – mniejszy skok.',
  hard: 'Było na granicy – to prawdopodobnie Twój max. Możesz zakończyć albo spróbować minimalnie więcej.',
  back: 'Nie wyszło – spróbuj trochę lżej.', split: 'Nie wyszło – spróbuj ciężaru pomiędzy ostatnią zaliczoną a tą.',
  done: 'Nie wyszło – Twój max to ostatnia zaliczona próba. Zakończ to ćwiczenie.'
}
const whyTxt = computed(() => (lift.value?.att.length >= 5 && !nxt.value.end ? 'To już 5 prób – kolejne zwykle wychodzą słabiej. ' : '') + WHY[nxt.value.why])

function adj(dir) {
  const G = g.value
  if (ladder(G)) { w.value = stepOnLadder(G, w.value, dir) ?? w.value; return }
  const st = isLb() ? 5 / LB : 2.5
  w.value = Math.max(st, roundW(G, w.value + dir * st))
}
function platesOf(kg) {
  const bar = barU(barOf(g.value?.name || ''))
  const v = toU(kg)
  if (bar == null || !(v > bar)) return bar != null && v === bar ? 'pusty gryf' : ''
  return 'na stronę: ' + platesPerSide(v, bar, plateSetU(PLATES)).map(fmtNum).join(' + ')
}
function tickWarm(i) {
  const n = i < lift.value.warm ? i : i + 1
  setWarm(test.value, li.value, n)
  if (n > i) rest.start(n >= plan.value.warm.length ? plan.value.rest : plan.value.warm[i].rest)
}
function made(feel) { addAttempt(test.value, li.value, w.value, true, feel); rest.start(plan.value.rest) }
function miss() { addAttempt(test.value, li.value, w.value, false); rest.start(plan.value.rest) }
function undo() { undoAttempt(test.value, li.value); rest.stop() }
function endCur() { rest.stop(); endLift(test.value, li.value) }
const prevOf = l => {
  const old = doneTests().flatMap(t => t.lifts.filter(x => x.key === l.key && x.best > 0).map(x => ({ d: t.date, kg: x.best })))
  return old.sort((a, b) => b.d.localeCompare(a.d))[0]?.kg || 0
}
function save() { finishTest(test.value); rest.stop() }
async function quit() {
  const r = await ask({ icon: trashOutline, color: '#ff3b30', title: 'Odrzucić ten test?', message: 'Próby z tego testu nie zostaną zapisane.',
    buttons: [{ text: 'Odrzuć', role: 'ok', kind: 'danger' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'ok') { rest.stop(); delTest(test.value.id) }
}
</script>

<style scoped>
.mx { --c: #ff9f0a; padding-bottom: 120px; }
.sec-t { margin: 18px 32px 6px; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: .3px; color: var(--app-muted); }
.info .i-row { display: flex; gap: 12px; }
.info .i-row > ion-icon { font-size: 26px; color: var(--c); flex: none; margin-top: 2px; }
.info b { font-size: 16px; }
.info p { margin: 4px 0 0; font-size: 14px; line-height: 1.4; color: var(--app-muted); }
.tip { margin: 10px 0 0; font-size: 13px; line-height: 1.4; color: var(--app-muted); }
.warn { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; line-height: 1.4; }
.warn ion-icon { font-size: 22px; color: #ff3b30; flex: none; }
.row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 16px; border: 0; background: none; font: inherit; color: inherit; text-align: left; border-top: 0.5px solid var(--app-line); }
.row:first-child { border-top: 0; }
.row .grow { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.row .grow b { font-size: 15.5px; font-weight: 600; }
.row .grow span { font-size: 12.5px; color: var(--app-muted); line-height: 1.35; }
.row .muted { font-style: italic; }
.h-l { display: flex; flex-wrap: wrap; column-gap: 10px; }
.h-l i, .h-l em { font-style: normal; }
.h-l em { font-weight: 700; color: var(--ion-text-color); }
.row.empty { color: var(--app-muted); font-size: 14px; }
.est { font-size: 17px; font-weight: 800; white-space: nowrap; }
.est small { font-size: 12px; color: var(--app-muted); font-weight: 600; }
.chk { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--app-line); display: grid; place-items: center; flex: none; color: #fff; font-size: 16px; }
.on .chk, .w-row.done .chk { background: var(--c); border-color: var(--c); }
.chev { color: var(--app-muted); }
.more { display: block; margin: 8px auto 0; border: 0; background: none; color: var(--c-ink, #d97a00); font: inherit; font-weight: 600; font-size: 14.5px; }
.note { margin: 10px 24px 0; font-size: 13px; color: var(--app-muted); }
.go { display: block; width: calc(100% - 32px); margin: 16px 16px 0; border: 0; border-radius: 14px; padding: 15px; font: inherit; font-size: 17px; font-weight: 700; background: var(--c); color: #fff; }
.go:disabled { opacity: .4; }
.go.soft { background: var(--app-field); color: var(--ion-text-color); }
.legal-n { text-align: center; font-size: 12.5px; color: var(--app-muted); margin: 8px 16px 0; }
.legal-n a { color: var(--c-ink, #d97a00); }
.link { display: block; margin: 10px auto 0; border: 0; background: none; font: inherit; font-size: 14.5px; font-weight: 600; color: var(--app-muted); }
.link.stop { margin-top: 14px; color: var(--app-bad); }
.steps { display: flex; gap: 6px; justify-content: center; margin: 0 0 10px; }
.steps span { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700; background: var(--app-field); color: var(--app-muted); }
.steps span.on { background: var(--c); color: #fff; }
.steps span.ok { background: #34c759; color: #fff; }
.lift-h { display: flex; flex-direction: column; gap: 2px; }
.lift-h b { font-size: 19px; }
.lift-h span { font-size: 13.5px; color: var(--app-muted); }
.card-title small { font-weight: 500; color: var(--app-muted); text-transform: none; }
.w-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 0; border: 0; border-top: 0.5px solid var(--app-line); background: none; font: inherit; color: inherit; text-align: left; }
.w-row b { font-size: 16px; }
.w-row.done b { color: var(--app-muted); text-decoration: line-through; }
.pl { margin-left: auto; font-size: 12.5px; color: var(--app-muted); }
.pl.c { text-align: center; margin: 4px 0 0; }
.att { border: 2px solid transparent; }
.att.ready { border-color: var(--c); }
.why { margin: 2px 0 8px; font-size: 14px; line-height: 1.4; color: var(--app-muted); }
.w-big { display: flex; align-items: center; justify-content: center; gap: 18px; }
.w-big b { font-size: 42px; font-weight: 800; letter-spacing: -1px; min-width: 150px; text-align: center; }
.w-big small { font-size: 18px; color: var(--app-muted); }
.w-big button { width: 48px; height: 48px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--ion-text-color); font-size: 22px; display: grid; place-items: center; }
.two, .three { display: grid; gap: 8px; margin-top: 14px; }
.two { grid-template-columns: 1fr 1fr; }
.three { grid-template-columns: 1fr 1fr 1fr; }
.two button, .three button { border: 0; border-radius: 14px; padding: 14px 6px; font: inherit; font-size: 16px; font-weight: 700; background: var(--app-field); color: var(--ion-text-color); }
.two .ok { background: #34c759; color: #fff; }
.two .bad { background: rgba(255, 59, 48, .14); color: var(--app-bad); }
.three button { display: flex; flex-direction: column; gap: 2px; font-size: 15px; }
.three span { font-size: 11.5px; font-weight: 500; color: var(--app-muted); }
.q { margin: 12px 0 0; text-align: center; font-weight: 700; }
.a-row { display: flex; gap: 10px; padding: 6px 0; border-top: 0.5px solid var(--app-line); font-size: 15px; }
.a-row span:last-child { margin-left: auto; font-size: 13.5px; }
.okc { color: var(--app-ok); }
.badc { color: var(--app-bad); }
.s-row { display: flex; gap: 10px; padding: 10px 0; border-top: 0.5px solid var(--app-line); }
.s-row .grow { flex: 1; display: flex; flex-direction: column; }
.s-row .grow span { font-size: 12.5px; color: var(--app-muted); }
.s-row .r { display: flex; flex-direction: column; align-items: flex-end; }
.s-row .r b { font-size: 20px; font-weight: 800; }
.s-row .r small { font-size: 12px; color: var(--app-muted); }
.s-row .r small.okc { color: var(--app-ok); }
</style>
