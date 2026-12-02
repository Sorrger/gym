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
      <div class="ss-prev">
        <img v-if="url" :src="url" alt="Podgląd obrazka" />
        <span v-else class="ss-wait">Tworzę obrazek…</span>
      </div>
      <button class="btn block ss-share press" :disabled="!blob" @click="share"><ion-icon :icon="canShare ? shareOutline : downloadOutline" /> {{ canShare ? 'Udostępnij' : 'Zapisz obrazek' }}</button>
      <p class="ss-hint">{{ canShare ? 'W menu wybierz Instagram → Relacja albo „Zapisz obraz”, żeby trafił do Zdjęć.' : 'Obrazek zapisze się jako plik PNG.' }}</p>
      <p v-if="err" class="ss-err">{{ err }}</p>
    </div>
  </ion-modal>
</template>

<script setup>
import { ref, watch, onUnmounted } from 'vue'
import { IonModal, IonIcon } from '@ionic/vue'
import { close, shareOutline, downloadOutline } from 'ionicons/icons'
import { storySvg, workoutSvg, toPng, STORY_STYLES } from '../story'
import { t } from '../i18n'

const props = defineProps({ open: Boolean, report: Object, title: String, workout: Object })
const emit = defineEmits(['close'])
const style = ref((() => { try { return localStorage.getItem('storyStyle') || 'dark' } catch { return 'dark' } })())
const url = ref(''), blob = ref(null), err = ref('')
const canShare = (() => { try { return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) } catch { return false } })()
const accent = () => { const a = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(); return /^#[0-9a-f]{6}$/i.test(a) ? a : '#7346f5' }
const fileName = () => 'inch-up-' + (props.workout ? 'trening-' + props.workout.date : props.report?.p.key || 'raport') + '.png'

// the picture is made as soon as the sheet opens, so the share button works inside the tap (iPhone needs that)
let n = 0
async function make() {
  if (!props.report && !props.workout) return
  const my = ++n
  err.value = ''
  try {
    const svg = props.workout ? workoutSvg(props.workout, { style: style.value, accent: /^#[0-9a-f]{6}$/i.test(props.workout.color) ? props.workout.color : accent() }) : storySvg(props.report, { title: props.title, style: style.value, accent: accent() })
    const b = await toPng(svg)
    if (my !== n) return
    if (url.value) URL.revokeObjectURL(url.value)
    blob.value = b; url.value = URL.createObjectURL(b)
  } catch { err.value = t('Nie udało się stworzyć obrazka') }
}
function setStyle(v) { style.value = v; try { localStorage.setItem('storyStyle', v) } catch {} ; make() }
watch(() => [props.report, props.workout], () => props.open && make())

function download() {
  const a = document.createElement('a'); a.href = url.value; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove()
}
async function share() {
  if (!blob.value) return
  const file = new File([blob.value], fileName(), { type: 'image/png' })
  if (canShare) {
    try { await navigator.share({ files: [file] }) } catch (e) { if (e?.name !== 'AbortError') download() }
  } else download()
}
onUnmounted(() => url.value && URL.revokeObjectURL(url.value))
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
.story-sheet .ss-prev { height: min(50vh, 440px); display: flex; justify-content: center; align-items: center; }
.story-sheet .ss-prev img { height: min(50vh, 440px); width: auto; max-width: 100%; object-fit: contain; border-radius: 18px; box-shadow: 0 6px 24px rgba(0,0,0,.25); }
.story-sheet .ss-wait { color: var(--app-muted); font-size: 14px; }
.story-sheet .ss-share { background: var(--accent); color: var(--on-accent, #fff); font-weight: 700; }
.story-sheet .ss-share ion-icon { font-size: 20px; }
.story-sheet .ss-hint { margin: 0; text-align: center; font-size: 13px; color: var(--app-muted); }
.story-sheet .ss-err { margin: 0; text-align: center; color: var(--app-bad); font-size: 13px; }
</style>
