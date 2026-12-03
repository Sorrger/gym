<!-- Funkcje: hide whole parts of the app (data stays, only the screens/cards go) -->
<template>
  <div>
    <div class="feat-quick">
      <button class="btn plain press" :class="{ on: allOn }" @click="setAll(true)">Pokaż wszystko</button>
      <button class="btn plain press" :class="{ on: minOn }" @click="setAll(false)">Minimum</button>
    </div>
    <p class="section-foot top">Wyłączenie tylko chowa – zapisane dane zostają i wrócą po włączeniu.</p>

    <template v-for="g in FEATURE_GROUPS" :key="g.h">
      <h3 class="grp-h">{{ g.h }}</h3>
      <div class="ios-group toggles icons">
        <template v-for="f in g.rows" :key="f.k">
          <SwitchRow v-if="!f.under || prefs[f.under]" :k="f.k" :t="f.t" :d="f.d" :i="f.i" :c="f.c" :class="{ nested: f.under }" />
        </template>
      </div>
      <p v-if="g.foot && (g.h !== 'Ciało' || prefs.weightOn)" class="section-foot">{{ g.foot }}</p>
    </template>

    <h3 class="grp-h">Więcej</h3>
    <div class="ios-group icons">
      <button class="row press" @click="router.push('/settings/training')">
        <span class="sq" style="--c: #ff3b30"><ion-icon :icon="barbellOutline" /></span>
        <div class="grow"><b>Opcje w trakcie treningu</b><span>Podpowiedzi ciężaru, przerwa, zapas, talerze…</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { IonIcon } from '@ionic/vue'
import { scaleOutline, flameOutline, resizeOutline, calendarOutline, timeOutline, appsOutline, trophyOutline, helpCircleOutline, heartOutline, barbellOutline, chevronForward } from 'ionicons/icons'
import { prefs, FEATURE_KEYS } from '../../prefs'
import { setPref } from '../../account'
import SwitchRow from './SwitchRow.vue'
const router = useRouter()

const FEATURE_GROUPS = [
  { h: 'Ciało', foot: 'Cel (redukcja, masa, rekompozycja…) ustawiasz w profilu – Edytuj profil. Wagę docelową w Postępy → Ciało.', rows: [
    { k: 'weightOn', t: 'Waga ciała', d: 'Kafelek na Starcie, waga w Postępy → Ciało, tempo', i: scaleOutline, c: '#30b0c7' },
    { k: 'kcalOn', t: 'Kalorie', d: 'Ile jeść, żeby iść w dobrym tempie', i: flameOutline, c: '#ff9500', under: 'weightOn' },
    { k: 'measuresOn', t: 'Obwody', d: 'Pas, klatka, ramię… w Postępy → Ciało', i: resizeOutline, c: '#5ac8fa' }] },
  { h: 'Ekran Start', rows: [
    { k: 'weekOn', t: 'Ten tydzień', d: 'Pasek dni z treningami', i: calendarOutline, c: '#34c759' },
    { k: 'lastOn', t: 'Ostatni trening', i: timeOutline, c: '#8e8e93' },
    { k: 'shortcutsOn', t: 'Na skróty', d: 'Dodaj zrobiony trening, waga, przerwa, Obwody', i: appsOutline, c: '#ff9500' }] },
  { h: 'Trening', rows: [
    { k: 'recordsOn', t: 'Okienko „Nowy rekord!”', d: 'W trakcie treningu i na podsumowaniu', i: trophyOutline, c: '#ffcc00' },
    { k: 'howtoOn', t: 'Jak to zrobić', d: 'Animacja i wskazówki po dotknięciu sylwetki', i: helpCircleOutline, c: '#5856d6' }] },
  { h: 'Połączenia', rows: [
    { k: 'stravaOn', t: 'Strava', d: 'Tętno i kalorie z zegarka przy treningach', i: heartOutline, c: '#fc4c02' }] }]
const allOn = computed(() => FEATURE_KEYS.every(k => prefs[k]))
const minOn = computed(() => FEATURE_KEYS.every(k => !prefs[k]))
function setAll(v) { for (const k of FEATURE_KEYS) if (prefs[k] !== v) setPref(k, v) }
</script>

<style scoped>
.feat-quick { display: flex; gap: 8px; margin: 4px 16px 0; }
.feat-quick .btn { flex: 1; height: 42px; font-size: 15px; font-weight: 600; }
.feat-quick .btn.on { background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); }
.section-foot.top { margin-top: 8px; }
</style>
