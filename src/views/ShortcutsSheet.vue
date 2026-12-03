<!-- Start → "Na skróty" editor: tap a row to show/hide it, arrows change the order; saved at once -->
<template>
  <ion-modal :is-open="open" :initial-breakpoint="1" :breakpoints="[0, 1]" class="sc-sheet" @didDismiss="emit('close')">
    <div class="scs">
      <div class="scs-head">
        <b>Na skróty</b>
        <button class="scs-x press" @click="emit('close')" aria-label="Zamknij"><ion-icon :icon="close" /></button>
      </div>
      <p class="scs-sub">Wybierz, co chcesz mieć pod ręką na Starcie. Strzałkami zmienisz kolejność.</p>
      <div class="scs-list">
        <div v-for="(s, i) in list" :key="s.id" class="scs-row" :class="{ on: s.on }" :data-id="s.id">
          <button class="scs-main press" :aria-pressed="s.on" @click="flip(s)">
            <span class="scs-ico" :style="{ '--c': s.c }"><ion-icon :icon="s.i" /></span>
            <span class="scs-t">{{ s.t }}</span>
            <span class="scs-check" :class="{ on: s.on }"><ion-icon v-if="s.on" :icon="checkmark" /></span>
          </button>
          <span v-if="s.on" class="scs-move">
            <button class="press" :disabled="i === 0" aria-label="Wyżej" @click="move(i, -1)"><ion-icon :icon="chevronUp" /></button>
            <button class="press" :disabled="i === onCount - 1" aria-label="Niżej" @click="move(i, 1)"><ion-icon :icon="chevronDown" /></button>
          </span>
        </div>
      </div>
      <button v-if="changed" class="btn block plain press scs-reset" @click="reset">Przywróć domyślne</button>
    </div>
  </ion-modal>
</template>

<script setup>
import { computed } from 'vue'
import { IonModal, IonIcon } from '@ionic/vue'
import { close, checkmark, chevronUp, chevronDown } from 'ionicons/icons'
import { allShortcuts, DEFAULT_SHORTCUTS } from '../shortcuts'
import { prefs } from '../prefs'
import { setPref } from '../account'

defineProps({ open: Boolean })
const emit = defineEmits(['close'])

const list = computed(() => { void prefs.shortcuts; void prefs.weightOn; void prefs.measuresOn; return allShortcuts() })
const onCount = computed(() => list.value.filter(s => s.on).length)
const changed = computed(() => Array.isArray(prefs.shortcuts) && prefs.shortcuts.join() !== DEFAULT_SHORTCUTS.join())

// ids of tiles hidden only because their feature is off stay saved, so they come back with the feature
function save(visibleOn) {
  const all = Array.isArray(prefs.shortcuts) ? prefs.shortcuts : DEFAULT_SHORTCUTS
  const shown = new Set(list.value.map(s => s.id))
  setPref('shortcuts', [...visibleOn, ...all.filter(id => !shown.has(id))])
}
const onIds = () => list.value.filter(s => s.on).map(s => s.id)
function flip(s) { save(s.on ? onIds().filter(id => id !== s.id) : [...onIds(), s.id]) }
function move(i, d) { const ids = onIds(); const j = i + d; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; save(ids) }
function reset() { setPref('shortcuts', [...DEFAULT_SHORTCUTS]) }
</script>

<style>
.sc-sheet { --height: auto; --background: var(--app-bg); --border-radius: 22px; }
.sc-sheet .scs { padding: 14px 16px calc(env(safe-area-inset-bottom) + 16px); max-height: calc(100dvh - env(safe-area-inset-top) - 40px); overflow-y: auto; overscroll-behavior: contain; }
.sc-sheet .scs-head { display: flex; align-items: center; justify-content: space-between; padding: 0 2px; }
.sc-sheet .scs-head b { font-size: 19px; }
.sc-sheet .scs-x { width: 32px; height: 32px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--app-muted); font-size: 18px; display: grid; place-items: center; }
.sc-sheet .scs-sub { margin: 4px 2px 12px; font-size: 13px; color: var(--app-muted); line-height: 1.35; }
.sc-sheet .scs-list { background: var(--app-card); border-radius: var(--r-lg, 18px); border: var(--app-card-border, 0); overflow: hidden; }
.sc-sheet .scs-row { display: flex; align-items: center; }
.sc-sheet .scs-row + .scs-row { border-top: .5px solid var(--app-line); }
.sc-sheet .scs-main { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 0; background: none; font: inherit; color: var(--ion-text-color); text-align: left; }
.sc-sheet .scs-ico { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; flex: none; font-size: 17px; color: #fff; background: var(--c); }
.sc-sheet .scs-row:not(.on) .scs-ico { opacity: .45; }
.sc-sheet .scs-t { flex: 1; font-size: 15.5px; }
.sc-sheet .scs-check { width: 24px; height: 24px; border-radius: 50%; flex: none; display: grid; place-items: center; box-shadow: inset 0 0 0 1.5px var(--app-faint); color: #fff; font-size: 15px; }
.sc-sheet .scs-check.on { background: var(--accent); box-shadow: none; color: var(--on-accent, #fff); }
.sc-sheet .scs-move { display: flex; gap: 2px; padding-right: 8px; }
.sc-sheet .scs-move button { width: 32px; height: 32px; border: 0; border-radius: 10px; background: var(--app-field); color: var(--ion-text-color); display: grid; place-items: center; font-size: 17px; }
.sc-sheet .scs-move button:disabled { opacity: .3; }
.sc-sheet .scs-reset { margin-top: 12px; }
</style>
