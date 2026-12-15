<!-- Plany → Gotowe plany: pick one for me (interview) or a ready program; it replaces the current plan,
     trainings that have workouts stay (hidden) so the history keeps its names. -->
<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>Gotowe plany</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> Plan</button>
        <h1 class="t-large">Gotowe plany</h1>
        <p class="sub">Dobiorę plan po kilku pytaniach albo wybierz sam</p>
      </header>
      <div class="page rp">
        <ProgramPicker v-model="choice" basic :goal="account.info?.focus" />
        <p class="note">Nowy plan zastąpi obecny. Zrobione treningi zostają w historii, a ciężary ćwiczeń, które już robiłeś, apka pamięta.</p>
        <button class="apply press" :disabled="!choice" @click="apply">{{ choice ? 'Ustaw plan: ' + choice.program.name : 'Wybierz plan' }}</button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref } from 'vue'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { chevronBack, swapHorizontalOutline } from 'ionicons/icons'
import ProgramPicker from './ProgramPicker.vue'
import { planData } from '../programs'
import { custom, savePlan } from '../customPlan'
import { PLAN, DEFAULT_PLAN } from '../plan'
import { state } from '../store'
import { account, setPref, flushAccount } from '../account'
import { ask } from '../dialog'
import { useScrolled } from '../useScrolled'
const { scrolled, onScroll } = useScrolled()
const router = useIonRouter()
const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/plans', 'back', 'replace'))
const choice = ref(null)
async function apply() {
  const c = choice.value; if (!c) return
  const { role } = await ask({ icon: swapHorizontalOutline, title: 'Ustawić plan „' + c.program.name + '”?', message: 'Zastąpi Twój obecny plan. Zrobione treningi zostają w historii pod swoimi nazwami.',
    buttons: [{ text: 'Ustaw plan', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role !== 'ok') return
  const used = [...new Set(Object.values(state.sessions).map(s => s.day))]
  if (!c.program.plan) {
    // the basic plan: its 4 trainings back, any other training stays hidden (old workouts point at it)
    const days = PLAN.map((p, i) => (i < DEFAULT_PLAN.length ? null : { name: p.name, note: p.note, ex: p.ex, hidden: true }))
    await savePlan(days.some(Boolean) ? { days, muscles: custom.data?.muscles || {} } : null, '#/plans')
    return
  }
  const per = c.days || c.program.per || 0
  const d = planData(c.program, c.opts, used, per)
  // the streak / week goal follows the new program (as at the first start): days a week said in the interview or the
  // program's own, all its trainings = "cały plan" (0); saving reloads the app, so the setting goes to disk first
  setPref('streakWeek', per && per !== c.program.plan.length ? per : 0)
  await flushAccount()
  await savePlan({ ...(custom.data || {}), ...d, muscles: { ...(custom.data?.muscles || {}), ...d.muscles } }, '#/plans')
}
</script>

<style scoped>
.rp { padding: 0 16px 30px; }
.note { font-size: 13px; color: var(--app-muted); line-height: 1.35; margin: 14px 4px 10px; }
.apply { width: 100%; padding: 15px; border: 0; border-radius: 16px; font: inherit; font-size: 17px; font-weight: 700; background: var(--accent); color: var(--on-accent, #fff); }
.apply:disabled { opacity: .45; }
.big-head.sub-page { padding-top: calc(env(safe-area-inset-top) + 6px); }
.back { display: inline-flex; align-items: center; gap: 2px; margin: 0 0 10px 10px; padding: 6px 8px; border: 0; background: none; font: inherit; font-size: 17px; color: var(--accent); }
.back ion-icon { font-size: 22px; }
.mb-back { position: absolute; left: 8px; bottom: 4px; width: 36px; height: 36px; border: 0; background: none; color: var(--accent); font-size: 24px; display: grid; place-items: center; }
.mini-bar.on .mb-back { pointer-events: auto; }
</style>
