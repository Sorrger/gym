<!-- Seria: current flame, this week, how many trainings a week count, break, and every flame level
     in a sideways row (reached = in colour, the rest = grey shadow with a lock and the weeks left). -->
<template>
  <ion-modal :is-open="open" :initial-breakpoint="1" :breakpoints="[0, 1]" class="streak-sheet" @didDismiss="emit('close')" @willPresent="pick = cur">
    <div class="sk">
      <div class="sk-head">
        <b>Seria</b>
        <button class="sk-x press" @click="emit('close')" aria-label="Zamknij"><ion-icon :icon="close" /></button>
      </div>

      <div class="sk-hero" :style="{ '--c': heroCol }">
        <StatIco name="flame" :streak="streak" :paused="paused" bare class="sk-big" />
        <div>
          <b class="num">{{ streak }}</b>
          <span>{{ streak === 1 ? 'tydzień z rzędu' : streak % 10 >= 2 && streak % 10 <= 4 && (streak % 100 < 10 || streak % 100 >= 20) ? 'tygodnie z rzędu' : 'tygodni z rzędu' }}</span>
          <em>{{ paused ? 'Przerwa – seria stoi' : streak ? flameLevel(streak).name : 'Zacznij serię' }}</em>
        </div>
      </div>

      <div class="sk-sec">Treningów w tygodniu, żeby seria trwała</div>
      <div class="sk-chips">
        <button v-for="o in opts" :key="o.label" class="sk-chip press num" :class="{ on: pick === o.value }" @click="choose(o.value)">{{ o.label }}<small v-if="o.sub">{{ o.sub }}</small></button>
      </div>

      <button class="sk-pause press" @click="emit(paused ? 'endpause' : 'pause')">
        <ion-icon :icon="paused ? snowOutline : medkitOutline" />{{ paused ? 'Zakończ przerwę' : 'Przerwa (kontuzja, choroba…)' }}
      </button>

      <div class="sk-sec">Poziomy ognia</div>
      <div class="sk-levels" data-noswipe>
        <div v-for="f in levels" :key="f.lv" class="sk-lv" :class="{ locked: f.locked, now: f.now }" :style="{ '--c': f.c }">
          <div class="sk-lv-ico">
            <StatIco name="flame" :streak="f.from" bare />
            <i v-if="f.locked" class="sk-lock"><ion-icon :icon="lockClosed" /></i>
          </div>
          <b>{{ f.name }}</b>
          <span class="num">{{ f.locked ? 'za ' + weeks(f.from - streak) : f.now ? 'teraz' : 'zdobyty' }}</span>
          <small class="num">od {{ f.from }} tyg.</small>
        </div>
      </div>
    </div>
  </ion-modal>
</template>

<script setup>
import { ref, computed } from 'vue'
import { IonModal, IonIcon } from '@ionic/vue'
import { close, lockClosed, snowOutline, medkitOutline } from 'ionicons/icons'
import StatIco from './StatIco.vue'
import { FLAMES, flameLevel } from '../flame'
import { prefs } from '../prefs'
import { setPref } from '../account'
import { planPerWeek } from '../customPlan'

const props = defineProps({ open: Boolean, streak: { type: Number, default: 0 }, paused: Boolean })
const emit = defineEmits(['close', 'pause', 'endpause'])
const weeks = n => n + ' ' + (n === 1 ? 'tydzień' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'tygodnie' : 'tygodni')
const heroCol = computed(() => (props.paused ? '#5ac8fa' : props.streak ? flameLevel(props.streak).c : '#8e8e93'))
// 1…7 a week; the whole plan = 0 (follows the plan when days are added)
const n = computed(() => Math.max(1, planPerWeek()))
const opts = computed(() => {
  const out = []
  for (let k = 1; k <= Math.min(7, Math.max(n.value, 4)); k++) out.push({ value: k === n.value ? 0 : k, label: String(k), sub: k === n.value ? 'cały plan' : '' })
  if (n.value > 7) out.push({ value: 0, label: String(n.value), sub: 'cały plan' })
  return out
})
const cur = computed(() => (prefs.streakWeek === n.value ? 0 : prefs.streakWeek || 0))
const pick = ref(0)
function choose(v) { pick.value = v; setPref('streakWeek', v) }
const levels = computed(() => {
  const now = flameLevel(props.streak).lv
  return FLAMES.filter(f => f.from > 0).map(f => ({ ...f, locked: props.streak < f.from, now: f.lv === now }))
})
</script>

<style>
.streak-sheet { --height: auto; --background: var(--app-bg); --border-radius: 22px; }
.streak-sheet .sk { padding: 14px 0 calc(env(safe-area-inset-bottom) + 18px); display: flex; flex-direction: column; gap: 10px; }
.streak-sheet .sk > :not(.sk-levels) { margin-left: 18px; margin-right: 18px; }
.streak-sheet .sk-head { display: flex; align-items: center; justify-content: space-between; }
.streak-sheet .sk-head b { font-size: 19px; }
.streak-sheet .sk-x { width: 32px; height: 32px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--app-muted); font-size: 18px; display: grid; place-items: center; }
.streak-sheet .sk-hero { display: flex; align-items: center; gap: 16px; padding: 16px; border-radius: 18px; background: color-mix(in srgb, var(--c) 16%, var(--app-card)); }
.streak-sheet .sk-big { font-size: 58px; color: var(--c-ink, var(--c)); }
.streak-sheet .sk-hero b { display: block; font-size: 40px; font-weight: 800; line-height: 1; color: var(--c-ink, var(--c)); }
.streak-sheet .sk-hero span { display: block; font-size: 15px; font-weight: 600; margin-top: 2px; }
.streak-sheet .sk-hero em { display: block; font-style: normal; font-size: 13px; color: var(--app-muted); margin-top: 2px; }
.streak-sheet .sk-sec { font-size: 13px; font-weight: 600; color: var(--app-muted); margin-top: 6px; }
.streak-sheet .sk-chips { display: flex; gap: 6px; }
.streak-sheet .sk-chip { flex: 1; min-height: 44px; border: 0; border-radius: 12px; background: var(--app-card); color: var(--ion-text-color); font: inherit; font-size: 17px; font-weight: 700; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.1; }
.streak-sheet .sk-chip small { font-size: 10px; font-weight: 500; color: var(--app-muted); }
.streak-sheet .sk-chip.on { background: var(--accent); color: var(--on-accent, #fff); }
.streak-sheet .sk-chip.on small { color: inherit; opacity: .85; }
.streak-sheet .sk-pause { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; border: 0; border-radius: var(--r-btn); font: inherit; font-size: 15px; font-weight: 600; color: #0a84ff; background: color-mix(in srgb, #0a84ff 13%, transparent); }
.streak-sheet .sk-pause ion-icon { font-size: 19px; }
.streak-sheet .sk-levels { display: flex; gap: 10px; overflow-x: auto; padding: 4px 18px 6px; scroll-snap-type: x mandatory; scrollbar-width: none; }
.streak-sheet .sk-levels::-webkit-scrollbar { display: none; }
.streak-sheet .sk-lv { flex: none; width: 112px; scroll-snap-align: start; padding: 14px 10px 12px; border-radius: 18px; background: color-mix(in srgb, var(--c) 14%, var(--app-card)); display: flex; flex-direction: column; align-items: center; text-align: center; gap: 2px; }
.streak-sheet .sk-lv.now { box-shadow: inset 0 0 0 2px var(--c); }
.streak-sheet .sk-lv-ico { position: relative; font-size: 46px; color: var(--c-ink, var(--c)); height: 56px; display: grid; place-items: center; margin-bottom: 4px; }
.streak-sheet .sk-lv b { font-size: 14px; font-weight: 700; }
.streak-sheet .sk-lv span { font-size: 13px; font-weight: 600; color: var(--c-ink, var(--c)); }
.streak-sheet .sk-lv small { font-size: 11px; color: var(--app-muted); }
/* not reached yet: a grey shadow of the flame with a lock */
.streak-sheet .sk-lv.locked { background: var(--app-card); }
.streak-sheet .sk-lv.locked .sk-lv-ico .st-ico { filter: grayscale(1) brightness(.45); opacity: .7; }
.streak-sheet .sk-lv.locked b { color: var(--app-muted); }
.streak-sheet .sk-lv.locked span { color: var(--app-muted); }
.streak-sheet .sk-lock { position: absolute; right: -4px; bottom: 2px; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-style: normal; color: var(--app-muted); background: var(--app-field); box-shadow: 0 0 0 2px var(--app-card); }
</style>
