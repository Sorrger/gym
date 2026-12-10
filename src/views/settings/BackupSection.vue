<template>
  <div>
    <p class="kop">{{ cloud.token ? 'Automatyczna kopia na GitHub włączona.' : 'Twoje treningi są tylko w tym telefonie.' }}</p>

    <!-- automatic GitHub backup -->
    <div class="card hero" v-if="!cloud.token">
      <div class="hero-ico"><ion-icon :icon="cloudUploadOutline" /></div>
      <b class="t-title">Automatyczna kopia</b>
      <p>Po każdej zmianie aplikacja sama wyśle kopię do tajnego Gista na twoim GitHubie. Na nowym telefonie wystarczy wkleić ten sam token.</p>
      <button class="btn block" @click="askToken" :disabled="cloud.connecting">{{ cloud.connecting ? 'Łączenie…' : 'Połącz z GitHub' }}</button>
    </div>
    <template v-else>
      <h3 class="section-title">GitHub</h3>
      <div class="ios-group">
        <div class="row">
          <span class="sq" :style="{ '--c': cloud.error ? 'var(--app-bad)' : 'var(--app-ok)' }"><ion-icon :icon="cloud.error ? cloudOfflineOutline : cloudDoneOutline" /></span>
          <div class="grow">
            <b>{{ cloud.login }}</b>
            <span v-if="cloud.busy">Wysyłanie…</span>
            <span v-else-if="cloud.error" class="err">{{ cloud.error }}{{ cloud.dirty ? ' · spróbuję ponownie' : '' }}</span>
            <span v-else-if="cloud.dirty">Czeka na internet</span>
            <span v-else>Aktualna · wysłano {{ syncText }}</span>
          </div>
        </div>
        <button class="row" @click="pushNow" :disabled="cloud.busy">
          <span class="sq" style="--c: var(--accent)"><ion-icon :icon="arrowUpOutline" /></span>
          <div class="grow"><b>Wyślij teraz</b></div>
        </button>
        <button class="row" @click="pullNow" :disabled="cloud.busy">
          <span class="sq" style="--c: #2f8cff"><ion-icon :icon="arrowDownOutline" /></span>
          <div class="grow"><b>Przywróć z GitHuba</b></div>
        </button>
      </div>
      <p class="section-foot">Kopia wysyła się sama kilka sekund po zmianie. W trakcie treningu najwyżej co 5 minut, przy wyjściu z apki i od razu po zakończeniu. Bez internetu poczeka i wyśle się później.</p>
    </template>

    <h3 class="section-title">Dane</h3>
    <div class="stats">
      <div><span>Treningi</span><b>{{ count }}</b></div>
      <div><span>Od</span><b>{{ firstDate }}</b></div>
      <div v-if="!cloud.token"><span>Plik</span><b :class="{ down: backupOld }">{{ backupText }}</b></div>
      <div v-else><span>Kopia</span><b :class="{ down: cloud.error }">{{ cloud.error ? 'błąd' : cloud.dirty ? 'czeka' : 'auto' }}</b></div>
    </div>

    <div class="ios-group">
      <button class="row" @click="exportData">
        <span class="sq" style="--c: #22b864"><ion-icon :icon="shareOutline" /></span>
        <div class="grow"><b>Zapisz kopię do pliku</b><span>Pliki, iCloud albo AirDrop</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
      <button class="row" @click="exportLockedAsk">
        <span class="sq" style="--c: #5856d6"><ion-icon :icon="lockClosedOutline" /></span>
        <div class="grow"><b>Kopia z hasłem</b><span>Wszystko, także waga, obwody i zdjęcia</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
      <button class="row" @click="fileInput.click()">
        <span class="sq" style="--c: #ff9500"><ion-icon :icon="downloadOutline" /></span>
        <div class="grow"><b>Wczytaj kopię z pliku</b><span>Dołącza treningi, niczego nie kasuje</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
    </div>
    <p class="section-foot">Kopia z hasłem jest zaszyfrowana – bez hasła nikt jej nie otworzy, także my. Trzymasz ją, gdzie chcesz (Pliki, iCloud, komputer) i wczytujesz na nowym telefonie. Hasła nie da się odzyskać – zapisz je w bezpiecznym miejscu.</p>

    <h3 class="section-title">Arkusz (CSV)</h3>
    <div class="ios-group">
      <button class="row" @click="exportCSV">
        <span class="sq" style="--c: #0a84ff"><ion-icon :icon="gridOutline" /></span>
        <div class="grow"><b>Zapisz serie jako CSV</b><span>Każda seria w osobnym wierszu – Excel, Numbers, Arkusze</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
      <button class="row" @click="csvInput.click()">
        <span class="sq" style="--c: #5e5ce6"><ion-icon :icon="downloadOutline" /></span>
        <div class="grow"><b>Wczytaj CSV</b><span>Z tej apki, ze Strong albo z Hevy – niczego nie kasuje</span></div>
        <ion-icon :icon="chevronForward" class="chev" />
      </button>
    </div>

    <template v-if="cloud.token">
      <div class="ios-group gap">
        <button class="row danger" @click="askDisconnect"><div class="grow"><b>Odłącz GitHub</b></div></button>
      </div>
    </template>
    <div class="ios-group gap">
      <button class="row danger" @click="askWipe"><div class="grow"><b>Usuń wszystkie moje dane</b><span>Treningi, waga, plan i ustawienia z tego telefonu</span></div></button>
    </div>
    <input ref="fileInput" type="file" accept=".json,.inchup,application/json,application/octet-stream" hidden @change="importData" />
    <input ref="csvInput" type="file" accept=".csv,text/csv,text/plain" hidden @change="importCSV" />
  </div>
</template>

<script setup>
import { cnt } from '../../plural'
import { LIMITS } from '../../sanitize'
import { saveFile } from '../../files'
import { exportAll, exportLocked, askWipe as askWipe2 } from '../../dataTools'
import { ref, computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import { logoGithub, shareOutline, downloadOutline, cloudUploadOutline, cloudDoneOutline, cloudOfflineOutline, arrowUpOutline, arrowDownOutline, chevronForward, gridOutline, lockClosedOutline } from 'ionicons/icons'
import { ask } from '../../dialog'
import { importAccount } from '../../account'
import { state, iso, fmtDate, ago, doneSessions, mergeSessions } from '../../store'
import { importWeights } from '../../weight'
import { importMeasures } from '../../measures'
import { importPlan } from '../../customPlan'
import { cloud, connect, syncNow, restoreNow, disconnect } from '../../cloud'
import { useNow, agoMin } from './now'

const emit = defineEmits(['msg'])
const say = m => emit('msg', m)
const now = useNow()
const fileInput = ref(null), csvInput = ref(null)
const count = computed(() => { void state.sessions; return doneSessions().length })
const firstDate = computed(() => { const l = doneSessions(); return l.length ? fmtDate(l[l.length - 1].date).slice(0, 5) : '–' })
const lastBackup = ref((() => { try { return localStorage.getItem('lastBackup') } catch { return null } })())
const backupText = computed(() => (lastBackup.value ? ago(lastBackup.value) : 'nigdy'))
const backupOld = computed(() => !lastBackup.value || (Date.now() - new Date(lastBackup.value + 'T12:00:00').getTime()) > 14 * 864e5)
const syncText = computed(() => (cloud.lastSync ? agoMin(cloud.lastSync, now.value) : '–'))
function markBackup() { lastBackup.value = iso(new Date()); try { localStorage.setItem('lastBackup', lastBackup.value) } catch {} }

// password dialog → the password or null (cancel)
async function askPass(title, message) {
  const res = await ask({ icon: lockClosedOutline, title, message, input: { type: 'password', value: '' },
    buttons: [{ text: 'Dalej', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  return res.role === 'ok' ? String(res.value || '') : null
}
// everything incl. health data and photos, encrypted with the user's own password (vault.js)
async function exportLockedAsk() {
  const p1 = await askPass('Kopia z hasłem', 'Wymyśl hasło (min. 8 znaków). Bez niego nikt nie otworzy pliku – także Ty, gdy je zapomnisz.')
  if (p1 == null) return
  if (p1.length < 8) { say('Hasło musi mieć co najmniej 8 znaków'); return }
  const p2 = await askPass('Powtórz hasło', 'Wpisz to samo hasło jeszcze raz.')
  if (p2 == null) return
  if (p1 !== p2) { say('Hasła się różnią – spróbuj jeszcze raz'); return }
  say('Szyfruję kopię…')
  const r = await exportLocked(p1)
  if (r !== 'cancel') { markBackup(); say(r === 'shared' ? 'Kopia z hasłem zapisana' : 'Kopia z hasłem pobrana') }
}
// one JSON file with everything (shared with Profil)
async function exportData() {
  const r = await exportAll()
  if (r === 'cancel') return
  markBackup(); say(r === 'shared' ? 'Kopia zapisana' : 'Kopia pobrana')
}
// merges into what is on the phone (never deletes); a different own plan reloads the app
function importData(e) {
  const file = e.target.files[0]; if (!file) return
  if (file.size > LIMITS.file) { say('Plik jest za duży'); e.target.value = ''; return }
  const r = new FileReader()
  r.onload = async () => {
    try {
      let d = JSON.parse(String(r.result)), photos = 0
      const V = await import('../../vault')
      if (V.isVault(d)) {
        const pass = await askPass('Hasło do kopii', 'Wpisz hasło, którym zabezpieczono ten plik.')
        if (pass == null) { e.target.value = ''; return }
        try { d = await V.unlock(d, pass) } catch (err) { say(err?.message === 'password' ? 'Złe hasło albo uszkodzony plik' : 'To nie jest plik kopii z tej aplikacji'); e.target.value = ''; return }
        if (d.photos) { const { importPhotos, initPhotos, pstate } = await import('../../photos'); if (!pstate.loaded) await initPhotos(); photos = await importPhotos(d.photos, V.blobFrom) }
      }
      if (!d?.sessions) throw 0
      const n = mergeSessions(d.sessions, d.deleted)
      const w = d.weights ? importWeights(d.weights) : 0
      const mz = d.measures ? importMeasures(d.measures) : 0
      if (d.maxtests) (await import('../../maxtest')).importMaxtests(d.maxtests)
      if (d.profile) importAccount(d.profile)
      if (d.plan && await importPlan(d.plan)) setTimeout(() => location.reload(), 1500)
      say('Wczytano ' + cnt(n, 'trening', 'treningi', 'treningów') + (w ? ' i ' + cnt(w, 'pomiar', 'pomiary', 'pomiarów') + ' wagi' : '') + (mz ? ' i ' + cnt(mz, 'pomiar', 'pomiary', 'pomiarów') + ' obwodów' : '') + (photos ? ' i ' + cnt(photos, 'zdjęcie', 'zdjęcia', 'zdjęć') : ''))
    } catch { say('To nie jest plik kopii z tej aplikacji') }
    e.target.value = ''
  }
  r.readAsText(file)
}

// save a file: share sheet on the phone (Files / AirDrop), plain download elsewhere
async function exportCSV() {
  const { toCSV } = await import('../../csv')
  const r = await saveFile('\uFEFF' + toCSV(state.sessions), 'inch-up-serie-' + iso(new Date()) + '.csv', 'text/csv')
  if (r !== 'cancel') say('Serie zapisane jako CSV')
}
function importCSV(e) {
  const file = e.target.files[0]; if (!file) return
  if (file.size > LIMITS.file) { say('Plik jest za duży'); e.target.value = ''; return }
  const r = new FileReader()
  r.onload = async () => {
    try {
      const [{ fromCSV }, { enIndex }] = await Promise.all([import('../../csv'), import('../../catalog')])
      const { kind, sessions } = fromCSV(String(r.result), enIndex())
      if (!kind) throw 0
      const total = Object.keys(sessions).length
      const { role } = await ask({ icon: downloadOutline, title: 'Wczytać ' + cnt(total, 'trening', 'treningi', 'treningów') + '?',
        message: 'Treningi zostaną dopisane do historii. Te, które już masz, nie zmienią się.',
        buttons: [{ text: 'Wczytaj', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel' }] })
      if (role === 'ok') say('Wczytano ' + cnt(mergeSessions(sessions), 'trening', 'treningi', 'treningów'))
    } catch { say('Nie rozpoznano pliku CSV') }
    e.target.value = ''
  }
  r.readAsText(file)
}

// everything off this phone (asks twice, offers a backup file first)
async function askWipe() { if (await askWipe2() === 'backup') markBackup() }

async function askToken() {
  const { role, value: tok } = await ask({ icon: logoGithub, title: 'Token GitHub',
    message: 'Wklej token z uprawnieniem tylko do Gistów (zaczyna się od github_pat_ albo ghp_).',
    input: { type: 'password', placeholder: 'github_pat_…' },
    buttons: [{ text: 'Połącz', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel' }] })
  if (role !== 'ok' || !tok) return
  const r = await connect(tok)
  say(!r.ok ? r.error
    : (r.restored ? `Połączono · przywrócono ${cnt(r.restored, 'trening', 'treningi', 'treningów')}` : 'Połączono') + (r.sent ? ' · kopia wysłana' : ' · wyślę, gdy będzie internet'))
}
async function pushNow() { say((await syncNow()) ? 'Kopia wysłana' : (cloud.error || 'Brak internetu')) }
async function pullNow() {
  try { const n = await restoreNow(); say(n ? `Przywrócono ${cnt(n, 'trening', 'treningi', 'treningów')}` : 'Wszystko już jest w telefonie') }
  catch (e) { say(e.message || 'Brak internetu') }
}
async function askDisconnect() {
  const { role } = await ask({ icon: cloudOfflineOutline, title: 'Odłączyć GitHub?',
    message: 'Automatyczna kopia przestanie działać. Kopia na GitHubie zostaje, treningi w telefonie też.',
    buttons: [{ text: 'Odłącz', role: 'destructive', kind: 'danger' }, { text: 'Anuluj', role: 'cancel' }] })
  if (role === 'destructive') { await disconnect(); say('Odłączono') }
}
</script>

<style scoped>
.hero { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 22px 18px 18px; }
.hero-ico { width: 60px; height: 60px; border-radius: 16px; display: grid; place-items: center; font-size: 32px; color: #fff; margin-bottom: 12px; background: var(--accent); }
.hero p { margin: 6px 0 16px; color: var(--app-muted); font-size: 15px; line-height: 1.4; }
.err { color: var(--app-bad) !important; }
.kop { margin: 4px 20px 10px; font-size: 13.5px; color: var(--app-muted); }
.stats + .ios-group { margin-top: 0; }
</style>
