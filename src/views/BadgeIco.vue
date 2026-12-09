<!-- a badge is a weight plate seen from the front: every step of a ladder is a heavier plate in the competition colours
     (5 white, 10 green, 15 yellow, 20 blue, 25 red, then black iron and gold), the steel hub carries the ladder's icon.
     Not earned: an empty grey rubber plate, progress loading around it. Large ones carry the step on the rim. -->
<template>
  <span class="bdg" :class="[size, { off: !on, fresh: fresh && on }]" :style="{ '--b': c }" aria-hidden="true">
    <svg class="art" viewBox="0 0 64 64">
      <defs>
        <radialGradient :id="id + 'p'" cx=".38" cy=".32" r=".75"><stop offset="0" :stop-color="on ? plate.hi : 'var(--app-field)'" /><stop offset="1" :stop-color="on ? plate.c : 'var(--app-field)'" /></radialGradient>
        <linearGradient :id="id + 'h'" x1="0" y1="0" x2="1" y2="1"><stop offset="0" :stop-color="on ? '#f4f6f9' : 'var(--app-card)'" /><stop offset=".55" :stop-color="on ? '#b9c1cc' : 'var(--app-card)'" /><stop offset="1" :stop-color="on ? '#7c8592' : 'var(--app-card)'" /></linearGradient>
        <path :id="id + 'a'" d="M10.5 32a21.5 21.5 0 0 1 43 0" />
      </defs>
      <g class="plate">
        <circle cx="32" cy="32" r="31" :fill="on ? `url(#${id}p)` : 'transparent'" :stroke="on ? plate.edge : 'var(--app-muted)'" :stroke-width="on ? 1 : 1.4" :stroke-dasharray="on ? '' : '3 3.2'" :stroke-opacity="on ? 1 : 0.55" />
        <!-- the raised lip and the flat face of the plate -->
        <circle cx="32" cy="32" r="28.2" fill="none" :stroke="on ? plate.lip : 'transparent'" stroke-width="1.2" />
        <circle cx="32" cy="32" r="24.5" fill="none" :stroke="on ? plate.groove : 'transparent'" stroke-width="0.9" />
        <text v-if="size === 'lg' && step !== ''" class="rim" :fill="on ? plate.ink : 'var(--app-muted)'" font-size="6.6" font-weight="800" letter-spacing=".5"><textPath :href="'#' + id + 'a'" startOffset="50%" text-anchor="middle">{{ step }}</textPath></text>
        <!-- steel hub around the sleeve -->
        <circle cx="32" cy="32" r="14" :fill="on ? `url(#${id}h)` : 'var(--app-field)'" :stroke="on ? '#5d6570' : 'transparent'" stroke-width="0.8" />
        <circle cx="32" cy="32" r="11.6" fill="none" :stroke="on ? 'rgba(255,255,255,.55)' : 'transparent'" stroke-width="0.7" />
      </g>
      <circle v-if="!on && pct > 0" class="ring" cx="32" cy="32" r="31" :stroke-dashoffset="194.8 * (1 - pct)" />
    </svg>
    <ion-icon :icon="ICONS[ico] || ribbon" />
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import { barbell, flame, trendingUp, trophy, calendar, heart, scale, flag, ribbon } from 'ionicons/icons'
const props = defineProps({
  ico: { type: String, default: '' }, c: { type: String, default: '#7346f5' }, on: { type: Boolean, default: true },
  step: { type: [String, Number], default: '' }, pct: { type: Number, default: 0 },
  tier: { type: Number, default: 1 }, // 1-based step of the ladder: picks the plate
  size: { type: String, default: 'md' }, // sm 30 · md 46 · lg 72
  fresh: Boolean // just earned: the plate rolls in once
})
const ICONS = { dumbbell: barbell, flame, chart: trendingUp, trophy, calendar, heart, scale, flag }
// competition plates, lightest first: c = face, hi = light side, edge, lip (raised edge), groove, ink = rim lettering
const PLATES = [
  { c: '#e9e9ec', hi: '#ffffff', edge: '#b8b8c0', lip: 'rgba(0,0,0,.10)', groove: 'rgba(0,0,0,.14)', ink: '#3a3a44' },
  { c: '#159a52', hi: '#3fc47c', edge: '#0d6b38', lip: 'rgba(255,255,255,.22)', groove: 'rgba(0,0,0,.22)', ink: '#ffffff' },
  { c: '#f0b400', hi: '#ffd84d', edge: '#b88600', lip: 'rgba(255,255,255,.35)', groove: 'rgba(0,0,0,.18)', ink: '#3b2a00' },
  { c: '#1b56d6', hi: '#4b84ff', edge: '#123c99', lip: 'rgba(255,255,255,.22)', groove: 'rgba(0,0,0,.24)', ink: '#ffffff' },
  { c: '#d42a3c', hi: '#ff5a68', edge: '#931626', lip: 'rgba(255,255,255,.22)', groove: 'rgba(0,0,0,.24)', ink: '#ffffff' },
  { c: '#24252b', hi: '#4a4c55', edge: '#0d0d10', lip: 'rgba(255,255,255,.16)', groove: 'rgba(255,255,255,.10)', ink: '#e9e9ec' },
  { c: '#c99400', hi: '#ffe27a', edge: '#8a6400', lip: 'rgba(255,255,255,.4)', groove: 'rgba(80,50,0,.25)', ink: '#3b2a00' }
]
const plate = computed(() => PLATES[Math.max(0, Math.min(PLATES.length - 1, (props.tier || 1) - 1))])
const id = 'bd' + Math.random().toString(36).slice(2, 9) // own gradient ids per badge
</script>

<style scoped>
.bdg { position: relative; flex: none; --sz: 46px; width: var(--sz); height: var(--sz); }
.bdg.sm { --sz: 30px; }
.bdg.lg { --sz: 72px; }
/* list rows style every span inside them (theme.css): win over that */
span.bdg.bdg { display: grid; place-items: center; margin: 0; font-size: calc(var(--sz) * .27); color: #2b2f36; }
span.bdg.bdg.off { color: var(--app-muted); }
.art { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 1.5px 2px rgba(0, 0, 0, .28)); }
.off .art { filter: none; }
.bdg ion-icon { position: relative; }
.rim { text-transform: uppercase; }
.ring { fill: none; stroke: var(--b); stroke-width: 2.6; stroke-dasharray: 194.8; stroke-linecap: round; transform: rotate(-90deg); transform-origin: 32px 32px; }
/* just earned: the plate rolls onto the bar once */
.fresh { animation: roll .9s cubic-bezier(.2, 1.1, .3, 1) both; }
@keyframes roll { from { transform: translateX(-48px) rotate(-220deg); opacity: 0; } to { transform: none; opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .fresh { animation: none; } }
</style>
