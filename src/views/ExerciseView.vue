<template>
  <ion-page>
    <ion-header :translucent="true">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button :default-href="'/progress/' + day" :text="t(plan?.name)" /></ion-buttons>
        <ion-title>{{ plan?.name }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content v-if="plan" :fullscreen="true">
      <div class="hero" :style="{ '--c': color }">
        <span class="badge">{{ plan?.name }} · ćwiczenie {{ (entry?.ex ?? 0) + 1 }}</span>
        <h1>{{ entry?.name }}<template v-if="entry?.label"> · {{ entry.label }}</template></h1>
        <p class="target">{{ target }}</p>
      </div>

      <div class="stats wrap2">
        <div><span>Rekord</span><b class="num">{{ pts.length ? fmtNum(best) : '–' }}<small v-if="pts.length"> {{ UNITS[unit].short }}</small></b></div>
        <div><span>Ostatnio</span><b class="num">{{ pts.length ? fmtNum(last) : '–' }}<small v-if="pts.length"> {{ UNITS[unit].short }}</small></b></div>
        <div><span>Od startu</span><b class="num" :class="{ up: better > 0, down: better < 0 }">{{ realPts.length > 1 ? (diff > 0 ? '+' : diff < 0 ? '−' : '') + fmtNum(Math.abs(diff)) : '–' }}<small v-if="realPts.length > 1"> {{ UNITS[unit].short }}</small></b></div>
        <div><span>Treningów</span><b class="num">{{ pts.length }}</b></div>
      </div>

      <!-- the exercise's best set ever (records themselves live in the workout, its summary and the share picture) -->
      <div v-if="bestSet" class="card best-set">
        <div class="card-title">Najlepsza seria</div>
        <div class="bs-row">
          <div><b class="num">{{ bestSet.main }}</b><span>{{ fmtShort(bestSet.date) }}</span></div>
          <div v-if="bestSet.e1"><b class="num">{{ bestSet.e1 }}</b><span>szacunkowo na 1 powtórzenie</span></div>
          <div v-if="tested" class="tested"><b class="num">{{ fmtW(tested.last.kg) }}</b><span>test maksów {{ fmtShort(tested.last.date) }}</span></div>
        </div>
      </div>

      <div class="card chart-card">
        <div class="card-title">{{ UNITS[unit].best }}</div>
        <div v-show="pts.length" class="chart-wrap"><canvas ref="cv"></canvas></div>
        <div v-if="!pts.length" class="empty">Jeszcze nie ma zapisów dla tego ćwiczenia.<br>Pojawią się po pierwszym treningu {{ plan?.name }}.</div>
      </div>

      <div class="card" v-if="rows.length">
        <div class="card-title">Wszystkie treningi</div>
        <div class="row" v-for="r in rows" :key="r.id">
          <div class="r-left">
            <b class="num">{{ fmtDate(r.date) }}</b>
            <span class="num">{{ r.sets }}</span>
          </div>
          <div class="r-right num">
            <span v-if="r.pr" class="pr-tag">REKORD</span>
            <b>{{ fmtNum(r.w) }}</b><small>{{ UNITS[unit].short }}<template v-if="r.r"> × {{ r.r }}</template></small>
          </div>
        </div>
      </div>
      <div style="height: 24px"></div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { recordsOf } from '../stats'
import { t } from '../i18n'
import { computed, ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { IonPage, IonHeader, IonToolbar, IonTitle, IonContent, IonButtons, IonBackButton, onIonViewDidEnter } from '@ionic/vue'
import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip } from 'chart.js'
import { PLAN, FREE, COLORS, UNITS, entriesOf, fmtNum, isAssisted } from '../plan'
import { extraGroups } from '../stats'
import { toU, fmtW } from '../units'
import { maxBoard } from '../maxtest'
import { state, sorted, fmtDate, fmtShort } from '../store'

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip)

const route = useRoute()
// Ionic keeps this page alive under the next one: keep the last valid params, so it never renders with another route's params
const day = ref(+route.params.day)
const i = ref(+route.params.i)
watch(() => [route.params.day, route.params.i], ([d, k]) => { if (d != null && k != null && PLAN[+d]) { day.value = +d; i.value = +k } })
const plan = computed(() => PLAN[day.value])
// day −1 = an exercise only ever added during workouts (stats.js extraGroups)
const entry = computed(() => { void state.sessions; return plan.value ? (day.value === FREE ? extraGroups()[i.value] : entriesOf(day.value, 'all')[i.value]) || null : null })
const name = computed(() => entry.value?.key)
const tested = computed(() => maxBoard.value[name.value] || null) // real 1RM from a max test (kept apart from workouts)
const target = computed(() => entry.value?.target)
const unit = computed(() => entry.value?.unit || 'kg')
const color = computed(() => COLORS[plan.value?.key] || '#2f4bd8')
const as = computed(() => !!entry.value && isAssisted(entry.value)) // assisted: less help = better

// oldest -> newest, one point per workout: heaviest ticked set
const pts = computed(() => {
  void state.sessions
  const out = []
  const cv = v => (unit.value === 'kg' ? toU(v) : v) // kg exercises in the shown unit (kg or lb)
  sorted().slice().reverse().forEach(s => {
    const done = (s.ex?.[name.value] || []).filter(x => x.d && x.w != null && x.t !== 'w')
    if (!done.length) return
    out.push({ id: s.id, date: s.date, dl: !!s.deload || !!s.ramp?.[name.value], w: cv(as.value ? Math.min(...done.map(x => x.w)) : Math.max(...done.map(x => x.w))), sets: done.map(x => fmtNum(cv(x.w)) + (x.r ? ' × ' + x.r : '')).join(' · ') })
  })
  // records: the same rule as the workout pop-up (heavier, or more reps at a weight done before)
  const recIds = new Set(entry.value ? recordsOf(name.value, entry.value).map(e => e.id) : [])
  out.forEach(p => { p.pr = recIds.has(p.id) })
  return out
})
const rows = computed(() => pts.value.slice().reverse())
// heaviest working set (assisted: least help) with the most reps at it; kg also the estimated 1-rep max (Epley)
const bestSet = computed(() => {
  void state.sessions
  let b = null, e1 = 0
  const sh = v => fmtNum(unit.value === 'kg' ? toU(v) : v) + ' ' + UNITS[unit.value].short
  for (const s of sorted()) for (const x of (s.ex?.[name.value] || [])) {
    if (!x.d || x.w == null || x.t === 'w') continue
    if (!b || (as.value ? x.w < b.w : x.w > b.w) || (x.w === b.w && (x.r || 0) > (b.r || 0))) b = { w: x.w, r: x.r, date: s.date }
    if (unit.value === 'kg' && !as.value && x.r && x.t !== 'd') e1 = Math.max(e1, x.w * (1 + x.r / 30))
  }
  if (!b) return null
  return { main: sh(b.w) + (unit.value === 'kg' && b.r ? ' × ' + b.r : ''), date: b.date, e1: e1 ? sh(Math.round(e1 * 2) / 2) : '' }
})
const best = computed(() => (as.value ? Math.min : Math.max)(...pts.value.map(p => p.w)))
const last = computed(() => pts.value[pts.value.length - 1]?.w)
// since the first workout, light weeks left out (lighter on purpose); for assisted pull-ups less help = better
const realPts = computed(() => pts.value.filter(p => !p.dl))
const diff = computed(() => (realPts.value.length ? realPts.value.at(-1).w - realPts.value[0].w : 0))
const better = computed(() => (as.value ? -diff.value : diff.value))

const cv = ref(null)
let chart = null
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()
function draw() {
  if (!cv.value || !pts.value.length) return
  const c = color.value, muted = css('--app-muted') || '#8a8a8e', line = css('--app-line') || 'rgba(0,0,0,.1)'
  const g = cv.value.getContext('2d').createLinearGradient(0, 0, 0, 260)
  g.addColorStop(0, c + '55'); g.addColorStop(1, c + '00')
  chart?.destroy()
  chart = new Chart(cv.value, {
    type: 'line',
    data: {
      labels: pts.value.map(p => fmtShort(p.date)),
      datasets: [{ data: pts.value.map(p => p.w), borderColor: c, backgroundColor: g, fill: true, tension: .3, borderWidth: 3,
        pointRadius: pts.value.map((p, k) => (k === pts.value.length - 1 ? 6 : p.pr ? 4.5 : 3)),
        pointBackgroundColor: pts.value.map(p => (p.pr ? '#ffc61a' : c)), pointBorderWidth: 0 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 450 },
      plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: x => fmtNum(x.parsed.y) + ' ' + UNITS[unit.value].short } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: muted, maxTicksLimit: 6, maxRotation: 0 } },
        y: { grid: { color: line }, border: { display: false }, ticks: { color: muted, maxTicksLimit: 5, callback: v => fmtNum(v) }, grace: '10%' }
      }
    }
  })
}
watch(pts, () => nextTick(draw))
onMounted(() => nextTick(draw))
onIonViewDidEnter(() => nextTick(draw))
onBeforeUnmount(() => chart?.destroy())
</script>

<style scoped>
.hero { margin: 12px 16px 12px; padding: 18px; border-radius: var(--r-lg); color: #fff;
  box-shadow: 0 10px 26px color-mix(in srgb, var(--c) 28%, transparent);
  background: linear-gradient(145deg, color-mix(in srgb, var(--c) 78%, #fff), var(--c) 55%, color-mix(in srgb, var(--c) 80%, #000)); }
.badge { font-size: 13px; font-weight: 600; opacity: .85; }
.hero h1 { margin: 4px 0 2px; font-size: 26px; font-weight: 700; line-height: 1.15; letter-spacing: -.3px; text-wrap: balance; }
.target { margin: 0; opacity: .9; font-weight: 500; font-size: 17px; }
.stats b.up { color: var(--app-ok); }
.stats b.down { color: var(--app-bad); }
.card { padding-bottom: 8px; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 10px; letter-spacing: -.2px; }
.chart-wrap { position: relative; height: 230px; }
.empty { color: var(--app-muted); text-align: center; padding: 28px 8px; line-height: 1.4; }
.row { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 11px 0; border-top: 0.5px solid var(--app-line); min-height: 0; }
.card-title + .row { border-top: 0; }
.row::before { display: none; }
.r-left { display: flex; flex-direction: column; min-width: 0; }
.r-left b { font-size: 15px; font-weight: 600; }
.r-left span { font-size: 13px; color: var(--app-muted); }
.r-right { display: flex; align-items: center; gap: 4px; flex: none; }
.r-right b { font-size: 20px; font-weight: 700; }
.r-right small { color: var(--app-muted); }
.r-right .pr-tag { margin-right: 4px; }
.best-set .bs-row { display: flex; gap: 24px; padding: 2px 0 4px; }
.best-set .bs-row div { display: flex; flex-direction: column; }
.best-set b { font-size: 24px; font-weight: 800; color: #d99a00; }
.ion-palette-dark .best-set b { color: #ffc93c; }
.best-set span { font-size: 12.5px; color: var(--app-muted); }
</style>
