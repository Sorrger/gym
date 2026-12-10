<!-- Trening: a ready mode (Podstawowy / Zaawansowany) and every switch right here, grouped; changing one gives Własny -->
<template>
  <div>
    <h3 class="grp-h first">Tryb</h3>
    <div class="ios-group modes">
      <ChoiceRows :opts="MODES" :model-value="mode" cls="mode-opt" @pick="pick" />
    </div>
    <p class="section-foot">{{ MODES.find(m => m.v === mode).d }}</p>

    <h3 class="grp-h">Podpowiedzi ciężaru</h3>
    <div class="ios-group coach">
      <ChoiceRows :opts="COACH" :model-value="prefs.coach" cls="coach-opt" @pick="v => setPref('coach', v)" />
    </div>
    <div class="ios-group toggles icons">
      <SwitchRow v-bind="toggle('live')" />
      <SwitchRow v-bind="toggle('rir')" />
    </div>

    <h3 class="grp-h">W trakcie treningu</h3>
    <div class="ios-group toggles icons">
      <SwitchRow v-bind="toggle('autoNext')" />
      <SwitchRow v-bind="toggle('restTimer')" />
      <template v-if="prefs.restTimer">
        <SwitchRow class="nested" v-bind="toggle('restAuto')" />
        <template v-if="prefs.restAuto !== false"><StepRow class="nested" :item="REST_MULTI" /><StepRow class="nested" :item="REST_ISO" /></template>
        <StepRow v-else class="nested" :item="REST" />
      </template>
      <SwitchRow v-bind="toggle('warmup')" />
      <SwitchRow v-bind="toggle('plates')" />
      <div v-if="prefs.plates" class="row nested pp-row"><PlatesPick /></div>
      <SwitchRow v-bind="toggle('setTypes')" />
    </div>

    <h3 class="grp-h">Lżejszy tydzień</h3>
    <div class="ios-group toggles icons">
      <SwitchRow v-bind="toggle('deload')" />
      <template v-if="prefs.deload">
        <StepRow v-for="t in DELOAD_NUMS" :key="t.k" class="nested" :item="t" />
        <SwitchRow class="nested" k="deloadHalf" t="Połowa serii" d="Wyłączone = tyle serii co zwykle" />
      </template>
    </div>

    <h3 class="grp-h">Powrót po przerwie</h3>
    <div class="ios-group toggles icons cb-group">
      <SwitchRow v-bind="toggle('comeback')" />
      <template v-if="prefs.comeback">
        <SwitchRow class="nested" k="comebackAuto" t="Zauważ przerwę sama" d="Bez zaznaczania przerwy – liczą się dni bez treningu" />
        <SwitchRow class="nested" k="comebackAsk" t="Pytaj po przerwie" d="Przed pierwszym treningiem po kontuzji lub chorobie zapytaj, czy zacząć lżej" />
        <StepRow v-if="prefs.comebackAuto" class="nested" :item="COMEBACK_GAP" />
      </template>
    </div>
    <template v-if="prefs.comeback">
      <div class="ios-group cb-pace">
        <ChoiceRows :opts="COMEBACK_PACE" :model-value="prefs.comebackPace" cls="pace-opt" @pick="v => setPref('comebackPace', v)" />
      </div>
      <p class="section-foot"><span>{{ COMEBACK_PACE.find(x => x.v === prefs.comebackPace)?.d }}</span> <span>Przy kontuzji zaznacz przerwę (Start → Seria → +) – wolniej wracają tylko ćwiczenia na bolącą partię.</span></p>
    </template>
    <p v-else class="section-foot">Wyłączone: po przerwie i kontuzji ciężary są jak przed nią.</p>

    <h3 class="grp-h">Progresja</h3>
    <div class="ios-group icons">
      <button class="row press detail-row" @click="router.push('/settings/progress')">
        <span class="sq" style="--c: #34c759"><ion-icon :icon="trendingUpOutline" /></span>
        <div class="grow"><b>Zasady progresji</b><span>{{ progSub }}</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
      <button class="row press detail-row gear-row" @click="router.push('/settings/gear')">
        <span class="sq" style="--c: #ff9500"><ion-icon :icon="barbellOutline" /></span>
        <div class="grow"><b>Mój sprzęt</b><span>{{ gearSub }}</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
    </div>
    <p class="section-foot">Kiedy dodać ciężar, o ile i kiedy zejść niżej. Mój sprzęt (dodatkowo): hantle, talerze i krok maszyn z Twojej siłowni.</p>

    <button v-if="!isDefault" class="reset-btn press bottom" @click="resetAsk">Przywróć domyślne zasady treningu</button>
  </div>
</template>

<script setup>
import { activeGym } from '../../gear'
import { computed } from 'vue'
import { IonIcon, useIonRouter } from '@ionic/vue'
import { chevronForward, trendingUpOutline, barbellOutline } from 'ionicons/icons'
import { prefs } from '../../prefs'
import { setPref } from '../../account'
import { ask } from '../../dialog'
import { PRESETS, COACH, COMEBACK_PACE, COMEBACK_GAP, REST, REST_MULTI, REST_ISO, DELOAD_NUMS, NUMS, toggle, modeOf, applyPreset, rulesDefault, resetRules } from './rules'
import ChoiceRows from './ChoiceRows.vue'
import SwitchRow from './SwitchRow.vue'
import StepRow from './StepRow.vue'
import PlatesPick from './PlatesPick.vue'

const emit = defineEmits(['msg'])
const router = useIonRouter()
const MODES = [...PRESETS, { v: 'custom', t: 'Własny', s: 'Ustawiasz sam, przełącznikami niżej', d: 'Zmień dowolny przełącznik niżej – tryb sam zmieni się na „Własny”.' }]
const mode = computed(() => { void prefs.coach; return modeOf() })
const num = n => NUMS.find(x => x.k === n)
const gearSub = computed(() => (prefs.gearOn ? (prefs.gyms?.length > 1 ? activeGym().name + ' – ' : '') + 'Włączone' + (prefs.dbSet?.length ? ' · hantle ' + prefs.dbSet.length : '') + (Object.keys(prefs.machines || {}).length ? ' · maszyny ' + Object.keys(prefs.machines).length : '') : 'Wyłączone – ciężary co dowolny krok'))
const progSub = computed(() => 'Krok ' + num('stepKg').fmt(prefs.stepKg) + ' · zejście o ' + prefs.dropPct + '%')
const isDefault = computed(rulesDefault)

async function pick(v) {
  if (v === mode.value) return
  if (v === 'custom') { emit('msg', 'Zmień dowolny przełącznik niżej'); return }
  if (mode.value === 'custom') {
    const { role } = await ask({ title: 'Zastąpić własne ustawienia?', message: `Tryb „${MODES.find(m => m.v === v).t}” ustawi wszystkie przełączniki i zasady progresji od nowa. Treningi zostają.`,
      buttons: [{ text: 'Zmień', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
    if (role !== 'ok') return
  }
  applyPreset(v)
}
async function resetAsk() {
  const { role } = await ask({ title: 'Przywrócić domyślne zasady?', message: 'Podpowiedzi, zapas, krok ciężaru, zejście i lżejszy tydzień wrócą do ustawień startowych. Treningi zostają.',
    buttons: [{ text: 'Przywróć', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') resetRules()
}
</script>

<style scoped>
.coach + .toggles, .cb-group + .cb-pace { margin-top: 12px; }
.pp-row { display: block; padding-top: 12px; padding-bottom: 14px; }
.reset-btn.bottom { margin-top: 26px; }
</style>
