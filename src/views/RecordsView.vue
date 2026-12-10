<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>Najlepsze serie</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> Postępy</button>
        <h1 class="t-large">Najlepsze serie</h1>
        <p class="sub">{{ rows.length ? 'Najlepsza seria każdego ćwiczenia' : 'Pojawią się, gdy pobijesz swój wynik' }}</p>
      </header>
      <div class="page">
        <div class="seg">
          <button v-for="o in RANGES" :key="String(o.v)" class="press" :class="{ on: range === o.v }" @click="range = o.v">{{ o.t }}</button>
        </div>
        <p v-if="!shown.length" class="empty">{{ rows.length ? 'Brak nowych rekordów w tym okresie.' : 'Rekord = cięższy ciężar niż kiedykolwiek albo więcej powtórzeń na ciężarze, który już był. Pierwszy raz się nie liczy.' }}</p>
        <div v-else class="ios-group recs">
          <button v-for="r in shown" :key="r.key" class="row press" @click="r.day != null && router.push('/exercise/' + r.day + '/' + r.i)">
            <span class="r-ico" :style="{ '--c': COLORS[PLAN[r.day]?.key] || 'var(--app-muted)' }"><Ico name="trophy" /></span>
            <div class="grow">
              <b>{{ r.label || r.name }}</b>
              <span>{{ r.label ? r.name + ' · ' : '' }}ostatni {{ prDate(r.last.date) }} · {{ r.last.kind === 'r' ? 'powtórzenia' : r.as ? 'mniej pomocy' : 'ciężar' }}</span>
              <span class="cnt">{{ count(r) }}</span>
            </div>
            <div class="r-val num">
              <small>najlepsza seria</small>
              <b>{{ fmtVal(r.best.w, r.unit) }}<template v-if="r.unit === 'kg' && r.best.r"> × {{ r.best.r }}</template></b>
            </div>
          </button>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
// Postępy → Rekordy: every exercise with a record, newest first – its best set ever and how many records
import { computed, ref } from 'vue'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { chevronBack } from 'ionicons/icons'
import Ico from './Ico.vue'
import { useScrolled } from '../useScrolled'
import { state, ui } from '../store'
import { prBoard } from '../stats'
import { PLAN, COLORS, fmtVal } from '../plan'
import { LOC } from '../i18n'

const router = useIonRouter()
const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/tabs/progress', 'back', 'replace'))
const { scrolled, onScroll } = useScrolled()
const RANGES = [{ v: 28, t: '4 tyg.' }, { v: 91, t: '3 mies.' }, { v: null, t: 'Wszystkie' }]
const range = ref(ui.period === 28 || ui.period === 91 ? ui.period : null)
const rows = computed(() => { void state.sessions; return prBoard(null) })
const inRange = computed(() => { void state.sessions; return new Map(prBoard(range.value).map(x => [x.key, x.n])) })
const shown = computed(() => (range.value == null ? rows.value : rows.value.filter(r => inRange.value.get(r.key) > 0)))
const word = n => (n === 1 ? 'rekord' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'rekordy' : 'rekordów')
function count(r) {
  if (range.value == null) return `${r.total} ${word(r.total)}`
  const n = inRange.value.get(r.key) || 0
  return `${n} ${word(n)} w tym okresie · ${r.total} w sumie`
}
const prDate = d => new Date(d + 'T12:00:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })
</script>

<style scoped>
.seg { display: flex; gap: 2px; margin: 2px 16px 14px; padding: 2px; border-radius: 9px; background: var(--app-field); }
.seg button { flex: 1; border: 0; padding: 7px 4px; border-radius: 7px; font: inherit; font-size: 14px; font-weight: 600; color: var(--ion-text-color); background: transparent; }
.seg button.on { background: var(--app-card); box-shadow: 0 2px 6px rgba(0,0,0,.12); }
.ion-palette-dark .seg button.on { background: #636366; }
.empty { margin: 8px 20px; font-size: 14px; color: var(--app-muted); line-height: 1.4; }
.r-ico { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; font-size: 19px; flex: none; background: linear-gradient(135deg, #ffe58a, #ffc93c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 35%, transparent); }
.recs .grow { min-width: 0; }
.recs .grow b { display: block; font-size: 15px; font-weight: 600; }
.recs .grow span { display: block; font-size: 12.5px; color: var(--app-muted); }
.recs .grow .cnt { color: #d99a00; font-weight: 600; }
.ion-palette-dark .recs .grow .cnt { color: #ffc93c; }
.r-val { text-align: right; display: flex; flex-direction: column; align-items: flex-end; flex: none; }
.r-val small { font-size: 11px; color: var(--app-muted); }
.r-val b { font-size: 16px; font-weight: 800; white-space: nowrap; color: #d99a00; }
.ion-palette-dark .r-val b { color: #ffc93c; }
</style>
