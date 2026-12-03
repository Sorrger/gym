<template>
  <Teleport to="body">
    <Transition name="np">
      <div v-if="pad.el" ref="box" class="np" data-noswipe @pointerdown.prevent @touchstart.prevent @mousedown.prevent>
        <div class="np-bar">
          <template v-if="pad.step">
            <button class="np-step num" aria-label="Mniej" @pointerdown.prevent="nudge(-1)">−{{ stepTxt }}</button>
            <button class="np-step num" aria-label="Więcej" @pointerdown.prevent="nudge(1)">+{{ stepTxt }}</button>
          </template>
          <span class="np-sp" />
          <button v-if="pad.hasNext" class="np-next" @pointerdown.prevent="next">Dalej</button>
          <button class="np-done" @pointerdown.prevent="closePad">Gotowe</button>
        </div>
        <div class="np-keys">
          <button v-for="k in KEYS" :key="k" class="np-k num" :data-k="k" @pointerdown.prevent="press(k)">{{ k }}</button>
          <button v-if="pad.mode !== 'int'" class="np-k np-sep num" data-k="sep" @pointerdown.prevent="press('sep')">{{ sep }}</button>
          <span v-else class="np-k np-blank" />
          <button class="np-k num" data-k="0" @pointerdown.prevent="press('0')">0</button>
          <button class="np-k np-del" data-k="del" aria-label="Usuń" @pointerdown.prevent="delDown" @pointerup="stop" @pointercancel="stop" @pointerleave="stop">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /><path d="m11.5 9.5 5 5m0-5-5 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg>
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch, nextTick } from 'vue'
import { pad, press, nudge, next, closePad } from '../numpad'
import { LOC } from '../i18n'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
const sep = (0.5).toLocaleString(LOC()).includes(',') ? ',' : '.'
const stepTxt = computed(() => String(pad.step).replace('.', sep))

// backspace repeats while held
let hold = 0, rep = 0
function delDown() {
  press('del')
  stop()
  hold = window.setTimeout(() => { rep = window.setInterval(() => press('del'), 70) }, 380)
}
function stop() { clearTimeout(hold); clearInterval(rep) }

// screens and dialogs make room for the keypad through --np-h
const box = ref(null)
let ro = null
watch(() => pad.el, async el => {
  await nextTick()
  ro?.disconnect()
  if (el && box.value) {
    ro = new ResizeObserver(() => document.documentElement.style.setProperty('--np-h', (box.value?.offsetHeight || 0) + 'px'))
    ro.observe(box.value)
  } else { document.documentElement.style.setProperty('--np-h', '0px'); stop() }
})
onBeforeUnmount(() => { ro?.disconnect(); stop() })
</script>

<style>
/* room under the content while the keypad is up */
body.np-open ion-content { --padding-bottom: calc(var(--np-h, 0px) + 24px); }
</style>

<style scoped>
.np { position: fixed; left: 0; right: 0; bottom: 0; z-index: 100002; padding: 6px 6px calc(6px + env(safe-area-inset-bottom));
  background: color-mix(in srgb, var(--app-bg) 88%, transparent); -webkit-backdrop-filter: blur(20px) saturate(1.4); backdrop-filter: blur(20px) saturate(1.4);
  border-top: .5px solid var(--app-line, rgba(0, 0, 0, .12)); touch-action: manipulation; user-select: none; -webkit-user-select: none; }
.np-bar { display: flex; align-items: center; gap: 6px; padding: 2px 2px 6px; }
.np-sp { flex: 1; }
.np-bar button { border: 0; height: 34px; border-radius: 999px; padding: 0 14px; font: inherit; font-size: 15px; font-weight: 600; }
.np-step { background: var(--app-card); color: var(--ion-text-color); min-width: 64px; }
.np-next { background: transparent; color: var(--accent); }
.np-done { background: var(--accent); color: var(--on-accent, #fff); }
.np-keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; max-width: 520px; margin: 0 auto; }
.np-k { height: 50px; border: 0; border-radius: 12px; background: var(--app-card); color: var(--ion-text-color);
  font-size: 25px; font-weight: 500; display: grid; place-items: center; box-shadow: 0 1px 0 rgba(0, 0, 0, .12); }
.np-k:active { background: var(--app-field); }
.np-sep, .np-del { background: transparent; box-shadow: none; }
.np-blank { background: transparent; box-shadow: none; }
.np-del svg { width: 26px; height: 26px; }
.np-enter-active, .np-leave-active { transition: transform .22s cubic-bezier(.3, .7, .2, 1); }
.np-enter-from, .np-leave-to { transform: translateY(100%); }
</style>
