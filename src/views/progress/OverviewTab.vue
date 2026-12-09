<template>
  <div>
    <!-- hero: strength since start + trend line, then the period numbers -->
    <div class="hero">
      <div class="tb-head"><span class="tb-ico"><ion-icon :icon="trendingUp" /></span><span class="tb-title">Siła od startu</span></div>
      <div class="h-top">
        <div>
          <b class="num">{{ signed(avgGain) }}</b>
          <span class="h-sub">{{ avgGain == null ? 'pojawi się po 2 treningach' : 'średnio ze wszystkich ćwiczeń' }}</span>
        </div>
        <svg v-if="trend.line" class="h-spark" viewBox="0 0 140 60" preserveAspectRatio="none" aria-hidden="true">
          <path :d="trend.area" class="a" /><path :d="trend.line" class="l" /><circle :cx="trend.x" :cy="trend.y" r="3.5" class="d" />
        </svg>
      </div>
      <div class="h-stats num">
        <div><b>{{ ov.workouts }}</b><small>treningi</small></div>
        <div><b>{{ ov.sets }}</b><small>serie</small></div>
        <div><b>{{ ov.prs }}</b><small>rekordy <Ico name="trophy" /></small></div>
        <div><b>{{ fmtTon(ov.vol) }}</b><small>objętość</small></div>
      </div>
    </div>

    <!-- monthly + yearly reports -->
    <div class="reps">
      <button v-for="r in reps" :key="r.kind" class="rep press" @click="router.push('/tabs/progress/report/' + r.kind + '/' + r.key)">
        <span class="rep-ico"><Ico name="chart" /></span>
        <span class="rep-t"><small>{{ r.kind === 'y' ? 'Raport roczny' : 'Raport miesięczny' }}</small><b>{{ r.label }}</b>
          <em class="num">{{ r.avg != null ? signed(r.avg) + ' · ' : '' }}{{ r.n }} {{ r.n === 1 ? 'trening' : 'tren.' }}</em></span>
      </button>
    </div>

    <!-- consistency: workouts per week -->
    <h3 class="section-title">Regularność</h3>
    <div class="card weeks">
      <div class="w-head">
        <div><b class="num">{{ wk[wk.length - 1].n }}</b><span> z {{ nPlans }} w tym tygodniu</span></div>
        <span class="w-avg num">śr. {{ wkAvg }} / tydz.</span>
      </div>
      <div class="w-bars" aria-hidden="true">
        <div v-for="w in wk" :key="w.from" class="w-col" :class="{ now: w.now, full: w.n >= nPlans }">
          <span class="w-n num">{{ w.n || '' }}</span>
          <i :style="{ height: Math.max(4, w.n / wkMax * 100) + '%' }"></i>
          <small class="num">{{ w.label }}</small>
        </div>
      </div>
    </div>

    <!-- newest records -->
    <template v-if="prs.length">
      <h3 class="section-title">Ostatnie rekordy</h3>
      <div class="ios-group prs">
        <button v-for="r in prs" :key="r.key + r.date" class="row press" @click="router.push('/exercise/' + r.day + '/' + r.i)">
          <span class="pr-ico" :style="{ '--c': COLORS[PLAN[r.day].key] }"><Ico name="trophy" /></span>
          <div class="grow">
            <b>{{ r.label || r.name }}</b>
            <span>{{ r.label ? r.name + ' · ' : '' }}{{ prDate(r.date) }}<template v-if="r.n > 1"> · {{ r.n }} {{ recWord(r.n) }} w tym okresie</template></span>
          </div>
          <div class="pr-val num">
            <b>{{ fmtVal(r.w, r.unit) }}<template v-if="r.unit === 'kg' && r.r"> × {{ r.r }}</template></b>
            <small v-if="r.kind === 'r'">więcej powt. · było × {{ r.prev }}</small>
            <small v-else-if="r.prev != null">{{ r.as ? 'pomoc ' : 'było ' }}{{ fmtVal(r.prev, r.unit) }}</small>
          </div>
        </button>
        <button class="row press all-prs" @click="router.push('/tabs/progress/records')">
          <div class="grow"><b>Wszystkie rekordy</b></div><ion-icon :icon="chevronForward" class="chev" />
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
// Postępy → Przegląd: strength since start + trend, workouts per week, newest records
import { computed } from 'vue'
import { useIonRouter, IonIcon } from '@ionic/vue'
import { trendingUp, chevronForward } from 'ionicons/icons'
import Ico from '../Ico.vue'
import { LOC } from '../../i18n'
import { PLAN, COLORS, fmtVal } from '../../plan'
import { state } from '../../store'
import { overview, recentPRs, weekly, strengthTrend, strengthGain, fmtTon } from '../../stats'
import { usePlans, signed } from './plans'
import { report, defaultMonth } from '../../report'

const props = defineProps({ period: Number }) // days, or null = all time
const router = useIonRouter()
const plans = usePlans()
const nPlans = computed(() => plans.value.length)
const avgGain = computed(() => { void state.sessions; return strengthGain() })
const ov = computed(() => { void state.sessions; return overview(props.period) })
const prs = computed(() => { void state.sessions; return recentPRs(5, props.period) })
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const reps = computed(() => {
  void state.sessions
  const m = defaultMonth(), y = String(new Date().getFullYear()), rm = report('m', m), ry = report('y', y)
  const [yy, mm] = m.split('-').map(Number)
  return [{ kind: 'm', key: m, label: cap(new Date(yy, mm - 1, 1).toLocaleDateString(LOC(), { month: 'long' })), avg: rm.avg, n: rm.workouts },
    { kind: 'y', key: y, label: y, avg: ry.avg, n: ry.workouts }]
})
const recWord = n => (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'rekordy' : 'rekordów')
const prDate = d => new Date(d + 'T12:00:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })
const wk = computed(() => { void state.sessions; return weekly(8) })
const wkMax = computed(() => Math.max(nPlans.value, ...wk.value.map(w => w.n)))
// average of the finished weeks since the first one with a workout
const wkAvg = computed(() => {
  const a0 = wk.value.slice(0, -1), f = a0.findIndex(x => x.n > 0), past = f < 0 ? [] : a0.slice(f)
  return past.length ? String(Math.round(past.reduce((a, w) => a + w.n, 0) / past.length * 10) / 10).replace('.', ',') : '–'
})
const trend = computed(() => {
  void state.sessions
  const v = strengthTrend(16)
  if (v.length < 2) return {}
  const lo = Math.min(...v), hi = Math.max(...v, lo + 1)
  const P = v.map((y, i) => [i / (v.length - 1) * 136 + 2, 54 - (y - lo) / (hi - lo) * 48])
  const line = P.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)).join(' ')
  return { line, area: line + ' L138 60 L2 60 Z', x: P[P.length - 1][0], y: P[P.length - 1][1] }
})
</script>

<style scoped>
.hero { margin: 0 16px; padding: 16px 16px 14px; border-radius: var(--r-lg); color: var(--ion-text-color); background: color-mix(in srgb, var(--accent) 14%, var(--app-card)); }
.ion-palette-dark .hero { background: color-mix(in srgb, var(--accent) 22%, var(--app-card)); }
.h-top { display: flex; align-items: flex-end; gap: 12px; margin-top: 8px; }
.h-top > div { flex: none; display: flex; flex-direction: column; }
.h-top small { font-size: 13px; color: var(--app-muted); }
.h-top b { font-size: 44px; font-weight: 800; letter-spacing: -1px; line-height: 1.05; color: var(--accent); font-family: var(--num-font); }
.h-sub { font-size: 12px; color: var(--app-muted); }
.h-spark { flex: 1; height: 62px; min-width: 0; }
.h-spark .l { fill: none; stroke: var(--accent); stroke-width: 2.4; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.h-spark .a { fill: color-mix(in srgb, var(--accent) 12%, transparent); }
.h-spark .d { fill: var(--accent); }
.h-stats { display: grid; grid-template-columns: repeat(4, 1fr); margin-top: 14px; padding-top: 12px; border-top: 0.5px solid var(--app-line); }
.h-stats div { display: flex; flex-direction: column; align-items: center; }
.h-stats b { font-size: 19px; font-weight: 700; letter-spacing: -.2px; white-space: nowrap; font-family: var(--num-font); }
.h-stats small { font-size: 11.5px; color: var(--app-muted); }
.reps { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; margin: 12px 16px 0; }
.rep { display: flex; align-items: center; gap: 10px; padding: 12px; border: var(--app-card-border, 0); border-radius: var(--r-md); background: var(--app-card); box-shadow: var(--app-shadow); font: inherit; color: var(--ion-text-color); text-align: left; min-width: 0; }
.rep-ico { width: 34px; height: 34px; border-radius: 10px; flex: none; display: grid; place-items: center; font-size: 17px; color: var(--accent); background: color-mix(in srgb, var(--accent) 16%, transparent); }
.rep-t { display: flex; flex-direction: column; min-width: 0; }
.rep-t small { font-size: 11.5px; color: var(--app-muted); }
.rep-t b { font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rep-t em { font-style: normal; font-size: 12px; color: var(--accent); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.weeks { margin: 0 16px; padding: 14px 14px 10px; }
.w-head { display: flex; justify-content: space-between; align-items: baseline; }
.w-head b { font-size: 22px; font-weight: 700; color: var(--accent); }
.w-head span { font-size: 14px; color: var(--app-muted); }
.w-avg { font-size: 13px; }
.w-bars { position: relative; display: flex; gap: 6px; height: 120px; margin-top: 10px; }
.w-col { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 3px; }
.w-col i { width: 100%; max-width: 26px; border-radius: 6px 6px 3px 3px; background: color-mix(in srgb, var(--accent) 30%, transparent); max-height: calc(100% - 36px); }
.w-col.full i { background: color-mix(in srgb, var(--accent) 65%, transparent); }
.w-col.now i { background: var(--accent); }
.w-n { font-size: 11px; font-weight: 700; color: var(--app-muted); height: 14px; }
.w-col small { font-size: 10.5px; color: var(--app-muted); height: 14px; }
.w-col.now small { color: var(--accent); font-weight: 700; }
.prs .pr-ico { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-size: 19px; flex: none; background: linear-gradient(135deg, #ffe58a, #ffc93c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 35%, transparent); }
.prs .grow b { display: block; font-size: 15px; font-weight: 600; }
.prs .grow span { display: block; font-size: 12.5px; color: var(--app-muted); }
.pr-val { text-align: right; display: flex; flex-direction: column; align-items: flex-end; }
.pr-val b { font-size: 16px; font-weight: 800; white-space: nowrap; color: #d99a00; }
.ion-palette-dark .pr-val b { color: #ffc93c; }
.all-prs b { color: var(--accent); font-weight: 600; }
.all-prs .chev { color: var(--app-muted); }
.pr-val small { font-size: 11.5px; color: var(--app-muted); white-space: nowrap; }
</style>
