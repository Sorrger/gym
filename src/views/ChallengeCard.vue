<!-- this month's personal challenge: pick a level (targets from your own last months), then progress -->
<template>
  <div class="card chal" :class="{ ok: ch.ok }">
    <div class="ch-top">
      <BadgeIco ico="flag" c="#ff9500" :on="ch.ok" :tier="7" :pct="ch.target ? Math.min(1, ch.done / ch.target) : 0" />
      <div class="grow">
        <b>Wyzwanie: {{ monthName }}</b>
        <span v-if="!ch.target">{{ t.fresh ? 'Wybierz poziom – cel liczę z Twojego planu na resztę miesiąca' : 'Wybierz poziom – cel liczę z Twoich ostatnich miesięcy' }}</span>
        <span v-else-if="ch.ok">Zrobione! {{ ch.done }} z {{ ch.target }} treningów</span>
        <span v-else class="num">{{ ch.done }} z {{ ch.target }} {{ ch.target === 1 ? 'treningu' : 'treningów' }} · zostało {{ daysLeft }} {{ daysLeft === 1 ? 'dzień' : 'dni' }}</span>
      </div>
    </div>
    <div v-if="ch.target" class="bar"><i :style="{ width: Math.min(100, Math.round(ch.done / ch.target * 100)) + '%' }"></i></div>
    <div v-if="!ch.target || picking" class="lv">
      <button v-for="l in LEVELS" :key="l.v" class="lv-b press" :class="{ on: ch.lvl === l.v, hint: paused && l.v === 'easy' }" @click="pick(l.v)">
        <b>{{ l.t }}</b><span class="num">{{ t[l.v] }} {{ word(t[l.v]) }}</span><small>{{ t.fresh ? l.dNew : l.d }}</small>
      </button>
    </div>
    <p v-if="(!ch.target || picking) && paused" class="note">W tym miesiącu masz przerwę – lekkie wyzwanie będzie rozsądne.</p>
    <button v-if="ch.target && !picking && !ch.ok" class="chg press" @click="picking = true">Zmień poziom ({{ lvlName }})</button>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { state } from '../store'
import { prefs } from '../prefs'
import { setPref } from '../account'
import { LOC } from '../i18n'
import { LEVELS, challengeOf, challengeTargets, monthKey } from '../badges'
import BadgeIco from './BadgeIco.vue'

const m = monthKey()
const picking = ref(false)
const ch = computed(() => { void state.sessions; void prefs.challenges; return challengeOf(m) })
const t = computed(() => { void state.sessions; return challengeTargets(m) })
const word = n => (n === 1 ? 'trening' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'treningi' : 'treningów')
const monthName = new Date().toLocaleDateString(LOC(), { month: 'long' })
const lvlName = computed(() => LEVELS.find(l => l.v === ch.value.lvl)?.t.toLowerCase() || '')
const daysLeft = computed(() => { const d = new Date(), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return last - d.getDate() + 1 })
const paused = computed(() => (prefs.pauses || []).some(p => (p.to || '9999') >= m + '-01' && p.from <= m + '-31'))
function pick(lvl) {
  setPref('challenges', { ...(prefs.challenges || {}), [m]: { lvl, target: t.value[lvl] } })
  picking.value = false
}
</script>

<style scoped>
.chal { margin: 0 16px; padding: 14px; }
.ch-top { display: flex; gap: 12px; align-items: center; }
.ch-top .grow { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.ch-top b { font-size: 16px; }
.ch-top b::first-letter { text-transform: uppercase; }
.ch-top span { font-size: 13px; color: var(--app-muted); }
.bar { height: 7px; border-radius: 4px; background: var(--app-field); overflow: hidden; margin-top: 12px; }
.bar i { display: block; height: 100%; border-radius: 4px; background: #ff9500; }
.lv { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
.lv-b { border: 0; border-radius: var(--r-btn); padding: 10px 8px; background: var(--app-field); color: var(--ion-text-color); font: inherit; text-align: left; display: flex; flex-direction: column; gap: 2px; }
.lv-b.on { box-shadow: inset 0 0 0 2px #ff9500; }
.lv-b.hint { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, #ff9500 60%, transparent); }
.lv-b b { font-size: 14px; }
.lv-b span { font-size: 13px; font-weight: 700; color: #ff9500; }
.lv-b small { font-size: 11px; color: var(--app-muted); line-height: 1.25; }
.note { margin: 10px 2px 0; font-size: 13px; color: var(--app-muted); }
.chg { margin-top: 10px; border: 0; background: none; padding: 0; font: inherit; font-size: 13px; font-weight: 600; color: #ff9500; }
</style>
