<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }" aria-hidden="true"><span>Postępy</span></div>
    <ion-content ref="content" :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head">
        <h1 class="t-large">Postępy</h1>
        <button v-if="tab !== 'plans'" class="sub per press" @click="pickPeriod">{{ periodLabel }}<ion-icon :icon="chevronDown" /></button>
        <p v-else class="sub">Każdy trening osobno</p>
      </header>
      <div class="page">
        <nav class="ptabs" role="tablist">
          <button v-for="t in TABS" :key="t.v" role="tab" class="press" :class="{ on: tab === t.v }" @click="pick(t.v)">{{ t.t }}</button>
        </nav>

        <OverviewTab v-if="tab === 'all'" :period="ui.period" />
        <PlansTab v-else-if="tab === 'plans'" />
        <BodyTab v-else :period="ui.period" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
// Postępy: three tabs (Przegląd / Treningi / Ciało) and the period switch; each tab is a component in ./progress
import { computed, ref } from 'vue'
import { IonPage, IonContent, IonIcon } from '@ionic/vue'
import { chevronDown } from 'ionicons/icons'
import { ask } from '../dialog'
import { useScrolled } from '../useScrolled'
import { ui } from '../store'
import OverviewTab from './progress/OverviewTab.vue'
import PlansTab from './progress/PlansTab.vue'
import BodyTab from './progress/BodyTab.vue'

const TABS = [{ v: 'all', t: 'Przegląd' }, { v: 'plans', t: 'Treningi' }, { v: 'body', t: 'Ciało' }]
const tab = computed(() => ui.ptab || 'all')
const { scrolled, onScroll } = useScrolled()
// another tab starts at its top (a scroll left from the long one landed in the middle of the next one)
const content = ref(null)
function pick(v) {
  if (tab.value === v) { content.value?.$el?.scrollToTop?.(300); return }
  ui.ptab = v
  content.value?.$el?.scrollToTop?.(0)
}
// the period is one tap on the subtitle (was a second row of switches under the tabs)
const PERIODS = [[28, 'Ostatnie 4 tygodnie'], [91, 'Ostatnie 3 miesiące'], [null, 'Od początku']]
async function pickPeriod() {
  const r = await ask({ title: 'Okres', buttons: PERIODS.map(([v, t]) => ({ text: t, role: String(v), kind: (ui.period ?? null) === v ? 'primary' : 'soft' })).concat([{ text: 'Anuluj', role: 'cancel', kind: 'plain' }]) })
  if (r.role !== 'cancel') ui.period = r.role === 'null' ? null : +r.role
}
const periodLabel = computed(() => (ui.period === 28 ? 'Ostatnie 4 tygodnie' : ui.period === 91 ? 'Ostatnie 3 miesiące' : 'Od początku'))
</script>

<style scoped>
.ptabs { display: flex; gap: 2px; margin: 2px 16px 14px; padding: 2px; border-radius: 9px; background: var(--app-field); }
.ptabs button { flex: 1; border: 0; padding: 7px 4px; border-radius: 7px; font: inherit; font-size: 14px; font-weight: 600; color: var(--ion-text-color); background: transparent; transition: background .2s; }
.ptabs button.on { background: var(--app-card); box-shadow: 0 2px 6px rgba(0,0,0,.12), 0 0 0 0.5px rgba(0,0,0,.04); }
.ion-palette-dark .ptabs button.on { background: #636366; }
.per { display: inline-flex; align-items: center; gap: 3px; border: 0; background: none; font: inherit; font-size: 15px; font-weight: 600; color: var(--accent); }
.per ion-icon { font-size: 15px; }
</style>
