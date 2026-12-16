<template>
  <ion-page>
    <ion-header class="sh-header" :style="{ '--c': color }">
      <ion-toolbar>
        <div class="sh-bar">
          <button class="rb press" @click="goBack" aria-label="Wróć do historii"><ion-icon :icon="chevronBack" /></button>
          <div class="sh-title">
            <b>Podsumowanie</b>
            <span v-if="s" class="num">{{ fmtShortDay }}</span>
          </div>
          <div class="sh-right" v-if="s">
            <button v-if="s.finished && c.n && org.kind === 'live'" class="rb tint press sh-share" @click="story = true" aria-label="Udostępnij trening"><ion-icon :icon="shareOutline" /></button>
            <button class="rb tint press" @click="edit" aria-label="Edytuj trening"><ion-icon :icon="createOutline" /></button>
            <button class="rb danger press" @click="del" aria-label="Usuń trening"><ion-icon :icon="trashOutline" /></button>
          </div>
        </div>
      </ion-toolbar>
    </ion-header>
    <ion-content :fullscreen="true">
      <div v-if="s && plan" class="page pad-b" :style="{ '--c': color }">

        <div class="hero card">
          <span class="plan-ico big">{{ plan.abbr }}</span>
          <div class="hero-txt">
            <h1>{{ plan.name }}</h1>
            <p class="num">{{ dayName }}, {{ fmtDate(s.date) }}<template v-if="timeRange"> · {{ timeRange }}</template></p>
            <p v-if="!s.finished" class="live">w toku</p>
            <p v-if="s.deload" class="dl">Tydzień lżejszy (deload)</p>
            <p class="org" :class="org.kind"><ion-icon :icon="org.kind === 'live' ? radioButtonOnOutline : timeOutline" />{{ orgTxt }}</p>
            <p v-if="org.edited" class="org edited"><ion-icon :icon="createOutline" />Zmieniany po treningu · {{ dt(org.edited) }}</p>
          </div>
          <BodyMap class="hero-map" :main="muscles.main" :help="muscles.help" />
        </div>

        <div class="card grid num">
          <button class="tm press" :disabled="!s.finished" aria-label="Zmień godzinę końca" @click="fixEnd"><small>Czas</small><b>{{ minutes ? minutes + ' min' : '–' }}</b><ion-icon v-if="s.finished" :icon="createOutline" class="tm-ed" /></button>
          <div><small>Serie</small><b>{{ c.n }}<i>/{{ c.t }}</i></b></div>
          <div><small>Objętość</small><b>{{ vol ? fmtTon(vol) : '–' }}</b></div>
          <div><small>Rekordy</small><b>{{ prN || '–' }}<i v-if="prN"> <Ico name="trophy" /></i></b></div>
        </div>


        <EasyRow v-if="s.finished && c.n" :s="s" />

        <h3 class="section-title">Ćwiczenia</h3>
        <div class="card exs">
          <div v-for="e in exList" :key="e.key" class="ex" :class="{ skip: !e.done.length }">
            <div class="ex-head" :class="{ press: e.link }" :role="e.link ? 'button' : null" @click="e.link && router.push('/exercise/' + e.link)">
              <b>{{ e.name }}<template v-if="e.label"> · {{ e.label }}</template><ion-icon v-if="e.link" :icon="chevronForward" class="ex-chev" /></b>
              <span v-if="e.pr" class="pr">{{ e.rec.kind === 'r' ? 'REKORD POWT.' : 'REKORD' }}</span>
              <span v-else-if="e.diff" class="diff num" :class="e.diff.cls">{{ e.diff.text }}</span>
            </div>
            <div v-if="!e.label && s.notes?.[e.name]" class="snote">{{ s.notes[e.name] }}</div>
            <div v-if="e.done.length" class="sets num">
              <span v-for="(x, i) in e.done" :key="i" class="set">{{ setText(x, e.unit) }}</span>
            </div>
            <div v-else class="sets skipped">pominięte</div>
            <div v-if="e.vs" class="vs" :class="e.vs.cls">{{ e.vs.text }}</div>
          </div>
        </div>

        <p v-if="s.finished && c.n && org.kind !== 'live'" class="share-msg">Udostępniać można tylko treningi zapisane na żywo w apce.</p>
        <template v-if="s.finished && c.n && org.kind === 'live'">
          <button class="btn block share press" @click="story = true"><ion-icon :icon="imageOutline" /> Obrazek na story</button>
          <button class="btn block plain txt-share press" @click="shareWorkoutText"><ion-icon :icon="shareOutline" /> Udostępnij jako tekst</button>
          <p v-if="msg" class="share-msg">{{ msg }}</p>
        </template>

      </div>
      <div v-else class="page"><div class="card empty">Nie ma takiego treningu.</div></div>
      <StorySheet :open="story" :workout="story ? wd : null" @close="story = false" />
    </ion-content>
  </ion-page>
</template>

<script setup>
import { shareText } from '../files'
import { bestRecord, isWork } from '../recordRule'
import { fmtW, wu } from '../units'
import { rirLabel } from '../prefs'
import { LOC, t } from '../i18n'
import Ico from './Ico.vue'
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { IonPage, IonHeader, IonToolbar, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { createOutline, trashOutline, chevronBack, chevronForward, imageOutline, shareOutline, radioButtonOnOutline, timeOutline } from 'ionicons/icons'
import StorySheet from './StorySheet.vue'
import { workoutData, workoutText } from '../workoutShare'
import { originOf, vsSuggestion } from '../origin'
import { cnt } from '../plural'
import { ask } from '../dialog'
import { state, counts, fmtDate, sorted, remove, endOf, workoutMinutes, setEnded, iso } from '../store'
import { PLAN, COLORS, UNITS, isAssisted, entriesOf, fmtNum, unitOfKey } from '../plan'
import { musclesOf } from '../muscles'
import { volumeOf, fmtTon, plansGroups } from '../stats'
import BodyMap from './BodyMap.vue'
import EasyRow from './EasyRow.vue'


const route = useRoute(), router = useRouter()
const s = computed(() => state.sessions[route.params.id] || null)
const plan = computed(() => (s.value ? PLAN[s.value.day] : null))
const color = computed(() => (plan.value ? COLORS[plan.value.key] : 'var(--accent)'))
const c = computed(() => (s.value ? counts(s.value) : { n: 0, t: 0 }))
const vol = computed(() => (s.value ? volumeOf(s.value) : 0))
const dayName = computed(() => (s.value ? new Date(s.value.date + 'T12:00').toLocaleDateString(LOC(), { weekday: 'long' }) : ''))
const hm = t => new Date(t).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' })
const timeRange = computed(() => {
  const e = s.value?.finished ? endOf(s.value) : null
  return s.value?.started ? hm(s.value.started) + (e ? '–' + hm(e) : '') : ''
})
const minutes = computed(() => (s.value?.finished ? workoutMinutes(s.value) : 0))

// exercises in plan order, plus anything stored that is no longer in the plan
const exList = computed(() => {
  if (!s.value) return []
  const groups = entriesOf(s.value.day, s.value)
  const known = new Set(groups.map(g => g.key))
  const extra = Object.keys(s.value.ex || {}).filter(k => !known.has(k) && (s.value.ex[k] || []).some(x => x.d))
    .map(k => ({ key: k, name: k, label: null, unit: unitOfKey(k, s.value.ex[k]) }))
  const all = entriesOf(s.value.day, 'all') // index into it = the exercise chart (/exercise/:day/:i)
  const links = plansGroups(null)
  const earlier = sorted().filter(o => o.id !== s.value.id && (o.date < s.value.date || (o.date === s.value.date && (o.started || 0) < (s.value.started || 0))))
  // plan exercises that were not part of this workout at all (plan changed later) are left out
  return [...groups.filter(g => g.key in (s.value.ex || {})), ...extra].map(g => {
    const done = (s.value.ex?.[g.key] || []).filter(x => x.d)
    const vals = done.filter(x => x.w != null).map(x => x.w)
    const as = isAssisted(g)
    const best = vals.length ? (as ? Math.min(...vals) : Math.max(...vals)) : null
    const rec = bestRecord(done.filter(isWork), earlier.flatMap(o => (o.ex?.[g.key] || []).filter(isWork)), g)
    const pr = !!rec
    // compare with the last time this exercise was done
    const last = earlier.find(o => (o.ex?.[g.key] || []).some(x => x.d && x.w != null))
    let diff = null
    if (best != null && last) {
      const lv = last.ex[g.key].filter(x => x.d && x.w != null).map(x => x.w)
      const lb = as ? Math.min(...lv) : Math.max(...lv)
      const d = +(best - lb).toFixed(2), good = as ? d < 0 : d > 0
      diff = d === 0 ? { text: '= jak ostatnio', cls: '' } : { text: (d > 0 ? '+' : '−') + fmtNum(Math.abs(d)) + ' ' + UNITS[g.unit].short, cls: good ? 'up' : 'down' }
    }
    // the exercise's chart: in this training, else in another one, else an exercise only added during workouts
    const ix = all.findIndex(x => x.key === g.key), other = ix >= 0 ? null : links.find(x => x.g.key === g.key)
    return { ...g, done, pr, rec, diff, vs: sugTxt(vsSuggestion(done, as), g), link: ix >= 0 ? s.value.day + '/' + ix : other ? other.d + '/' + other.i : null }
  })
})
// what the app suggested vs what was lifted (origin.js, recorded on each tick of a live workout)
function sugTxt(v, g) {
  const val = w => (g.unit === 'kg' ? fmtW(w) + ' ' + wu() : fmtNum(w) + ' ' + UNITS[g.unit].short)
  const sug = v.sw != null ? 'Sugestia apki: ' + val(v.sw) + (g.unit === 'kg' && v.sr ? ' × ' + v.sr : '') : ''
  if (v.over) return { cls: 'over', text: sug + ' · ' + cnt(v.over, 'seria cięższa', 'serie cięższe', 'serii cięższych') + ' – Twój wybór' }
  if (v.own && !v.sw) return { cls: 'own', text: 'Bez sugestii apki – ciężar wybrany samodzielnie' }
  if (v.same && !v.under) return { cls: 'ok', text: 'Według sugestii apki' }
  if (v.under) return { cls: '', text: sug + ' · ' + cnt(v.under, 'seria lżejsza', 'serie lżejsze', 'serii lżejszych') }
  return null
}
const prN = computed(() => exList.value.filter(e => e.pr).length)
const muscles = computed(() => {
  const main = new Set(), help = new Set()
  exList.value.filter(e => e.done.length).forEach(e => { const m = musclesOf(e.name); m.main.forEach(x => main.add(x)); m.help.forEach(x => help.add(x)) })
  main.forEach(x => help.delete(x))
  return { main: [...main], help: [...help] }
})
const TYPE_TXT = { w: 'rozgrzewka · ', d: 'drop set · ', f: 'do upadku · ' }
const setText = (x, unit) => (TYPE_TXT[x.t] || '') + (x.w == null ? '✓' : unit === 'kg' ? fmtW(x.w) + ' × ' + (x.r ?? '–') : fmtNum(x.w) + ' ' + UNITS[unit].short) +
  (x.q != null ? ' · zapas ' + rirLabel(x.q) : '')

// sharing: story picture + text
const story = ref(false), msg = ref('')
// how this workout got into the app (origin.js): live with tick times, typed in later, imported
const org = computed(() => originOf(s.value))
const hhmm = t => { const d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') }
const dt = t => { const d = new Date(t); return fmtDate(iso(d)) + ', ' + hhmm(t) }
const orgTxt = computed(() => {
  const o = org.value
  if (o.kind === 'later') return 'Dopisany po treningu' + (o.made ? ' · ' + dt(o.made) : '')
  if (o.kind === 'import') return 'Zaimportowany z pliku' + (o.made ? ' · ' + dt(o.made) : '')
  return 'Zapisany na żywo w apce' + (o.ticks ? ' · serie ' + hhmm(o.ticks.first) + '–' + hhmm(o.ticks.last) : '')
})
const wd = computed(() => (s.value ? workoutData(s.value) : null))
async function shareWorkoutText() {
  const text = workoutText(wd.value)
  const r = await shareText(text)
  if (r === 'copied') msg.value = t('Skopiowano – wklej, gdzie chcesz')
  else if (r === 'failed') msg.value = t('Nie udało się udostępnić')
}
function edit() { router.push('/workout/' + s.value.id) }
// the end time can be fixed by hand (unknown on older workouts edited after the fact)
async function fixEnd() {
  const e = endOf(s.value), hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
  const r = await ask({ icon: createOutline, title: 'Godzina końca', message: 'Start: ' + hhmm(s.value.started), input: { type: 'time', value: e ? hhmm(e) : '' },
    buttons: [{ text: 'Zapisz', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role === 'ok' && r.value && !setEnded(s.value, r.value)) state.flash = t('Ta godzina nie pasuje do startu treningu')
}
const ionRouter = useIonRouter()
function goBack() { if (ionRouter.canGoBack()) ionRouter.back(); else ionRouter.navigate('/tabs/history', 'back', 'replace') }
async function del() {
  const x = s.value; if (!x) return
  const { role } = await ask({ icon: trashOutline, title: 'Usunąć trening?', message: `${plan.value.name}, ${fmtDate(x.date)}. Tego nie da się cofnąć.`,
    buttons: [{ text: 'Usuń trening', role: 'destructive', kind: 'danger' }, { text: 'Anuluj', role: 'cancel' }] })
  if (role !== 'destructive') return
  goBack()
  setTimeout(() => remove(x.id), 350) // after the page has left, so it never shows "Nie ma takiego treningu"
}
const fmtShortDay = computed(() => s.value ? new Date(s.value.date + 'T12:00').toLocaleDateString(LOC(), { weekday: 'short', day: 'numeric', month: 'short' }) : '')

</script>

<style scoped>
.grid .tm { position: relative; border: 0; background: none; font: inherit; color: inherit; text-align: inherit; display: block; }
.grid .tm-ed { position: absolute; top: 0; right: 4px; font-size: 13px; color: var(--app-muted); }
.share { margin: 22px 16px 0; width: calc(100% - 32px); background: var(--c, var(--accent)); color: #fff; font-weight: 700; }
.txt-share { margin: 10px 16px 0; width: calc(100% - 32px); }
.share ion-icon, .txt-share ion-icon { font-size: 20px; }
.share-msg { text-align: center; color: var(--app-muted); font-size: 14px; margin: 10px 0 0; }
.hero { display: flex; align-items: center; gap: 14px; background: color-mix(in srgb, var(--c) 14%, var(--app-card)); }
.plan-ico.big { --c: inherit; width: 52px; height: 52px; font-size: 18px; border-radius: 15px; flex: none; }
.hero .plan-ico.big { background: var(--app-card); } /* on the plan-tinted card the tinted tile vanished */
.hero-txt { flex: 1; min-width: 0; }
.hero h1 { margin: 0; font-size: 24px; font-weight: 800; letter-spacing: -.4px; }
.hero p { margin: 2px 0 0; color: var(--app-muted); font-size: 14px; }
.hero .live { color: var(--c-ink, var(--c)); font-weight: 600; }
.hero .dl { color: #0a84ff; font-weight: 600; }
.vs { margin: 6px 0 0; font-size: 13px; color: var(--app-muted); }
.vs.over, .vs.own { color: #c77700; }
.ion-palette-dark .vs.over, .ion-palette-dark .vs.own { color: #ffb340; }
.vs.ok { color: var(--app-ok); }
.hero .org { display: flex; align-items: center; gap: 4px; font-size: 13px; }
.hero .org ion-icon { flex: none; font-size: 14px; }
.hero .org.live ion-icon { color: var(--app-ok); }
.hero .org.later, .hero .org.edited { color: #c77700; }
.ion-palette-dark .hero .org.later, .ion-palette-dark .hero .org.edited { color: #ffb340; }
.hero-map { width: 74px; flex: none; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); row-gap: 14px; padding: 14px 4px; }
.grid > div, .grid > .tm { padding: 0 8px; min-width: 0; }
.grid > :not(:nth-child(4n + 1)) { border-left: 0.5px solid var(--app-line); }
.grid small { display: block; font-size: 12px; color: var(--app-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.grid b { display: block; font-size: 19px; font-weight: 700; letter-spacing: -.3px; margin-top: 2px; white-space: nowrap; }
.grid b i { font-style: normal; font-size: 12px; color: var(--app-muted); font-weight: 600; }
.card-title { font-size: 15px; font-weight: 600; margin-bottom: 8px; display: flex; justify-content: space-between; }
.muted { color: var(--app-muted); font-weight: 500; font-size: 13px; }
.note { margin: 0 22px 12px; color: var(--app-muted); font-size: 13px; line-height: 1.4; }
.section-title { margin: 18px 22px 8px; }
.exs { padding-top: 4px; padding-bottom: 4px; }
.ex { padding: 11px 0; }
.ex + .ex { border-top: 0.5px solid var(--app-line); }
.ex-head { display: flex; align-items: baseline; gap: 8px; justify-content: space-between; }
.ex-chev { font-size: 14px; color: var(--app-faint); margin-left: 4px; vertical-align: -2px; }
.ex-head b { font-size: 15px; font-weight: 600; line-height: 1.3; }
.ex.skip b { color: var(--app-muted); }
.pr { flex: none; font-size: 11px; font-weight: 800; letter-spacing: .4px; color: #fff; background: #ff9f0a; border-radius: 6px; padding: 2px 6px; }
.diff { flex: none; font-size: 13px; font-weight: 600; color: var(--app-muted); }
.diff.up { color: var(--app-ok); }
.diff.down { color: var(--app-bad); }
.sets { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
.set { font-size: 14px; font-weight: 600; background: color-mix(in srgb, var(--c) 13%, transparent); color: var(--ion-text-color); border-radius: 8px; padding: 4px 9px; }
.skipped { color: var(--app-faint, var(--app-muted)); font-size: 14px; }
.edit-btn { margin: 4px 16px 24px; width: calc(100% - 32px); background: var(--accent); color: var(--on-accent, #fff); }
.edit-btn ion-icon { font-size: 20px; }
.del-btn { margin: -12px 16px 28px; width: calc(100% - 32px); background: color-mix(in srgb, var(--app-bad) 12%, var(--app-card)); color: var(--app-bad); }
.del-btn ion-icon { font-size: 20px; }
.sh-header ion-toolbar { --background: var(--app-bg, var(--ion-background-color)); --border-width: 0 !important; --min-height: 56px; }
.sh-header::after { display: none; }
.sh-bar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 6px 14px; }
.sh-title { text-align: center; display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
.sh-title b { font-size: 17px; font-weight: 700; letter-spacing: -.3px; }
.sh-title span { font-size: 13px; color: var(--app-muted); font-weight: 500; margin-top: 1px; }
.sh-right { display: flex; justify-content: flex-end; gap: 10px; }
.rb { width: 38px; height: 38px; border-radius: 50%; border: 0; display: grid; place-items: center; padding: 0;
  background: var(--app-card); color: var(--ion-text-color); box-shadow: 0 1px 3px rgba(0,0,0,.08); font-size: 20px; }
.rb ion-icon { font-size: 21px; }
.rb.tint { background: color-mix(in srgb, var(--c) 18%, var(--app-card)); color: var(--c-ink, var(--c)); }
.rb.danger { background: color-mix(in srgb, var(--app-bad) 14%, var(--app-card)); color: var(--app-bad); }
.empty { color: var(--app-muted); text-align: center; padding: 28px; }
.pad-b { padding-bottom: 28px; }
.snote { margin: 3px 0 2px; font-size: 13px; color: var(--app-muted); white-space: pre-line; }
.snote::before { content: '✎ '; color: #c99a00; }
</style>
