<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>Odznaki</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> Profil</button>
        <h1 class="t-large">Odznaki</h1>
        <p class="sub">{{ total }} {{ word(total) }} · liczone tylko z Twoich treningów</p>
      </header>
      <div class="page">
        <ChallengeCard />

        <div class="ios-group lads">
          <button v-for="l in shown" :key="l.id" class="row lad press" :class="'l-' + l.id" @click="open = open === l.id ? '' : l.id">
            <BadgeIco :ico="l.ico" :c="l.c" :on="l.got > 0" :tier="l.got || 1" :pct="l.got ? 0 : l.next?.pct || 0" />
            <div class="grow">
              <b>{{ l.name }}</b>
              <span>{{ l.got ? l.tiers[l.got - 1].name : 'jeszcze nie zdobyta' }}</span>
              <div v-if="l.next" class="bar"><i :style="{ width: Math.round(l.next.pct * 100) + '%', background: l.c }"></i></div>
              <small class="nx">{{ nextText(l) }}</small>
              <div v-if="open === l.id" class="tiers">
                <span v-for="(t, ti) in l.tiers" :key="t.n" class="tier" :class="{ on: t.date }"><BadgeIco :ico="l.ico" :c="l.c" :on="!!t.date" :tier="Number(ti) + 1" /><b class="num">{{ short(l, t.n) }}</b><small>{{ t.date ? fmtShort(t.date) : '' }}</small></span>
              </div>
            </div>
          </button>
        </div>
        <p class="foot">Odznak nie da się stracić. Każda drabinka ma kolejny szczebel – gonisz tylko swój wynik.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { pl } from '../plural'
// Profil → Odznaki: every ladder, the step reached, the next one with a bar; tap = all steps with dates
import { computed, ref } from 'vue'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { chevronBack } from 'ionicons/icons'
import { useScrolled } from '../useScrolled'
import { fmtShort } from '../store'
import { prefs } from '../prefs'
import { useBadges, earned, stepLabel, amountText } from '../badges'
import BadgeIco from './BadgeIco.vue'
import ChallengeCard from './ChallengeCard.vue'

const router = useIonRouter()
const goBack = () => (router.canGoBack() ? router.back() : router.navigate('/tabs/profile', 'back', 'replace'))
const { scrolled, onScroll } = useScrolled()
const open = ref('')
const all = useBadges()
// the weight goal only when weight is on or a goal was ever reached
const shown = computed(() => all.value.filter(l => l.id !== 'weight' || prefs.weightOn !== false || l.got))
const total = computed(() => earned(all.value).length)
const word = n => (n === 1 ? 'odznaka' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'odznaki' : 'odznak')
const num = v => String(v).replace('.', ',')
const short = stepLabel
function nextText(l) {
  if (!l.next) return 'Wszystkie szczeble zdobyte'
  if (l.id === 'lifts' && l.chase) return `Najbliżej: ${l.chase.name} – jeszcze ${num(l.chase.left)}% do +${l.chase.step}%`
  if (l.id === 'weight') return prefs.goalKg ? 'Dojdź do wagi docelowej (Postępy → Ciało)' : 'Ustaw wagę docelową w Postępach → Ciało'
  if (l.id === 'challenge') return 'Ukończ wyzwanie miesiąca'
  if (l.id === 'comeback') return 'Po przerwie wróć do swoich ciężarów krok po kroku'
  if (l.unit === '%' || l.unit === 't') return `Następny: ${l.next.name} – jeszcze ${amountText(l, l.next.left)}`
  const f = { treningi: ['trening', 'treningi', 'treningów'], rekordy: ['rekord', 'rekordy', 'rekordów'], powroty: ['powrót', 'powroty', 'powrotów'] }[l.unit]
  const u = f ? pl(l.next.left, ...f) : l.unit === 'tygodnie' ? 'tyg.' : ''
  return `Następny: ${l.next.name} – jeszcze ${num(l.next.left)} ${u}`.trim()
}
</script>

<style scoped>
.lads { margin-top: 14px; }
.lad { align-items: flex-start; text-align: left; gap: 14px; padding-top: 14px; padding-bottom: 14px; }
.lad .grow { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.lad b { font-size: 16px; }
.lad .grow > span { font-size: 13px; color: var(--ion-text-color); }
.bar { height: 6px; border-radius: 3px; background: var(--app-field); overflow: hidden; margin-top: 4px; }
.bar i { display: block; height: 100%; border-radius: 3px; }
.nx { font-size: 12px; color: var(--app-muted); }
.tiers { display: flex; flex-wrap: wrap; gap: 14px 10px; margin-top: 14px; }
span.tier.tier { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 56px; }
.tier b { margin-top: 6px; font-size: 12.5px; font-weight: 700; color: var(--ion-text-color); }
.tier:not(.on) b { color: var(--app-muted); font-weight: 600; }
.tier small { font-size: 11px; color: var(--app-muted); min-height: 13px; }
.foot { margin: 14px 22px; font-size: 13px; color: var(--app-muted); line-height: 1.4; }
</style>
