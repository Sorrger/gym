<!-- Ready core sets: what is in each one + start it (or add it to the workout that is open). -->
<template>
  <ion-modal :is-open="open" :initial-breakpoint="1" :breakpoints="[0, 1]" class="core-sheet" :style="{ '--c': COLORS.free }" @didDismiss="emit('close')">
    <div class="cs">
      <div class="cs-head">
        <b>Zestawy na brzuch</b>
        <button class="cs-x press hit" @click="emit('close')" aria-label="Zamknij"><ion-icon :icon="close" /></button>
      </div>
      <p class="cs-note">Plecy nieruchomo, brzuch napięty, 2–3 razy w tygodniu. Ból w dole pleców albo schodzący do pośladka lub nogi = koniec ćwiczenia.</p>
      <section v-for="c in list" :key="c.id" class="cs-card surface">
        <b class="cs-name">{{ c.name }}</b>
        <span class="cs-meta"><span>{{ c.time }}</span> · <span>{{ c.where }}</span></span>
        <p>{{ c.d }}</p>
        <div v-for="x in c.items" :key="x.name" class="cs-ex">
          <span data-no-tr>{{ lang === 'pl' ? x.name : x.nameEn }}</span>
          <span class="num cs-t">{{ x.sets }} × {{ x.range[0] }}-{{ x.range[1] }}{{ x.unit === 's' ? ' s' : '' }}{{ x.side ? ' / stronę' : '' }}</span>
        </div>
        <button class="cs-go press" @click="go(c.id)">{{ active ? 'Dodaj do otwartego treningu' : 'Zacznij zestaw' }}</button>
      </section>
    </div>
  </ion-modal>
</template>

<script setup>
import { computed } from 'vue'
import { IonModal, IonIcon, useIonRouter } from '@ionic/vue'
import { close } from 'ionicons/icons'
import { CORE_SETS, coreItems } from '../coreSets'
import { startCoreSet } from '../startFlow'
import { state, activeSession } from '../store'
import { COLORS } from '../plan'
import { lang } from '../i18n'

defineProps({ open: Boolean })
const emit = defineEmits(['close'])
const router = useIonRouter()
const list = CORE_SETS.map(c => ({ ...c, items: coreItems(c.id) }))
const active = computed(() => { void state.sessions; return activeSession() })
function go(id) { emit('close'); startCoreSet(id, router) }
</script>

<style>
/* the sheet is moved out of the page when opened, so these must not be scoped */
.core-sheet { --height: 92%; --background: var(--app-bg); --border-radius: 22px; }
.core-sheet .cs { height: 100%; overflow-y: auto; padding: 14px 16px calc(24px + env(safe-area-inset-bottom, 0px)); }
.core-sheet .cs-head { display: flex; align-items: center; justify-content: space-between; }
.core-sheet .cs-head b { font-size: 20px; font-weight: 700; }
.core-sheet .cs-x { width: 34px; height: 34px; border: 0; border-radius: 50%; display: grid; place-items: center; font-size: 17px; background: var(--app-field); color: var(--ion-text-color); }
.core-sheet .cs-note { margin: 8px 0 14px; font-size: 13px; line-height: 1.4; color: var(--app-muted); }
.core-sheet .cs-card { margin-bottom: 14px; padding: 14px; border-radius: var(--r-lg); background: var(--app-card); border: 1px solid var(--app-card-border, transparent); }
.core-sheet .cs-name { display: block; font-size: 17px; font-weight: 700; }
.core-sheet .cs-meta { font-size: 13px; color: var(--app-muted); }
.core-sheet .cs-card p { margin: 6px 0 8px; font-size: 13px; line-height: 1.4; }
.core-sheet .cs-ex { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid var(--app-line); font-size: 15px; line-height: 1.3; }
.core-sheet .cs-t { flex: none; font-weight: 600; color: var(--app-muted); }
.core-sheet .cs-go { width: 100%; height: 46px; margin-top: 10px; border: 0; border-radius: var(--r-btn); background: var(--c); color: #fff; font-size: 16px; font-weight: 600; }
</style>
