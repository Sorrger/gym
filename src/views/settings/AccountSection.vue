<!-- Konto i dane: profile link, sign-in (later: e-mail, password, Google, Apple), this phone's account, download / delete everything -->
<template>
  <div>
    <h3 class="grp-h first">Profil</h3>
    <div class="ios-group icons">
      <button class="row press" @click="router.push('/profile/edit?from=settings')">
        <span class="av" :style="{ background: account.info?.color || AVATAR_COLORS[0] }">{{ account.nick ? initials(account.nick) : '?' }}</span>
        <div class="grow"><b>{{ account.nick || 'Bez nazwy' }}</b><span>{{ account.username ? '@' + account.username : 'Edytuj profil' }}</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
    </div>

    <h3 class="grp-h">Logowanie</h3>
    <div class="ios-group icons">
      <div class="row off">
        <span class="sq" style="--c: #0a84ff"><ion-icon :icon="mailOutline" /></span>
        <div class="grow"><b>E-mail</b><span>Po założeniu konta</span></div>
        <span class="val">–</span>
      </div>
      <div class="row off">
        <span class="sq" style="--c: #8e8e93"><ion-icon :icon="keyOutline" /></span>
        <div class="grow"><b>Hasło</b><span>Po założeniu konta</span></div>
        <span class="val">–</span>
      </div>
      <button v-for="p in PROVIDERS" :key="p.id" class="row press signin" @click="login(p.id)">
        <span class="sq" :class="p.id === 'google' ? 'g-ico' : 'a-ico'">
          <svg v-if="p.id === 'google'" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34a853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#fbbc05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#ea4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z"/></svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.5 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9a4.9 4.9 0 0 0-4.1 2.5c-1.8 3.1-.5 7.6 1.3 10.1.8 1.2 1.8 2.6 3.1 2.5 1.3 0 1.7-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.2-1.2 3-2.4a10 10 0 0 0 1.4-2.8 4.3 4.3 0 0 1-2.7-4.2zM13.9 5.2c.7-.8 1.2-2 1-3.2-1 .1-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3.1 1.1.1 2.2-.6 2.9-1.4z"/></svg>
        </span>
        <div class="grow"><b>Kontynuuj z {{ p.name }}</b></div>
        <span v-if="!p.ready" class="soon">Wkrótce</span>
      </button>
    </div>
    <p class="section-foot">Konta będą wkrótce. Przy zakładaniu sprawdzimy, czy nazwa użytkownika i e-mail są wolne, a treningi, plan i ustawienia z tego telefonu przejdą na Twoje konto. Dane o zdrowiu (waga, obwody, kontuzje) i zdjęcia zostaną tylko w telefonie.</p>

    <h3 class="grp-h">To urządzenie</h3>
    <div class="ios-group icons">
      <div class="row">
        <span class="sq" style="--c: #8e8e93"><ion-icon :icon="phonePortraitOutline" /></span>
        <div class="grow"><b>Konto lokalne</b><span>ID {{ shortId }} · założone {{ created }}</span></div>
      </div>
      <button class="row press" @click="router.push('/settings/backup')">
        <span class="sq" :style="{ '--c': backup.c }"><ion-icon :icon="backup.i" /></span>
        <div class="grow"><b>Kopia zapasowa</b><span>{{ backup.t }}</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
    </div>

    <h3 class="grp-h">Twoje dane</h3>
    <div class="ios-group icons">
      <div class="row">
        <span class="sq" style="--c: #5856d6"><ion-icon :icon="serverOutline" /></span>
        <div class="grow"><b>Zapisane w apce</b><span>{{ dataTxt }}</span></div>
      </div>
      <button class="row press" @click="download">
        <span class="sq" style="--c: #34c759"><ion-icon :icon="downloadOutline" /></span>
        <div class="grow"><b>Pobierz moje dane</b><span>Jeden plik ze wszystkim</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
      <button class="row press del-row" @click="askWipe">
        <span class="sq" style="--c: #ff3b30"><ion-icon :icon="trashOutline" /></span>
        <div class="grow"><b>Usuń konto i dane</b><span>Wszystko z tego telefonu</span></div>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { IonIcon, useIonRouter } from '@ionic/vue'
import { chevronForward, mailOutline, keyOutline, phonePortraitOutline, serverOutline, downloadOutline, trashOutline, cloudDoneOutline, cloudOfflineOutline, cloudUploadOutline } from 'ionicons/icons'
import { LOC } from '../../i18n'
import { doneSessions } from '../../store'
import { weights } from '../../weight'
import { measures } from '../../measures'
import { cloud } from '../../cloud'
import { account, initials, PROVIDERS, signIn, AVATAR_COLORS } from '../../account'
import { exportAll, askWipe } from '../../dataTools'

const emit = defineEmits(['msg'])
const router = useIonRouter()
const shortId = computed(() => (account.uid || '').replace(/-/g, '').slice(0, 8).toUpperCase())
const created = computed(() => (account.created ? new Date(account.created).toLocaleDateString(LOC(), { day: 'numeric', month: 'numeric', year: 'numeric' }) : '–'))
// Polish plural: 1 trening, 2-4 treningi, 5+ treningów
const plural = (n, one, few, many) => n + ' ' + (n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many)
const dataTxt = computed(() => [plural(doneSessions().length, 'trening', 'treningi', 'treningów'), plural(weights.value.length, 'pomiar wagi', 'pomiary wagi', 'pomiarów wagi'), plural(measures.value.length, 'pomiar obwodów', 'pomiary obwodów', 'pomiarów obwodów')].join(' · '))
const backup = computed(() => {
  if (!cloud.token) return { t: 'Tylko w telefonie – włącz kopię', i: cloudUploadOutline, c: '#ff9500' }
  if (cloud.error && cloud.error !== 'Brak połączenia') return { t: 'Błąd kopii – sprawdź', i: cloudOfflineOutline, c: '#ff3b30' }
  return { t: 'Automatycznie na GitHubie', i: cloudDoneOutline, c: '#0a84ff' }
})
async function login(id) { emit('msg', (await signIn(id)).message) }
async function download() { const r = await exportAll(); if (r !== 'cancel') emit('msg', r === 'shared' ? 'Kopia zapisana' : 'Kopia pobrana') }
</script>

<style scoped>
.av { width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; flex: none; color: #fff; font-size: 12px; font-weight: 800; font-family: var(--num-font); }
.off .val { color: var(--app-faint); font-size: 16px; }
.g-ico { background: #fff !important; box-shadow: inset 0 0 0 .5px var(--app-line); }
.a-ico { background: #000 !important; color: #fff; }
.ion-palette-dark .a-ico { background: #fff !important; color: #000; }
.sq svg { width: 17px; height: 17px; }
.soon { flex: none; font-size: 12px; font-weight: 600; color: var(--app-muted); background: var(--app-field); padding: 4px 9px; border-radius: 999px; }
.del-row b { color: var(--app-bad); }
</style>
