<!-- photo lock setup: new PIN → repeat → (phone can) also face / fingerprint?   'off' = prove it's you, then turn off -->
<template>
  <Teleport to="body">
    <div v-if="lock.sheet" class="ls-wrap" @click.self="close">
      <div class="ls" role="dialog" aria-modal="true">
        <button class="ls-x press" aria-label="Zamknij" @click="close"><ion-icon :icon="close_" /></button>
        <template v-if="lock.sheet === 'off'">
          <PinPad title="Wpisz PIN" sub="Żeby wyłączyć blokadę zdjęć" :err="lock.err" :bio="lock.bio" :disabled="waiting" @done="offPin" @bio="offBio" />
        </template>
        <template v-else-if="step === 'bio'">
          <span class="ls-ico"><ion-icon :icon="scanOutline" /></span>
          <b class="ls-t">Odblokowywać też twarzą albo odciskiem?</b>
          <p class="ls-s">PIN zostaje zawsze. Na iPhonie najpierw pokaże się okienko Apple „Użyj klucza dostępu”.</p>
          <button class="btn block primary-btn press" :disabled="lock.busy" @click="finish(true)">Tak, dodaj</button>
          <button class="btn block plain press" :disabled="lock.busy" @click="finish(false)">Tylko PIN</button>
        </template>
        <PinPad v-else :key="step" :title="step === 'one' ? 'Ustaw PIN do zdjęć' : 'Powtórz PIN'" :sub="step === 'one' ? '4 cyfry' : ''" :err="err" @done="onPin" />
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import { close as close_, scanOutline } from 'ionicons/icons'
import PinPad from './PinPad.vue'
import { lock, enableLock, bioAvailable, checkPin, unlockBio, disableLock } from '../photoLock'
const step = ref('one'), first = ref(''), err = ref('')
const waiting = computed(() => Date.now() < lock.until)
watch(() => lock.sheet, v => { if (v) { step.value = 'one'; first.value = ''; err.value = ''; lock.err = '' } })
function close() { lock.sheet = '' }
async function onPin(p) {
  if (step.value === 'one') { first.value = p; err.value = ''; step.value = 'two'; return }
  if (p !== first.value) { err.value = 'PIN-y się różnią – ustaw jeszcze raz.'; first.value = ''; step.value = 'one'; return }
  if (await bioAvailable()) step.value = 'bio'
  else await finish(false)
}
const finish = withBio => enableLock(first.value, withBio)
async function offPin(p) { if (await checkPin(p)) disableLock() }
async function offBio() { if (await unlockBio()) disableLock() }
</script>

<style scoped>
.ls-wrap { position: fixed; inset: 0; z-index: 1000; background: rgba(0, 0, 0, .45); display: flex; align-items: flex-end; }
.ls { position: relative; width: 100%; padding: 28px 20px calc(24px + env(safe-area-inset-bottom)); border-radius: 24px 24px 0 0; background: var(--app-card); color: var(--ion-text-color); display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.ls-x { position: absolute; top: 12px; right: 12px; width: 34px; height: 34px; border: 0; border-radius: 50%; background: var(--app-field); color: var(--app-muted); font-size: 18px; display: grid; place-items: center; }
.ls-ico { width: 54px; height: 54px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--accent) 15%, transparent); color: var(--accent); font-size: 28px; }
.ls-t { font-size: 18px; }
.ls-s { margin: 0 0 6px; font-size: 14px; color: var(--app-muted); }
.ls .btn { width: 100%; }
</style>
