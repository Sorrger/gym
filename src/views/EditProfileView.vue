<!-- Edytuj profil: one form for everything others may see later (display name, @username, gym…), saved at once -->
<template>
  <ion-page class="settings-page edit-profile">
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>Edytuj profil</span>
      <button class="mb-save press" :disabled="!canSave" @click="saveAll">Zapisz</button></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <div class="top-row">
          <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> {{ from === 'settings' ? 'Ustawienia' : 'Profil' }}</button>
          <button class="save press" :disabled="!canSave" @click="saveAll">Zapisz</button>
        </div>
        <h1 class="t-large">Edytuj profil</h1>
      </header>
      <div class="page">
        <div class="av-box">
          <span class="avatar" :style="{ background: f.color || AVATAR_COLORS[0] }">{{ f.nick ? initials(f.nick) : '?' }}</span>
          <div class="dots">
            <button v-for="c in AVATAR_COLORS" :key="c" class="dot press" :class="{ on: (f.color || AVATAR_COLORS[0]) === c }" :style="{ background: c }" :aria-label="'Kolor ' + c" @click="f.color = c === AVATAR_COLORS[0] ? '' : c"></button>
          </div>
        </div>

        <h3 class="grp-h">Profil</h3>
        <div class="ios-group form">
          <label class="row in-row"><span class="lab">Nazwa</span><input v-model="f.nick" class="inp" maxlength="24" placeholder="Jak mamy Cię nazywać" autocomplete="nickname" /></label>
          <label class="row in-row"><span class="lab">Użytkownik</span><span class="at">@</span><input v-model="f.username" class="inp" maxlength="24" placeholder="nazwa_uzytkownika" autocapitalize="off" autocomplete="username" spellcheck="false" /></label>
        </div>
        <p class="section-foot" :class="{ err: !!uErr }">{{ uErr || 'Unikalna nazwa do konta. Gdy będą konta, sprawdzimy, czy nie jest zajęta.' }}</p>

        <h3 class="grp-h">O mnie</h3>
        <div class="ios-group form">
          <div class="row pick-row">
            <span class="lab">Płeć</span>
            <div class="seg3 sex"><button v-for="o in SEXES" :key="o.v" class="press" :class="{ on: f.sex === o.v }" @click="f.sex = f.sex === o.v ? '' : o.v">{{ o.t }}</button></div>
          </div>
          <label class="row in-row"><span class="lab">Siłownia</span><input v-model="f.gym" class="inp" maxlength="40" placeholder="np. nazwa klubu" /></label>
          <label class="row in-row"><span class="lab">Wzrost</span><input v-model="f.height" class="inp num" inputmode="numeric" maxlength="3" placeholder="np. 180" /><span class="unit">cm</span></label>
          <div class="row pick-row">
            <span class="lab">Doświadczenie</span>
            <div class="seg3 lvl"><button v-for="o in LEVELS" :key="o.v" class="press" :class="{ on: f.level === o.v }" @click="f.level = f.level === o.v ? '' : o.v">{{ o.t }}</button></div>
          </div>
          <div class="row pick-row">
            <span class="lab">Cel treningowy</span>
            <div class="seg3 goal"><button v-for="o in FOCUS" :key="o.v" class="press" :class="{ on: f.focus === o.v }" @click="f.focus = f.focus === o.v ? '' : o.v">{{ o.t }}</button></div>
          </div>
        </div>
        <p class="section-foot" :class="{ err: !!hErr }">{{ hErr || 'Wszystko opcjonalne. Płeć zmienia sylwetkę w apce. Cel ustawia też ocenę tempa wagi i kalorie (Postępy → Ciało).' }}</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { reactive, computed } from 'vue'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { useRoute } from 'vue-router'
import { chevronBack } from 'ionicons/icons'
import { useScrolled } from '../useScrolled'
import { account, initials, saveProfile, usernameError, cleanUsername, LEVELS, FOCUS, SEXES, AVATAR_COLORS, focusNow, GOAL_OF, setPref } from '../account'
import { ask } from '../dialog'

const { scrolled, onScroll } = useScrolled()
const router = useIonRouter()
const from = useRoute().query.from === 'settings' ? 'settings' : 'profile'
const start = () => ({ nick: account.nick || '', username: account.username || '', gym: account.info?.gym || '', height: account.info?.height ? String(account.info.height) : '',
  sex: account.info?.sex || '', level: account.info?.level || '', focus: focusNow(), color: account.info?.color || '' })
const f = reactive(start())
const first = JSON.stringify(start())
const changed = computed(() => JSON.stringify({ ...f }) !== first)
const uErr = computed(() => usernameError(f.username))
const cm = computed(() => (f.height.trim() ? Math.round(parseFloat(f.height.replace(',', '.'))) : null))
const hErr = computed(() => (cm.value != null && !(cm.value >= 100 && cm.value <= 250) ? 'Wzrost wpisz w cm, od 100 do 250' : ''))
const canSave = computed(() => changed.value && !uErr.value && !hErr.value)

function leave() { router.canGoBack() ? router.back() : router.navigate(from === 'settings' ? '/settings' : '/tabs/profile', 'back', 'replace') }
function saveAll() {
  if (!canSave.value) return
  const { name: _old, ...rest } = account.info || {}
  const info = { ...rest, gym: f.gym, height: cm.value, sex: f.sex, level: f.level, focus: f.focus, color: f.color }
  saveProfile({ nick: f.nick, username: cleanUsername(f.username), info })
  if (GOAL_OF[f.focus]) setPref('goal', GOAL_OF[f.focus])
  leave()
}
async function goBack() {
  if (changed.value) {
    const { role } = await ask({ title: 'Odrzucić zmiany?', message: 'Zmiany w profilu nie zostały zapisane.',
      buttons: [...(canSave.value ? [{ text: 'Zapisz', role: 'save', kind: 'primary' }] : []), { text: 'Odrzuć', role: 'drop', kind: 'danger' }, { text: 'Edytuj dalej', role: 'cancel', kind: 'plain' }] })
    if (role === 'save') { saveAll(); return }
    if (role !== 'drop') return
  }
  leave()
}
</script>

<style scoped>
.page { padding-top: 4px; padding-bottom: 40px; }
.big-head.sub-page { padding-top: calc(env(safe-area-inset-top) + 6px); }
.top-row { display: flex; align-items: center; justify-content: space-between; margin: 0 10px 10px; }
.back { display: inline-flex; align-items: center; gap: 2px; padding: 6px 8px; border: 0; background: none; font: inherit; font-size: 17px; color: var(--accent); }
.back ion-icon { font-size: 22px; }
.save, .mb-save { border: 0; background: none; font: inherit; font-size: 17px; font-weight: 600; color: var(--accent); padding: 6px 8px; }
.save:disabled, .mb-save:disabled { color: var(--app-faint); }
.mb-back { position: absolute; left: 8px; bottom: 4px; width: 36px; height: 36px; border: 0; background: none; color: var(--accent); font-size: 24px; display: grid; place-items: center; pointer-events: none; }
.mb-save { position: absolute; right: 8px; bottom: 6px; pointer-events: none; }
.mini-bar.on .mb-back, .mini-bar.on .mb-save { pointer-events: auto; }
.mini-bar { pointer-events: none; }
.av-box { display: flex; flex-direction: column; align-items: center; gap: 14px; margin: 4px 16px 6px; }
.avatar { width: 92px; height: 92px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-size: 34px; font-weight: 800; font-family: var(--num-font); letter-spacing: .5px; }
.dots { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.dot { width: 28px; height: 28px; border-radius: 50%; border: 0; padding: 0; box-shadow: 0 0 0 2px var(--app-bg), 0 0 0 2px transparent; }
.dot.on { box-shadow: 0 0 0 2px var(--app-bg), 0 0 0 4px var(--ion-text-color); }
.form { --inset: 16px; }
.in-row { cursor: text; }
.lab { flex: none; width: 112px; font-size: 16px; color: var(--ion-text-color); }
.inp { flex: 1; min-width: 0; border: 0; background: none; font: inherit; font-size: 16px; color: var(--ion-text-color); padding: 4px 0; outline: none; }
.inp::placeholder { color: var(--app-faint); }
.at { color: var(--app-muted); font-size: 16px; margin-right: -10px; }
.unit { color: var(--app-muted); font-size: 15px; }
.pick-row { flex-direction: column; align-items: stretch; gap: 8px; padding-top: 12px; padding-bottom: 12px; }
.pick-row .seg3 { margin-bottom: 0; }
.pick-row .lab { width: auto; }
.goal button, .lvl button { font-size: 13.5px; }
.seg3.goal { flex-wrap: wrap; }
.seg3.goal button { flex: 1 1 30%; }
.section-foot.err { color: var(--app-bad); }
</style>
