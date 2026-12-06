<template>
  <ion-page>
    <ion-content>
      <div class="home page-top">

        <div v-if="state.loadError" class="card warn" @click="reload">
          <ion-icon :icon="alertCircle" />
          <div><b>Nie udało się wczytać treningów</b><span>Nic nie zostało usunięte. Dotknij, żeby spróbować ponownie.</span></div>
        </div>
        <div v-else-if="backupWarn" class="card warn" @click="router.push('/settings/backup')">
          <ion-icon :icon="cloudOfflineOutline" />
          <div><b>Kopia na GitHubie nie działa</b><span>{{ cloud.error || 'Nie wysłano od kilku dni' }}</span></div>
        </div>

        <!-- banner: logo + name, today's training in its own colour; the whole card opens it -->
        <section v-if="bDay != null" class="banner press" role="button" :aria-label="(active ? 'Kontynuuj trening ' : 'Otwórz trening ') + PLAN[bDay].name" :style="{ '--c': COLORS[PLAN[bDay].key] }" @click="active ? open(active.id) : start(bDay)">
          <div class="b-top">
            <span class="logo" aria-hidden="true"><LogoMark /></span>
            <span class="b-name">Inch Up</span>
            <span class="b-date">{{ todayShort }}</span>
            <span class="b-pill" :class="{ paused: pauseNow && !active }">{{ active ? 'W toku' : pauseNow ? 'Przerwa' : { today: 'Dziś', missed: 'Zaległy', next: 'Następny' }[sug.kind] }}</span>
          </div>
          <div class="b-mid">
            <div class="b-text">
              <h1 class="b-plan">{{ PLAN[bDay].name }}</h1>
              <p class="b-sub num">{{ active ? activeCounts.n + ' z ' + activeCounts.t + ' serii · ' + activeMinutes : bSub }}</p>
              <span class="b-cta">{{ active ? 'Kontynuuj trening' : 'Zobacz i zacznij' }} <ion-icon :icon="chevronForward" /></span>
            </div>
            <div class="b-map"><BodyMap v-bind="dayMuscles(bDay)" /></div>
          </div>
        </section>

        <!-- a missed training: skip it on purpose this week (weights and streak stay, the suggestion moves on) -->
        <button v-if="!active && !pauseNow && sug.kind === 'missed' && bDay != null" class="skip-row press" @click="skipAsk">
          <span>Nie zrobisz {{ PLAN[bDay].name }} w tym tygodniu?</span><b>Pomiń</b>
        </button>

        <!-- this week -->
        <div v-if="prefs.weekOn" class="card week">
          <div class="week-head">
            <span class="t-head">Ten tydzień</span>
            <span class="t-foot num">{{ weekCount }} {{ weekCount === 1 ? 'trening' : weekCount >= 2 && weekCount <= 4 ? 'treningi' : 'treningów' }}</span>
          </div>
          <div class="days">
            <div v-for="d in week" :key="d.date" class="day" :class="{ today: d.today, future: d.future, off: d.off, both: d.both, rest: d.pause }" @click="dayTap(d)">
              <span class="wd">{{ d.wd }}</span>
              <span class="dot num" :class="{ has: d.s }" :style="d.s ? { '--c': COLORS[PLAN[d.s.day].key] } : null">
                <ion-icon v-if="d.s" :icon="checkmark" /><ion-icon v-else-if="d.pause" :icon="d.pause.why === 'injury' ? medkitOutline : d.pause.why === 'ill' ? thermometerOutline : pause" :aria-label="'Przerwa'" /><template v-else>{{ d.n }}</template>
              </span>
            </div>
          </div>
        </div>

        <!-- widgets: streak (tall, flame colour, last 8 weeks), body weight, records -->
        <div class="widgets home-stats">
          <div class="wg wg-streak press s-tile" :class="{ paused: !!pauseNow }" :style="{ '--c': flameCol }" role="button" @click="pickStreak" aria-label="Ile treningów w tygodniu liczy się do serii">
            <div class="wg-top"><StatIco name="flame" :streak="streak" :paused="!!pauseNow" big /><span class="wg-l">Seria</span></div>
            <b class="wg-n num">{{ streak }}</b>
            <span class="wg-u">{{ streak === 1 ? 'tydzień z rzędu' : streak >= 2 && streak <= 4 ? 'tygodnie z rzędu' : 'tygodni z rzędu' }}</span>
            <div class="wg-weeks" aria-hidden="true"><i v-for="w in streakWeeks" :key="w.from" :class="{ ok: w.ok, pz: w.pz, now: w.now }" /></div>
            <em v-if="pauseNow" class="wg-s num paused">{{ pauseText }}</em>
            <template v-else><em class="wg-s num">{{ flameName }}</em>
            <em class="wg-s num">{{ streakNeed === 1 ? 'min. 1 trening/tydz.' : 'min. ' + streakNeed + (streakNeed < 5 ? ' treningi/tydz.' : ' treningów/tydz.') }}</em></template>
          </div>
          <div v-if="prefs.weightOn" class="wg wg-small press w-tile" role="button" @click="quickWeight" aria-label="Zapisz dzisiejszą wagę">
            <div class="wg-top"><StatIco name="scale" /><span class="wg-l">Waga</span><i class="w-plus" :class="{ done: weighedToday }">{{ weighedToday ? '✓' : '+' }}</i></div>
            <b v-if="wNow" class="wg-v num">{{ fmt(wNow) }}<small>{{ wu() }}</small></b><b v-else class="wg-v add">Dodaj</b>
            <em v-if="wTrend != null" class="wg-s num" :class="weightTone(wTrend)">{{ wTrend > 0 ? '+' : '' }}{{ fmt(wTrend, 2) }} {{ wu() }}/tydz.</em>
            <em v-else class="wg-s">{{ weighedToday ? 'zapisana dziś' : 'dotknij, żeby wpisać' }}</em>
          </div>
          <div class="wg wg-small press r-tile" role="button" @click="openRecords" aria-label="Rekordy">
            <div class="wg-top"><StatIco name="trophy" /><span class="wg-l">Rekordy</span></div>
            <b class="wg-v num">{{ pr30 }}</b><em class="wg-s num">ostatnie 4 tyg.</em>
          </div>
          <div v-if="!prefs.weightOn" class="wg wg-small press" role="button" @click="router.push('/tabs/history')">
            <div class="wg-top"><StatIco name="dumbbell" /><span class="wg-l">Treningi</span></div>
            <b class="wg-v num">{{ monthDone }}</b><em class="wg-s num">w tym miesiącu</em>
          </div>
        </div>

        <button v-if="last && prefs.lastOn" class="card last press" :style="{ '--c': COLORS[PLAN[last.day].key] }" @click="router.push('/session/' + last.id)">
          <span class="plan-ico">{{ PLAN[last.day].abbr }}</span>
          <div class="grow">
            <span class="l-head">Ostatni trening · {{ ago(last.date) }}</span>
            <b>{{ PLAN[last.day].name }}</b>
            <span class="l-nums num">{{ counts(last).n }} serii · {{ fmtTon(volumeOf(last)) }}<template v-if="lastPRs"> · <StatIco name="trophy" bare /> {{ lastPRs }} {{ lastPRs === 1 ? 'rekord' : lastPRs <= 4 ? 'rekordy' : 'rekordów' }}</template></span>
          </div>
          <ion-icon :icon="chevronForward" class="chev" />
        </button>

        <!-- first week of a month: last month's report is ready -->
        <div v-if="repCard" class="card rep-card press" role="button" @click="openReport">
          <span class="rc-ico"><ion-icon :icon="statsChart" /></span>
          <div class="grow"><small>Raport gotowy</small><b>Twój {{ repCard.name }} w liczbach</b>
            <span class="num">{{ repCard.sub }}</span></div>
          <button class="rc-x press" aria-label="Ukryj" @click.stop="hideReport">×</button>
        </div>

        <!-- shortcuts: the one place that links everywhere -->
        <template v-if="prefs.shortcutsOn">
        <div class="sc-h"><h3>Na skróty</h3><button class="sc-edit press" aria-label="Edytuj skróty" @click="scOpen = true"><ion-icon :icon="optionsOutline" /> Edytuj</button></div>
        <div class="shortcuts">
          <button v-for="x in shortcuts" :key="x.id" class="sc press" :class="'sc-' + x.id" @click="runShortcut(x.id)"><span class="sc-ico" :style="{ '--c': x.c }"><ion-icon :icon="x.i" /></span><b>{{ scLabel(x) }}</b></button>
          <button v-if="!shortcuts.length" class="sc sc-empty press" @click="scOpen = true"><span class="sc-ico" style="--c: var(--app-faint)"><ion-icon :icon="addCircleOutline" /></span><b>Dodaj skróty</b></button>
        </div>
        </template>

        <div v-if="dl.active || dl.due" class="card warn dl-card">
          <ion-icon :icon="trendingDown" />
          <div><b>Tydzień lżejszy (deload)</b>
            <span>{{ dl.active ? 'Do ' + dlEnd + ': ' + deloadWords() + ', 3-4 powtórzenia w zapasie.' : 'Od następnego treningu – ' + dl.reason + '. ' + cap(deloadWords()) + ', potem wracasz do normy.' }}</span></div>
        </div>
      </div>

      <ShortcutsSheet :open="scOpen" @close="scOpen = false" />
      <PauseSheet :open="pauseOpen" @close="pauseOpen = false" @saved="state.flash = 'Przerwa zapisana – seria stoi'" />
      <ion-toast :is-open="!!state.flash" :message="t(state.flash)" :duration="2500" position="top" @didDismiss="state.flash = ''" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { LOC, t } from '../i18n'
import { weightTone, deloadWords, prefs } from '../prefs'
import { report, lastMonth, defaultMonth } from '../report'
const cap = t => t.charAt(0).toUpperCase() + t.slice(1)
import StatIco from './StatIco.vue'
import { flameLevel, nextFlame } from '../flame'
import LogoMark from './LogoMark.vue'
import BodyMap from './BodyMap.vue'
import { dayMuscles, MUSCLE_NAMES } from '../muscles'
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { IonPage, IonContent, IonIcon, IonToast, useIonRouter, onIonViewWillEnter } from '@ionic/vue'
import { chevronForward, checkmark, alertCircle, cloudOfflineOutline, trendingDown, flame, addCircleOutline, pauseCircleOutline, statsChart, optionsOutline, playSkipForwardOutline, medkitOutline, thermometerOutline, pause } from 'ionicons/icons'
import { addDoneDialog } from '../addDone'
import { ui } from '../store'
import { PLAN, COLORS, groupsOf, entriesOf, visiblePlans } from '../plan'
import { setPref } from '../account'
import { cloud } from '../cloud'
import { weights, weightsU, smooth, paceToday } from '../weight'
import { wu } from '../units'
import { askWeight } from '../weightQuick'
import PauseSheet from './PauseSheet.vue'
import ShortcutsSheet from './ShortcutsSheet.vue'
import { chosenShortcuts } from '../shortcuts'
import { weekStreak, weekly, overview, volumeOf, fmtTon } from '../stats'
import { sessionRecords } from './workout/records'
import { skipDay } from '../schedule'
import { state, activeSession, suggestion, deloadState, doneSessions, counts, iso, offMarks, remove, dropEmptyManual, ago, fmtShort } from '../store'
import { ask } from '../dialog'

const router = useIonRouter()
const active = computed(() => { void state.sessions; return activeSession() })
const activeCounts = computed(() => (active.value ? counts(active.value) : { n: 0, t: 0 }))
const nowTick = ref(Date.now()); let tk
onIonViewWillEnter(() => dropEmptyManual())
onMounted(() => { dropEmptyManual(); tk = setInterval(() => (nowTick.value = Date.now()), 30000) })
onUnmounted(() => clearInterval(tk))
const activeMinutes = computed(() => {
  if (!active.value) return ''
  const m = Math.max(0, Math.round((nowTick.value - active.value.started) / 60000))
  return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'
})
const sug = computed(() => { void state.sessions; void nowTick.value; void prefs.skips; return suggestion() })
const next = computed(() => sug.value.day)
const dlEnd = computed(() => dl.value.end ? dl.value.end.slice(8) + '.' + dl.value.end.slice(5, 7) : '')
// last month's report, shown on Start for the first week of the new month until opened or hidden
const repSeen = ref((() => { try { return localStorage.getItem('repSeen') || '' } catch { return '' } })())
// the year's report from Dec 20 to Jan 10 (like a year-end recap), else last month's in the first 7 days
const repCard = computed(() => {
  void state.sessions; void nowTick.value
  const d = new Date(), mo = d.getMonth(), day = d.getDate()
  if ((mo === 11 && day >= 20) || (mo === 0 && day <= 10)) {
    const y = String(mo === 11 ? d.getFullYear() : d.getFullYear() - 1), key = 'y' + y
    if (repSeen.value !== key) {
      const r = report('y', y)
      if (r.workouts) {
        const n = r.workouts, sub = n + ' ' + (n === 1 ? 'trening' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'treningi' : 'treningów') + (r.avg != null ? ' · siła ' + (r.avg > 0 ? '+' : '') + String(r.avg).replace('.', ',') + ' %' : '')
        return { key, kind: 'y', rk: y, sub, name: 'rok ' + y }
      }
    }
  }
  const key = lastMonth(d)
  if (day > 7 || repSeen.value === key) return null
  const r = report('m', key)
  if (!r.workouts) return null
  const [y, m] = key.split('-').map(Number)
  const n = r.workouts, sub = n + ' ' + (n === 1 ? 'trening' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'treningi' : 'treningów') + (r.avg != null ? ' · siła ' + (r.avg > 0 ? '+' : '') + String(r.avg).replace('.', ',') + ' %' : '')
  return { key, kind: 'm', rk: key, sub, name: new Date(y, m - 1, 1).toLocaleDateString(LOC(), { month: 'long' }) }
})
function hideReport() { const k = repCard.value?.key; if (!k) return; repSeen.value = k; try { localStorage.setItem('repSeen', k) } catch {} }
function openReport() { const c = repCard.value; hideReport(); router.push('/tabs/progress/report/' + c.kind + '/' + c.rk) }
const dl = computed(() => { void state.sessions; void nowTick.value; return deloadState() })
const done = computed(() => { void state.sessions; return doneSessions() })


// tapping a day with "done without the app" marks: remove one
async function dayTap(d) {
  if (!d.offs.length) return
  const { role } = await ask({ icon: checkmark, title: 'Trening bez serii', message: `${d.wd} ${d.n}.${d.date.slice(5, 7)}: ` + d.offs.map(s => PLAN[s.day].name).join(', ') + ' – zaznaczony jako zrobiony, bez wpisanych serii. Usunąć?',
    buttons: [...d.offs.map(s => ({ text: 'Usuń: ' + PLAN[s.day].name, role: s.id, kind: 'danger' })), { text: 'Zostaw', role: 'cancel', kind: 'plain' }] })
  if (role !== 'cancel' && state.sessions[role]?.offApp) remove(role)
}
// streak: how many trainings a week count (1 … the plan's count); 0 = the whole plan
const streakNeed = computed(() => (prefs.streakWeek ? prefs.streakWeek : visiblePlans().length) || 1)
const streak = computed(() => { void state.sessions; return weekStreak(streakNeed.value, prefs.pauses || []) })
// a break (injury, illness, holiday) freezes the streak: weeks that touch it don't break it
const todayIso = () => iso(new Date())
const pauseNow = computed(() => (prefs.pauses || []).find(p => p.from <= todayIso() && (!p.to || p.to >= todayIso())) || null)
const pauseText = computed(() => (pauseNow.value ? (pauseNow.value.to ? 'przerwa do ' + fmtShort(pauseNow.value.to) : 'przerwa') : ''))
// the break sheet: reason, quick lengths or any range on a calendar (up to a week back)
const pauseOpen = ref(false)
function askPause() { pauseOpen.value = true }
// "Na skróty": the user's own tiles
const scOpen = ref(false)
const shortcuts = computed(() => { void prefs.shortcuts; void prefs.weightOn; void prefs.measuresOn; return chosenShortcuts() })
const scLabel = x => x.id === 'weight' && weighedToday.value ? 'Waga zapisana dziś' : x.id === 'pause' && pauseNow.value ? 'Zakończ przerwę' : x.t
const GO = { measures: '/tabs/progress/measures', photos: '/tabs/progress/photos', trainings: '/tabs/train', plan: '/plans', history: '/tabs/history', gear: '/settings/gear', training: '/settings/training', look: '/settings/look', backup: '/settings/backup' }
function runShortcut(id) {
  if (id === 'add') addDoneDialog(router)
  else if (id === 'weight') quickWeight()
  else if (id === 'pause') pauseNow.value ? endPauseAsk() : askPause()
  else if (id === 'records') openRecords()
  else if (id === 'report') router.push('/tabs/progress/report/m/' + defaultMonth())
  else if (id === 'body') { ui.ptab = 'body'; router.push('/tabs/progress') }
  else if (GO[id]) router.push(GO[id])
}
// streak widget: flame colour, its name and the last 8 weeks as dots
const flameCol = computed(() => (pauseNow.value ? '#5ac8fa' : streak.value ? flameLevel(streak.value).c : '#8e8e93'))
const flameName = computed(() => { const n = nextFlame(streak.value), f = flameLevel(streak.value); return streak.value ? f.name + (n ? ' · ' + n.name + ' za ' + n.left + ' ' + (n.left === 1 ? 'tydz.' : 'tyg.') : '') : 'Zacznij serię' })
const streakWeeks = computed(() => {
  void state.sessions
  const ps = prefs.pauses || []
  return weekly(8).map(w => {
    const ok = w.n >= streakNeed.value
    const pz = !ok && ps.some(p => p.from < w.to && (!p.to || p.to >= w.from))
    return { from: w.from, ok, pz, now: w.now }
  })
})
async function endPauseAsk() {
  const r = await ask({ icon: pauseCircleOutline, color: '#0a84ff', title: 'Zakończyć przerwę?', message: (pauseNow.value?.to ? 'Przerwa trwa do ' + fmtShort(pauseNow.value.to) + '.' : 'Przerwa trwa do odwołania.') + ' Seria liczy się znowu od tego tygodnia.',
    buttons: [{ text: 'Zakończ przerwę', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'ok') endPause()
}
function endPause() {
  const p = pauseNow.value; if (!p) return
  const y = iso(new Date(Date.now() - 864e5))
  // started today → nothing to keep; else it ends yesterday (the past weeks stay frozen)
  setPref('pauses', (prefs.pauses || []).flatMap(q => (q !== p ? [q] : q.from >= todayIso() ? [] : [{ ...q, to: y }])))
}
function flameMsg() {
  const f = flameLevel(streak.value), n = nextFlame(streak.value)
  const now = streak.value ? 'Twój ogień: ' + f.name + '.' : 'Zacznij serię, a ogień zacznie rosnąć.'
  return now + (n ? ' Następny: ' + n.name + ' za ' + n.left + ' ' + (n.left === 1 ? 'tydz.' : 'tyg.') : '')
}
async function pickStreak() {
  const n = Math.max(1, visiblePlans().length), opts = []
  for (let k = 1; k <= Math.min(7, Math.max(n, 4)); k++) opts.push({ value: k === n ? 0 : k, label: String(k), sub: k === n ? 'cały plan' : '' })
  if (n > 7) opts.push({ value: 0, label: String(n), sub: 'cały plan' })
  const r = await ask({ icon: flame, color: pauseNow.value ? '#5ac8fa' : streak.value ? flameLevel(streak.value).c : '#8e8e93', title: 'Seria tygodni', message: flameMsg() + ' Ile treningów w tygodniu ma się liczyć, żeby seria trwała dalej?',
    choices: [{ key: 'n', label: 'Treningów w tygodniu', value: prefs.streakWeek === n ? 0 : prefs.streakWeek, options: opts }],
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' },
      pauseNow.value ? { text: 'Zakończ przerwę', role: 'endpause', kind: 'soft' } : { text: 'Przerwa (kontuzja, choroba…)', role: 'pause', kind: 'soft' },
      { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'ok' && r.picks) setPref('streakWeek', r.picks.n)
  if (r.role === 'pause') setTimeout(askPause, 300)
  if (r.role === 'endpause') endPause()
}
// the last finished workout: a quick look back + a way into its details
const last = computed(() => { void state.sessions; return doneSessions().find(s => s.finished) || null })
const lastPRs = computed(() => (last.value ? sessionRecords(last.value, entriesOf(last.value.day, last.value)).filter(r => r.pr).length : 0))
const pr30 = computed(() => { void state.sessions; return overview(28).prs })
// records tile → Postępy, overview pill, last 4 weeks (the list of recent records is there)
function openRecords() { ui.ptab = 'all'; ui.period = 28; router.push('/tabs/progress') }
const wNow = computed(() => { const l = weightsU.value; return l.length ? smooth(l).at(-1).avg : null })
const wTrend = computed(() => paceToday(weightsU.value)?.kg ?? null)
// weight in one tap from Start: dialog right here (details → the Weight page)
const weighedToday = computed(() => weights.value.some(p => p.date === iso(new Date())))
async function quickWeight() {
  const r = await askWeight({ details: true })
  if (r === 'details') { ui.ptab = 'body'; router.push('/tabs/progress') }
  else if (r === 'saved') state.flash = 'Waga zapisana'
}
const fmt = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',')
const monthDone = computed(() => { const m = iso(new Date()).slice(0, 7); return doneSessions().filter(s => s.date.startsWith(m)).length })
const week = computed(() => {
  void state.sessions
  const now = new Date(), today = iso(now)
  const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7))
  const offs = offMarks()
  return ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'].map((wd, k) => {
    const d = new Date(mon); d.setDate(mon.getDate() + k)
    const date = iso(d)
    const real = done.value.filter(s => s.date === date), off = offs.filter(s => s.date === date)
    const pz = real.length || off.length ? null : (prefs.pauses || []).find(p => p.from <= date && (p.to || today) >= date && date <= today) || null
    return { k, wd, date, n: d.getDate(), today: date === today, future: date > today, real, offs: off, s: real[0] || off[0], off: !real.length && !!off.length, both: !!real.length && !!off.length, pause: pz }
  })
})
const weekCount = computed(() => week.value.reduce((a, d) => a + d.real.length + d.offs.length, 0))

// warn only when the backup has been failing for a while, not after one missed upload at the gym
const backupWarn = computed(() => cloud.token && cloud.dirty && cloud.error && cloud.error !== 'Brak połączenia' ||
  (cloud.token && cloud.dirty && cloud.lastSync && Date.now() - cloud.lastSync > 3 * 864e5))
const reload = () => location.reload()

function open(id) { router.push('/workout/' + id) }

// tapping a plan opens its preview (exercises, last results) – the workout starts from there
function start(day) { router.push('/plan/' + day) }
const bDay = computed(() => (active.value ? active.value.day : next.value))
async function skipAsk() {
  const d = bDay.value, name = PLAN[d].name
  const { role } = await ask({ icon: playSkipForwardOutline, color: COLORS[PLAN[d].key], title: `Pominąć ${name}?`,
    message: `${name} nie będzie już podpowiadany w tym tygodniu – apka przejdzie do następnego treningu. Ciężary, postępy i seria zostają bez zmian; za tydzień ${name} wraca jak zwykle.`,
    buttons: [{ text: 'Pomiń w tym tygodniu', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'ok') skipDay(d)
}
const todayShort = computed(() => new Date().toLocaleDateString(LOC(), { weekday: 'short', day: 'numeric', month: 'short' }))
const bSub = computed(() => {
  const d = bDay.value, p = PLAN[d]; if (!p) return ''
  const sets = p.ex.flatMap(e => groupsOf(e)).reduce((a, g) => a + (g.sets || 0), 0)
  const mins = Math.round(sets * 2.5 / 5) * 5
  const mus = (dayMuscles(d).main || []).slice(0, 2).map(m => (MUSCLE_NAMES[m] || '').toLowerCase()).filter(Boolean)
  return p.ex.length + ' ćwiczeń · ok. ' + mins + ' min' + (mus.length ? ' · ' + mus.join(', ') : '')
})
</script>

<style scoped>
.eyebrow { margin: 0 0 2px; color: var(--app-muted); font-size: 15px; font-weight: 600;  }

.sc-h { display: flex; align-items: center; justify-content: space-between; margin: 18px 16px 8px 20px; }
.sc-h h3 { margin: 0; font-size: 15px; font-weight: 600; color: var(--app-muted); }
.sc-edit { display: inline-flex; align-items: center; gap: 4px; border: 0; background: color-mix(in srgb, var(--accent) 12%, transparent); color: var(--accent); font: inherit; font-size: 13.5px; font-weight: 600; padding: 5px 11px; border-radius: 999px; }
.sc-edit ion-icon { font-size: 15px; }
.sc-empty b { color: var(--app-muted); }
.shortcuts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 0 16px 14px; }
.sc { display: flex; align-items: center; gap: 10px; padding: 12px; border: 0; border-radius: var(--r-md); background: var(--app-card); font: inherit; color: var(--ion-text-color); text-align: left; min-height: 58px; }
.sc b { font-size: 14px; font-weight: 600; line-height: 1.2; }
.sc-ico { width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; flex: none; font-size: 19px; color: #fff; background: var(--c); }
.warn { display: flex; gap: 12px; align-items: center; color: var(--app-bad); }
.warn ion-icon { font-size: 26px; flex: none; }
.warn b { display: block; font-size: 15px; font-weight: 600; }
.warn span { display: block; font-size: 13px; color: var(--app-muted); }
.last { display: flex; align-items: center; gap: 12px; width: calc(100% - 32px); margin: 0 16px 12px; padding: 12px 14px; border: 0; text-align: left; font: inherit; color: var(--ion-text-color); }
.last .grow { display: flex; flex-direction: column; min-width: 0; }
.last .l-head { font-size: 12.5px; color: var(--app-muted); }
.last b { font-size: 17px; font-weight: 700; letter-spacing: -.2px; }
.last .l-nums { font-size: 13px; color: var(--app-muted); }
.last .chev { color: var(--app-faint); font-size: 18px; flex: none; }
.dl-card { color: #0a84ff; background: color-mix(in srgb, #0a84ff 9%, var(--app-card)); align-items: flex-start; }
.dl-card ion-icon { font-size: 20px; padding: 8px; border-radius: 11px; background: color-mix(in srgb, #0a84ff 16%, transparent); }
.dl-card span { margin-top: 2px; line-height: 1.35; }

/* in-progress workout: the most important thing on the screen */
.live-card { display: block; width: calc(100% - 32px); margin: 0 16px 12px; padding: 16px 16px 14px; border: 0; border-radius: var(--r-lg); text-align: left;
  color: #fff; font: inherit; box-shadow: 0 10px 28px color-mix(in srgb, var(--c) 32%, transparent);
  background: linear-gradient(140deg, color-mix(in srgb, var(--c) 78%, #fff) 0%, var(--c) 55%, color-mix(in srgb, var(--c) 82%, #000) 100%); }
.live-top { display: flex; justify-content: space-between; align-items: center; font-size: 13px; font-weight: 600; opacity: .92; }
.live-dot { display: flex; align-items: center; gap: 6px; }
.live-dot i { width: 7px; height: 7px; border-radius: 50%; background: #fff; animation: pulse 1.6s infinite; }
@keyframes pulse { 50% { opacity: .35; } }
@media (prefers-reduced-motion: reduce) { .live-dot i { animation: none; } }
.live-mid { display: flex; justify-content: space-between; align-items: center; margin: 6px 0 10px; }
.live-mid b { display: block; font-size: 28px; font-weight: 700; letter-spacing: -.3px; }
.live-mid span { font-size: 15px; opacity: .9; }
.ring { width: 52px; height: 52px; transform: rotate(-90deg); flex: none; }
.ring circle { fill: none; stroke-width: 5; }
.r-bg { stroke: rgba(255,255,255,.28); }
.r-fg { stroke: #fff; stroke-linecap: round; stroke-dasharray: 113.1; transition: stroke-dashoffset .4s; }
.live-go { display: inline-flex; align-items: center; gap: 2px; background: rgba(255,255,255,.22); border-radius: 999px; padding: 6px 12px 6px 14px;
  font-size: 15px; font-weight: 600; }

.week { padding: 14px 12px; }
.day.off .dot { opacity: .5; }
.day.both .dot { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 3.5px color-mix(in srgb, var(--c) 45%, transparent); }
.week-head { display: flex; justify-content: space-between; align-items: baseline; padding: 0 4px 12px; }
.days { display: grid; grid-template-columns: repeat(7, 1fr); }
.day { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.wd { font-size: 12px; font-weight: 500; color: var(--app-muted); }
.day.today .wd { color: var(--accent); font-weight: 700; }
.dot { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-size: 15px; font-weight: 500;
  background: var(--app-field); color: var(--ion-text-color); }
.day.future .dot { background: none; color: var(--app-faint); }
.day.today .dot { color: var(--accent); font-weight: 800; box-shadow: inset 0 0 0 1.5px var(--accent); }
.dot.has { background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c); font-size: 18px; font-weight: 800; }
.day.today .dot.has { box-shadow: inset 0 0 0 1.5px var(--c); }
/* break day (injury / illness / trip): striped, like a break week in the streak bars */
.day.rest .dot { color: var(--ion-color-primary, #0a84ff); font-size: 17px;
  background: repeating-linear-gradient(135deg, color-mix(in srgb, #0a84ff 22%, transparent) 0 5px, color-mix(in srgb, #0a84ff 8%, transparent) 5px 10px); }

.section-title { margin-top: 20px; }
.plans { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 0 16px; }
.plans.solo { grid-template-columns: 1fr; }
.plans.solo .plan-body { height: 96px; }
/* widgets: tall streak card on the left, two small cards on the right */
.widgets { display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: auto auto; gap: 10px; margin: 0 16px 12px; }
.wg { position: relative; display: flex; flex-direction: column; min-width: 0; padding: 12px 13px 11px; border-radius: var(--r-lg); background: var(--app-card);
  border: var(--app-card-border, 0); box-shadow: var(--app-shadow); color: var(--ion-text-color); overflow: hidden; }
.wg-top { display: flex; align-items: center; gap: 7px; }
.wg-l { font-size: 13px; font-weight: 600; color: var(--app-muted); }
.wg em { font-style: normal; }
.wg-s { display: block; font-size: 12px; color: var(--app-muted); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.wg-v { display: block; margin-top: 8px; font-size: 26px; font-weight: 700; letter-spacing: -.4px; line-height: 1.05; font-family: var(--num-font); white-space: nowrap; }
.wg-v small { font-size: 14px; color: var(--app-muted); font-weight: 600; margin-left: 2px; letter-spacing: 0; }
.wg-v.add { color: var(--accent); font-size: 20px; }
.wg-s.dn { color: var(--app-ok); }
.wg-s.upw { color: var(--app-bad); }
.wg-streak { grid-row: span 2; background: color-mix(in srgb, var(--c) 13%, var(--app-card)); }
.ion-palette-dark .wg-streak { background: color-mix(in srgb, var(--c) 20%, var(--app-card)); }
.wg-streak .wg-l { color: var(--c); }
.wg-n { display: block; margin-top: auto; padding-top: 10px; font-size: 54px; font-weight: 800; letter-spacing: -2px; line-height: .95; color: var(--c); font-family: var(--num-font); }
.wg-u { font-size: 13px; font-weight: 600; color: var(--ion-text-color); margin-top: 2px; }
.wg-weeks { display: flex; gap: 4px; margin: 10px 0 2px; }
.wg-weeks i { flex: 1; height: 7px; border-radius: 4px; background: color-mix(in srgb, var(--c) 18%, transparent); }
.wg-weeks i.ok { background: var(--c); }
.wg-weeks i.pz { background: repeating-linear-gradient(135deg, #5ac8fa 0 3px, transparent 3px 6px); opacity: .8; }
.wg-weeks i.now:not(.ok) { box-shadow: inset 0 0 0 1.5px var(--c); background: transparent; }
.wg-streak .wg-s.paused { color: #0a84ff; font-weight: 600; white-space: normal; line-height: 1.25; }
.b-pill.paused { color: #0a84ff; background: color-mix(in srgb, #0a84ff 14%, transparent); }
.w-plus { margin-left: auto; width: 22px; height: 22px; border-radius: 50%; display: inline-grid; place-items: center; font-style: normal; font-size: 16px; font-weight: 700; line-height: 1; color: var(--on-accent, #fff); background: var(--accent); }
.w-plus.done { background: var(--app-ok); font-size: 12px; color: #fff; }
.plan { text-align: left; border: 0; color: var(--ion-text-color); border-radius: var(--r-lg); padding: 14px; display: flex; flex-direction: column;
  gap: 2px; font: inherit; min-height: 128px; background: var(--app-card); box-shadow: var(--app-shadow); }
.plan.next { box-shadow: none; }
.plan-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: auto; padding-bottom: 12px; }
.plan .plan-ico { --s: 42px; }
.plan-l { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
.plan-body { height: 78px; margin: -4px -4px 0 0; pointer-events: none; }
.plan b { font-size: 17px; font-weight: 600; letter-spacing: -.2px; line-height: 1.2; }
.meta { font-size: 13px; color: var(--app-muted); }
.next-pill { background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--c); font-size: 12px; font-weight: 700; border-radius: 999px; padding: 3px 8px; }

.foot { margin-top: 16px; }
.skip-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: calc(100% - 32px); margin: -6px 16px 14px; padding: 10px 14px; border: 0; border-radius: 14px; font-size: 14px; color: var(--ion-color-medium); background: var(--app-card); text-align: left; }
.skip-row b { color: var(--accent); font-weight: 700; flex: none; }
.banner { margin: 6px 16px 14px; padding: 14px 16px 16px; border-radius: 22px; color: var(--ion-text-color);
  background: color-mix(in srgb, var(--c) 14%, var(--app-card)); }
.ion-palette-dark .banner { background: color-mix(in srgb, var(--c) 22%, var(--app-card)); }
.b-top { display: flex; align-items: center; gap: 8px; }
.logo { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--c); color: #fff; padding: 5px; box-sizing: border-box; flex: none; }
.b-name { font-size: 17px; font-weight: 700; letter-spacing: -.3px; }
.b-date { font-size: 14px; color: var(--app-muted); margin-left: 2px; }
.b-pill { margin-left: auto; font-size: 13px; font-weight: 700; color: var(--c); background: color-mix(in srgb, var(--c) 16%, transparent); padding: 4px 10px; border-radius: 999px; }
.b-mid { display: flex; align-items: flex-end; gap: 10px; margin: 14px 0 0; }
.b-text { flex: 1; min-width: 0; }
.b-plan { margin: 0; font-size: 44px; font-weight: 800; letter-spacing: -1.2px; line-height: 1; color: var(--c); font-family: var(--num-font); overflow-wrap: anywhere; }
.b-sub { margin: 6px 0 0; font-size: 14px; color: var(--app-muted); font-family: inherit; }
.b-map { height: 92px; width: 96px; flex: none; pointer-events: none; }
.b-cta { display: inline-flex; align-items: center; gap: 2px; margin-top: 10px; font-size: 15px; font-weight: 700; color: var(--c); }
.rep-card { display: flex; align-items: center; gap: 12px; background: color-mix(in srgb, var(--accent) 14%, var(--app-card)); }
.rep-card .rc-ico { width: 40px; height: 40px; border-radius: 12px; flex: none; display: grid; place-items: center; font-size: 20px; color: var(--on-accent, #fff); background: var(--accent); }
.rep-card .grow { display: flex; flex-direction: column; min-width: 0; }
.rep-card small { font-size: 12px; font-weight: 700; color: var(--accent); }
.rep-card b { font-size: 16px; }
.rep-card span { font-size: 13px; color: var(--app-muted); }
.rc-x { width: 30px; height: 30px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--app-muted); font-size: 18px; line-height: 1; flex: none; }
</style>
