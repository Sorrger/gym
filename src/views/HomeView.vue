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
            <span class="b-pill" :class="{ paused: pauseNow && !active }">{{ active ? 'W toku' : pauseNow ? 'Przerwa' : back ? 'Dziś' : { today: 'Dziś', missed: 'Zaległy', next: 'Następny' }[sug.kind] }}</span>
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

        <!-- back after time off: say what the coach will do, so lighter weights aren't a surprise (no "missed" after months away) -->
        <div v-if="back" class="skip-row back-row" role="note">
          <ion-icon :icon="refreshOutline" aria-hidden="true" />
          <span><b>{{ back.title }}</b>{{ back.text }}</span>
        </div>

        <!-- opened in Safari, not from the Home Screen: Safari deletes a site's data after 7 days without a visit (WebKit) -->
        <button v-if="browserOnly" class="skip-row back-row a2hs press" @click="hideA2hs">
          <ion-icon :icon="alertCircle" aria-hidden="true" />
          <span><b>Dodaj apkę do ekranu początkowego</b>W samej przeglądarce Safari może skasować Twoje dane po 7 dniach bez otwierania. Udostępnij → „Do ekranu początkowego”.</span>
          <small>Ukryj</small>
        </button>

        <!-- no automatic copy and no backup file for a while: everything lives only on this phone (until accounts) -->
        <div v-if="backupNag" class="skip-row back-row bk-nag" role="note">
          <ion-icon :icon="saveOutline" aria-hidden="true" />
          <span class="grow"><b>Zrób kopię danych</b><span>{{ backupNag }}</span> <span>Treningi są tylko w tym telefonie – plik z kopią uratuje je, gdy coś się stanie.</span></span>
          <span class="bk-btns"><button class="bk-go press" @click="doBackup">Zapisz</button><button class="bk-later press" @click="laterBackup">Później</button></span>
        </div>

        <!-- a missed training: skip it on purpose this week (weights and streak stay, the suggestion moves on) -->
        <button v-if="!active && !pauseNow && !back && sug.kind === 'missed' && bDay != null" class="skip-row press" @click="skipAsk">
          <span>Nie zrobisz {{ PLAN[bDay].name }} w tym tygodniu?</span><b>Pomiń</b>
        </button>

        <!-- this week -->
        <div v-if="prefs.weekOn" class="card week">
          <div class="week-head">
            <span class="t-head">Ten tydzień</span>
            <span class="t-foot num">{{ weekCount }} {{ weekCount === 1 ? 'trening' : weekCount % 10 >= 2 && weekCount % 10 <= 4 && (weekCount % 100 < 10 || weekCount % 100 >= 20) ? 'treningi' : 'treningów' }}</span>
          </div>
          <div class="days">
            <div v-for="d in week" :key="d.date" class="day" :class="{ today: d.today, future: d.future, off: d.off, both: d.both, rest: d.pause }" @click="dayTap(d)">
              <span class="wd">{{ d.wd }}</span>
              <span class="dot num" :class="{ has: d.s }" :style="d.s ? { '--c': COLORS[PLAN[d.s.day].key] } : null">
                <ion-icon v-if="d.s" :icon="checkmark" /><ion-icon v-else-if="d.pause" :icon="snowOutline" :aria-label="'Przerwa'" /><template v-else>{{ d.n }}</template>
              </span>
            </div>
          </div>
        </div>

        <!-- widgets: streak (tall, flame colour, last 8 weeks), body weight, records -->
        <div class="widgets home-stats">
          <div class="wg wg-streak press s-tile" :class="{ paused: !!pauseNow }" :style="{ '--c': flameCol }" @click="streakOpen = true">
            <button class="sr-only" @click.stop="streakOpen = true">Seria: poziomy ognia i ile treningów w tygodniu</button>
            <div class="wg-top"><StatIco name="flame" :streak="streak" :paused="!!pauseNow" big /><span class="wg-l">Seria</span>
              <button class="w-plus s-plus" :class="{ snow: !!pauseNow }" :aria-label="pauseNow ? 'Zakończ przerwę' : 'Przerwa / kontuzja'" @click.stop="pauseNow ? endPauseAsk() : askPause()"><ion-icon v-if="pauseNow" :icon="snowOutline" /><template v-else>+</template></button></div>
            <b class="wg-n num">{{ streak }}</b>
            <span class="wg-u">{{ pl(streak, 'tydzień', 'tygodnie', 'tygodni') }} z rzędu</span>
            <em v-if="pauseNow" class="wg-s num paused">{{ pauseText }}</em>
            <template v-else><em class="wg-s num s-week" :class="{ dn: weekCount >= streakNeed, frozen: weekFrozen }">{{ weekCount >= streakNeed ? 'ten tydzień zaliczony ✓' : weekFrozen ? 'ten tydzień: przerwa ❄' : 'ten tydzień: ' + weekCount + ' z ' + streakNeed }}</em></template>
          </div>
          <div v-if="prefs.weightOn" class="wg wg-small press w-tile" role="button" @click="quickWeight" aria-label="Zapisz dzisiejszą wagę">
            <div class="wg-top"><StatIco name="scale" /><span class="wg-l">Waga</span><i class="w-plus" :class="{ done: weighedToday }">{{ weighedToday ? '✓' : '+' }}</i></div>
            <b v-if="wNow" class="wg-v num">{{ fmt(wNow) }}<small>{{ wu() }}</small></b><b v-else class="wg-v add">Dodaj</b>
            <em v-if="wTrend != null" class="wg-s num" :class="weightTone(wTrend)">{{ wTrend > 0 ? '+' : '' }}{{ fmt(wTrend, 2) }} {{ wu() }}/tydz.</em>
            <em v-else class="wg-s">{{ weighedToday ? 'zapisana dziś' : 'dotknij, żeby wpisać' }}</em>
          </div>
          <!-- the next personal badge to chase (records live in the workout, its summary and the share picture) -->
          <div class="wg wg-small press b-tile" role="button" @click="router.push('/tabs/profile/badges')" aria-label="Odznaki">
            <div class="wg-top"><BadgeIco v-if="nextB" :ico="nextB.ico" :c="nextB.c" :on="false" :pct="nextB.next.pct" size="sm" /><span class="wg-l">Odznaka</span></div>
            <template v-if="nextB"><b class="wg-v b-name">{{ nextB.name }}</b><em class="wg-s num">{{ nextLine }}</em></template>
            <template v-else><b class="wg-v num">{{ badgeCount }}</b><em class="wg-s">zdobytych</em></template>
          </div>
          <div v-if="!prefs.weightOn" class="wg wg-small press" role="button" @click="router.push('/tabs/history')">
            <div class="wg-top"><StatIco name="dumbbell" /><span class="wg-l">Treningi</span></div>
            <b class="wg-v num">{{ monthDone }}</b><em class="wg-s num">w tym miesiącu</em>
          </div>
        </div>

        <!-- this month's challenge: shown on Start until a level is picked (then it lives in Odznaki) -->
        <ChallengeCard v-if="!chNow.target" class="home-chal" />

        <button v-if="last && prefs.lastOn" class="card last press" :style="{ '--c': COLORS[PLAN[last.day].key] }" @click="router.push('/session/' + last.id)">
          <span class="plan-ico">{{ PLAN[last.day].abbr }}</span>
          <div class="grow">
            <span class="l-head">Ostatni trening · {{ ago(last.date) }}</span>
            <b>{{ PLAN[last.day].name }}</b>
            <span class="l-nums num">{{ cnt(lastN.sets, 'seria', 'serie', 'serii') }} · {{ fmtTon(lastN.vol) }}<template v-if="lastN.records"> · <StatIco name="trophy" bare /> {{ cnt(lastN.records, 'rekord', 'rekordy', 'rekordów') }}</template></span>
          </div>
          <ion-icon :icon="chevronForward" class="chev" />
        </button>

        <!-- Monday + Tuesday: last week in short (records, biggest gain, vs the week before) -->
        <div v-if="wk" class="card rep-card wk-card">
          <span class="rc-ico"><ion-icon :icon="calendarOutline" /></span>
          <div class="grow"><small><span>Twój tydzień</span> · <span>{{ wk.range }}</span></small>
            <b><template v-for="(x, i) in wk.line1" :key="'a' + i"><template v-if="i"> · </template><span>{{ x }}</span></template></b>
            <span class="num"><template v-for="(x, i) in wk.line2" :key="'b' + i"><template v-if="i"> · </template><span>{{ x }}</span></template></span></div>
          <button class="rc-x press" aria-label="Ukryj podsumowanie tygodnia" @click.stop="hideWeek">×</button>
        </div>

        <!-- first week of a month: last month's report is ready -->
        <div v-if="repCard" class="card rep-card press" role="button" @click="openReport">
          <span class="rc-ico"><ion-icon :icon="statsChart" /></span>
          <div class="grow"><small>Raport gotowy</small><b>Twój {{ repCard.name }} w liczbach</b>
            <span class="num">{{ repCard.sub }}</span></div>
          <button class="rc-x press" aria-label="Ukryj" @click.stop="hideReport">×</button>
        </div>


        <div v-if="dl.active || dl.due" class="card warn dl-card">
          <ion-icon :icon="trendingDown" />
          <div><b>Tydzień lżejszy (deload)</b>
            <span>{{ dl.active ? 'Do ' + dlEnd + ': ' + deloadWords() + ', 3-4 powtórzenia w zapasie.' : 'Od następnego treningu – ' + dl.reason + '. ' + cap(deloadWords()) + ', potem wracasz do normy.' }}</span></div>
        </div>
      </div>

      <StreakSheet :open="streakOpen" :streak="streak" :paused="!!pauseNow" @close="streakOpen = false" @pause="streakOpen = false; askLater()" @endpause="streakOpen = false; endPause()" />
      <PauseSheet :open="pauseOpen" :edit="pauseEdit" @close="pauseOpen = false; pauseEdit = null" @saved="state.flash = 'Przerwa zapisana – seria stoi'" />
      <ion-toast :is-open="!!state.flash" :message="t(state.flash)" :duration="2500" position="top" @didDismiss="state.flash = ''" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { pl, cnt } from '../plural'
import { LOC, t } from '../i18n'
import { weightTone, deloadWords, prefs } from '../prefs'
import { report, lastMonth, weekSummary } from '../report'
const cap = t => t.charAt(0).toUpperCase() + t.slice(1)
import StatIco from './StatIco.vue'
import BadgeIco from './BadgeIco.vue'
import ChallengeCard from './ChallengeCard.vue'
import { useBadges, nextUp, earned, challengeOf, amountText } from '../badges'
import { flameLevel } from '../flame'
import LogoMark from './LogoMark.vue'
import BodyMap from './BodyMap.vue'
import { dayMuscles, dayFocus, MUSCLE_NAMES } from '../muscles'
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { IonPage, IonContent, IonIcon, IonToast, useIonRouter, onIonViewWillEnter } from '@ionic/vue'
import { chevronForward, checkmark, alertCircle, cloudOfflineOutline, trendingDown, pauseCircleOutline, statsChart, playSkipForwardOutline, snowOutline, refreshOutline, calendarOutline, saveOutline } from 'ionicons/icons'
import { ui } from '../store'
import { isNative, isStandalone } from '../platform'
import { PLAN, COLORS, groupsOf } from '../plan'
import { cloud } from '../cloud'
import { weights, weightsU, paceToday, weightNow } from '../weight'
import { wu } from '../units'
import { askWeight } from '../weightQuick'
import PauseSheet from './PauseSheet.vue'
import StreakSheet from './StreakSheet.vue'
import { currentPause, endPause } from '../pause'
import { weekStreak, weekly, fmtTon, weekGoal, periodTotals } from '../stats'
import { workoutNumbers } from '../workoutShare'
import { skipDay } from '../schedule'
import { isBreak, usualGap } from '../comeback'
import { state, sorted, hasData, activeSession, suggestion, deloadState, doneSessions, counts, iso, offMarks, remove, dropEmptyManual, ago, fmtShort, timeOf } from '../store'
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
// last week's summary (Monday, Tuesday), hidden with × until next week
const wkSeen = ref((() => { try { return localStorage.getItem('wkSeen') || '' } catch { return '' } })())
const plural = pl
const wk = computed(() => {
  void state.sessions; void nowTick.value
  const W = weekSummary(new Date())
  if (!W || wkSeen.value === W.key) return null
  const d = x => new Date(x + 'T12:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })
  // every bit its own text node: the English swap translates each (exercise names by the dictionary)
  const line1 = [W.workouts + ' ' + plural(W.workouts, 'trening', 'treningi', 'treningów')]
  if (W.records) line1.push(W.records + ' ' + plural(W.records, 'rekord', 'rekordy', 'rekordów'))
  const line2 = [W.sets + ' ' + plural(W.sets, 'seria', 'serie', 'serii'), fmtTon(W.vol)]
  if (W.top) line2.push(W.top.name.split(' · ')[0], '+' + Math.round(W.top.pct) + '% siły')
  else if (W.diff) line2.push((W.diff > 0 ? '+' : '−') + Math.abs(W.diff) + ' vs tydzień wcześniej')
  return { key: W.key, range: d(W.from) + ' – ' + d(W.to), line1, line2 }
})
function hideWeek() { const k = wk.value?.key; if (!k) return; wkSeen.value = k; try { localStorage.setItem('wkSeen', k) } catch {} }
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
const streakNeed = computed(() => { void prefs.streakWeek; return weekGoal() })
const streak = computed(() => { void state.sessions; return weekStreak(streakNeed.value, prefs.pauses || []) })
// a break (injury, illness, holiday) freezes the streak: weeks that touch it don't break it
const pauseNow = computed(() => { void prefs.pauses; return currentPause() })
// days since the last training, when that's a break for this person's rhythm (comeback.js isBreak)
const back = computed(() => {
  void state.sessions; void nowTick.value
  if (active.value || pauseNow.value) return null
  const dates = [...new Set(sorted().filter(s => hasData(s) || s.offApp).map(s => s.date))]
  if (!dates.length) return null
  const gap = Math.round((new Date(iso(new Date()) + 'T12:00').getTime() - new Date(dates[0] + 'T12:00').getTime()) / 864e5)
  if (!isBreak(gap, usualGap(dates))) return null
  const title = gap >= 365 ? 'Ponad rok bez treningu' : gap >= 60 ? `${Math.floor(gap / 30)} mies. bez treningu` : `${gap} dni bez treningu`
  const coachOn = prefs.comeback !== false && prefs.comebackAuto !== false
  const text = (coachOn ? (gap >= 240 ? 'Trener zacznie od ok. połowy dawnych ciężarów i przez kilka treningów dojdzie do 80–90% – dalej rośniesz normalnie.'
    : 'Trener zacznie lżej i przez kilka treningów wróci do Twoich ciężarów.') : '') + (sug.value.restart ? (coachOn ? ' ' : '') + 'Plan zaczynasz od pierwszego treningu.' : '')
  return text ? { title, text } : null
})
const pauseText = computed(() => (pauseNow.value ? (pauseNow.value.to ? 'przerwa do ' + fmtShort(pauseNow.value.to) : 'przerwa') : ''))
// the break sheet: reason, quick lengths or any range on a calendar (up to a week back)
const pauseOpen = ref(false), pauseEdit = ref(null)
function askPause() { pauseOpen.value = true }
const streakOpen = ref(false)
// one sheet at a time: let the Seria sheet close first
const askLater = () => setTimeout(askPause, 350)
// streak widget: flame colour, its name and the last 8 weeks as dots
const flameCol = computed(() => (pauseNow.value ? '#5ac8fa' : streak.value ? flameLevel(streak.value).c : '#8e8e93'))
const streakWeeks = computed(() => {
  void state.sessions
  const ps = prefs.pauses || []
  return weekly(8).map(w => {
    const ok = w.n >= streakNeed.value
    const pz = !ok && ps.some(p => p.from < w.to && (!p.to || p.to >= w.from))
    return { from: w.from, ok, pz, now: w.now }
  })
})
// this week had a break and isn't reached yet: it can't break the streak
const weekFrozen = computed(() => !!streakWeeks.value.at(-1)?.pz)
async function endPauseAsk() {
  const r = await ask({ icon: pauseCircleOutline, color: '#0a84ff', title: 'Zakończyć przerwę?', message: (pauseNow.value?.to ? 'Przerwa trwa do ' + fmtShort(pauseNow.value.to) + '.' : 'Przerwa trwa do odwołania.') + ' Seria liczy się znowu od tego tygodnia.',
    buttons: [{ text: 'Zakończ przerwę', role: 'ok', kind: 'primary' }, { text: 'Edytuj przerwę', role: 'edit', kind: 'soft' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'ok') endPause()
  else if (r.role === 'edit') { pauseEdit.value = pauseNow.value; pauseOpen.value = true }
}
// the last finished workout: a quick look back + a way into its details
const last = computed(() => done.value.find(s => s.finished) || null)
// the same numbers as Historia, the workout page and the share picture (workoutShare.workoutNumbers)
const lastN = computed(() => (last.value ? workoutNumbers(last.value) : { sets: 0, vol: 0, records: 0 }))
// badges: the step nearest to being reached, and how far it is
const allB = useBadges()
const nextB = computed(() => nextUp(allB.value))
const chNow = computed(() => { void state.sessions; void prefs.challenges; return challengeOf() })
const badgeCount = computed(() => earned(allB.value).length)
const nextLine = computed(() => {
  const b = nextB.value; if (!b) return ''
  const n = String(b.next.left).replace('.', ',')
  return b.unit === '%' || b.unit === 't' ? `jeszcze ${amountText(b, b.next.left)}` : b.unit === 'tygodnie' ? `jeszcze ${n} tyg.` : `jeszcze ${n}`
})
// the same numbers as the Waga page: weight by trend (when there is a pace), else the 7-day average
const wPace = computed(() => paceToday(weightsU.value))
// the same number as the Waga page (weight.weightNow: the trend, else the last weigh-in)
const wNow = computed(() => weightNow(weightsU.value, wPace.value))
const wTrend = computed(() => wPace.value?.kg ?? null)
// weight in one tap from Start: dialog right here (details → the Weight page)
const weighedToday = computed(() => weights.value.some(p => p.date === iso(new Date())))
async function quickWeight() {
  const r = await askWeight({ details: true })
  if (r === 'details') { ui.ptab = 'body'; ui.btab = 'weight'; router.push('/tabs/progress') }
  else if (r === 'saved') state.flash = 'Waga zapisana'
}
const fmt = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',')
// = Historia's month, the monthly report and the challenge (stats.periodTotals)
const monthDone = computed(() => { void state.sessions; const m = iso(new Date()).slice(0, 7); return periodTotals(m + '-01', m + '-31').workouts })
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

// Safari (iPhone / iPad / Mac) outside the Home Screen app: its 7-day rule may wipe IndexedDB. Hidden for 30 days on tap.
const A2HS = 'a2hsHide'
const a2hsTold = ref((() => { try { return Date.now() - (+localStorage.getItem(A2HS) || 0) < 30 * 864e5 } catch { return false } })())
const webkitSafari = () => { const u = navigator.userAgent; return /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) || (/Safari/.test(u) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\/|Android/.test(u)) }
const browserOnly = computed(() => !a2hsTold.value && !isNative() && !isStandalone() && webkitSafari())
function hideA2hs() { a2hsTold.value = true; try { localStorage.setItem(A2HS, String(Date.now())) } catch {} }

// backup reminder: shown when there is no working GitHub copy, at least 3 workouts, the last backup file is over
// 30 days old (or none) and it wasn't put off in the last 7 days. Tapping "Zapisz" saves the same file as Ustawienia → Kopia.
const BK_LATER = 'backupLater', BK_DAYS = 30
const readLS = k => { try { return localStorage.getItem(k) } catch { return null } }
const bkTick = ref(0)
const backupNag = computed(() => {
  void bkTick.value; void state.sessions
  if (active.value || (cloud.token && cloud.lastSync)) return ''
  if (Date.now() - (+readLS(BK_LATER) || 0) < 7 * 864e5) return ''
  if (done.value.length < 3) return ''
  const last = readLS('lastBackup'), days = last ? Math.floor((Date.now() - Date.parse(last + 'T12:00')) / 864e5) : null
  if (days != null && days < BK_DAYS) return ''
  return days == null ? 'Nie masz jeszcze kopii.' : 'Ostatnia kopia ' + cnt(days, 'dzień', 'dni', 'dni') + ' temu.'
})
async function doBackup() { const { exportAll } = await import('../dataTools'); await exportAll(); bkTick.value++ }
function laterBackup() { try { localStorage.setItem(BK_LATER, String(Date.now())) } catch {} bkTick.value++ }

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
  const tm = timeOf(d, sets)
  const mus = dayFocus(d).map(m => (MUSCLE_NAMES[m] || '').toLowerCase()).filter(Boolean)
  return cnt(p.ex.length, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń') + ' · ' + (tm.own ? 'zwykle do ' : 'ok. ') + tm.min + ' min' + (mus.length ? ' · ' + mus.join(', ') : '')
})
</script>

<style scoped>
.eyebrow { margin: 0 0 2px; color: var(--app-muted); font-size: 15px; font-weight: 600;  }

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
.dot.has { background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c-ink, var(--c)); font-size: 18px; font-weight: 800; }
.day.today .dot.has { box-shadow: inset 0 0 0 1.5px var(--c); }
/* break day (injury / illness / trip): frozen – striped with a snowflake, like a break week in the streak bars */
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
.wg-v.b-name { font-size: 16px; font-family: inherit; white-space: normal; letter-spacing: -.2px; line-height: 1.15; }
.home-chal { margin-top: 12px; }
.wg-s.dn { color: var(--app-ok); }
.wg-s.frozen { color: #5ac8fa; }
.wg-s.upw { color: var(--app-bad); }
.wg-streak { grid-row: span 2; background: color-mix(in srgb, var(--c) 13%, var(--app-card)); }
.ion-palette-dark .wg-streak { background: color-mix(in srgb, var(--c) 20%, var(--app-card)); }
.wg-streak .wg-l { color: var(--c-ink, var(--c)); }
.wg-n { display: block; margin-top: auto; padding-top: 10px; font-size: 54px; font-weight: 800; letter-spacing: -2px; line-height: .95; color: var(--c-ink, var(--c)); font-family: var(--num-font); }
.wg-u { font-size: 13px; font-weight: 600; color: var(--ion-text-color); margin-top: 2px; }
.wg-streak .wg-s.paused { color: #0a84ff; font-weight: 600; white-space: normal; line-height: 1.25; }
.b-pill.paused { color: #0a84ff; background: color-mix(in srgb, #0a84ff 14%, transparent); }
.w-plus { margin-left: auto; width: 22px; height: 22px; border-radius: 50%; display: inline-grid; place-items: center; font-style: normal; font-size: 16px; font-weight: 700; line-height: 1; color: var(--on-accent, #fff); background: var(--accent); }
.s-plus { border: 0; padding: 0; background: var(--accent); cursor: pointer; }
.s-plus.snow { background: #5ac8fa; color: #fff; font-size: 14px; }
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
.next-pill { background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--c-ink, var(--c)); font-size: 12px; font-weight: 700; border-radius: 999px; padding: 3px 8px; }

.foot { margin-top: 16px; }
.skip-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: calc(100% - 32px); margin: -6px 16px 14px; padding: 10px 14px; border: 0; border-radius: 14px; font-size: 14px; color: var(--ion-color-medium); background: var(--app-card); text-align: left; }
.skip-row b { color: var(--accent); font-weight: 700; flex: none; }
.back-row { justify-content: flex-start; align-items: flex-start; line-height: 1.35; }
.back-row ion-icon { flex: none; font-size: 20px; margin-top: 1px; color: var(--accent); }
.back-row b { display: block; color: var(--ion-text-color); }
.a2hs ion-icon { color: #ff9500; }
.bk-nag { align-items: center; }
.bk-nag ion-icon { align-self: flex-start; }
.bk-nag .grow { flex: 1; min-width: 0; }
.bk-btns { flex: none; display: flex; flex-direction: column; gap: 6px; }
.bk-btns button { border: 0; border-radius: 10px; padding: 6px 12px; font: inherit; font-size: 13.5px; font-weight: 700; }
.bk-go { background: var(--accent); color: var(--on-accent, #fff); }
.bk-later { background: none; color: var(--app-muted); font-weight: 600 !important; padding: 2px 12px !important; }
.a2hs small { flex: none; align-self: center; color: var(--accent); font-weight: 600; }
.banner { margin: 6px 16px 14px; padding: 14px 16px 16px; border-radius: 22px; color: var(--ion-text-color);
  background: color-mix(in srgb, var(--c) 14%, var(--app-card)); }
.ion-palette-dark .banner { background: color-mix(in srgb, var(--c) 22%, var(--app-card)); }
.b-top { display: flex; align-items: center; gap: 8px; }
.logo { width: 28px; height: 28px; border-radius: 8px; display: grid; place-items: center; background: var(--c); color: #fff; padding: 5px; box-sizing: border-box; flex: none; }
.b-name { font-size: 17px; font-weight: 700; letter-spacing: -.3px; white-space: nowrap; }
.b-date { font-size: 14px; color: var(--app-muted); margin-left: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.b-pill { margin-left: auto; font-size: 13px; font-weight: 700; color: var(--c-ink, var(--c)); background: color-mix(in srgb, var(--c) 16%, transparent); padding: 4px 10px; border-radius: 999px; }
.b-mid { display: flex; align-items: flex-end; gap: 10px; margin: 14px 0 0; }
.b-text { flex: 1; min-width: 0; }
.b-plan { margin: 0; font-size: 44px; font-weight: 800; letter-spacing: -1.2px; line-height: 1; color: var(--c-ink, var(--c)); font-family: var(--num-font); overflow-wrap: anywhere; }
.b-sub { margin: 6px 0 0; font-size: 14px; color: var(--app-muted); font-family: inherit; }
.b-map { height: 92px; width: 96px; flex: none; pointer-events: none; }
.b-cta { display: inline-flex; align-items: center; gap: 2px; margin-top: 10px; font-size: 15px; font-weight: 700; color: var(--c-ink, var(--c)); }
.rep-card { display: flex; align-items: center; gap: 12px; background: color-mix(in srgb, var(--accent) 14%, var(--app-card)); }
.rep-card .rc-ico { width: 40px; height: 40px; border-radius: 12px; flex: none; display: grid; place-items: center; font-size: 20px; color: var(--on-accent, #fff); background: var(--accent); }
.rep-card .grow { display: flex; flex-direction: column; min-width: 0; }
.rep-card small { font-size: 12px; font-weight: 700; color: var(--accent); }
.rep-card b { font-size: 16px; }
.rep-card span { font-size: 13px; color: var(--app-muted); }
.rc-x { width: 30px; height: 30px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--app-muted); font-size: 18px; line-height: 1; flex: none; }
</style>
