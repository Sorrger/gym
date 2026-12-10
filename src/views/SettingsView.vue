<template>
  <ion-page class="settings-page">
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>{{ title }}</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> {{ sec === 'progress' || sec === 'gear' ? 'Trening' : sec ? 'Ustawienia' : 'Profil' }}</button>
        <h1 class="t-large">{{ title }}</h1>
      </header>
      <div class="page">
        <!-- menu: groups of rows, one per section (each opens its own page) -->
        <template v-if="!sec">
          <template v-for="g in GROUPS" :key="g.h">
            <h3 class="grp-h" :class="{ first: g === GROUPS[0] }">{{ g.h }}</h3>
            <div class="ios-group menu icons">
              <button v-for="m in g.rows.filter(m => !m.hide?.())" :key="m.k" class="row press" @click="router.push(m.to || '/settings/' + m.k)">
                <span class="sq" :style="{ '--c': m.c }"><ion-icon :icon="m.i" /></span>
                <div class="grow"><b>{{ m.t }}</b><span>{{ m.sub() }}</span></div>
                <span v-if="m.warn && m.warn()" class="dot-warn"></span>
                <ion-icon :icon="chevronForward" class="chev" />
              </button>
            </div>
          </template>
          <h3 class="grp-h">Informacje</h3>
          <div class="ios-group legal-links icons">
            <button v-for="d in LEGAL_ROWS" :key="d.k" class="row press" @click="router.push('/legal/' + d.k)">
              <span class="sq" :style="{ '--c': '#8e8e93' }"><ion-icon :icon="d.i" /></span>
              <div class="grow"><b>{{ d.t }}</b></div>
              <ion-icon :icon="chevronForward" class="chev" />
            </button>
          </div>
          <p class="section-foot ver">Inch Up · wersja {{ VERSION }}</p>
          <div class="ios-group icons">
            <button class="row press rep-bug" @click="reportBug">
              <span class="sq" style="--c: #ff9500"><ion-icon :icon="mailOutline" /></span>
              <div class="grow"><b>Zgłoś problem</b><span>{{ errs.length ? 'Mail z opisem i listą błędów (' + errs.length + ')' : 'Mail z Twoim opisem – bez treningów i danych o zdrowiu' }}</span></div>
              <ion-icon :icon="chevronForward" class="chev" />
            </button>
            <button v-if="errs.length" class="row press" @click="copyErrors">
              <span class="sq" style="--c: #ff3b30"><ion-icon :icon="warningOutline" /></span>
              <div class="grow"><b>Błędy apki: {{ errs.length }}</b><span>Dotknij, żeby skopiować albo wyczyścić</span></div>
            </button>
          </div>
        </template>

        <component v-if="sec" :is="SECTIONS[sec]" @msg="m => (msg = m)" />
      </div>
      <ion-toast :is-open="!!msg" :message="t(msg)" :duration="2200" position="top" @didDismiss="msg = ''" />
    </ion-content>
  </ion-page>
</template>

<script setup>
// Settings: a menu, and one page per section (/settings/:sec) – each section is its own component in ./settings
import { ref } from 'vue'
import { IonPage, IonContent, IonIcon, IonToast, useIonRouter } from '@ionic/vue'
import { useRoute } from 'vue-router'
import { personCircleOutline, keyOutline, cloudUploadOutline, chevronForward, chevronBack, colorPaletteOutline, languageOutline, barbellOutline, optionsOutline, warningOutline, shieldCheckmarkOutline, heartOutline, documentTextOutline, medkitOutline, mailOutline } from 'ionicons/icons'
import { t, lang, LANGS } from '../i18n'
import { useScrolled } from '../useScrolled'
import { prefs, FEATURE_KEYS } from '../prefs'
import { VERSION, readErrors, clearErrors, bugReport } from '../errors'
import { openMail } from '../files'
import { isStandalone } from '../platform'
import { EMAIL } from '../legal'
import { ask } from '../dialog'
import { look, ACCENTS, styleOf } from '../theme'
import { cloud } from '../cloud'
import { account } from '../account'
import { REST, modeOf, PRESETS } from './settings/rules'
import LookSection from './settings/LookSection.vue'
import LangSection from './settings/LangSection.vue'
import TrainingSection from './settings/TrainingSection.vue'
import GearSection from './settings/GearSection.vue'
import TrainingDetail from './settings/TrainingDetail.vue'
import FeaturesSection from './settings/FeaturesSection.vue'
import BackupSection from './settings/BackupSection.vue'
import AccountSection from './settings/AccountSection.vue'

const SECTIONS = { look: LookSection, lang: LangSection, training: TrainingSection, details: TrainingSection, progress: TrainingDetail, gear: GearSection, weight: FeaturesSection, features: FeaturesSection, backup: BackupSection, account: AccountSection }
const { scrolled, onScroll } = useScrolled()
const router = useIonRouter()
const route = useRoute()
const sec = SECTIONS[route.params.sec] ? String(route.params.sec) : '' // fixed per page (Ionic keeps hidden pages alive)
const goBack = () => (router.canGoBack() ? router.back() : router.navigate(sec === 'progress' || sec === 'gear' ? '/settings/training' : sec ? '/settings' : '/tabs/profile', 'back', 'replace'))
const msg = ref('')

const errs = ref(readErrors())
// a bug report by e-mail: the user writes what happened, sees what goes with it, their mail app sends it
async function reportBug() {
  const r = await ask({ icon: mailOutline, title: 'Zgłoś problem', message: 'Napisz, co się stało. Do maila dołączę wersję apki, model telefonu i listę błędów z tego telefonu – bez treningów, wagi i innych Twoich danych. Zobaczysz całość przed wysłaniem.',
    input: { multi: true, value: '', placeholder: 'np. po zapisaniu serii zniknął minutnik' }, buttons: [{ text: 'Otwórz maila', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role !== 'ok') return
  const { subject, body } = bugReport(r.value, { lang: document.documentElement.lang || '', standalone: isStandalone(), screen: innerWidth + '×' + innerHeight })
  openMail(EMAIL, subject, body)
}
async function copyErrors() {
  const txt = 'Inch Up ' + VERSION + '\n' + errs.value.map(e => new Date(e.t).toISOString() + ' ' + e.at + ' ' + e.msg).join('\n')
  try { await navigator.clipboard.writeText(txt); msg.value = 'Skopiowano – wklej w zgłoszeniu' } catch { msg.value = 'Nie udało się skopiować' }
  const { role } = await ask({ title: 'Wyczyścić listę błędów?', message: 'Lista jest tylko na tym telefonie.', buttons: [{ text: 'Wyczyść', role: 'ok', kind: 'primary' }, { text: 'Zostaw', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') { clearErrors(); errs.value = [] }
}

const MENU = [
  { k: 'profile', to: '/profile/edit?from=settings', t: 'Edytuj profil', i: personCircleOutline, c: '#7346f5', sub: () => (account.nick || 'Bez nazwy') + (account.username ? ' · @' + account.username : '') },
  { k: 'account', t: 'Konto i dane', i: keyOutline, c: '#8e8e93', sub: () => 'Konto lokalne · ID ' + (account.uid || '').replace(/-/g, '').slice(0, 8).toUpperCase() },
  { k: 'look', t: 'Wygląd', i: colorPaletteOutline, c: '#af52de', sub: () => ({ system: 'Jak telefon', light: 'Jasny', dark: 'Ciemny' })[look.mode] + ' · ' + styleOf(look.style).name + ' · ' + (look.accent === 'custom' ? 'Własny' : ACCENTS.find(a => a.id === look.accent)?.name || '') },
  { k: 'features', t: 'Funkcje', i: optionsOutline, c: '#34c759', sub: () => { const n = FEATURE_KEYS.filter(k => prefs[k]).length; return n === FEATURE_KEYS.length ? 'Wszystkie włączone' : 'Włączone ' + n + ' z ' + FEATURE_KEYS.length } },
  { k: 'lang', t: 'Język · Language', i: languageOutline, c: '#5856d6', sub: () => LANGS[lang].name + ' · ' + prefs.units },
  { k: 'training', t: 'Trening', i: barbellOutline, c: '#ff3b30', sub: () => (PRESETS.find(m => m.v === modeOf())?.t || 'Własny') + (prefs.restTimer ? (prefs.restAuto === false ? ' · przerwa ' + REST.fmt(prefs.restSec) : ' · przerwa wg ćwiczenia') : '') + (prefs.deload ? ' · lżejszy tydzień co ' + prefs.deloadEvery + ' tyg.' : '') },
  { k: 'backup', t: 'Kopia zapasowa', i: cloudUploadOutline, c: '#0a84ff', sub: () => (cloud.token ? (cloud.error ? 'Błąd kopii' : 'GitHub · automatycznie') : 'Tylko w telefonie'), warn: () => cloud.token && cloud.error && cloud.error !== 'Brak połączenia' }]
const LEGAL_ROWS = [{ k: 'privacy', t: 'Polityka prywatności', i: shieldCheckmarkOutline }, { k: 'healthdata', t: 'Dane o zdrowiu', i: heartOutline }, { k: 'terms', t: 'Regulamin', i: documentTextOutline }, { k: 'health', t: 'Zdrowie i bezpieczeństwo', i: medkitOutline }]
const GROUPS = [{ h: 'Konto', rows: MENU.slice(0, 2) }, { h: 'Aplikacja', rows: MENU.slice(2, 5) }, { h: 'Trening', rows: MENU.slice(5, 6) }, { h: 'Dane', rows: MENU.slice(6) }]
const title = sec === 'progress' ? 'Zasady progresji' : sec === 'gear' ? 'Mój sprzęt' : sec === 'details' ? 'Trening' : sec === 'weight' ? 'Funkcje' : sec ? MENU.find(m => m.k === sec)?.t : 'Ustawienia'
</script>

<style scoped>
.page { padding-top: 8px; }
.big-head.sub-page { padding-top: calc(env(safe-area-inset-top) + 6px); }
.back { display: inline-flex; align-items: center; gap: 2px; margin: 0 0 10px 10px; padding: 6px 8px; border: 0; background: none; font: inherit; font-size: 17px; color: var(--accent); }
.back ion-icon { font-size: 22px; }
.mb-back { position: absolute; left: 8px; bottom: 4px; width: 36px; height: 36px; border: 0; background: none; color: var(--accent); font-size: 24px; display: grid; place-items: center; pointer-events: auto; }
.mini-bar { pointer-events: none; }
.dot-warn { width: 9px; height: 9px; border-radius: 50%; background: var(--app-bad); flex: none; }
.ver { text-align: center; margin-top: 18px; }
</style>

<style>
/* shared by the section components (./settings/*.vue) */
.settings-page .ios-group.gap { margin-top: 24px; }
.settings-page .ios-group + .ios-group { margin-top: 12px; }
.settings-page .row.danger b { color: var(--app-bad); text-align: center; }
.settings-page .row:disabled { opacity: .5; }
.settings-page .grp-h { margin: 26px 20px 8px; font-size: 15px; font-weight: 600; letter-spacing: -.1px; color: var(--app-muted); }
.settings-page .grp-h.first { margin-top: 6px; }
.settings-page .ios-group.icons { --inset: 58px; }
.settings-page .ios-group.icons .row.nested { padding-left: 58px; }
.settings-page .row.nested .grow b { font-size: 15px; }
.settings-page .row .grow b { display: block; font-size: 16px; font-weight: 500; }
.settings-page .row .grow span { display: block; font-size: 13px; line-height: 1.3; color: var(--app-muted); margin-top: 2px; }
.settings-page .chev { color: var(--app-faint); font-size: 18px; }
.settings-page .look .lbl { display: block; font-size: 13px; color: var(--app-muted); margin: 0 2px 6px; }
.settings-page .seg3 { display: flex; gap: 4px; padding: 3px; border-radius: 10px; background: var(--app-field); margin-bottom: 14px; }
.settings-page .seg3 button { flex: 1; border: 0; border-radius: 8px; padding: 8px 2px; font: inherit; font-size: 14px; font-weight: 600; background: none; color: var(--ion-text-color); }
.settings-page .seg3 button.on { background: var(--app-card); color: var(--accent); box-shadow: 0 1px 3px rgba(0,0,0,.12); }
.settings-page .sw { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px 6px; }
.settings-page .sw button { flex: 1 1 0; min-width: 0; border: 0; background: none; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 2px 0; font: inherit; color: var(--app-muted); }
.settings-page .sw i { width: 34px; height: 34px; border-radius: 50%; display: block; box-shadow: 0 0 0 2px var(--app-card), 0 0 0 2px transparent; }
.settings-page .sw button.on i { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 4px var(--ion-text-color); }
.settings-page .sw small { font-size: 11px; }
.settings-page .sw button.on small { color: var(--ion-text-color); font-weight: 600; }
.settings-page .card .seg3:last-child { margin-bottom: 0; }
.settings-page .hint { margin: -6px 2px 0; font-size: 13px; color: var(--app-muted); line-height: 1.35; }
.settings-page .toggles { margin-top: 10px; }
.settings-page .sw-t { width: 51px; height: 31px; border-radius: 999px; background: rgba(120,120,128,.2); position: relative; flex: none; transition: background .2s; }
.settings-page .sw-t i { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.2); transition: transform .2s; }
.ion-palette-dark .settings-page .sw-t { background: rgba(120,120,128,.4); }
.settings-page .sw-t.on { background: #34c759; }
.settings-page .sw-t.on i { transform: translateX(20px); }
.settings-page .stepper { display: flex; align-items: center; gap: 4px; flex: none; }
.settings-page .stepper button { width: 34px; height: 34px; border: 0; border-radius: 9px; background: var(--app-field); font: inherit; font-size: 20px; color: var(--accent); }
.settings-page .stepper button:disabled { opacity: .4; }
.settings-page .stepper b { min-width: 54px; text-align: center; white-space: nowrap; font-size: 16px; }
.settings-page .reset-btn { display: block; width: calc(100% - 32px); margin: 0 16px 6px; padding: 12px; border: 0; border-radius: var(--r-md); background: var(--app-card); font: inherit; font-size: 15px; font-weight: 600; color: var(--accent); }
</style>
