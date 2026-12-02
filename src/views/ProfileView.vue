<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }" aria-hidden="true"><span>Profil</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head">
        <h1 class="t-large">Profil</h1>
      </header>
      <div class="page">

        <!-- who: nickname + "O mnie" now; the same record becomes the account in the database later -->
        <button class="tab-banner me press" :style="{ '--c': avColor }" @click="editNick" :aria-label="account.nick ? 'Zmień nick' : 'Dodaj swój nick'">
          <span class="avatar" :style="{ '--av': avColor }">
            <template v-if="account.nick">{{ initials(account.nick) }}</template><ion-icon v-else :icon="person" />
            <span class="pen"><ion-icon :icon="pencil" /></span>
          </span>
          <b class="nick" :class="{ empty: !account.nick }">{{ account.nick || 'Dodaj swój nick' }}</b>
          <span v-if="subLine" class="who">{{ subLine }}</span>
          <span class="since">{{ since ? 'Trenujesz od ' + since : 'Pierwszy trening przed Tobą' }}</span>
          <span class="chips">
            <span class="chip"><ion-icon :icon="barbellOutline" /> {{ workoutsTxt }}</span>
            <span v-if="level" class="chip"><ion-icon :icon="ribbonOutline" /> {{ level.t }}</span>
            <span v-if="focus" class="chip"><ion-icon :icon="flagOutline" /> {{ focus.t }}</span>
          </span>
        </button>

        <h3 class="grp-h">O mnie</h3>
        <div class="ios-group icons about-me">
          <button v-for="f in FIELDS" :key="f.k" class="row press field" @click="f.edit()">
            <span class="r-ico" :style="{ '--c': f.c }"><ion-icon :icon="f.i" /></span>
            <div class="grow"><b>{{ f.t }}</b></div>
            <span class="val" :class="{ none: !f.val() }">{{ f.val() || 'Dodaj' }}</span>
            <ion-icon :icon="chevronForward" class="chev" />
          </button>
          <div class="row colors">
            <span class="r-ico" :style="{ '--c': avColor }"><ion-icon :icon="colorPaletteOutline" /></span>
            <div class="grow"><b>Kolor awatara</b>
              <div class="dots">
                <button v-for="c in AVATAR_COLORS" :key="c" class="dot press" :class="{ on: avColor === c }" :style="{ background: c }" :aria-label="'Kolor ' + c" @click="setInfo('color', c === AVATAR_COLORS[0] ? '' : c)"></button>
              </div>
            </div>
          </div>
        </div>
        <p class="section-foot">Widać to tylko u Ciebie. Doświadczenie i cel pomogą później lepiej dobrać podpowiedzi.</p>

        <h3 class="grp-h">Konto</h3>
        <div class="ios-group icons">
          <div class="row acc">
            <span class="r-ico" style="--c: #8e8e93"><ion-icon :icon="phonePortraitOutline" /></span>
            <div class="grow"><b>Konto lokalne</b><span>ID {{ shortId }} · założone {{ createdTxt }}</span></div>
            <span class="badge">Ten telefon</span>
          </div>
          <button class="row press" @click="router.push('/settings/backup')">
            <span class="r-ico" :style="{ '--c': backupState.c }"><ion-icon :icon="backupState.i" /></span>
            <div class="grow"><b>Kopia zapasowa</b><span>{{ backupState.t }}</span></div>
            <span v-if="backupState.warn" class="dot-warn" aria-label="Kopia nie działa"></span>
            <ion-icon :icon="chevronForward" class="chev" />
          </button>
          <button v-for="p in PROVIDERS" :key="p.id" class="row press signin" @click="login(p.id)">
            <span class="r-ico" :class="p.id === 'google' ? 'g-ico' : 'a-ico'"><template v-if="p.id === 'google'"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34a853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#fbbc05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#ea4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z"/></svg></template><template v-else><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.5 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9a4.9 4.9 0 0 0-4.1 2.5c-1.8 3.1-.5 7.6 1.3 10.1.8 1.2 1.8 2.6 3.1 2.5 1.3 0 1.7-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.2-1.2 3-2.4a10 10 0 0 0 1.4-2.8 4.3 4.3 0 0 1-2.7-4.2zM13.9 5.2c.7-.8 1.2-2 1-3.2-1 .1-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3.1 1.1.1 2.2-.6 2.9-1.4z"/></svg></template></span>
            <div class="grow"><b>Zaloguj przez {{ p.name }}</b><span>Treningi na kilku telefonach</span></div>
            <span v-if="!p.ready" class="soon">Wkrótce</span>
          </button>
        </div>
        <p class="section-foot">Po zalogowaniu treningi, plan, waga i ustawienia przejdą na Twoje konto – będą na każdym telefonie.</p>

        <h3 class="grp-h">Twoje dane</h3>
        <div class="ios-group icons">
          <div class="row">
            <span class="r-ico" style="--c: #5856d6"><ion-icon :icon="serverOutline" /></span>
            <div class="grow"><b>Zapisane w apce</b><span>{{ dataTxt }}</span></div>
          </div>
          <button class="row press" @click="download">
            <span class="r-ico" style="--c: #34c759"><ion-icon :icon="downloadOutline" /></span>
            <div class="grow"><b>Pobierz moje dane</b><span>Jeden plik ze wszystkim</span></div>
            <ion-icon :icon="chevronForward" class="chev" />
          </button>
          <button class="row press del-row" @click="askWipe">
            <span class="r-ico" style="--c: #ff3b30"><ion-icon :icon="trashOutline" /></span>
            <div class="grow"><b>Usuń konto i dane</b><span>Wszystko z tego telefonu</span></div>
          </button>
        </div>

        <h3 class="grp-h">Aplikacja</h3>
        <div class="ios-group icons">
          <button class="row press" @click="router.push('/settings')">
            <span class="r-ico" style="--c: #8e8e93"><ion-icon :icon="settingsOutline" /></span>
            <div class="grow"><b>Ustawienia</b><span>Wygląd, trening, język, Strava</span></div>
            <ion-icon :icon="chevronForward" class="chev" />
          </button>
          <button class="row press" @click="router.push('/legal/privacy')">
            <span class="r-ico" style="--c: #34c759"><ion-icon :icon="shieldCheckmarkOutline" /></span>
            <div class="grow"><b>Prywatność</b><span>Twoje dane zostają u Ciebie</span></div>
            <ion-icon :icon="chevronForward" class="chev" />
          </button>
        </div>

        <div class="about">
          <span class="logo"><LogoMark /></span>
          <b>Inch Up</b>
          <span>Krok po kroku w górę</span>
          <span class="ver">wersja {{ VERSION }}</span>
        </div>
      </div>
      <ion-toast :is-open="!!toast" :message="t(toast)" :duration="3500" position="top" @didDismiss="toast = ''" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { t, LOC } from '../i18n'
import { useScrolled } from '../useScrolled'
import { ref, computed } from 'vue'
import { IonPage, IonContent, IonIcon, IonToast, useIonRouter } from '@ionic/vue'
import { createOutline, chevronForward, phonePortraitOutline, settingsOutline, person, pencil, barbellOutline, shieldCheckmarkOutline, cloudDoneOutline, cloudOfflineOutline, cloudUploadOutline,
  ribbonOutline, flagOutline, idCardOutline, atOutline, locationOutline, resizeOutline, colorPaletteOutline, serverOutline, downloadOutline, trashOutline } from 'ionicons/icons'
import LogoMark from './LogoMark.vue'
import { VERSION } from '../errors'
import { state, doneSessions } from '../store'
import { overview } from '../stats'
import { cloud } from '../cloud'
import { weights } from '../weight'
import { measures } from '../measures'
import { account, setNick, setInfo, initials, PROVIDERS, signIn, LEVELS, FOCUS, AVATAR_COLORS } from '../account'
import { exportAll, askWipe } from '../dataTools'
import { ask } from '../dialog'

const { scrolled, onScroll } = useScrolled()
const router = useIonRouter()
const toast = ref('')
const ov = computed(() => { void state.sessions; return overview(null) })
const longDate = d => new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' })
const since = computed(() => { const l = doneSessions(); return l.length ? longDate(l[l.length - 1].date) : '' })
// Polish plural: 1 trening, 2-4 treningi, 5+ treningów
const plural = (n, one, few, many) => n + ' ' + (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many)
const workoutsTxt = computed(() => plural(ov.value.workouts, 'trening', 'treningi', 'treningów'))
const info = computed(() => account.info || {})
const level = computed(() => LEVELS.find(l => l.v === info.value.level))
const focus = computed(() => FOCUS.find(f => f.v === info.value.focus))
const avColor = computed(() => info.value.color || AVATAR_COLORS[0])
const subLine = computed(() => [info.value.name, info.value.gym].filter(Boolean).join(' · '))
const shortId = computed(() => (account.uid || '').replace(/-/g, '').slice(0, 8).toUpperCase())
const createdTxt = computed(() => (account.created ? new Date(account.created).toLocaleDateString(LOC(), { day: 'numeric', month: 'numeric', year: 'numeric' }) : '–'))
const dataTxt = computed(() => [plural(doneSessions().length, 'trening', 'treningi', 'treningów'), plural(weights.value.length, 'pomiar wagi', 'pomiary wagi', 'pomiarów wagi'), plural(measures.value.length, 'pomiar obwodów', 'pomiary obwodów', 'pomiarów obwodów')].join(' · '))
const backupState = computed(() => {
  if (!cloud.token) return { t: 'Tylko w telefonie – włącz kopię', i: cloudUploadOutline, c: '#ff9500', warn: false }
  if (cloud.error && cloud.error !== 'Brak połączenia') return { t: 'Błąd kopii – sprawdź', i: cloudOfflineOutline, c: '#ff3b30', warn: true }
  return { t: 'Automatycznie na GitHubie', i: cloudDoneOutline, c: '#0a84ff', warn: false }
})

async function editNick() {
  const { role, value } = await ask({ icon: createOutline, title: 'Twój nick', message: 'Jak mamy Cię nazywać? Widać go tylko u Ciebie – później posłuży do konta.',
    input: { value: account.nick, placeholder: 'np. Sorrger' },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') setNick(value)
}
async function editText(k, title, placeholder, icon) {
  const { role, value } = await ask({ icon, title, input: { value: info.value[k] || '', placeholder },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, ...(info.value[k] ? [{ text: 'Usuń', role: 'clear', kind: 'soft' }] : []), { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') setInfo(k, value); else if (role === 'clear') setInfo(k, '')
}
async function editChoice(k, title, list, icon) {
  const { role, picks } = await ask({ icon, title, choices: [{ key: k, label: '', value: info.value[k] || '', options: list.map(o => ({ value: o.v, label: o.t, sub: o.s })) }],
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, ...(info.value[k] ? [{ text: 'Usuń', role: 'clear', kind: 'soft' }] : []), { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok' && picks[k]) setInfo(k, picks[k]); else if (role === 'clear') setInfo(k, '')
}
async function editHeight() {
  const { role, value } = await ask({ icon: resizeOutline, title: 'Wzrost', message: 'W centymetrach.', input: { value: info.value.height ? String(info.value.height) : '', placeholder: 'np. 180', mode: 'numeric' },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, ...(info.value.height ? [{ text: 'Usuń', role: 'clear', kind: 'soft' }] : []), { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'clear') { setInfo('height', ''); return }
  if (role !== 'ok') return
  const cm = Math.round(parseFloat(String(value).replace(',', '.')))
  if (cm >= 100 && cm <= 250) setInfo('height', cm); else if (value) toast.value = 'Wpisz wzrost w cm, np. 180'
}
const FIELDS = [
  { k: 'nick', t: 'Nick', i: atOutline, c: '#7346f5', val: () => account.nick, edit: editNick },
  { k: 'name', t: 'Imię', i: idCardOutline, c: '#0a84ff', val: () => info.value.name, edit: () => editText('name', 'Imię', 'np. Dawid', idCardOutline) },
  { k: 'level', t: 'Doświadczenie', i: ribbonOutline, c: '#ff9500', val: () => level.value?.t, edit: () => editChoice('level', 'Jak długo trenujesz?', LEVELS, ribbonOutline) },
  { k: 'focus', t: 'Cel treningowy', i: flagOutline, c: '#ff3b30', val: () => focus.value?.t, edit: () => editChoice('focus', 'Twój główny cel', FOCUS, flagOutline) },
  { k: 'gym', t: 'Siłownia', i: locationOutline, c: '#34c759', val: () => info.value.gym, edit: () => editText('gym', 'Twoja siłownia', 'np. nazwa klubu', locationOutline) },
  { k: 'height', t: 'Wzrost', i: resizeOutline, c: '#30b0c7', val: () => (info.value.height ? info.value.height + ' cm' : ''), edit: editHeight }]

async function login(id) { toast.value = (await signIn(id)).message }
async function download() { const r = await exportAll(); if (r !== 'cancel') toast.value = r === 'shared' ? 'Kopia zapisana' : 'Kopia pobrana' }
</script>

<style scoped>
.grp-h { margin: 24px 20px 8px; font-size: 15px; font-weight: 600; letter-spacing: -.1px; color: var(--app-muted); }
.ios-group.icons { --inset: 58px; }
.r-ico { width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; flex: none; color: #fff; background: var(--c); font-size: 18px; }
.row .grow b { font-size: 16px; font-weight: 500; }
.row .grow span { line-height: 1.3; margin-top: 2px; }
.chev { color: var(--app-faint); font-size: 18px; }
.me { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 26px 16px 20px; }
.avatar { position: relative; width: 84px; height: 84px; border-radius: 50%; flex: none; display: grid; place-items: center; color: #fff; font-size: 31px; font-weight: 800; letter-spacing: .5px; font-family: var(--num-font);
  background: var(--av, var(--accent)); }
.avatar > ion-icon { font-size: 42px; }
.pen { position: absolute; right: -2px; bottom: -2px; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; font-size: 15px;
  background: var(--app-card); color: var(--av, var(--accent)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--av, var(--accent)) 12%, var(--app-card)); }
:global(.ion-palette-dark) .pen { box-shadow: 0 0 0 3px color-mix(in srgb, var(--av, var(--accent)) 22%, var(--app-card)); }
.nick { margin-top: 14px; max-width: 100%; font-size: 27px; font-family: var(--num-font); font-weight: 800; letter-spacing: -.4px; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nick.empty { color: var(--accent); font-size: 22px; }
.who { margin-top: 3px; font-size: 15px; font-weight: 600; color: var(--ion-text-color); }
.since { margin-top: 3px; font-size: 14px; color: var(--app-muted); }
.chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 14px; }
.chip { display: inline-flex; align-items: center; gap: 5px; padding: 6px 11px; border-radius: 999px; font-size: 13px; font-weight: 600;
  background: var(--app-card); color: var(--ion-text-color); }
.chip ion-icon { font-size: 15px; color: var(--c); }
.g-ico { background: #fff !important; box-shadow: inset 0 0 0 0.5px var(--app-line); }
.g-ico svg { width: 18px; height: 18px; }
.soon { flex: none; font-size: 12px; font-weight: 600; color: var(--app-muted); background: var(--app-field); padding: 4px 9px; border-radius: 999px; }
.val { flex: none; max-width: 48%; font-size: 15px; color: var(--app-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.val.none { color: var(--accent); }
.field .grow b { white-space: nowrap; }
.colors { align-items: flex-start; padding-top: 12px; padding-bottom: 14px; }
.dots { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
.dot { width: 26px; height: 26px; border-radius: 50%; border: 0; padding: 0; box-shadow: 0 0 0 2px var(--app-card), 0 0 0 2px transparent; }
.dot.on { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 4px var(--ion-text-color); }
.badge { flex: none; font-size: 12px; font-weight: 600; color: var(--accent); background: color-mix(in srgb, var(--accent) 14%, var(--app-card)); padding: 4px 9px; border-radius: 999px; }
.a-ico { background: #000 !important; color: #fff; }
:global(.ion-palette-dark) .a-ico { background: #fff !important; color: #000; }
.a-ico svg { width: 17px; height: 17px; }
.del-row b { color: var(--app-bad); }
.dot-warn { width: 9px; height: 9px; border-radius: 50%; background: var(--app-bad); flex: none; }
.about { display: flex; flex-direction: column; align-items: center; gap: 2px; margin: 30px 20px 10px; text-align: center; }
.about .logo { width: 46px; height: 46px; border-radius: 12px; padding: 8px; margin-bottom: 6px; color: #fff; background: #5a2be0; }
.about b { font-size: 15px; font-weight: 700; }
.about span { font-size: 13px; color: var(--app-muted); }
.about .ver { font-size: 12px; color: var(--app-faint); }
</style>
