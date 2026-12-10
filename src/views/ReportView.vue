<!-- Monthly / yearly report: numbers vs the period before, strength per body part on a figure, records, body -->
<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>{{ title }}</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> Postępy</button>
        <h1 class="t-large">{{ kind === 'y' ? 'Raport roczny' : 'Raport miesięczny' }}</h1>
      </header>
      <div class="page">
        <nav class="rtabs" role="tablist">
          <button role="tab" class="press" :class="{ on: kind === 'm' }" @click="setKind('m')">Miesiąc</button>
          <button role="tab" class="press" :class="{ on: kind === 'y' }" @click="setKind('y')">Rok</button>
        </nav>
        <div class="nav-row">
          <button class="nav-b press" @click="key = R.p.prev" aria-label="Poprzedni"><ion-icon :icon="chevronBack" /></button>
          <b>{{ title }}</b>
          <button class="nav-b press" :disabled="R.p.next > nowKey" @click="key = R.p.next" aria-label="Następny"><ion-icon :icon="chevronForward" /></button>
        </div>

        <div v-if="R.empty" class="card empty">
          <Ico name="dumbbell" />
          <b>{{ kind === 'y' ? 'W tym roku' : 'W tym miesiącu' }} nie było treningów</b>
          <span>Raport pojawi się po pierwszym zapisanym treningu.</span>
        </div>

        <template v-else>
          <!-- headline numbers vs the period before -->
          <div class="tab-banner hero">
            <div class="tb-head"><span class="tb-ico"><Ico name="chart" /></span><span class="tb-title">W liczbach</span><span class="tb-pill">{{ R.prev.workouts ? 'vs ' + prevLabel : (kind === 'y' ? 'pierwszy rok' : 'pierwszy miesiąc') }}</span></div>
            <div class="h-grid num">
              <div v-for="n in nums" :key="n.t"><b>{{ n.v }}</b><small>{{ n.t }}</small><em v-if="n.d" :class="n.dc">{{ n.d }}</em></div>
            </div>
          </div>

          <!-- strength per body part -->
          <h3 class="section-title">Siła</h3>
          <div class="card str">
            <div v-if="R.ex.length" class="s-top">
              <b class="num" :class="toneOf(R.avg)">{{ pct(R.avg) }}</b>
              <span>średnio na ćwiczenie<br><small class="num">w górę {{ R.up }} · w dół {{ R.down }} · z {{ R.ex.length }}</small></span>
            </div>
            <p v-else class="muted">Siła pojawi się, gdy zrobisz ćwiczenie co najmniej 3 razy (pierwsze 2 to dobieranie ciężaru; liczą się też te sprzed okresu).</p>
            <ReportBody v-if="R.ex.length" :muscles="R.muscles" />
            <p v-if="R.ex.length" class="legend"><i class="lg up"></i>mocniej <i class="lg flat"></i>bez zmian <i class="lg down"></i>słabiej · porównanie z {{ kind === 'y' ? 'początkiem roku' : 'początkiem miesiąca' }}</p>
          </div>
          <template v-if="R.ex.length">
            <div class="ios-group exl">
              <button v-for="e in exShown" :key="e.key" class="row press" @click="e.day != null && router.push('/exercise/' + e.day + '/' + e.i)">
                <div class="grow"><b>{{ e.name }}</b><span class="num">{{ e.unit === 'kg' && !e.as ? 'szacowany maks. na 1 powtórzenie: ' : e.as ? 'pomoc ' : '' }}{{ val(e.from, e.unit) }} → {{ val(e.to, e.unit) }}</span></div>
                <b class="num ex-p" :class="toneOf(e.pct)">{{ pct(e.pct) }}</b>
              </button>
            </div>
            <button v-if="R.ex.length > 6" class="more press" @click="allEx = !allEx">{{ allEx ? 'Pokaż mniej' : 'Wszystkie ćwiczenia (' + R.ex.length + ')' }}</button>
          </template>

          <!-- months of a year -->
          <template v-if="R.months">
            <h3 class="section-title">Treningi w miesiącach</h3>
            <div class="card months">
              <div v-for="(n, i) in R.months" :key="i" class="m-col">
                <span class="num">{{ n || '' }}</span><i :style="{ height: Math.max(3, n / mMax * 100) + '%' }" :class="{ best: n && n === mMax }"></i><small>{{ mName(i) }}</small>
              </div>
            </div>
          </template>

          <!-- records -->
          <h3 class="section-title">Rekordy <span class="cnt num">{{ R.records.length }}</span></h3>
          <div v-if="R.records.length" class="ios-group recs">
            <div v-for="r in R.records.slice(0, 6)" :key="r.name + r.date" class="row">
              <span class="pr-ico"><Ico name="trophy" /></span>
              <div class="grow"><b>{{ r.name }}</b><span class="num">{{ fmtShort(r.date) }}</span></div>
              <b class="num">{{ fmtVal(r.w, r.unit) }}<template v-if="r.unit === 'kg' && r.r"> × {{ r.r }}</template></b>
            </div>
          </div>
          <p v-else class="section-foot">Bez nowych rekordów – bywa, szczególnie w tygodniu lżejszym.</p>

          <!-- trainings done -->
          <h3 class="section-title">Treningi</h3>
          <div class="card plans">
            <span v-for="pl in R.plans" :key="pl.day" class="pchip" :style="{ '--c': COLORS[PLAN[pl.day]?.key] }"><b>{{ pl.name }}</b><i class="num">× {{ pl.n }}</i></span>
            <p class="p-foot num">{{ R.weeks }} {{ R.weeks === 1 ? 'tydzień' : R.weeks % 10 >= 2 && R.weeks % 10 <= 4 && (R.weeks % 100 < 10 || R.weeks % 100 >= 20) ? 'tygodnie' : 'tygodni' }} z treningiem · średnio {{ perWeek }} na tydzień</p>
          </div>

          <!-- body -->
          <template v-if="bodyW || bodyM.length">
            <h3 class="section-title">Ciało</h3>
            <div class="ios-group body">
              <div v-if="bodyW" class="row">
                <span class="sq" style="--c: #30b0c7"><Ico name="scale" /></span>
                <div class="grow"><b>Waga</b><span class="num">{{ fmtW(bodyW.from) }} → {{ fmtW(bodyW.to) }} {{ wu() }}</span></div>
                <b class="num" :class="{ dn: 'good', upw: 'bad' }[weightTone(bodyW.change)] || ''">{{ bodyW.change > 0 ? '+' : bodyW.change < 0 ? '−' : '±' }}{{ fmtW(Math.abs(bodyW.change)) }} {{ wu() }}</b>
              </div>
              <div v-for="m in bodyM" :key="m.id" class="row">
                <span class="sq" style="--c: #5ac8fa"><ion-icon :icon="resizeOutline" /></span>
                <div class="grow"><b>{{ m.name }}</b><span class="num">{{ cm(m.from) }} → {{ cm(m.to) }} cm</span></div>
                <b class="num" :class="m.up == null || !m.change ? '' : (m.change > 0) === m.up ? 'good' : 'bad'">{{ m.change > 0 ? '+' : m.change < 0 ? '−' : '±' }}{{ cm(Math.abs(m.change)) }} cm</b>
              </div>
            </div>
          </template>

          <button class="btn block share press" @click="story = true"><ion-icon :icon="imageOutline" /> Obrazek na story</button>
          <button class="btn block plain txt-share press" @click="share"><ion-icon :icon="shareOutline" /> Udostępnij jako tekst</button>
          <p v-if="msg" class="section-foot center">{{ msg }}</p>
        </template>
      </div>
    </ion-content>
    <StorySheet :open="story" :report="R" :title="title" @close="story = false" />
  </ion-page>
</template>

<script setup>
import { shareText } from '../files'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { chevronBack, chevronForward, shareOutline, resizeOutline, imageOutline } from 'ionicons/icons'
import StorySheet from './StorySheet.vue'
import Ico from './Ico.vue'
import ReportBody from './ReportBody.vue'
import { useScrolled } from '../useScrolled'
import { report, periodOf, thisMonth, defaultMonth } from '../report'
import { PLAN, COLORS, fmtVal } from '../plan'
import { fmtShort } from '../store'
import { fmtTon } from '../stats'
import { fmtW, wu } from '../units'
import { prefs, weightTone } from '../prefs'
import { LOC, t } from '../i18n'

const route = useRoute(), router = useRouter(), ionRouter = useIonRouter()
const goBack = () => (ionRouter.canGoBack() ? ionRouter.back() : ionRouter.navigate('/tabs/progress', 'back', 'replace'))
const { scrolled, onScroll } = useScrolled()

// Ionic keeps this page alive under others: read the params once, then move with the arrows
const kind = ref(route.params.kind === 'y' ? 'y' : 'm')
const key = ref(String(route.params.key || (kind.value === 'y' ? new Date().getFullYear() : defaultMonth())))
watch(() => route.params, p => { if (p.kind && String(route.path).includes('/report/')) { kind.value = p.kind === 'y' ? 'y' : 'm'; key.value = String(p.key) } })
const nowKey = computed(() => (kind.value === 'y' ? String(new Date().getFullYear()) : thisMonth()))
function setKind(k) { if (k === kind.value) return; kind.value = k; key.value = k === 'y' ? key.value.slice(0, 4) : (key.value.slice(0, 4) === String(new Date().getFullYear()) ? defaultMonth() : key.value + '-12') }

const R = computed(() => report(kind.value, key.value))
const cap = s => s.charAt(0).toUpperCase() + s.slice(1)
const label = (k, p) => (k === 'y' ? String(p.y) : cap(new Date(p.y, p.m - 1, 1).toLocaleDateString(LOC(), { month: 'long', year: 'numeric' })))
const title = computed(() => label(kind.value, R.value.p))
const prevLabel = computed(() => { const p = periodOf(kind.value, R.value.p.prev); return kind.value === 'y' ? String(p.y) : new Date(p.y, p.m - 1, 1).toLocaleDateString(LOC(), { month: 'long' }) })
const mName = i => new Date(2026, i, 1).toLocaleDateString(LOC(), { month: 'narrow' })
const mMax = computed(() => Math.max(1, ...(R.value.months || [0])))

const nf = computed(() => new Intl.NumberFormat(LOC(), { maximumFractionDigits: 1 }))
const pct = v => (v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '±') + nf.value.format(Math.abs(v)) + ' %')
const toneOf = v => (v == null ? '' : v > 0.5 ? 'good' : v < -0.5 ? 'bad' : 'flat')
const val = (v, unit) => fmtVal(unit === 'kg' ? Math.round(v * 2) / 2 : Math.round(v), unit)
const cm = v => nf.value.format(v)
const hours = m => (m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '') : m + ' min').trim()
function diff(a, b, f = x => x) {
  if (!R.value.prev.workouts) return null // nothing to compare with
  const d = a - b
  return { d: d === 0 ? '±0' : (d > 0 ? '+' : '−') + f(Math.abs(d)), dc: d > 0 ? 'good' : d < 0 ? 'bad' : '' }
}
const nums = computed(() => {
  const r = R.value, pv = r.prev
  return [
    { t: 'treningi', v: r.workouts, ...diff(r.workouts, pv.workouts) },
    { t: 'serie', v: r.sets, ...diff(r.sets, pv.sets) },
    { t: 'podniesione', v: fmtTon(r.vol), ...diff(r.vol, pv.vol, fmtTon) },
    { t: 'na siłowni', v: hours(r.mins), ...diff(r.mins, pv.mins, hours) }]
})
const perWeek = computed(() => nf.value.format(Math.round(R.value.workouts / Math.max(1, R.value.weeks) * 10) / 10))
const allEx = ref(false)
const exShown = computed(() => (allEx.value ? R.value.ex : [...R.value.ex.slice(0, 4), ...R.value.ex.slice(4).filter(e => e.pct < -0.5).slice(-2)].slice(0, 6)))
const bodyW = computed(() => (prefs.weightOn ? R.value.weight : null))
const bodyM = computed(() => (prefs.measuresOn ? R.value.measures : []))

const msg = ref(''), story = ref(false)
async function share() {
  const r = R.value, best = r.ex[0]
  const lines = ['Inch Up · ' + title.value,
    r.workouts + ' ' + t(r.workouts === 1 ? 'trening' : r.workouts % 10 >= 2 && r.workouts % 10 <= 4 && (r.workouts % 100 < 10 || r.workouts % 100 >= 20) ? 'treningi' : 'treningów') + ' · ' + r.sets + ' ' + t('serii') + ' · ' + fmtTon(r.vol),
    r.avg != null ? t('Siła') + ': ' + pct(r.avg) + ' (' + t('w górę') + ' ' + r.up + '/' + r.ex.length + ')' : '',
    t('Rekordy') + ': ' + r.records.length,
    best && best.pct > 0 ? t('Najwięcej') + ': ' + best.name + ' ' + pct(best.pct) : '',
    bodyW.value ? t('Waga') + ': ' + (bodyW.value.change > 0 ? '+' : '') + fmtW(bodyW.value.change) + ' ' + wu() : ''].filter(Boolean)
  const text = lines.join('\n')
  const res = await shareText(text)
  if (res === 'copied') msg.value = t('Skopiowano – wklej, gdzie chcesz')
  else if (res === 'failed') msg.value = t('Nie udało się udostępnić')
}
</script>

<style scoped>
.big-head.sub-page { padding-top: calc(env(safe-area-inset-top) + 6px); }
.back { display: inline-flex; align-items: center; gap: 2px; margin: 0 0 10px 10px; padding: 6px 8px; border: 0; background: none; font: inherit; font-size: 17px; color: var(--accent); }
.back ion-icon { font-size: 22px; }
.mb-back { position: absolute; left: 8px; bottom: 4px; width: 36px; height: 36px; border: 0; background: none; color: var(--accent); font-size: 24px; display: grid; place-items: center; pointer-events: auto; }
.mini-bar { pointer-events: none; }
.sub { margin: 2px 20px 0; color: var(--app-muted); font-size: 15px; }
.rtabs { display: flex; gap: 2px; margin: 4px 16px 10px; padding: 2px; border-radius: 9px; background: var(--app-field); }
.rtabs button { flex: 1; border: 0; padding: 7px 4px; border-radius: 7px; font: inherit; font-size: 14px; font-weight: 600; color: var(--ion-text-color); background: transparent; }
.rtabs button.on { background: var(--app-card); box-shadow: 0 2px 6px rgba(0,0,0,.12); }
.ion-palette-dark .rtabs button.on { background: #636366; }
.nav-row { display: flex; align-items: center; justify-content: space-between; margin: 0 16px 14px; }
.nav-row b { font-size: 17px; }
.nav-b { width: 38px; height: 38px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--accent); font-size: 20px; display: grid; place-items: center; }
.nav-b:disabled { opacity: .35; }
.empty { display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; padding: 28px 16px; color: var(--app-muted); font-size: 28px; }
.empty b { font-size: 16px; color: var(--ion-text-color); }
.empty span { font-size: 14px; }
.tb-title { font-weight: 700; font-size: 16px; flex: 1; }
.tb-pill { font-size: 12px; font-weight: 700; color: var(--accent); background: color-mix(in srgb, var(--accent) 16%, transparent); padding: 3px 9px; border-radius: 99px; }
.h-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 10px; margin-top: 14px; }
.h-grid div { display: flex; flex-direction: column; }
.h-grid b { font-size: 26px; font-weight: 800; line-height: 1.1; font-family: var(--num-font); }
.h-grid small { font-size: 13px; color: var(--app-muted); }
.h-grid em { font-style: normal; font-size: 12.5px; font-weight: 700; color: var(--app-muted); }
.good { color: var(--app-ok) !important; }
.bad { color: var(--app-bad) !important; }
.flat { color: #e89a00 !important; }
.str { padding-bottom: 10px; }
.s-top { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
.s-top > b { font-size: 34px; font-weight: 800; font-family: var(--num-font); }
.s-top span { font-size: 14px; line-height: 1.3; color: var(--app-muted); }
.s-top small { font-size: 12.5px; }
.legend { margin: 4px 0 0; font-size: 12px; color: var(--app-muted); text-align: center; }
.lg { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin: 0 4px 0 8px; vertical-align: -1px; }
.lg.up { background: var(--app-ok); } .lg.down { background: var(--app-bad); } .lg.flat { background: #ffb340; }
.muted { color: var(--app-muted); font-size: 14px; margin: 0; }
.exl .row .grow b { font-size: 15px; }
.ex-p { font-size: 16px; flex: none; }
.more { display: block; margin: 8px auto 0; border: 0; background: none; font: inherit; font-size: 15px; font-weight: 600; color: var(--accent); }
.months { display: flex; align-items: flex-end; gap: 4px; height: 130px; padding-top: 12px; }
.m-col { flex: 1; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 4px; }
.m-col span { font-size: 11px; font-weight: 700; color: var(--app-muted); min-height: 13px; }
.m-col i { width: 100%; max-width: 18px; border-radius: 5px; background: color-mix(in srgb, var(--accent) 35%, transparent); }
.m-col i.best { background: var(--accent); }
.m-col small { font-size: 11px; color: var(--app-muted); }
.cnt { font-size: 15px; color: var(--app-muted); margin-left: 4px; }
.pr-ico { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; background: color-mix(in srgb, #ffcc00 22%, transparent); color: #d9a400; flex: none; font-size: 15px; }
.plans { display: flex; flex-wrap: wrap; gap: 8px; }
.pchip { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border-radius: 99px; background: color-mix(in srgb, var(--c, var(--accent)) 16%, transparent); font-size: 14px; }
.pchip b { color: var(--c, var(--accent)); }
.pchip i { font-style: normal; font-weight: 700; }
.p-foot { width: 100%; margin: 4px 0 0; font-size: 13px; color: var(--app-muted); }
.body .sq { font-size: 16px; }
.share { margin: 20px 16px 0; width: calc(100% - 32px); background: var(--accent); color: var(--on-accent, #fff); font-weight: 700; }
.share ion-icon, .txt-share ion-icon { font-size: 20px; }
.txt-share { margin: 10px 16px 0; width: calc(100% - 32px); font-weight: 600; }
.center { text-align: center; }
</style>
