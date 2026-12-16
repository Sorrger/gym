<!-- one workout marked "lighter / bad day": stays in the history, ignored for the next weights and the strength numbers -->
<template>
  <button class="easy press" role="switch" :aria-checked="!!s.easy" @click="setEasy(s, !s.easy)">
    <span class="e-ico"><ion-icon :icon="cloudyOutline" /></span>
    <span class="e-txt"><b>Lżejszy trening / gorszy dzień</b><small>{{ s.easy ? 'Nie wpłynie na ciężary następnym razem ani na postępy' : 'Zaznacz, jeśli celowo było lżej albo to był słabszy dzień' }}</small></span>
    <span class="sw-t" :class="{ on: s.easy }"><i></i></span>
  </button>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'
import { cloudyOutline } from 'ionicons/icons'
import { setEasy } from '../store'
defineProps({ s: { type: Object, required: true } })
</script>

<style scoped>
.easy { display: flex; align-items: center; gap: 12px; width: calc(100% - 32px); margin: 12px 16px 0; padding: 12px 14px; border: 0; border-radius: var(--r-lg, 16px); background: var(--app-card); box-shadow: var(--app-shadow); color: var(--ion-text-color); font: inherit; text-align: left; box-sizing: border-box; }
.e-ico { flex: none; width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; color: #8e8e93; background: color-mix(in srgb, #8e8e93 16%, transparent); font-size: 18px; }
.e-txt { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.e-txt b { font-size: 15px; }
.e-txt small { font-size: 13px; color: var(--app-muted); }
.sw-t { width: 51px; height: 31px; border-radius: 999px; background: rgba(120,120,128,.2); position: relative; flex: none; transition: background .2s; }
.sw-t i { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.2); transition: transform .2s; }
.ion-palette-dark .sw-t { background: rgba(120,120,128,.4); }
.sw-t.on { background: #34c759; }
.sw-t.on i { transform: translateX(20px); }
</style>
