<!-- switch row: lock progress photos with Face ID / Touch ID / the phone code (only where the phone can do it) -->
<template>
  <button v-if="can || lock.on" class="row press sw-row" role="switch" :aria-checked="lock.on" :disabled="lock.busy" @click="flip">
    <span class="sq" style="--c: #34c759"><ion-icon :icon="lockClosedOutline" /></span>
    <div class="grow"><b>Blokada zdjęć</b><span v-if="lock.err" class="lr-err">{{ lock.err }}</span><span v-else>Face ID, odcisk albo kod telefonu · zdjęcia rozmyte do odblokowania</span></div>
    <span class="sw-t" :class="{ on: lock.on }"><i></i></span>
  </button>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { IonIcon } from '@ionic/vue'
import { lockClosedOutline } from 'ionicons/icons'
import { lock, lockAvailable, enableLock, disableLock } from '../photoLock'
const can = ref(false)
onMounted(async () => { can.value = await lockAvailable() })
const flip = () => (lock.on ? disableLock() : enableLock())
</script>

<style scoped>
.sw-t { width: 51px; height: 31px; border-radius: 999px; background: rgba(120,120,128,.2); position: relative; flex: none; transition: background .2s; }
.sw-t i { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.2); transition: transform .2s; }
.ion-palette-dark .sw-t { background: rgba(120,120,128,.4); }
.sw-t.on { background: #34c759; }
.sw-t.on i { transform: translateX(20px); }
.grow .lr-err { color: var(--app-bad); }
</style>
