<template>
  <svg class="bodymap" :viewBox="`0 0 ${labels ? 212 : 208} ${labels ? 226 : 214}`" role="img" :aria-label="ariaText">
    <g v-for="(v, vi) in VIEWS" :key="v.id" :transform="`translate(${vi * 108 + 2} 2)`">
      <path v-for="(d, i) in BASE" :key="'b' + i" :d="d" class="base" />
      <path v-for="(r, i) in v.regions" :key="i" :d="r.d" :class="cls(r.m)" />
      <text v-if="labels" x="50" y="222" class="lbl">{{ v.name }}</text>
    </g>
  </svg>
</template>

<script setup>
import { computed } from 'vue'
import { MUSCLE_NAMES } from '../muscles'
import { BASE, VIEWS } from './bodyShapes'

const props = defineProps({ main: { type: Array, default: () => [] }, help: { type: Array, default: () => [] }, labels: Boolean })

const ariaText = computed(() => 'Mięśnie: ' + props.main.map(m => MUSCLE_NAMES[m].toLowerCase()).join(', ') +
  (props.help.length ? '; pomocniczo: ' + props.help.map(m => MUSCLE_NAMES[m].toLowerCase()).join(', ') : ''))

const cls = m => props.main.includes(m) ? 'mus main' : props.help.includes(m) ? 'mus help' : 'mus'
</script>

<style scoped>
.bodymap { display: block; height: 100%; width: auto; }
.base { fill: color-mix(in srgb, var(--ion-text-color, #000) 7%, transparent); }
.mus { fill: color-mix(in srgb, var(--ion-text-color, #000) 9%, transparent); transition: fill .25s; }
.mus.help { fill: color-mix(in srgb, var(--c, #8a5cf6) 38%, transparent); }
.mus.main { fill: var(--c, #8a5cf6); }
:global(.ion-palette-dark) .base { fill: color-mix(in srgb, var(--ion-text-color, #fff) 13%, transparent); }
:global(.ion-palette-dark) .mus { fill: color-mix(in srgb, var(--ion-text-color, #fff) 19%, transparent); }
:global(.ion-palette-dark) .mus.help { fill: color-mix(in srgb, var(--c, #8a5cf6) 50%, transparent); }
.lbl { font-size: 11px; font-weight: 600; text-anchor: middle; fill: var(--app-muted, #888); }
</style>
