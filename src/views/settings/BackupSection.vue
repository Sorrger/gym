<!-- Kopia zapasowa: everything lives only on this phone – the backup file is the only copy (no accounts, no cloud) -->
<template>
  <div>
    <p class="kop">Treningi, waga i ustawienia są tylko w tym telefonie. Co jakiś czas zapisz kopię do pliku (np. w iCloud Drive) – na nowym telefonie wczytasz wszystko jednym plikiem.</p>

    <div class="stats">
      <div><span>Treningi</span><b>{{ count }}</b></div>
      <div><span>Od</span><b>{{ firstDate }}</b></div>
      <div><span>Kopia</span><b :class="{ down: due }">{{ backupText }}</b></div>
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
    <p class="section-foot">Kopia z hasłem jest zaszyfrowana – bez hasła nikt jej nie otworzy, także my. Hasła nie da się odzyskać – zapisz je w bezpiecznym miejscu. Nowy telefon: przy pierwszym uruchomieniu wybierz „Mam kopię z innego telefonu”.</p>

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
import { exportAll, exportLocked, importBackup, importedText, importError, askWipe as askWipe2 } from '../../dataTools'
import { lastBackup, backupDue } from '../../backupAge'
import { ref, computed } from 'vue'
import { IonIcon } from '@ionic/vue'
import { shareOutline, downloadOutline, chevronForward, gridOutline, lockClosedOutline } from 'ionicons/icons'
import { ask } from '../../dialog'
import { state, iso, fmtDate, ago, doneSessions, mergeSessions } from '../../store'

const emit = defineEmits(['msg'])
const say = m => emit('msg', m)
const fileInput = ref(null), csvInput = ref(null)
const done = computed(() => { void state.sessions; return doneSessions() })
const count = computed(() => done.value.length)
const firstDate = computed(() => { const l = done.value; return l.length ? fmtDate(l[l.length - 1].date).slice(0, 5) : '–' })
const last = computed(() => lastBackup())
const backupText = computed(() => (last.value ? ago(last.value) : 'nigdy'))
const due = computed(() => backupDue(done.value))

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
  if (r !== 'cancel') say(r === 'shared' ? 'Kopia z hasłem zapisana' : 'Kopia z hasłem pobrana')
}
// one JSON file with everything (Start's reminder saves the same file)
async function exportData() {
  const r = await exportAll()
  if (r !== 'cancel') say(r === 'shared' ? 'Kopia zapisana' : 'Kopia pobrana')
}
// merges into what is on the phone (never deletes); a plan from the file reloads the app
function importData(e) {
  const file = e.target.files[0]; if (!file) return
  if (file.size > LIMITS.file) { say('Plik jest za duży'); e.target.value = ''; return }
  const r = new FileReader()
  r.onload = async () => {
    try {
      const res = await importBackup(String(r.result), () => askPass('Hasło do kopii', 'Wpisz hasło, którym zabezpieczono ten plik.'))
      say(importedText(res))
      if (res.reload) setTimeout(() => location.reload(), 1500)
    } catch (err) { if (err?.message !== 'cancel') say(importError(err)) }
    e.target.value = ''
  }
  r.readAsText(file)
}

// save a file: share sheet on the phone (Files / AirDrop), plain download elsewhere
async function exportCSV() {
  const { toCSV } = await import('../../csv')
  const r = await saveFile('﻿' + toCSV(state.sessions), 'inch-up-serie-' + iso(new Date()) + '.csv', 'text/csv')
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
const askWipe = () => askWipe2()
</script>

<style scoped>
.kop { margin: 4px 20px 10px; font-size: 13.5px; line-height: 1.4; color: var(--app-muted); }
.stats + .ios-group { margin-top: 0; }
</style>
