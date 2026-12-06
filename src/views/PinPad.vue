<!-- 4-digit PIN: dots + own keypad (same on iPhone and Android, no system keyboard). Optional face/finger key bottom-left. -->
<template>
  <div class="pin" :class="{ shake }">
    <b class="pin-t">{{ title }}</b>
    <p v-if="sub" class="pin-s">{{ sub }}</p>
    <div class="dots" :aria-label="title"><i v-for="k in PIN_LEN" :key="k" :class="{ on: val.length >= k }"></i></div>
    <p class="pin-err" role="alert">{{ err }}</p>
    <div class="keys">
      <button v-for="d in ['1', '2', '3', '4', '5', '6', '7', '8', '9']" :key="d" class="key press" :disabled="disabled" @click="tap(d)">{{ d }}</button>
      <button v-if="bio" class="key fn press" :disabled="disabled" aria-label="Twarz lub odcisk" @click="$emit('bio')"><ion-icon :icon="scanOutline" /></button>
      <span v-else></span>
      <button class="key press" :disabled="disabled" @click="tap('0')">0</button>
      <button class="key fn press" :disabled="!val.length" aria-label="Usuń cyfrę" @click="val = val.slice(0, -1)"><ion-icon :icon="backspaceOutline" /></button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { IonIcon } from '@ionic/vue'
import { backspaceOutline, scanOutline } from 'ionicons/icons'
import { PIN_LEN } from '../photoLock'
const props = defineProps({ title: String, sub: String, err: String, bio: Boolean, disabled: Boolean })
const emit = defineEmits(['done', 'bio'])
const val = ref('')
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
.dots { display: flex; gap: 16px; margin: 18px 0 6px; }
.dots i { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--accent); transition: background .15s; }
.dots i.on { background: var(--accent); }
.pin-err { margin: 0 0 8px; min-height: 18px; font-size: 13px; color: var(--app-bad); }
.keys { display: grid; grid-template-columns: repeat(3, 72px); gap: 12px 22px; justify-content: center; }
.key { width: 72px; height: 72px; border: 0; border-radius: 50%; background: var(--app-field); color: var(--ion-text-color); font: inherit; font-size: 28px; font-weight: 500; display: grid; place-items: center; }
.key.fn { background: none; font-size: 26px; color: var(--accent); }
.key:disabled { opacity: .35; }
.shake { animation: sh .35s; }
@keyframes sh { 20%, 60% { transform: translateX(-8px) } 40%, 80% { transform: translateX(8px) } }
</style>
