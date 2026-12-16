<!-- Break from training (injury, illness, trip): reason, quick lengths or any range on a month calendar
     (tap the first day, then the last; the days between get a light band). Can start up to a week back.
     edit = a saved break: everything filled in, Save replaces it, plus Delete. -->
<template>
  <ion-modal :is-open="open" :initial-breakpoint="1" :breakpoints="[0, 1]" class="pause-sheet" @didDismiss="emit('close')" @willPresent="reset">
    <div class="ps">
      <div class="ps-head">
        <b>{{ edit ? 'Edytuj przerwę' : 'Przerwa od treningów' }}</b>
        <button class="ps-x press" @click="emit('close')" aria-label="Zamknij"><ion-icon :icon="close" /></button>
      </div>
      <p class="ps-sub">Seria się zatrzyma i nie spadnie do zera. Tygodnie przerwy nie liczą się ani na plus, ani na minus.</p>

      <div class="ps-why">
        <button v-for="w in WHY" :key="w.v" class="press" :class="{ on: why === w.v }" @click="why = w.v">{{ w.t }}</button>
      </div>

      <template v-if="why === 'injury'">
        <p class="ps-lbl">Jak poważna?</p>
        <div class="ps-sev">
          <button v-for="x in SEVERITY" :key="x.k" class="press" :class="[x.k, { on: sev === x.k }]" @click="sev = x.k"><b>{{ x.t }}</b><small>{{ x.d }}</small></button>
        </div>
        <p class="ps-lbl">Co boli? <small>(nic nie zaznaczysz = całe ciało)</small></p>
        <div class="ps-area">
          <button v-for="a in AREAS" :key="a.k" class="press" :class="{ on: area.includes(a.k) }" @click="flipArea(a.k)">{{ a.t }}</button>
        </div>
        <p v-if="light" class="ps-how"><span>{{ how.a }}</span> <span v-if="how.b">{{ how.b }}</span></p>
      </template>
      <p v-else-if="prefs.comeback !== false && light" class="ps-how">{{ why === 'ill' ? 'Po chorobie (5+ dni) pierwszy trening będzie ok. 10% lżejszy. Po 2+ tygodniach bez treningu apka i tak zacznie lżej i dojdzie do normy w kilka treningów.' : 'Po 2+ tygodniach bez treningu apka zacznie lżej i dojdzie do normy w kilka treningów.' }}</p>

      <!-- per break: start lighter after it (default) or keep the weights as they were -->
      <button v-if="prefs.comeback !== false" class="ps-light press" role="switch" :aria-checked="light" @click="light = !light">
        <span><b>Po powrocie zacznij lżej</b><small>{{ light ? 'Apka zmniejszy ciężary i dojdzie do normy w kilka treningów' : 'Ciężary zostaną jak przed przerwą' }}</small></span>
        <span class="sw-t" :class="{ on: light }"><i></i></span>
      </button>

      <div class="ps-quick">
        <button v-for="q in QUICK" :key="q.d" class="press" :class="{ on: quickOn(q.d) }" @click="setQuick(q.d)">{{ q.t }}</button>
      </div>

      <div class="ps-cal" data-noswipe>
        <div class="ps-mon">
          <button class="press" :disabled="!canPrev" @click="shift(-1)" aria-label="Poprzedni miesiąc"><ion-icon :icon="chevronBack" /></button>
          <b>{{ monthLabel }}</b>
          <button class="press" :disabled="!canNext" @click="shift(1)" aria-label="Następny miesiąc"><ion-icon :icon="chevronForward" /></button>
        </div>
        <div class="ps-grid">
          <span v-for="d in wdays" :key="d" class="ps-wd">{{ d }}</span>
          <span v-for="i in lead" :key="'e' + i" />
          <button v-for="c in cells" :key="c.date" :data-d="c.date" class="ps-day" :class="c.cls" :disabled="c.off" @click="tap(c.date)">
            <span class="num">{{ c.n }}</span>
          </button>
        </div>
      </div>

      <p class="ps-range num">{{ rangeText }}</p>
      <button class="ps-go press" :disabled="!from" @click="save">{{ edit ? 'Zapisz zmiany' : 'Zapisz przerwę' }}</button>
      <button v-if="edit" class="ps-del press" @click="remove"><ion-icon :icon="trashOutline" /> Usuń przerwę</button>
    </div>
  </ion-modal>
</template>

<script setup>
import { ref, computed } from 'vue'
import { IonModal, IonIcon } from '@ionic/vue'
import { close, chevronBack, chevronForward, trashOutline } from 'ionicons/icons'
import { LOC, t } from '../i18n'
import { prefs } from '../prefs'
import { iso } from '../dates'
import { AREAS, SEVERITY } from '../injury'
import { WHY, savePause, deletePause } from '../pause'
import { ask } from '../dialog'
import { injuryRamp } from '../comeback'

const props = defineProps({ open: Boolean, edit: { type: Object, default: null } })
const emit = defineEmits(['close', 'saved', 'deleted'])

const BACK_DAYS = 7
const QUICK = [{ d: 7, t: '1 tydz.' }, { d: 14, t: '2 tyg.' }, { d: 28, t: '4 tyg.' }, { d: 0, t: 'Do odwołania' }]
const addD = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return iso(d) }
const fmt = s => new Date(s + 'T12:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'short' })

const today = ref(iso(new Date()))
// editing an older break: its own start stays reachable
const minDay = computed(() => { const m = addD(today.value, -BACK_DAYS); return props.edit?.from && props.edit.from < m ? props.edit.from : m })
const maxDay = computed(() => addD(today.value, 180))
const light = ref(true), why = ref('injury'), from = ref(''), to = ref(''), open_ = ref(false), sev = ref('light'), area = ref([])
const flipArea = k => { area.value = area.value.includes(k) ? area.value.filter(x => x !== k) : [...area.value, k] }
// what the app will do after the break (comeback.js); the rest of the body trains as usual
const workoutsWord = n => (n === 1 ? 'trening' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'treningi' : 'treningów')
const how = computed(() => {
  if (prefs.comeback === false) return { a: 'Powrót po przerwie jest wyłączony w ustawieniach – ciężary będą jak przed przerwą.', b: '' }
  const r = injuryRamp(sev.value), p = Math.round((r[0] ?? 1) * 100), n = Math.max(0, r.length - 1)
  if (sev.value === 'hard') return { a: 'Przy zerwaniu, operacji albo silnym bólu ciężary ustala lekarz lub fizjoterapeuta.', b: `Apka zacznie od ok. ${p}% i dojdzie do normy w ${n} ${workoutsWord(n)} – trenuj tę partię tylko za ich zgodą.` }
  return { a: n ? `Po powrocie ćwiczenia na tę partię zaczną od ok. ${p}% i w ${n} ${workoutsWord(n)} dojdą do normy.` : 'Po powrocie ćwiczenia na tę partię wracają od razu do normy.',
    b: sev.value === 'light' ? 'Ból w trakcie do 3/10, który mija do rana, jest w porządku.' : 'Jeśli coś boli mocniej albo ból nie mija do rana, zaznacz „Bolało” – zostaniesz na tym kroku, a gdy zaboli znowu, wrócisz krok niżej.' }
})
const view = ref(new Date())

function reset() {
  today.value = iso(new Date())
  const e = props.edit
  if (e) {
    light.value = e.light !== false
    why.value = e.why || 'other'; sev.value = e.sev || 'light'; area.value = [...(e.area || [])]
    from.value = e.from; to.value = e.to || ''; open_.value = !e.to
    view.value = new Date(e.from + 'T12:00')
    return
  }
  light.value = true
  why.value = 'injury'; sev.value = 'light'; area.value = []; from.value = today.value; to.value = addD(today.value, 13); open_.value = false
  view.value = new Date()
}
function setQuick(d) {
  if (!from.value || from.value > today.value) from.value = today.value
  if (d) { to.value = addD(from.value, d - 1); open_.value = false } else { to.value = ''; open_.value = true }
}
const quickOn = d => (d ? !open_.value && to.value === addD(from.value, d - 1) : open_.value)

// first tap = start; second tap after it = end; a tap before the start begins again
function tap(date) {
  if (!from.value || (to.value && !open_.value) || date < from.value) { from.value = date; to.value = ''; open_.value = false; return }
  if (open_.value) { to.value = date; open_.value = false; return }
  to.value = date
}

const wdays = computed(() => Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 30 + i).toLocaleDateString(LOC(), { weekday: 'narrow' })))
const monthLabel = computed(() => { const s = view.value.toLocaleDateString(LOC(), { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1) })
const lead = computed(() => (new Date(view.value.getFullYear(), view.value.getMonth(), 1).getDay() + 6) % 7)
const cells = computed(() => {
  const y = view.value.getFullYear(), m = view.value.getMonth(), n = new Date(y, m + 1, 0).getDate()
  const end = open_.value ? maxDay.value : to.value
  return Array.from({ length: n }, (_, i) => {
    const date = iso(new Date(y, m, i + 1)), off = date < minDay.value || date > maxDay.value
    const s = date === from.value, e = !!end && date === to.value
    const mid = !!from.value && !!end && date > from.value && date < (open_.value ? maxDay.value : to.value)
    const k = (lead.value + i) % 7
    return { date, n: i + 1, off, cls: { s, e, mid: mid || (s && !!end && to.value !== from.value) || (open_.value && date > from.value && !off), solo: s && (!end || to.value === from.value) && !open_.value, today: date === today.value, past: date < today.value, l: k === 0 || i === 0, r: k === 6 || i === n - 1, open: open_.value && date > from.value } }
  })
})
const monthKey = d => d.getFullYear() * 12 + d.getMonth()
const canPrev = computed(() => monthKey(view.value) > monthKey(new Date(minDay.value + 'T12:00')))
const canNext = computed(() => monthKey(view.value) < monthKey(new Date(maxDay.value + 'T12:00')))
function shift(k) { view.value = new Date(view.value.getFullYear(), view.value.getMonth() + k, 1) }

const rangeText = computed(() => {
  if (!from.value) return t('Wybierz pierwszy dzień przerwy')
  if (open_.value) return t('Od') + ' ' + fmt(from.value) + ' · ' + t('do odwołania')
  if (!to.value) return t('Od') + ' ' + fmt(from.value) + ' · ' + t('wybierz ostatni dzień')
  const days = Math.round((new Date(to.value + 'T12:00').getTime() - new Date(from.value + 'T12:00').getTime()) / 864e5) + 1
  return fmt(from.value) + ' – ' + fmt(to.value) + ' · ' + days + ' ' + t(days === 1 ? 'dzień' : 'dni')
})

function save() {
  if (!from.value) return
  const end = open_.value ? null : (to.value || from.value)
  savePause({ from: from.value, to: end, why: why.value, ...(why.value === 'injury' ? { sev: sev.value, area: [...area.value] } : {}), ...(light.value ? {} : { light: false }) }, props.edit)
  emit('saved'); emit('close')
}
async function remove() {
  const r = await ask({ icon: trashOutline, color: 'var(--app-bad)', title: 'Usunąć przerwę?', message: 'Tygodnie tej przerwy znowu będą się liczyć do serii normalnie.',
    buttons: [{ text: 'Usuń', role: 'ok', kind: 'danger' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role !== 'ok') return
  deletePause(props.edit); emit('deleted'); emit('close')
}
</script>

<style>
.pause-sheet { --height: auto; --background: var(--app-bg); --border-radius: 22px; }
.pause-sheet .ps { padding: 14px 18px calc(env(safe-area-inset-bottom) + 18px); display: flex; flex-direction: column; gap: 12px; max-height: calc(100dvh - env(safe-area-inset-top) - 40px); overflow-y: auto; overscroll-behavior: contain; }
.pause-sheet .ps-head { display: flex; align-items: center; justify-content: space-between; }
.pause-sheet .ps-head b { font-size: 19px; }
.pause-sheet .ps-x { width: 32px; height: 32px; border-radius: 50%; border: 0; background: var(--app-field); color: var(--app-muted); font-size: 18px; display: grid; place-items: center; }
.pause-sheet .ps-sub { margin: -4px 0 0; font-size: 13px; color: var(--app-muted); line-height: 1.35; }
.pause-sheet .ps-why, .pause-sheet .ps-quick { display: flex; gap: 6px; flex-wrap: wrap; }
.pause-sheet .ps-why button, .pause-sheet .ps-quick button { border: 0; border-radius: 999px; padding: 7px 13px; font: inherit; font-size: 14px; font-weight: 600; background: var(--app-field); color: var(--ion-text-color); }
.pause-sheet .ps-why button.on { background: #0a84ff; color: #fff; }
.pause-sheet .ps-lbl { margin: 2px 2px -4px; font-size: 13px; font-weight: 600; color: var(--app-muted); }
.pause-sheet .ps-lbl small { font-weight: 400; }
.pause-sheet .ps-sev { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.pause-sheet .ps-sev button { border: 0; border-radius: var(--r-btn); padding: 8px 8px 9px; font: inherit; text-align: left; background: var(--app-field); color: var(--ion-text-color); display: flex; flex-direction: column; gap: 2px; }
.pause-sheet .ps-sev b { font-size: 14px; }
.pause-sheet .ps-sev small { font-size: 12px; line-height: 1.25; color: var(--app-muted); }
.pause-sheet .ps-sev button.on.light { background: color-mix(in srgb, #34c759 18%, var(--app-field)); box-shadow: inset 0 0 0 1.5px #34c759; }
.pause-sheet .ps-sev button.on.mid { background: color-mix(in srgb, #ff9f0a 18%, var(--app-field)); box-shadow: inset 0 0 0 1.5px #ff9f0a; }
.pause-sheet .ps-sev button.on.hard { background: color-mix(in srgb, #ff3b30 16%, var(--app-field)); box-shadow: inset 0 0 0 1.5px #ff3b30; }
.pause-sheet .ps-area { display: flex; gap: 6px; flex-wrap: wrap; }
.pause-sheet .ps-area button { border: 0; border-radius: 999px; padding: 6px 11px; font: inherit; font-size: 13px; font-weight: 600; background: var(--app-field); color: var(--ion-text-color); }
.pause-sheet .ps-area button.on { background: #ff3b30; color: #fff; }
.pause-sheet .ps-how { margin: 0 2px; font-size: 13px; line-height: 1.35; color: var(--app-muted); }
.pause-sheet .ps-quick button.on { background: color-mix(in srgb, #0a84ff 18%, transparent); color: #0a84ff; }
.pause-sheet .ps-cal { background: var(--app-card); border-radius: var(--r-lg, 18px); padding: 10px 10px 12px; border: var(--app-card-border, 0); }
.pause-sheet .ps-mon { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.pause-sheet .ps-mon b { font-size: 16px; }
.pause-sheet .ps-mon button { width: 34px; height: 34px; border: 0; border-radius: 50%; background: transparent; color: #0a84ff; font-size: 20px; display: grid; place-items: center; }
.pause-sheet .ps-mon button:disabled { color: var(--app-faint); }
.pause-sheet .ps-grid { display: grid; grid-template-columns: repeat(7, 1fr); row-gap: 4px; }
.pause-sheet .ps-wd { text-align: center; font-size: 12px; font-weight: 600; color: var(--app-muted); padding-bottom: 4px; }
.pause-sheet .ps-day { position: relative; height: 40px; border: 0; background: transparent; padding: 0; font: inherit; color: var(--ion-text-color); }
.pause-sheet .ps-day span { position: relative; z-index: 1; display: inline-grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; font-size: 16px; }
.pause-sheet .ps-day:disabled { color: var(--app-faint); }
.pause-sheet .ps-day.today span { box-shadow: inset 0 0 0 1.5px #0a84ff; color: #0a84ff; font-weight: 700; }
/* the light band between the first and the last day */
.pause-sheet .ps-day.mid::before { content: ''; position: absolute; top: 2px; bottom: 2px; left: 0; right: 0; background: color-mix(in srgb, #0a84ff 16%, transparent); }
.pause-sheet .ps-day.s.mid::before { left: 50%; }
.pause-sheet .ps-day.e::before { content: ''; position: absolute; top: 2px; bottom: 2px; left: 0; right: 50%; background: color-mix(in srgb, #0a84ff 16%, transparent); }
.pause-sheet .ps-day.s.e::before { display: none; }
.pause-sheet .ps-day.l.mid::before, .pause-sheet .ps-day.l.e::before { border-radius: 18px 0 0 18px; }
.pause-sheet .ps-day.r.mid::before { border-radius: 0 18px 18px 0; }
.pause-sheet .ps-day.open.mid::before { background: linear-gradient(90deg, color-mix(in srgb, #0a84ff 16%, transparent), color-mix(in srgb, #0a84ff 7%, transparent)); }
.pause-sheet .ps-day.s span, .pause-sheet .ps-day.e span { background: #0a84ff; color: #fff; font-weight: 700; box-shadow: none; }
.pause-sheet .ps-range { margin: 0; text-align: center; font-size: 15px; font-weight: 600; }
.pause-sheet .ps-go { flex: none; display: block; width: 100%; height: 52px; margin-top: 2px; border: 0; border-radius: var(--r-btn); background: #0a84ff; color: #fff; font: inherit; font-size: 17px; font-weight: 700; }
.pause-sheet .ps-go:disabled { opacity: .45; }
.pause-sheet .ps-del { flex: none; display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; height: 48px; margin-top: 8px; border: 0; border-radius: var(--r-btn); background: var(--app-field); color: var(--app-bad); font: inherit; font-size: 16px; font-weight: 600; }
.pause-sheet .ps-del ion-icon { font-size: 18px; }
.pause-sheet .ps-light { flex: none; display: flex; align-items: center; gap: 12px; width: 100%; padding: 12px 14px; border: 0; border-radius: var(--r-btn); background: var(--app-field); color: inherit; font: inherit; text-align: left; }
.pause-sheet .ps-light > span:first-child { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.pause-sheet .ps-light b { font-size: 15px; }
.pause-sheet .ps-light small { font-size: 13px; color: var(--app-muted); }
.pause-sheet .sw-t { width: 51px; height: 31px; border-radius: 999px; background: rgba(120,120,128,.2); position: relative; flex: none; transition: background .2s; }
.pause-sheet .sw-t i { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.2); transition: transform .2s; }
.pause-sheet .sw-t.on { background: #34c759; }
.pause-sheet .sw-t.on i { transform: translateX(20px); }
</style>
