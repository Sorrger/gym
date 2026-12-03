<!-- Mój sprzęt: the weights the gym really has, so suggestions and ± land on them (optional, advanced) -->
<template>
  <div>
    <div class="ios-group toggles icons">
      <SwitchRow k="gearOn" t="Dopasuj ciężary do sprzętu" d="Podpowiedzi, lżejszy tydzień i ± tylko na ciężarach, które masz" :i="barbellOutline" c="#ff9500" />
    </div>
    <p class="section-foot">Dodatkowe ustawienie. Wyłączone = apka liczy co {{ fmtW(prefs.stepKg) }} {{ wu() }}, jak dotąd.</p>

    <template v-if="prefs.gearOn">
      <h3 class="grp-h">Siłownia</h3>
      <div class="card gyms">
        <div class="g-chips">
          <button v-for="g in gyms" :key="g.id" class="gym-c press" :class="{ on: g.id === act.id }" @click="tapGym(g)">
            <ion-icon :icon="g.id === act.id ? checkmarkCircle : businessOutline" />{{ g.name }}
          </button>
          <button class="gym-c add press" @click="newGym"><ion-icon :icon="add" />Dodaj</button>
        </div>
        <p class="g-h">Każda siłownia ma swoje talerze, hantle i maszyny. Dotknij aktywnej, żeby zmienić nazwę.</p>
      </div>

      <h3 class="grp-h">Sztanga – talerze i gryf</h3>
      <div class="ios-group"><div class="row pp-row"><PlatesPick /></div></div>

      <h3 class="grp-h">Hantle</h3>
      <div class="card gear-db">
        <span class="g-l">Co ile {{ wu() }}</span>
        <div class="g-chips"><button v-for="s in DB_STEPS" :key="s" class="g-c num press" :class="{ on: dbStep === s }" @click="dbStep = s">{{ fmtNum(s) }}</button></div>
        <div class="g-range">
          <label><span>od</span><input v-model="dbFrom" class="num" v-num:decimal="1" /></label>
          <label><span>do</span><input v-model="dbTo" class="num" v-num:decimal="1" /></label>
          <button class="btn plain press" @click="makeDb">Utwórz listę</button>
        </div>
        <template v-if="dbShow.length">
          <span class="g-l">Dotknij, żeby odznaczyć hantle, których nie ma</span>
          <div class="g-chips"><button v-for="w in dbShow" :key="w" class="g-c num press" :class="{ on: dbHas(w) }" @click="dbToggle(w)">{{ fmtW(w) }}</button></div>
          <button class="g-clear press" @click="setPref('dbSet', [])">Wyczyść (dowolne hantle)</button>
        </template>
        <p v-else class="g-h">Nie ustawione – hantle co dowolny krok.</p>
      </div>

      <h3 class="grp-h">Maszyny i wyciągi</h3>
      <div class="card gear-db">
        <span class="g-l">Domyślnie stos skacze co</span>
        <div class="g-chips">
          <button class="g-c press" :class="{ on: !prefs.mcStep }" @click="setPref('mcStep', null)">dowolnie</button>
          <button v-for="s in MC_STEPS" :key="s" class="g-c num press" :class="{ on: prefs.mcStep === s }" @click="setPref('mcStep', s)">{{ fmtW(s) }}</button>
        </div>
      </div>
      <div v-if="machines.length" class="ios-group mc-list">
        <button v-for="m in machines" :key="m" class="row press" @click="editMachine(m)">
          <div class="grow"><b>{{ m }}</b><span>{{ mcText(m) }}</span></div>
          <ion-icon :icon="chevronForward" class="chev" />
        </button>
      </div>
      <p class="section-foot">Dotknij maszynę, żeby wpisać jej własny krok (np. 4,5 kg). „Z połówkami” = dodatkowa mała płytka między skokami.</p>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { IonIcon } from '@ionic/vue'
import { barbellOutline, chevronForward, settingsOutline, checkmarkCircle, businessOutline, add } from 'ionicons/icons'
import SwitchRow from './SwitchRow.vue'
import PlatesPick from './PlatesPick.vue'
import { prefs } from '../../prefs'
import { setPref } from '../../account'
import { visiblePlans, exOf, fmtNum, canon } from '../../plan'
import { gearKind, dbRange, gymsList, activeGym, switchGym, addGym, renameGym, removeGym } from '../../gear'
import { t } from '../../i18n'
import { fmtW, wu, toU, fromU, isLb } from '../../units'
import { ask } from '../../dialog'

const DB_STEPS = computed(() => (isLb() ? [2.5, 5, 10] : [1, 2, 2.5, 5]))
const MC_STEPS = [2.5, 4.5, 5, 7, 10]
const num = s => parseFloat(String(s).replace(',', '.'))
const cur = () => [...(prefs.dbSet || [])].sort((a, b) => a - b)
// range fields work in the shown unit (kg or lb), the list is stored in kg
const dbStep = ref(isLb() ? 5 : 2)
const dbFrom = ref(String(cur().length ? Math.round(toU(cur()[0])) : (isLb() ? 5 : 2)))
const dbTo = ref(String(cur().length ? Math.round(toU(cur().at(-1))) : (isLb() ? 100 : 40)))
const range = ref([])
function makeDb() {
  const a = num(dbFrom.value), b = num(dbTo.value)
  if (!(a > 0 && b >= a && b <= (isLb() ? 300 : 150))) return
  const list = dbRange(a, b, dbStep.value).map(w => Math.round(fromU(w) * 100) / 100)
  range.value = list; setPref('dbSet', list)
}
const dbShow = computed(() => [...new Set([...range.value, ...cur()])].sort((a, b) => a - b))
const dbHas = w => cur().some(x => Math.abs(x - w) < 0.01)
function dbToggle(w) { setPref('dbSet', dbHas(w) ? cur().filter(x => Math.abs(x - w) >= 0.01) : [...cur(), w].sort((a, b) => a - b)) }

// gyms: chips to switch, tap the active one to rename / remove
const gyms = computed(() => { void prefs.gyms; void prefs.gymId; return gymsList() })
const act = computed(() => { void prefs.gyms; void prefs.gymId; return activeGym() })
async function tapGym(g) {
  if (g.id !== act.value.id) { switchGym(g.id); resetRange(); return }
  const { role, value } = await ask({ icon: businessOutline, title: 'Siłownia', input: { value: g.name, placeholder: 'np. Calypso, Dom' },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, ...(gyms.value.length > 1 ? [{ text: 'Usuń tę siłownię', role: 'del', kind: 'danger' }] : []), { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') renameGym(g.id, value)
  if (role === 'del') { removeGym(g.id); resetRange() }
}
async function newGym() {
  const { role, value } = await ask({ icon: businessOutline, title: 'Nowa siłownia', message: 'Zaczniesz ze standardowymi talerzami – potem zaznacz, co tam naprawdę jest.',
    input: { value: '', placeholder: 'np. Dom, Praca, Wyjazd' }, buttons: [{ text: 'Dodaj', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') { addGym(value || t('Siłownia') + ' ' + (gyms.value.length + 1)); resetRange() }
}
function resetRange() {
  range.value = []
  dbFrom.value = String(cur().length ? Math.round(toU(cur()[0])) : (isLb() ? 5 : 2))
  dbTo.value = String(cur().length ? Math.round(toU(cur().at(-1))) : (isLb() ? 100 : 40))
}
// machine and cable exercises of the user's plan
const machines = computed(() => {
  const out = new Set()
  for (const d of visiblePlans()) for (const ex of exOf(d)) { const n = canon(ex[0]); if (gearKind({ name: n, key: n }) === 'mc') out.add(n) }
  return [...out]
})
function mcText(m) {
  const x = prefs.machines?.[m]
  if (x?.step) return 'co ' + fmtW(x.step) + ' ' + wu() + (x.half ? ' + połówki' : '')
  return prefs.mcStep ? 'jak domyślnie: co ' + fmtW(prefs.mcStep) + ' ' + wu() : 'dowolnie'
}
async function editMachine(m) {
  const x = prefs.machines?.[m]
  const { role, value } = await ask({ icon: settingsOutline, title: m, message: 'Co ile ' + wu() + ' skacze stos tej maszyny?',
    input: { value: x?.step ? String(fmtW(x.step)) : '', placeholder: 'np. 5', mode: 'decimal', step: 0.5 },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, { text: 'Zapisz z połówkami', role: 'half', kind: 'soft' }, { text: 'Jak domyślnie', role: 'reset', kind: 'plain' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  const all = { ...(prefs.machines || {}) }
  if (role === 'reset') { delete all[m]; setPref('machines', all); return }
  if (role !== 'ok' && role !== 'half') return
  const st = num(value)
  if (!(st > 0 && st <= 50)) return
  all[m] = { step: Math.round(fromU(st) * 100) / 100, ...(role === 'half' ? { half: true } : {}) }
  setPref('machines', all)
}
</script>

<style scoped>
.gear-db { display: flex; flex-direction: column; gap: 8px; }
.g-l { font-size: 13px; color: var(--app-muted); }
.g-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.g-c { min-width: 46px; height: 36px; padding: 0 10px; border: 0; border-radius: 10px; font: inherit; font-size: 15px; font-weight: 700; background: var(--app-field); color: var(--app-muted); }
.g-c.on { background: color-mix(in srgb, var(--accent) 18%, transparent); color: var(--accent); }
.g-range { display: flex; align-items: flex-end; gap: 8px; }
.g-range label { display: flex; flex-direction: column; gap: 3px; font-size: 12px; color: var(--app-muted); }
.g-range input { width: 70px; height: 38px; border: 0; border-radius: 10px; padding: 0 10px; font: inherit; font-size: 16px; background: var(--app-field); color: var(--ion-text-color); }
.g-range .btn { height: 38px; flex: 1; font-size: 15px; font-weight: 600; }
.g-clear { align-self: flex-start; border: 0; background: none; padding: 4px 0; font: inherit; font-size: 14px; color: var(--app-bad); }
.g-h { margin: 0; font-size: 13px; color: var(--app-muted); }
.mc-list { margin-top: 10px; }
.gyms { display: flex; flex-direction: column; gap: 10px; }
.gym-c { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 14px; border: 0; border-radius: 999px; font: inherit; font-size: 15px; font-weight: 600; background: var(--app-field); color: var(--ion-text-color); }
.gym-c ion-icon { font-size: 18px; color: var(--app-muted); }
.gym-c.on { background: var(--accent); color: var(--on-accent, #fff); }
.gym-c.on ion-icon { color: inherit; }
.gym-c.add { background: transparent; color: var(--accent); border: 1.5px dashed color-mix(in srgb, var(--accent) 45%, transparent); }
.gym-c.add ion-icon { color: var(--accent); }
</style>
