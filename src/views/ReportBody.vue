<!-- report figure: front + back body, each muscle coloured by its strength change, callouts with % per body part -->
<template>
  <svg class="rbody" viewBox="0 0 340 232" role="img" :aria-label="aria">
    <g v-for="(v, vi) in fig.VIEWS" :key="v.id" :transform="`translate(${vi ? BACK_X : FRONT_X} ${TOP})`">
      <defs v-html="gapMask(mid + v.id, v.regions, v.lines)" />
      <g :mask="`url(#${mid + v.id})`">
        <path v-for="(d, i) in fig.BASE" :key="'b' + i" :d="d" class="base" />
        <path v-for="(r, i) in v.regions" :key="i" :d="r.d" class="mus" :style="{ fill: fillOf(r.m) }" />
      </g>
      <path v-for="(d, i) in v.hair || []" :key="'h' + i" :d="d" class="hairf" />
      <text x="50" y="222" class="vlbl">{{ v.name }}</text>
    </g>
    <g v-for="c in calls" :key="c.t" class="call" :class="c.cls">
      <path :d="c.line" class="ln" />
      <circle :cx="c.px" :cy="c.py" r="2.2" class="dot" />
      <text :x="c.tx" :y="c.ty - 4" :text-anchor="c.anchor" class="cn">{{ c.t }}</text>
      <text :x="c.tx" :y="c.ty + 11" :text-anchor="c.anchor" class="cv num">{{ c.v }}</text>
    </g>
  </svg>
</template>

<script setup>
import { t } from '../i18n'
import { computed } from 'vue'
import { shapesFor, gapMask, maskId } from './bodyShapes'
const mid = maskId()
import { isFemale } from '../account'
import { LOC } from '../i18n'
import { callouts, FRONT_X, BACK_X, TOP } from './reportFigure'

const props = defineProps({ muscles: { type: Object, default: () => ({}) } }) // { id: { pct, n } }

const fig = computed(() => shapesFor(isFemale()))
const nf = computed(() => new Intl.NumberFormat(LOC(), { maximumFractionDigits: 1 }))
const fmtPct = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + nf.value.format(Math.abs(v)) + ' %'
function fillOf(m) {
  const x = props.muscles[m]
  if (!x) return null
  const k = Math.min(1, Math.abs(x.pct) / 12), share = Math.round(35 + 65 * k)
  if (x.pct > 0.5) return `color-mix(in srgb, var(--app-ok, #28b463) ${share}%, transparent)`
  if (x.pct < -0.5) return `color-mix(in srgb, var(--app-bad, #ff3b30) ${share}%, transparent)`
  return 'color-mix(in srgb, #ffb340 55%, transparent)'
}

const calls = computed(() => callouts(props.muscles, isFemale()).map(c => ({ ...c, v: fmtPct(c.val), cls: c.tone })))
const aria = computed(() => calls.value.map(c => t(c.t) + ' ' + c.v).join(', '))
</script>

<style scoped>
.rbody { display: block; width: 100%; height: auto; }
.base { fill: color-mix(in srgb, var(--ion-text-color, #000) 7%, transparent); }
.mus { fill: color-mix(in srgb, var(--ion-text-color, #000) 10%, transparent); }
.ion-palette-dark .base { fill: color-mix(in srgb, var(--ion-text-color, #fff) 13%, transparent); }
.ion-palette-dark .mus { fill: color-mix(in srgb, var(--ion-text-color, #fff) 18%, transparent); }
.hairf { fill: color-mix(in srgb, var(--ion-text-color, #000) 22%, transparent); }
.ion-palette-dark .hairf { fill: color-mix(in srgb, var(--ion-text-color, #fff) 32%, transparent); }
.vlbl { font-size: 10px; font-weight: 600; text-anchor: middle; fill: var(--app-muted, #888); }
.ln { fill: none; stroke: var(--app-muted, #888); stroke-width: .8; opacity: .6; }
.dot { fill: var(--ion-text-color, #000); }
.cn { font-size: 10px; font-weight: 600; fill: var(--app-muted, #888); }
.cv { font-size: 14px; font-weight: 800; fill: var(--ion-text-color, #000); }
.up .cv { fill: var(--app-ok, #28b463); }
.down .cv { fill: var(--app-bad, #ff3b30); }
.flat .cv { fill: #e89a00; }
</style>
