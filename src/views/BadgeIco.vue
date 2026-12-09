<!-- one badge as a medal: ladder colour, its icon, the step number under it; grey + progress ring when not yet earned -->
<template>
  <span class="bdg" :class="{ off: !on, big }" :style="{ '--b': c }" aria-hidden="true">
    <svg v-if="!on && pct > 0" class="ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" class="r0" /><circle cx="22" cy="22" r="20" class="r1" :style="{ strokeDashoffset: 125.7 * (1 - pct) }" /></svg>
    <ion-icon :icon="ICONS[ico] || ribbon" />
    <em v-if="step" class="num">{{ step }}</em>
  </span>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'
import { barbell, flame, trendingUp, trophy, calendar, heart, scale, flag, ribbon } from 'ionicons/icons'
defineProps({ ico: { type: String, default: '' }, c: { type: String, default: 'var(--accent)' }, on: { type: Boolean, default: true }, step: { type: [String, Number], default: '' }, pct: { type: Number, default: 0 }, big: Boolean })
const ICONS = { dumbbell: barbell, flame, chart: trendingUp, trophy, calendar, heart, scale, flag }
</script>

<style scoped>
.bdg { position: relative; flex: none; width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; font-size: 21px; color: #fff;
  background: radial-gradient(circle at 30% 25%, color-mix(in srgb, var(--b) 70%, #fff), var(--b) 70%); box-shadow: 0 0 0 3px color-mix(in srgb, var(--b) 25%, transparent); }
.bdg.big { width: 64px; height: 64px; font-size: 30px; }
.bdg.off { color: var(--app-muted); background: var(--app-field); box-shadow: none; }
.bdg em { position: absolute; bottom: -6px; left: 50%; transform: translateX(-50%); min-width: 20px; padding: 1px 5px; border-radius: 999px; font-style: normal; font-size: 10px; font-weight: 800; line-height: 1.3;
  color: #fff; background: var(--b); box-shadow: 0 0 0 2px var(--app-card); white-space: nowrap; }
.bdg.off em { color: var(--app-muted); background: var(--app-field); }
.ring { position: absolute; inset: -2px; width: calc(100% + 4px); height: calc(100% + 4px); transform: rotate(-90deg); }
.ring circle { fill: none; stroke-width: 3; }
.ring .r0 { stroke: transparent; }
.ring .r1 { stroke: var(--b); stroke-dasharray: 125.7; stroke-linecap: round; }
</style>
