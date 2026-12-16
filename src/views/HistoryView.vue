<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }" aria-hidden="true"><span>Historia</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head">
        <h1 class="t-large">Historia</h1>
        <p class="sub">{{ gw('Dni, w których byłeś na siłowni', 'Dni, w których byłaś na siłowni') }}</p>
      </header>
      <div class="page">

        <div class="tab-banner">
          <div class="tb-head"><span class="tb-ico"><ion-icon :icon="calendarOutline" /></span><span class="tb-title">{{ isCurrentMonth ? 'W tym miesiącu' : 'Miesiąc' }}</span><span class="tb-meta">{{ monthLabel }}</span></div>
          <span class="tb-big num">{{ month.workouts }}<small>{{ pl(month.workouts, 'trening', 'treningi', 'treningów') }}</small></span>
          <div class="tb-nums">
            <div><b class="num">{{ month.sets }}</b><span>{{ pl(month.sets, 'seria', 'serie', 'serii') }}</span></div>
            <div><b class="num">{{ fmtTon(month.vol) }}</b><span>podniesione</span></div>
            <div><b class="num">{{ monthTime }}</b><span>na siłowni</span></div>
          </div>
        </div>

        <div class="card cal">
          <div class="cal-head">
            <button class="nav press hit" @click="shift(-1)" aria-label="Poprzedni miesiąc"><ion-icon :icon="chevronBack" /></button>
            <b>{{ monthLabel }}</b>
            <button class="nav press hit" @click="shift(1)" :disabled="isCurrentMonth" aria-label="Następny miesiąc"><ion-icon :icon="chevronForward" /></button>
          </div>
          <div class="grid wd"><span v-for="d in ['Pn','Wt','Śr','Cz','Pt','Sb','Nd']" :key="d">{{ d }}</span></div>
          <div class="grid">
            <span v-for="n in lead" :key="'l' + n"></span>
            <button v-for="c in cells" :key="c.date" class="day num" :class="{ today: c.date === today, has: c.items.length, sel: c.date === selected, future: c.date > today, rest: c.pause }"
              :style="c.items.length ? { '--c': COLORS[PLAN[c.items[0].day].key] } : null" @click="pick(c)">
              {{ c.n }}
              <ion-icon v-if="c.pause" :icon="snowOutline" class="snow" aria-hidden="true" />
              <span class="marks" v-if="c.items.length > 1"><i v-for="s in c.items" :key="s.id" :style="{ background: COLORS[PLAN[s.day].key] }"></i></span>
            </button>
          </div>
          <div class="legend">
            <span v-for="d in PLAN.filter(x => !x.hidden)" :key="d.key"><i :style="{ background: COLORS[d.key] }"></i>{{ d.name }}</span>
            <span v-if="hasFree"><i :style="{ background: COLORS.free }"></i>{{ PLAN[FREE].name }}</span>
            <span v-if="cells.some(c => c.pause)"><i class="rest-i"></i>Przerwa</span>
          </div>
        </div>

        <div class="list-head">
          <h3 class="section-title">{{ selected ? fmtDate(selected) : monthLabel }}</h3>
          <button v-if="selected" class="clear" @click="selected = null">Cały miesiąc</button>
        </div>
        <div v-if="breaks.length" class="breaks">
          <button v-for="p in breaks" :key="p.t || p.from" class="brk press" @click="editPause = p"><ion-icon :icon="snowOutline" /><div><b>{{ pauseLabel(p) }}</b><span class="num">{{ pauseDates(p) }} · seria stała</span></div><ion-icon :icon="chevronForward" class="brk-chev" /></button>
        </div>
        <ion-list :inset="true" v-if="shown.length" class="hist-list">
          <ion-item-sliding v-for="s in shown" :key="s.id">
            <ion-item button :detail="false" lines="none" class="hrow" @click="open(s)" :style="{ '--c': COLORS[PLAN[s.day].key] }">
              <div class="hd" slot="start">
                <b class="num">{{ +s.date.slice(8) }}</b>
                <span>{{ dayName(s.date) }}</span>
              </div>
              <div class="hb">
                <div class="ht">
                  <b>{{ PLAN[s.day].name }}</b>
                  <span v-if="!s.finished" class="live">W toku</span>
                  <span v-else-if="info[s.id].records" class="pr num"><Ico name="trophy" /> {{ info[s.id].records }}</span>
                  <span v-if="s.deload" class="dl">Lżej</span>
                  <span v-if="kindOf(s) === 'later'" class="late">Dopisany</span>
                  <span v-else-if="kindOf(s) === 'import'" class="late">Import</span>
                </div>
                <div class="hs num">
                  <span v-if="info[s.id].minutes"><ion-icon :icon="timeOutline" />{{ info[s.id].minutes }} min</span>
                  <span v-if="s.offApp">Zaznaczony jako zrobiony, bez serii</span>
                  <span v-else><ion-icon :icon="layersOutline" />{{ info[s.id].sets }}/{{ info[s.id].planned }} serii</span>
                  <span v-if="info[s.id].vol"><ion-icon :icon="barbellOutline" />{{ fmtVolS(info[s.id].vol) }}</span>
                </div>
              </div>
            </ion-item>
            <ion-item-options side="end">
              <ion-item-option color="danger" @click="ask(s)">Usuń</ion-item-option>
            </ion-item-options>
          </ion-item-sliding>
        </ion-list>
        <div v-else-if="!breaks.length" class="card empty">
          {{ selected ? 'Tego dnia nie było treningu.' : 'W tym miesiącu nie ma jeszcze treningów.' }}
        </div>
        <p class="hint" v-if="shown.length">Puchar = nowe rekordy, „t” = ile ton łącznie podniesiono (ciężar × powtórzenia). Dotknij trening: szczegóły i edycja. Przesuń w lewo, żeby usunąć.</p>
      </div>
    </ion-content>
    <PauseSheet :open="!!editPause" :edit="editPause" @close="editPause = null" />
  </ion-page>
</template>

<script setup>
import { kindOf } from '../origin'
import { LOC } from '../i18n'
import { prefs } from '../prefs'
import { pauseOn, pausesIn, pauseLabel, pauseDates } from '../pause'
import PauseSheet from './PauseSheet.vue'
import { gw } from '../account'
import { fmtTon, periodTotals } from '../stats'
import { pl } from '../plural'
import { useScrolled } from '../useScrolled'
import { ask as askDialog } from '../dialog'
import { computed, ref } from 'vue'
import { IonPage, IonContent, IonList, IonItem, IonItemSliding,
  IonItemOptions, IonItemOption, IonIcon, useIonRouter } from '@ionic/vue'
import { chevronBack, chevronForward, trashOutline, calendarOutline, timeOutline, layersOutline, barbellOutline, snowOutline } from 'ionicons/icons'
import Ico from './Ico.vue'
import { fmtVolS } from '../units'
import { workoutNumbers } from '../workoutShare'
import { PLAN, FREE, COLORS } from '../plan'
import { state, sorted, hasData, fmtDate, remove, iso } from '../store'

const { scrolled, onScroll } = useScrolled()
const router = useIonRouter()
const today = iso(new Date())
const view = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const selected = ref(null)

// every workout incl. "done without the app" marks (they count in every total, so they are listed too)
const all = computed(() => { void state.sessions; return sorted().filter(s => hasData(s) || s.offApp) })
const hasFree = computed(() => all.value.some(s => s.day === FREE))
const prefix = computed(() => iso(view.value).slice(0, 7))
const isCurrentMonth = computed(() => prefix.value === today.slice(0, 7))
const monthLabel = computed(() => { const s = view.value.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1) })
const lead = computed(() => (view.value.getDay() + 6) % 7)
const cells = computed(() => {
  const y = view.value.getFullYear(), m = view.value.getMonth(), days = new Date(y, m + 1, 0).getDate()
  return Array.from({ length: days }, (_, i) => {
    const date = iso(new Date(y, m, i + 1))
    const items = all.value.filter(s => s.date === date)
    return { n: i + 1, date, items, pause: items.length ? null : pauseOn(date) }
  })
})
// breaks (injury, illness, trip) in this month, or on the picked day
const editPause = ref(null) // a saved break opened for editing / deleting
const breaks = computed(() => { void prefs.pauses; const m = prefix.value; return selected.value ? pausesIn(selected.value, selected.value) : pausesIn(m + '-01', m + '-31') })
const monthList = computed(() => all.value.filter(s => s.date.startsWith(prefix.value)))
// the month's numbers: the same query as the monthly report, Postępy and the challenge (stats.periodTotals)
const month = computed(() => { void state.sessions; return periodTotals(prefix.value + '-01', prefix.value + '-31') })
// numbers per listed workout (time, volume, records)
const info = computed(() => Object.fromEntries(shown.value.map(s => [s.id, workoutNumbers(s)])))
const shown = computed(() => (selected.value ? monthList.value.filter(s => s.date === selected.value) : monthList.value))

// time at the gym this month (workoutMinutes: forgotten-open workouts never count)
const monthTime = computed(() => {
  const m = month.value.mins
  return m >= 60 ? Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') : Math.round(m) + ' min'
})

function shift(k) { selected.value = null; view.value = new Date(view.value.getFullYear(), view.value.getMonth() + k, 1) }
function pick(c) {
  if (c.items.length === 1 && selected.value === c.date) { open(c.items[0]); return }
  selected.value = selected.value === c.date ? null : c.date
}
const dayName = d => new Date(d + 'T12:00:00').toLocaleDateString(LOC(), { weekday: 'short' }).replace('.', '').slice(0, 3)

function open(s) { if (s.offApp) { ask(s); return } router.push((s.finished ? '/session/' : '/workout/') + s.id) }
async function ask(s) {
  const { role } = await askDialog({ icon: trashOutline, title: 'Usunąć trening?',
    message: `${PLAN[s.day].name}, ${fmtDate(s.date)}. Tego nie da się cofnąć.`,
    buttons: [{ text: 'Usuń trening', role: 'destructive', kind: 'danger' }, { text: 'Anuluj', role: 'cancel' }] })
  if (role === 'destructive') remove(s.id)
}
</script>

<style scoped>
.cal { padding: 14px 10px 12px; }
.cal-head { display: flex; justify-content: space-between; align-items: center; margin: 0 6px 12px; }
.cal-head b { font-size: 17px; font-weight: 600; letter-spacing: -.2px; }
.nav { --hit: 6px; width: 32px; height: 32px; border: 0; border-radius: 50%; background: none; color: var(--accent);
  display: grid; place-items: center; font-size: 20px; }
.nav:active { background: var(--app-field); }
.nav:disabled { opacity: .3; }
.grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px 0; justify-items: center; }
.wd span { font-size: 12px; color: var(--app-muted); font-weight: 600; padding-bottom: 4px; text-transform: uppercase; }
.day { position: relative; width: 40px; height: 40px; border: 0; border-radius: 50%; background: none; color: var(--ion-text-color);
  font-size: 17px; font-weight: 400; display: grid; place-items: center; transition: transform .1s; }
.day:active { transform: scale(.9); }
.day.future { color: var(--app-faint); }
.day.today { color: var(--accent); font-weight: 800; box-shadow: inset 0 0 0 1.5px var(--accent); }
.day.has { background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c-ink, var(--c)); font-weight: 800; box-shadow: none; }
.day.sel { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 4px var(--c, var(--accent)); }
.day.rest { color: #0a84ff; background: repeating-linear-gradient(135deg, color-mix(in srgb, #0a84ff 20%, transparent) 0 5px, color-mix(in srgb, #0a84ff 7%, transparent) 5px 10px); }
.day .snow { position: absolute; bottom: 1px; font-size: 10px; }
.legend .rest-i { background: repeating-linear-gradient(135deg, #0a84ff 0 2px, color-mix(in srgb, #0a84ff 35%, transparent) 2px 4px); }
.breaks { margin: 0 16px 10px; display: flex; flex-direction: column; gap: 8px; }
.brk { display: flex; align-items: center; gap: 12px; width: 100%; border: 0; font: inherit; color: inherit; text-align: left; padding: 12px 14px; border-radius: var(--r-lg, 18px); background: var(--app-card); box-shadow: var(--app-shadow); }
.brk > ion-icon { flex: none; width: 34px; height: 34px; padding: 7px; box-sizing: border-box; border-radius: 10px; color: #0a84ff; background: color-mix(in srgb, #0a84ff 15%, transparent); }
.brk > div { flex: 1; }
.brk .brk-chev { flex: none; color: var(--app-muted); font-size: 18px; }
.brk b { display: block; font-size: 15px; font-weight: 600; }
.brk span { font-size: 13px; color: var(--app-muted); }
.marks { position: absolute; bottom: 3px; display: flex; gap: 2px; }
.marks i { width: 5px; height: 5px; border-radius: 50%; box-shadow: 0 0 0 1px #fff; }
.legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; margin-top: 12px; padding-top: 12px;
  border-top: 0.5px solid var(--app-line); font-size: 12px; color: var(--app-muted); }
.legend span { display: flex; align-items: center; gap: 5px; }
.legend i { width: 8px; height: 8px; border-radius: 50%; }

.list-head { display: flex; justify-content: space-between; align-items: baseline; padding-right: 20px; }
.clear { border: 0; background: none; color: var(--accent); font-size: 15px; }
.hist-list { margin: 0 16px; border-radius: var(--r-lg); box-shadow: var(--app-shadow); }
.hist-list .hrow { --padding-start: 12px; --inner-padding-end: 12px; --min-height: 70px; }
.hist-list ion-item-sliding:not(:last-child) .hb { border-bottom: 0.5px solid var(--app-line); }
.hd { width: 46px; height: 50px; border-radius: var(--r-sm); margin: 10px 12px 10px 0; flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center;
  background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--c-ink, var(--c)); }
.hd b { font-size: 20px; font-weight: 800; line-height: 1; font-family: var(--num-font); }
.hd span { font-size: 11px; font-weight: 700; text-transform: uppercase; margin-top: 3px; letter-spacing: .3px; }
.hb { flex: 1; min-width: 0; padding: 13px 0; align-self: stretch; display: flex; flex-direction: column; justify-content: center; }
.ht { display: flex; align-items: center; gap: 6px; min-width: 0; }
.ht > b { font-size: 17px; font-weight: 600; letter-spacing: -.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.ht .live, .ht .pr, .ht .dl, .ht .late { flex: none; font-size: 12px; font-weight: 700; padding: 2px 7px; border-radius: 999px; display: inline-flex; align-items: center; gap: 3px; }
.ht .live { background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); }
.ht .pr { background: color-mix(in srgb, #f5a524 18%, transparent); color: #c98200; }
.ht .pr :deep(svg) { width: 12px; height: 12px; }
.ht .dl { background: color-mix(in srgb, #0a84ff 15%, transparent); color: #0a84ff; }
.ht .late { background: color-mix(in srgb, #ff9500 16%, transparent); color: #c77700; }
.ion-palette-dark .ht .late { color: #ffb340; }
.ion-palette-dark .ht .pr { color: #ffc247; }
.hs { display: flex; gap: 11px; margin-top: 5px; font-size: 13px; color: var(--app-muted); white-space: nowrap; overflow: hidden; }
.hs span { display: inline-flex; align-items: center; gap: 4px; flex: none; }
.hs ion-icon { font-size: 14px; opacity: .8; }
.trash { width: 32px; height: 32px; margin-left: 8px; border: 0; border-radius: 50%; background: none; color: var(--app-faint);
  display: grid; place-items: center; font-size: 18px; flex: none; }
.trash:active { background: color-mix(in srgb, var(--app-bad) 14%, transparent); color: var(--app-bad); }
.empty { color: var(--app-muted); text-align: center; padding: 24px; }
.hint { text-align: center; color: var(--app-muted); font-size: 13px; margin: 8px 0 0; }
</style>
