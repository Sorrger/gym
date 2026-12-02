<!-- report figure: front + back body, each muscle coloured by its strength change, callouts with % per body part -->
<template>
  <svg class="rbody" viewBox="0 0 340 232" role="img" :aria-label="aria">
    <g v-for="(v, vi) in VIEWS" :key="v.id" :transform="`translate(${vi ? 172 : 68} 8)`">
      <path v-for="(d, i) in BASE" :key="'b' + i" :d="d" class="base" />
      <path v-for="(r, i) in v.regions" :key="i" :d="r.d" class="mus" :style="{ fill: fillOf(r.m) }" />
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
import { computed } from 'vue'
import { BASE, VIEWS } from './bodyShapes'
import { LOC } from '../i18n'

const props = defineProps({ muscles: { type: Object, default: () => ({}) } }) // { id: { pct, n } }

// body parts with a callout: muscles averaged, the point it points at (figure units) and the side
const PARTS = [
  { t: 'Barki', m: ['shoulders'], v: 0, p: [27, 45] },
  { t: 'Klatka', m: ['chest'], v: 0, p: [40, 51] },
  { t: 'Biceps', m: ['biceps'], v: 0, p: [22, 64] },
  { t: 'Brzuch', m: ['abs', 'obliques'], v: 0, p: [45, 82] },
  { t: 'Przód ud', m: ['quads'], v: 0, p: [40, 140] },
  { t: 'Łydki', m: ['calves'], v: 0, p: [41, 184] },
  { t: 'Tył barków', m: ['reardelts'], v: 1, p: [73, 45] },
  { t: 'Plecy', m: ['lats', 'upperback', 'traps'], v: 1, p: [63, 62] },
  { t: 'Triceps', m: ['triceps'], v: 1, p: [78, 64] },
  { t: 'Dolne plecy', m: ['lowerback'], v: 1, p: [53, 86] },
  { t: 'Pośladki', m: ['glutes'], v: 1, p: [59, 112] },
  { t: 'Tył ud', m: ['hamstrings'], v: 1, p: [60, 146] }
]
const nf = computed(() => new Intl.NumberFormat(LOC(), { maximumFractionDigits: 1 }))
const fmtPct = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + nf.value.format(Math.abs(v)) + ' %'
function partVal(ms) {
  let sum = 0, n = 0
  for (const m of ms) { const x = props.muscles[m]; if (x) { sum += x.pct * x.n; n += x.n } }
  return n ? Math.round(sum / n * 10) / 10 : null
}
const tone = v => (v == null ? '' : v > 0.5 ? 'up' : v < -0.5 ? 'down' : 'flat')
function fillOf(m) {
  const x = props.muscles[m]
  if (!x) return null
  const k = Math.min(1, Math.abs(x.pct) / 12), share = Math.round(35 + 65 * k)
  if (x.pct > 0.5) return `color-mix(in srgb, var(--app-ok, #28b463) ${share}%, transparent)`
  if (x.pct < -0.5) return `color-mix(in srgb, var(--app-bad, #ff3b30) ${share}%, transparent)`
  return 'color-mix(in srgb, #ffb340 55%, transparent)'
}

// callouts: front parts on the left edge, back parts on the right; labels pushed apart so they never overlap
const calls = computed(() => {
  const out = []
  for (const side of [0, 1]) {
    const list = PARTS.filter(c => c.v === side).map(c => ({ ...c, val: partVal(c.m) })).filter(c => c.val != null)
      .map(c => ({ ...c, px: c.p[0] + (side ? 172 : 68), py: c.p[1] + 8, ty: 0 }))
      .sort((a, b) => a.py - b.py)
    let y = -Infinity
    for (const c of list) { c.ty = Math.max(c.py, y + 30); y = c.ty }
    const over = list.length ? list.at(-1).ty - 218 : 0
    if (over > 0) for (const c of list) c.ty -= over
    for (let i = 1; i < list.length; i++) list[i].ty = Math.max(list[i].ty, list[i - 1].ty + 30)
    for (const c of list) {
      const tx = side ? 338 : 2, ex = side ? 282 : 58
      out.push({ t: c.t, v: fmtPct(c.val), cls: tone(c.val), px: c.px, py: c.py, tx, ty: c.ty, anchor: side ? 'end' : 'start',
        line: `M${c.px} ${c.py}L${ex} ${c.ty}L${side ? ex + 6 : ex - 6} ${c.ty}` })
    }
  }
  return out
})
const aria = computed(() => calls.value.map(c => c.t + ' ' + c.v).join(', '))
</script>

<style scoped>
.rbody { display: block; width: 100%; height: auto; }
.base { fill: color-mix(in srgb, var(--ion-text-color, #000) 7%, transparent); }
.mus { fill: color-mix(in srgb, var(--ion-text-color, #000) 10%, transparent); }
:global(.ion-palette-dark) .base { fill: color-mix(in srgb, var(--ion-text-color, #fff) 13%, transparent); }
:global(.ion-palette-dark) .mus { fill: color-mix(in srgb, var(--ion-text-color, #fff) 18%, transparent); }
.vlbl { font-size: 10px; font-weight: 600; text-anchor: middle; fill: var(--app-muted, #888); }
.ln { fill: none; stroke: var(--app-muted, #888); stroke-width: .8; opacity: .6; }
.dot { fill: var(--ion-text-color, #000); }
.cn { font-size: 10px; font-weight: 600; fill: var(--app-muted, #888); }
.cv { font-size: 14px; font-weight: 800; fill: var(--ion-text-color, #000); }
.up .cv { fill: var(--app-ok, #28b463); }
.down .cv { fill: var(--app-bad, #ff3b30); }
.flat .cv { fill: #e89a00; }
</style>
