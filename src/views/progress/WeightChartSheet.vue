<!-- full-screen weight chart for analysis: range chips, drag sideways (or ‹ ›) to move back in time, layer switches,
     numbers for exactly what is on screen (change, pace from a line through the weigh-ins, low/high, average intake) -->
<template>
  <ion-modal :is-open="open" class="wbig-sheet" @didPresent="ready" @didDismiss="close">
    <div class="wb">
      <div class="wb-head">
        <b>Wykres wagi</b>
        <button class="wb-x press" aria-label="Zamknij" @click="close"><ion-icon :icon="closeIco" /></button>
      </div>
      <div class="wb-seg">
        <button v-for="r in RANGES" :key="r.t" class="press" :class="{ on: range === r.d }" @click="setRange(r.d)">{{ r.t }}</button>
      </div>
      <div class="wb-nav num">
        <button class="press" :disabled="!canBack" aria-label="Wcześniej" @click="move(1)"><ion-icon :icon="chevronBack" /></button>
        <span>{{ view ? dstr(view.from) + ' – ' + dstr(Math.min(view.to, lastX)) : '' }}</span>
        <button class="press" :disabled="!canFwd" aria-label="Później" @click="move(-1)"><ion-icon :icon="chevronForward" /></button>
      </div>
      <div ref="wrap" class="wb-chart" @pointerdown="down" @pointermove="drag" @pointerup="up" @pointercancel="up" @pointerleave="up">
        <canvas ref="cv"></canvas>
      </div>
      <p v-if="range" class="wb-tip">Przesuń palcem w bok, żeby cofnąć się w czasie.</p>
      <div class="wb-tog">
        <button v-for="l in layers" :key="l.k" class="press" :class="{ on: show[l.k] }" @click="show[l.k] = !show[l.k]"><i :class="'t-' + l.k"></i>{{ l.t }}</button>
      </div>
      <div v-if="sum" class="wb-sum num">
        <div><small>Zmiana</small><b :class="tone(sum.change)">{{ sum.change == null ? '–' : sign(sum.change) + ' ' + wu() }}</b></div>
        <div><small>Tempo</small><b :class="sum.wk == null ? '' : tone(sum.wk)">{{ sum.wk == null ? '–' : sign2(sum.wk) }}<i v-if="sum.wk != null"> {{ wu() }}/tydz.</i></b></div>
        <div><small>% na tydzień</small><b>{{ sum.pct == null ? '–' : sign2(sum.pct) + ' %' }}</b></div>
        <div><small>Najniżej</small><b>{{ fmtKg(r1(sum.min)) }}</b></div>
        <div><small>Najwyżej</small><b>{{ fmtKg(r1(sum.max)) }}</b></div>
        <div><small>Pomiarów</small><b>{{ sum.n }}</b></div>
        <div v-if="sum.kcal" class="wide"><small>Jedzenie w tym czasie</small><b>ok. {{ sum.kcal }} kcal dziennie</b></div>
      </div>
      <p class="wb-note">Tempo = linia przez pomiary na ekranie (bez dni po cheat dayu). Puste kółka = woda po cheat dayu.</p>
    </div>
  </ion-modal>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onBeforeUnmount } from 'vue'
import { IonModal, IonIcon } from '@ionic/vue'
import { close as closeIco, chevronBack, chevronForward } from 'ionicons/icons'
import { weightChart, dnum, dstr } from './weightChart'
import { fitLine } from '../../weight'
import { fmtKg } from '../../store'
import { wu } from '../../units'
import { prefs } from '../../prefs'

const props = defineProps({ open: Boolean, list: { type: /** @type {import('vue').PropType<any[]>} */ (Array), default: () => [] }, P: { type: Object, default: null }, steps: { type: /** @type {import('vue').PropType<any[]>} */ (Array), default: () => [] }, goal: { type: Number, default: null } })
const emit = defineEmits(['close'])
const RANGES = [{ t: '2 tyg.', d: 14 }, { t: 'Miesiąc', d: 30 }, { t: '3 mies.', d: 91 }, { t: '6 mies.', d: 182 }, { t: 'Całość', d: null }]
const range = ref(null), off = ref(0) // off = days moved back from the newest
const show = reactive({ dots: true, avg: true, proj: true, goal: true, kcal: true })
const layers = computed(() => [{ k: 'dots', t: 'Pomiary' }, { k: 'avg', t: 'Średnia 7 dni' }, ...(props.P ? [{ k: 'proj', t: 'Prognoza' }] : []),
  ...(props.goal ? [{ k: 'goal', t: 'Cel' }] : []), ...(props.steps.length ? [{ k: 'kcal', t: 'Kalorie' }] : [])])
const r1 = v => Math.round(v * 10) / 10
const sign = v => { const r = r1(v); return (r > 0 ? '+' : r < 0 ? '−' : '±') + fmtKg(Math.abs(r)) }
const sign2 = v => { const r = Math.round(v * 100) / 100; return (r > 0 ? '+' : r < 0 ? '−' : '±') + fmtKg(Math.abs(r)) }
const tone = v => { const g = prefs.goal; if (v == null || g === 'maintain' || Math.abs(v) < 0.05) return ''; return (g === 'bulk' ? v > 0 : v < 0) ? 'ok' : 'bad' }

const firstX = computed(() => (props.list.length ? dnum(props.list[0].date) : 0))
const lastX = computed(() => (props.list.length ? dnum(props.list.at(-1).date) : 0))
// the newest edge of the view: last weigh-in + the forecast when it is shown (4 weeks on "Całość", ~30 % of a shorter view)
const edge = computed(() => lastX.value + (show.proj && props.P ? (props.P.ago || 0) + (range.value ? Math.min(28, Math.round(range.value * 0.3)) : 28) : 0))
const maxOff = computed(() => (range.value ? Math.max(0, edge.value - range.value - firstX.value) : 0))
const view = computed(() => {
  if (!props.list.length) return null
  if (!range.value) return { from: firstX.value, to: edge.value }
  const to = edge.value - Math.min(off.value, maxOff.value)
  return { from: to - range.value, to }
})
const canBack = computed(() => range.value && off.value < maxOff.value - 0.5)
const canFwd = computed(() => range.value && off.value > 0.5)
function setRange(d) { range.value = d; off.value = 0 }
function move(dir) { off.value = Math.max(0, Math.min(maxOff.value, off.value + dir * Math.round(range.value / 2))) }

// numbers for what is on screen
const sum = computed(() => {
  const v = view.value
  if (!v) return null
  const inV = props.list.filter(p => { const x = dnum(p.date); return x >= v.from && x <= v.to })
  if (!inV.length) return null
  const real = inV.filter(p => !p.water && !p.odd), kg = inV.map(p => p.kg)
  const f = real.length >= 3 && dnum(real.at(-1).date) - dnum(real[0].date) >= 7 ? fitLine(real.map(p => ({ x: dnum(p.date) - lastX.value, y: p.kg }))) : null
  const ends = inV.filter(p => !p.held)
  let kcal = null
  if (props.steps.length) {
    const vals = []
    for (let x = Math.max(v.from, dnum(inV[0].date)); x <= Math.min(v.to, dnum(inV.at(-1).date)); x++) { const s = props.steps.filter(z => z.x <= x).at(-1); if (s) vals.push(s.kcal) }
    if (vals.length >= 7) kcal = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length / 10) * 10
  }
  const lvl = f ? f.a + f.b * (dnum(real.at(-1).date) - lastX.value) : null
  return { n: inV.length, min: Math.min(...kg), max: Math.max(...kg), change: ends.length > 1 ? ends.at(-1).avg - ends[0].avg : null,
    wk: f ? f.b * 7 : null, pct: f && lvl ? f.b * 7 / lvl * 100 : null, kcal }
})

const cv = ref(null), wrap = ref(null)
let chart = null, isOpen = false
function draw(still) {
  if (!isOpen || !cv.value || !props.list.length) return
  const v = view.value, pts = props.list.filter(p => { const x = dnum(p.date); return x >= v.from - 8 && x <= v.to + 1 })
  chart?.destroy()
  chart = weightChart(cv.value, { pts: pts.length ? pts : props.list, all: props.list, P: props.P, goal: props.goal, from: v.from, to: v.to, show, steps: props.steps, big: true, still, fitGoal: !range.value })
}
function ready() { isOpen = true; nextTick(() => draw()) }
function close() { isOpen = false; chart?.destroy(); chart = null; emit('close') }
// while dragging only the x range moves (cheap); the full redraw (y range fitted to the view) comes on release
watch(view, v => {
  if (start && chart) { chart.options.scales.x.min = v.from; chart.options.scales.x.max = v.to; chart.update('none') } else nextTick(() => draw(true))
})
watch(() => ({ ...show }), () => nextTick(() => draw(true)))
watch(() => props.list, () => nextTick(() => draw(true)))
// drag sideways: move the view (only when a range is picked); a short tap still shows the tooltip
let start = null
function down(e) { if (range.value && maxOff.value) start = { x: e.clientX, off: off.value, w: wrap.value?.clientWidth || 300 } }
function drag(e) {
  if (!start) return
  const dx = e.clientX - start.x
  if (Math.abs(dx) < 6) return
  off.value = Math.max(0, Math.min(maxOff.value, start.off + dx / start.w * range.value))
}
function up() { const was = start && off.value !== start.off; start = null; if (was) draw(true) }
let ro
watch(wrap, el => { ro?.disconnect(); if (el && window.ResizeObserver) { ro = new ResizeObserver(() => draw(true)); ro.observe(el) } })
onBeforeUnmount(() => { ro?.disconnect(); chart?.destroy() })
</script>

<style>
.wbig-sheet { --width: 100%; --height: 100%; --background: var(--app-bg); }
.wbig-sheet .wb { height: 100%; overflow-y: auto; display: flex; flex-direction: column; padding: calc(10px + env(safe-area-inset-top, 0px)) 14px calc(16px + env(safe-area-inset-bottom, 0px)); box-sizing: border-box; }
.wbig-sheet .wb > * { flex-shrink: 0; }
.wbig-sheet .wb-head { display: flex; align-items: center; gap: 10px; margin: 4px 2px 10px; }
.wbig-sheet .wb-head b { flex: 1; font-size: 21px; font-weight: 700; }
.wbig-sheet .wb-x { width: 34px; height: 34px; border: 0; border-radius: 50%; background: var(--app-field); color: var(--ion-text-color); display: grid; place-items: center; font-size: 18px; }
.wbig-sheet .wb-seg { display: flex; background: var(--app-field); border-radius: 10px; padding: 2px; gap: 2px; }
.wbig-sheet .wb-seg button { flex: 1; border: 0; background: none; color: var(--ion-text-color); font-size: 13.5px; font-weight: 600; padding: 7px 2px; border-radius: 8px; }
.wbig-sheet .wb-seg button.on { background: var(--app-card); color: var(--accent); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.wbig-sheet .wb-nav { display: flex; align-items: center; justify-content: space-between; margin: 8px 0 2px; font-size: 14px; color: var(--app-muted); }
.wbig-sheet .wb-nav button { width: 36px; height: 30px; border: 0; border-radius: 9px; background: var(--app-field); color: var(--accent); display: grid; place-items: center; font-size: 17px; }
.wbig-sheet .wb-nav button:disabled { opacity: .35; }
.wbig-sheet .wb-chart { position: relative; height: max(300px, min(56vh, 520px)); touch-action: pan-y; margin: 4px -4px 0; }
.wbig-sheet .wb-tip { margin: 4px 2px 0; font-size: 12px; color: var(--app-muted); text-align: center; }
.wbig-sheet .wb-tog { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 4px; }
.wbig-sheet .wb-tog button { border: 0; border-radius: 999px; padding: 6px 11px; font-size: 13.5px; font-weight: 600; background: var(--app-field); color: var(--app-muted); display: flex; align-items: center; gap: 6px; }
.wbig-sheet .wb-tog button.on { background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--ion-text-color); }
.wbig-sheet .wb-tog i { width: 12px; height: 3px; border-radius: 2px; background: var(--accent); }
.wbig-sheet .wb-tog .t-dots { width: 8px; height: 8px; border-radius: 50%; background: var(--app-muted); }
.wbig-sheet .wb-tog .t-proj { background: repeating-linear-gradient(90deg, var(--accent) 0 4px, transparent 4px 7px); }
.wbig-sheet .wb-tog .t-goal { background: repeating-linear-gradient(90deg, var(--app-ok) 0 2px, transparent 2px 5px); }
.wbig-sheet .wb-tog .t-kcal { width: 3px; height: 12px; background: var(--app-muted); }
.wbig-sheet .wb-sum { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1px; background: var(--app-line); border-radius: 14px; overflow: hidden; margin-top: 8px; }
.wbig-sheet .wb-sum > div { background: var(--app-card); padding: 10px 12px; display: flex; flex-direction: column; gap: 2px; }
.wbig-sheet .wb-sum .wide { grid-column: 1 / -1; }
.wbig-sheet .wb-sum small { font-size: 12px; color: var(--app-muted); }
.wbig-sheet .wb-sum b { font-size: 17px; font-weight: 700; }
.wbig-sheet .wb-sum b i { margin-left: 3px; font-style: normal; font-size: 12px; font-weight: 500; color: var(--app-muted); }
.wbig-sheet .wb-sum b.ok { color: var(--app-ok); } .wbig-sheet .wb-sum b.bad { color: var(--app-bad); }
.wbig-sheet .wb-note { margin: 10px 2px 0; font-size: 12px; color: var(--app-muted); line-height: 1.4; }
@media (orientation: landscape) and (max-height: 500px) { .wbig-sheet .wb-chart { height: calc(100vh - 120px); } }
</style>
