<!-- Zasady progresji: the numbers behind adding / dropping weight -->
<template>
  <div>
    <h3 class="grp-h first">Kiedy dodać, kiedy zejść</h3>
    <div class="ios-group">
      <StepRow v-for="t in NUMS" :key="t.k" :item="t" />
    </div>
    <p class="section-foot">Ćwiczenie idzie w górę, gdy wszystkie serie dojdą do góry zakresu (np. 3 × 8 przy 6-8) – albo wcześniej, gdy w każdej zostaje Twój zapas.</p>
    <div class="ios-group goal-group">
      <SwitchRow k="goalCoach" t="Dopasuj do celu z profilu" :d="goalD" />
    </div>
    <p class="section-foot">Na redukcji siła często stoi i to normalne. Apka trzyma wtedy ciężar o 1 trening dłużej, schodzi o połowę mniej (np. 5% zamiast 10%), a lżejszy tydzień daje tylko z kalendarza. Masa, rekompozycja, siła i forma: zwykłe zasady.</p>
    <div class="ios-group jump-group">
      <SwitchRow k="bigJump" t="Duży skok? Najpierw powtórzenia" d="Gdy następny ciężar to za dużo (np. hantle 8 → 10 kg), najpierw więcej powtórzeń" />
    </div>
    <p class="section-foot">Apka liczy, czy po skoku zrobisz jeszcze dół zakresu. Jeśli nie – dokładasz powtórzenia ponad zakres (maks. 30), aż skok będzie bezpieczny.</p>
    <button v-if="!isDefault" class="reset-btn press bottom" @click="reset">Przywróć domyślne zasady treningu</button>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ask } from '../../dialog'
import { NUMS, rulesDefault, resetRules } from './rules'
import StepRow from './StepRow.vue'
import SwitchRow from './SwitchRow.vue'
import { prefs } from '../../prefs'
import { FOCUS, focusNow } from '../../account'
const goalD = computed(() => { void prefs.goal; const f = FOCUS.find(x => x.v === focusNow()); return 'Twój cel: ' + (f ? f.t : 'nie ustawiony') })

const isDefault = computed(rulesDefault)
async function reset() {
  const { role } = await ask({ title: 'Przywrócić domyślne zasady?', message: 'Podpowiedzi, zapas, krok ciężaru, zejście i lżejszy tydzień wrócą do ustawień startowych. Treningi zostają.',
    buttons: [{ text: 'Przywróć', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') resetRules()
}
</script>

<style scoped>
.reset-btn.bottom { margin-top: 26px; }
</style>
