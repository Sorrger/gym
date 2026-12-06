<!-- 4-digit PIN: dots + own keypad (same on iPhone and Android, no system keyboard). Optional face/finger key bottom-left. -->
<template>
  <div class="pin" :class="{ shake }">
    <b class="pin-t">{{ title }}</b>
    <p v-if="sub" class="pin-s">{{ sub }}</p>
    <div class="dots" :aria-label="title"><i v-for="k in PIN_LEN" :key="k" :class="{ on: val.length >= k }"></i></div>
    <p class="pin-err" role="alert">{{ err }}</p>
    <div class="keys">
      <button v-for="d in ['1', '2', '3', '4', '5', '6', '7', '8', '9']" :key="d" class="key press" :disabled="disabled" @click="tap(d)">{{ d }}</button>
      <button v-if="bio" class="key fn bio press" :disabled="disabled || bioBusy" aria-label="Twarz lub odcisk" @click="$emit('bio')">
        <svg v-if="apple" viewBox="0 0 32 32" aria-hidden="true"><path d="M3 10V7a4 4 0 0 1 4-4h3M22 3h3a4 4 0 0 1 4 4v3M29 22v3a4 4 0 0 1-4 4h-3M10 29H7a4 4 0 0 1-4-4v-3M11 11v3M21 11v3M16 11v7h-2M11.5 21.5a6.5 6.5 0 0 0 9 0" /></svg>
        <ion-icon v-else :icon="fingerPrint" />
      </button>
      <span v-else></span>
      <button class="key press" :disabled="disabled" @click="tap('0')">0</button>
      <button class="key fn press" :disabled="!val.length" aria-label="Usuń cyfrę" @click="val = val.slice(0, -1)"><ion-icon :icon="backspaceOutline" /></button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { backspaceOutline, fingerPrint } from 'ionicons/icons'
import { PIN_LEN } from '../photoLock'
const props = defineProps({ title: String, sub: String, err: String, bio: Boolean, bioBusy: Boolean, disabled: Boolean })
const emit = defineEmits(['done', 'bio'])
const val = ref('')
const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent) // Face ID glyph there, fingerprint elsewhere
const shake = ref(false)
function tap(d) {
  if (val.value.length >= PIN_LEN) return
  val.value += d
  if (val.value.length === PIN_LEN) { const v = val.value; setTimeout(() => { emit('done', v); val.value = '' }, 120) }
}
watch(() => props.err, e => { if (e) { shake.value = true; setTimeout(() => (shake.value = false), 400) } })
</script>

<style scoped>
.pin { display: flex; flex-direction: column; align-items: center; text-align: center; }
.pin-t { font-size: 18px; }
.pin-s { margin: 4px 0 0; font-size: 14px; color: var(--app-muted); }
.dots { display: flex; gap: 16px; margin: 12px 0 4px; }
.dots i { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--accent); transition: background .15s; }
.dots i.on { background: var(--accent); }
.pin-err { margin: 0 0 6px; min-height: 18px; font-size: 13px; color: var(--app-bad); }
.keys { display: grid; grid-template-columns: repeat(3, 62px); gap: 8px 24px; justify-content: center; }
.key { width: 62px; height: 62px; border: 0; border-radius: 50%; background: var(--app-field); color: var(--ion-text-color); font: inherit; font-size: 26px; font-weight: 500; display: grid; place-items: center; }
.key.fn { background: none; font-size: 26px; color: var(--accent); }
.key.bio { font-size: 34px; }
.key.bio svg { width: 34px; height: 34px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.key:disabled { opacity: .35; }
.shake { animation: sh .35s; }
@keyframes sh { 20%, 60% { transform: translateX(-8px) } 40%, 80% { transform: translateX(8px) } }
</style>
