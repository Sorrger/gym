<!-- photo lock switches: PIN lock on/off (+ face / fingerprint on top, where the phone can) -->
<template>
  <button class="row press sw-row" role="switch" :aria-checked="lock.on" :disabled="lock.busy" @click="flip">
    <span class="sq" style="--c: #34c759"><ion-icon :icon="lockClosedOutline" /></span>
    <div class="grow"><b>Blokada zdjęć</b>
      <span v-if="lock.on && !lock.pin" class="lr-warn">Ustaw PIN – dotknij</span>
      <span v-else>PIN{{ can ? ' albo twarz / odcisk' : '' }} · zdjęcia rozmyte do odblokowania</span></div>
    <span class="sw-t" :class="{ on: lock.on && lock.pin }"><i></i></span>
  </button>
  <button v-if="lock.on && lock.pin && can" class="row press sw-row lr-sub" role="switch" :aria-checked="lock.bio" :disabled="lock.busy || !lock.open" @click="setBio(!lock.bio)">
    <span class="sq" style="--c: #007aff"><ion-icon :icon="scanOutline" /></span>
    <div class="grow"><b>Twarz albo odcisk</b><span v-if="lock.err && lock.open" class="lr-warn">{{ lock.err }}</span><span v-else>{{ lock.open ? 'Oprócz PIN-u' : 'Najpierw odblokuj zdjęcia' }}</span></div>
    <span class="sw-t" :class="{ on: lock.bio }"><i></i></span>
  </button>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { IonIcon } from '@ionic/vue'
import { lockClosedOutline, scanOutline } from 'ionicons/icons'
import { lock, bioAvailable, disableLock, setBio } from '../photoLock'
const can = ref(false)
onMounted(async () => { can.value = await bioAvailable() })
function flip() {
  if (!lock.on || !lock.pin) lock.sheet = 'new' // off, or the first version without a PIN → set one
  else if (lock.open) disableLock() // already proved it's you
  else lock.sheet = 'off'
}
</script>

<style scoped>
.sw-t { width: 51px; height: 31px; border-radius: 999px; background: rgba(120,120,128,.2); position: relative; flex: none; transition: background .2s; }
.sw-t i { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.2); transition: transform .2s; }
.ion-palette-dark .sw-t { background: rgba(120,120,128,.4); }
.sw-t.on { background: #34c759; }
.sw-t.on i { transform: translateX(20px); }
.grow .lr-warn { color: var(--app-bad); }
.lr-sub:disabled { opacity: .6; }
</style>
