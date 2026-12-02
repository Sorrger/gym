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
          <span class="tb-big num">{{ monthList.length }}<small>{{ monthList.length === 1 ? 'trening' : monthList.length >= 2 && monthList.length <= 4 ? 'treningi' : 'treningów' }}</small></span>
          <div class="tb-nums">
            <div><b class="num">{{ monthSets }}</b><span>serie</span></div>
            <div><b class="num">{{ fmtTon(monthVol) }}</b><span>objętość</span></div>
            <div><b class="num">{{ monthTime }}</b><span>na siłowni</span></div>
          </div>
        </div>

        <div class="card cal">
          <div class="cal-head">
            <button class="nav press" @click="shift(-1)" aria-label="Poprzedni miesiąc"><ion-icon :icon="chevronBack" /></button>
            <b>{{ monthLabel }}</b>
            <button class="nav press" @click="shift(1)" :disabled="isCurrentMonth" aria-label="Następny miesiąc"><ion-icon :icon="chevronForward" /></button>
          </div>
          <div class="grid wd"><span v-for="d in ['Pn','Wt','Śr','Cz','Pt','Sb','Nd']" :key="d">{{ d }}</span></div>
          <div class="grid">
            <span v-for="n in lead" :key="'l' + n"></span>
            <button v-for="c in cells" :key="c.date" class="day num" :class="{ today: c.date === today, has: c.items.length, sel: c.date === selected, future: c.date > today }"
              :style="c.items.length ? { '--c': COLORS[PLAN[c.items[0].day].key] } : null" @click="pick(c)">
              {{ c.n }}
              <span class="marks" v-if="c.items.length > 1"><i v-for="s in c.items" :key="s.id" :style="{ background: COLORS[PLAN[s.day].key] }"></i></span>
            </button>
          </div>
          <div class="legend">
            <span v-for="d in PLAN.filter(x => !x.hidden)" :key="d.key"><i :style="{ background: COLORS[d.key] }"></i>{{ d.name }}</span>
          </div>
        </div>

        <div class="list-head">
          <h3 class="section-title">{{ selected ? fmtDate(selected) : monthLabel }}</h3>
          <button v-if="selected" class="clear" @click="selected = null">Cały miesiąc</button>
        </div>
        <ion-list :inset="true" v-if="shown.length" class="hist-list">
          <ion-item-sliding v-for="s in shown" :key="s.id">
            <ion-item button :detail="false" @click="open(s)">
              <span class="plan-ico" slot="start" :style="{ '--c': COLORS[PLAN[s.day].key] }">{{ PLAN[s.day].abbr }}</span>
              <ion-label>
                <h2>{{ PLAN[s.day].name }}</h2>
                <p class="num">{{ dayName(s.date) }}, {{ fmtDate(s.date) }}<span v-if="!s.finished"> · w toku</span></p>
                <p v-if="stravaFor(s.id)" class="sv num"><ion-icon :icon="heart" /> {{ svText(stravaFor(s.id)) }}</p>
              </ion-label>
              <ion-note slot="end" class="num">{{ counts(s).n }}/{{ counts(s).t }}</ion-note>
            </ion-item>
            <ion-item-options side="end">
              <ion-item-option color="danger" @click="ask(s)">Usuń</ion-item-option>
            </ion-item-options>
          </ion-item-sliding>
        </ion-list>
        <div v-else class="card empty">
          {{ selected ? 'Tego dnia nie było treningu.' : 'W tym miesiącu nie ma jeszcze treningów.' }}
        </div>
        <p class="hint" v-if="shown.length">Dotknij trening: szczegóły, tętno, edycja. Przesuń w lewo, żeby usunąć.</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { LOC } from '../i18n'
import { gw } from '../account'
import { volumeOf, fmtTon } from '../stats'
import { useScrolled } from '../useScrolled'
import { ask as askDialog } from '../dialog'
import { computed, ref } from 'vue'
import { IonPage, IonContent, IonList, IonItem, IonItemSliding,
  IonItemOptions, IonItemOption, IonLabel, IonNote, IonIcon, useIonRouter  } from '@ionic/vue'
import { chevronBack, chevronForward, trashOutline, heart, calendarOutline } from 'ionicons/icons'
import { stravaFor, svText } from '../strava'
import { PLAN, COLORS } from '../plan'
import { state, doneSessions, counts, fmtDate, remove, iso } from '../store'

const { scrolled, onScroll } = useScrolled()
const router = useIonRouter()
const today = iso(new Date())
const view = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
const selected = ref(null)

const all = computed(() => { void state.sessions; return doneSessions() })
const prefix = computed(() => iso(view.value).slice(0, 7))
const isCurrentMonth = computed(() => prefix.value === today.slice(0, 7))
const monthLabel = computed(() => { const s = view.value.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1) })
const lead = computed(() => (view.value.getDay() + 6) % 7)
const cells = computed(() => {
  const y = view.value.getFullYear(), m = view.value.getMonth(), days = new Date(y, m + 1, 0).getDate()
  return Array.from({ length: days }, (_, i) => {
    const date = iso(new Date(y, m, i + 1))
    return { n: i + 1, date, items: all.value.filter(s => s.date === date) }
  })
})
const monthList = computed(() => all.value.filter(s => s.date.startsWith(prefix.value)))
const monthVol = computed(() => monthList.value.reduce((a, s) => a + volumeOf(s), 0))
const monthSets = computed(() => monthList.value.reduce((a, s) => a + counts(s).n, 0))
const shown = computed(() => (selected.value ? monthList.value.filter(s => s.date === selected.value) : monthList.value))

// time at the gym this month (same rule as the workout summary: start → last change, sessions over 5 h left out)
const monthTime = computed(() => {
  const m = monthList.value.reduce((a, s) => { const d = s.started && s.updated ? (s.updated - s.started) / 60000 : 0; return a + (d > 0 && d < 300 ? d : 0) }, 0)
  return m >= 60 ? Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0') : Math.round(m) + ' min'
})

function shift(k) { selected.value = null; view.value = new Date(view.value.getFullYear(), view.value.getMonth() + k, 1) }
function pick(c) {
  if (c.items.length === 1 && selected.value === c.date) { open(c.items[0]); return }
  selected.value = selected.value === c.date ? null : c.date
}
const dayName = d => { const s = new Date(d + 'T12:00:00').toLocaleDateString(LOC(), { weekday: 'short' }); return s.charAt(0).toUpperCase() + s.slice(1) }

function open(s) { router.push((s.finished ? '/session/' : '/workout/') + s.id) }
async function ask(s) {
  const { role } = await askDialog({ icon: trashOutline, title: 'Usunąć trening?',
    message: `${PLAN[s.day].name}, ${fmtDate(s.date)}. Tego nie da się cofnąć.`,
    buttons: [{ text: 'Usuń trening', role: 'destructive', kind: 'danger' }, { text: 'Anuluj', role: 'cancel' }] })
  if (role === 'destructive') remove(s.id)
}
</script>

<style scoped>
.sv { color: #fc4c02 !important; font-weight: 500; display: flex; align-items: center; gap: 4px; }
.sv ion-icon { font-size: 12px; }
.cal { padding: 14px 10px 12px; }
.cal-head { display: flex; justify-content: space-between; align-items: center; margin: 0 6px 12px; }
.cal-head b { font-size: 17px; font-weight: 600; letter-spacing: -.2px; }
.nav { width: 32px; height: 32px; border: 0; border-radius: 50%; background: none; color: var(--accent);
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
.day.has { background: color-mix(in srgb, var(--c) 18%, transparent); color: var(--c); font-weight: 800; box-shadow: none; }
.day.sel { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 4px var(--c, var(--accent)); }
.marks { position: absolute; bottom: 3px; display: flex; gap: 2px; }
.marks i { width: 5px; height: 5px; border-radius: 50%; box-shadow: 0 0 0 1px #fff; }
.legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; margin-top: 12px; padding-top: 12px;
  border-top: 0.5px solid var(--app-line); font-size: 12px; color: var(--app-muted); }
.legend span { display: flex; align-items: center; gap: 5px; }
.legend i { width: 8px; height: 8px; border-radius: 50%; }

.list-head { display: flex; justify-content: space-between; align-items: baseline; padding-right: 20px; }
.clear { border: 0; background: none; color: var(--accent); font-size: 15px; }
.hist-list { margin: 0 16px; border-radius: var(--r-lg); box-shadow: var(--app-shadow); }
.hist-list ion-item { --padding-start: 14px; --inner-padding-end: 12px; --min-height: 62px; }
.hist-list .plan-ico { --s: 36px; margin-right: 12px; }
.hist-list h2 { font-weight: 600; font-size: 17px; letter-spacing: -.2px; }
.hist-list p { font-size: 13px !important; }
.hist-list ion-note { font-size: 15px; color: var(--app-muted); }
.trash { width: 32px; height: 32px; margin-left: 8px; border: 0; border-radius: 50%; background: none; color: var(--app-faint);
  display: grid; place-items: center; font-size: 18px; flex: none; }
.trash:active { background: color-mix(in srgb, var(--app-bad) 14%, transparent); color: var(--app-bad); }
.empty { color: var(--app-muted); text-align: center; padding: 24px; }
.hint { text-align: center; color: var(--app-muted); font-size: 13px; margin: 8px 0 0; }
</style>
