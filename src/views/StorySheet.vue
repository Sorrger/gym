<!-- Story picture of a report or one workout: preview, look (dark / colour / light) and the share sheet (Instagram, Zapisz obraz…) -->
<template>
  <ion-modal :is-open="open" :initial-breakpoint="1" :breakpoints="[0, 1]" class="story-sheet" @didDismiss="emit('close')" @willPresent="make">
    <div class="ss">
      <div class="ss-head">
        <b>Obrazek do udostępnienia</b>
        <button class="ss-x press" @click="emit('close')" aria-label="Zamknij"><ion-icon :icon="close" /></button>
      </div>
      <div class="ss-styles">
        <button v-for="s in STORY_STYLES" :key="s.v" class="press" :class="{ on: style === s.v }" @click="setStyle(s.v)">{{ s.t }}</button>
      </div>
      <div ref="strip" class="ss-prev" data-noswipe @scroll.passive="onScroll">
        <div v-for="x in pics" :key="x.k" class="ss-pic">
          <div v-if="x.url" class="ss-frame">
            <img :src="x.url" :alt="x.t" @click="pics.length > 1 && (x.on = !x.on)" />
            <button v-if="pics.length > 1" class="ss-check press" :class="{ on: x.on }" :aria-pressed="x.on" :aria-label="x.on ? 'Odznacz obrazek' : 'Zaznacz obrazek'" @click="x.on = !x.on"><ion-icon v-if="x.on" :icon="checkmark" /></button>
          </div>
          <span v-else class="ss-wait">Tworzę obrazek…</span>
        </div>
        <span v-if="!pics.length" class="ss-wait">Tworzę obrazek…</span>
      </div>
      <div v-if="pics.length > 1" class="ss-dots">
        <button v-for="(x, i) in pics" :key="x.k" class="press" :class="{ on: i === cur }" :aria-label="x.t" @click="go(i)"><span />{{ i === cur ? t(x.t) : '' }}</button>
      </div>
      <button class="btn block ss-share press" :disabled="picked.length ? !picked.every(x => x.blob) : !pics[cur]?.blob" @click="share()"><ion-icon :icon="canShare ? shareOutline : downloadOutline" /> {{ shareLabel }}</button>
      <button v-if="pics.length > 1" class="btn block plain ss-all press" @click="selectAll">{{ picked.length === pics.length ? 'Odznacz wszystkie' : 'Zaznacz wszystkie' }}</button>
      <p class="ss-hint"><span v-if="pics.length > 1">Przesuń w bok i zaznacz kółkiem obrazki, które chcesz wysłać.</span> <span>{{ canShare ? 'W menu wybierz Instagram → Relacja albo „Zapisz obraz”, żeby trafił do Zdjęć.' : 'Obrazek zapisze się jako plik PNG.' }}</span></p>
      <p v-if="err" class="ss-err">{{ err }}</p>
    </div>
  </ion-modal>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import { IonModal, IonIcon } from '@ionic/vue'
import { close, shareOutline, downloadOutline, checkmark } from 'ionicons/icons'
import { storySlides, workoutSvg, toPng, STORY_STYLES } from '../story'
import { prefs } from '../prefs'
import { t } from '../i18n'

const props = defineProps({ open: Boolean, report: Object, title: String, workout: Object })
const emit = defineEmits(['close'])
const style = ref((() => { try { return localStorage.getItem('storyStyle') || 'dark' } catch { return 'dark' } })())
const pics = ref([]), cur = ref(0), err = ref(''), strip = ref(null)
const canShare = (() => { try { return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) } catch { return false } })()
const accent = () => { const a = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(); return /^#[0-9a-f]{6}$/i.test(a) ? a : '#7346f5' }
const fileName = (x = pics.value[cur.value]) => 'inch-up-' + (props.workout ? 'trening-' + props.workout.date : (props.report?.p.key || 'raport') + '-' + (x?.k || '')) + '.png'

// the picture is made as soon as the sheet opens, so the share button works inside the tap (iPhone needs that)
let n = 0
async function make() {
  if (!props.report && !props.workout) return
  const my = ++n
  err.value = ''
  try {
    const list = props.workout
      ? [{ k: 'w', t: 'Trening', svg: workoutSvg(props.workout, { style: style.value, accent: /^#[0-9a-f]{6}$/i.test(props.workout.color) ? props.workout.color : accent() }) }]
      : storySlides(props.report, { title: props.title, style: style.value, accent: accent(), body: prefs.weightOn || prefs.measuresOn })
    free()
    pics.value = list.map(x => ({ k: x.k, t: x.t, url: '', blob: null, on: !!pics.value.find(o => o.k === x.k)?.on }))
    if (cur.value >= list.length) cur.value = 0
    for (let i = 0; i < list.length; i++) {
      const b = await toPng(list[i].svg)
      if (my !== n) return
      pics.value[i] = { ...pics.value[i], blob: b, url: URL.createObjectURL(b) }
    }
  } catch { err.value = t('Nie udało się stworzyć obrazka') }
}
function setStyle(v) { style.value = v; try { localStorage.setItem('storyStyle', v) } catch {} ; make() }
watch(() => [props.report, props.workout], () => props.open && make())

function free() { for (const x of pics.value) if (x.url) URL.revokeObjectURL(x.url) }
// swiping the strip: which picture is in the middle
function onScroll() { const el = strip.value; if (el) cur.value = Math.max(0, Math.min(pics.value.length - 1, Math.round(el.scrollLeft / el.clientWidth))) }
function go(i) { strip.value?.scrollTo({ left: i * strip.value.clientWidth, behavior: 'smooth' }); cur.value = i }
function download(x) {
  const a = document.createElement('a'); a.href = x.url; a.download = fileName(x); document.body.appendChild(a); a.click(); a.remove()
}
// picked with the round checks (like Photos); none picked = the one in view
const picked = computed(() => pics.value.filter(x => x.on))
const shareLabel = computed(() => {
  const n = picked.value.length
  if (!canShare) return n ? t('Zapisz zaznaczone') + ' (' + n + ')' : t('Zapisz obrazek')
  if (n) return t('Udostępnij zaznaczone') + ' (' + n + ')'
  return t(pics.value.length > 1 ? 'Udostępnij ten obrazek' : 'Udostępnij')
})
function selectAll() { const on = picked.value.length !== pics.value.length; pics.value.forEach(x => { x.on = on }) }
async function share() {
  const list = picked.value.length ? picked.value : [pics.value[cur.value]]
  if (!list.every(x => x?.blob)) return
  const files = list.map(x => new File([x.blob], fileName(x), { type: 'image/png' }))
  if (canShare && (files.length === 1 || navigator.canShare?.({ files }))) {
    try { await navigator.share({ files }) } catch (e) { if (e?.name !== 'AbortError') list.forEach(download) }
  } else list.forEach(download)
}
onUnmounted(free)
</script>

<style>
.story-sheet { --height: auto; --background: var(--app-bg); --border-radius: 22px; }
.story-sheet .ss { padding: 14px 18px calc(env(safe-area-inset-bottom) + 18px); display: flex; flex-direction: column; gap: 12px; }
.story-sheet .ss-head { display: flex; align-items: center; justify-content: space-between; }
.story-sheet .ss-head b { font-size: 19px; }
.story-sheet .ss-x { width: 32px; height: 32px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--app-muted); font-size: 18px; display: grid; place-items: center; }
.story-sheet .ss-styles { display: flex; gap: 2px; padding: 2px; border-radius: 9px; background: var(--app-field); }
.story-sheet .ss-styles button { flex: 1; border: 0; padding: 7px 4px; border-radius: 7px; font: inherit; font-size: 14px; font-weight: 600; color: var(--ion-text-color); background: transparent; }
.story-sheet .ss-styles button.on { background: var(--app-card); box-shadow: 0 2px 6px rgba(0,0,0,.12); }
.ion-palette-dark .story-sheet .ss-styles button.on { background: #636366; }
.story-sheet .ss-prev { height: min(50vh, 440px); display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; margin: 0 -18px; }
.story-sheet .ss-prev::-webkit-scrollbar { display: none; }
.story-sheet .ss-pic { flex: 0 0 100%; scroll-snap-align: center; display: flex; justify-content: center; align-items: center; padding: 6px 0 12px; }
.story-sheet .ss-frame { position: relative; height: 100%; display: flex; justify-content: center; }
.story-sheet .ss-check { position: absolute; top: 10px; right: 10px; width: 30px; height: 30px; border-radius: 50%; border: 2px solid #fff; background: rgba(0,0,0,.28); box-shadow: 0 1px 4px rgba(0,0,0,.35); display: grid; place-items: center; padding: 0; color: #fff; font-size: 18px; }
.story-sheet .ss-check.on { background: var(--accent); border-color: #fff; }
.story-sheet .ss-pic img { height: 100%; width: auto; max-width: calc(100vw - 36px); object-fit: contain; border-radius: 18px; box-shadow: 0 6px 24px rgba(0,0,0,.25); }
.story-sheet .ss-prev > .ss-wait { margin: auto; }
.story-sheet .ss-dots { display: flex; justify-content: center; align-items: center; gap: 6px; min-height: 26px; }
.story-sheet .ss-dots button { display: inline-flex; align-items: center; gap: 6px; border: 0; background: transparent; padding: 4px; font: inherit; font-size: 13px; font-weight: 700; color: var(--accent); }
.story-sheet .ss-dots span { width: 8px; height: 8px; border-radius: 50%; background: color-mix(in srgb, var(--app-muted) 45%, transparent); }
.story-sheet .ss-dots .on span { width: 22px; border-radius: 4px; background: var(--accent); }
.story-sheet .ss-all { margin-top: -4px; }
.story-sheet .ss-wait { color: var(--app-muted); font-size: 14px; }
.story-sheet .ss-share { background: var(--accent); color: var(--on-accent, #fff); font-weight: 700; }
.story-sheet .ss-share ion-icon { font-size: 20px; }
.story-sheet .ss-hint { margin: 0; text-align: center; font-size: 13px; color: var(--app-muted); }
.story-sheet .ss-err { margin: 0; text-align: center; color: var(--app-bad); font-size: 13px; }
</style>
