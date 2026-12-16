<!-- First start: one question at a time on a white "sticker", answers are stickers to tap (one) or toggle (several);
     what you've answered gathers at the bottom. "Cofnij" takes the last answer back. Nothing is saved until
     "Zaczynamy" (except the language, which reloads the app, and the weight unit, which the plate picker needs).
     Moving from another phone: "Mam kopię z innego telefonu" loads the backup file instead of the questions
     (everything lives only on the phone – the file is the way over, NOTES "Local only"). -->
<template>
  <ion-page>
    <ion-content class="wel-c" :scroll-y="true">
      <div class="w">
        <div class="w-top">
          <div class="segs" aria-hidden="true"><i v-for="k in dotsN" :key="k" :class="{ on: k <= done.length + 1 }"></i></div>
          <button v-if="canUndo && !restoring" class="undo press" @click="undo"><ion-icon :icon="arrowUndo" /> Cofnij</button>
        </div>

        <!-- a backup file from another phone: plan, settings, workouts, weight… all come from it -->
        <div v-if="restoring" key="restore" class="stage">
          <div class="q">Masz kopię z innego telefonu?<small>Wybierz plik zapisany w Inch Up (Ustawienia → Kopia zapasowa). Treningi, plan, ustawienia i pomiary wczytają się z pliku.</small></div>
          <p v-if="restoreErr" class="r-err" role="alert">{{ restoreErr }}</p>
          <p class="legal">Apka nie zastępuje lekarza ani trenera – przy bólu przerwij ćwiczenie, trenujesz na własne ryzyko. Wczytując kopię, potwierdzasz, że masz co najmniej 16 lat, i akceptujesz
            <a href="#/legal/terms">Regulamin</a> i <a href="#/legal/privacy">Politykę prywatności</a>.</p>
        </div>
        <div v-else-if="step" :key="step.id" class="stage">
          <div v-for="m in intro" :key="m" class="note">{{ m }}</div>
          <div v-if="question" class="q" :data-no-tr="step.id === 'lang' ? '' : null">{{ question }}<small v-if="step.hint">{{ typeof step.hint === 'function' ? step.hint() : step.hint }}</small></div>

          <!-- the suggested plan, as a sticker of its own -->
          <div v-if="card" class="plan-card">
            <span class="pc-k">Twój plan</span>
            <b class="pc-name">{{ card.program.name }}</b>
            <div class="pc-days"><span v-for="d in card.days" :key="d.name">{{ d.name }}</span></div>
            <ul class="pc-why"><li v-for="w in card.why" :key="w">{{ w }}</li></ul>
            <button class="pc-more press" @click="openPlan = !openPlan">{{ openPlan ? 'Schowaj ćwiczenia' : 'Pokaż ćwiczenia' }}</button>
            <div v-if="openPlan" class="pc-ex">
              <div v-for="d in card.days" :key="d.name"><b>{{ d.name }}</b><span v-for="e in d.ex" :key="e[0]">{{ e[0] }} <em class="num">{{ e[1] }}</em></span></div>
            </div>
          </div>

          <div v-if="step.kind === 'pick'" class="st" :class="{ wide: step.cards }" :data-no-tr="step.id === 'lang' ? '' : null">
            <button v-for="o in step.options()" :key="String(o.v)" class="opt press" :class="{ on: picked === o.v }" @click="tap(o)">
              <b>{{ o.t }}</b><small v-if="o.s">{{ o.s }}</small>
            </button>
          </div>
          <div v-else-if="step.kind === 'multi'" class="st">
            <button v-for="o in step.options()" :key="o.v" class="opt tog press" :class="{ on: multi.includes(o.v) }" :aria-pressed="multi.includes(o.v)" @click="flip(o.v)">
              <b>{{ o.t }}</b><small v-if="o.s">{{ o.s }}</small>
            </button>
          </div>
          <form v-else-if="step.kind === 'text' || step.kind === 'number'" class="inp" @submit.prevent="sendText">
            <input v-if="step.kind === 'text'" v-model="text" :placeholder="step.ph" maxlength="24" autocomplete="nickname" enterkeyhint="done" />
            <input v-else v-model="text" v-num:decimal="0.1" :placeholder="step.ph" @blur="onNumBlur" />
          </form>
          <div v-else-if="step.kind === 'plates'" class="plates"><PlatesPick /></div>
          <div v-else-if="step.kind === 'programs'" class="progs">
            <button v-for="p in PROGRAMS" :key="p.id" class="prog press" :class="{ on: picked === p.id }" @click="tap({ v: p.id, t: p.name })">
              <div class="pg-top"><b>{{ p.name }}</b><span class="num">{{ p.days.length > 1 ? p.days.join(' lub ') : p.days[0] }} dni</span></div>
              <small>{{ p.d }}</small>
            </button>
          </div>
          <p v-else-if="step.kind === 'start'" class="legal">Apka nie zastępuje lekarza ani trenera – przy bólu przerwij ćwiczenie, trenujesz na własne ryzyko. Zaczynając, potwierdzasz, że masz co najmniej 16 lat, i akceptujesz
            <a href="#/legal/terms">Regulamin</a> i <a href="#/legal/privacy">Politykę prywatności</a>.</p>
        </div>

        <div class="w-foot">
          <div v-if="given.length" class="given"><span class="g-k">Twoje odpowiedzi</span><div><template v-for="(g, i) in given" :key="i"><b>{{ g }}</b></template></div></div>
          <template v-if="restoring">
            <button class="go press" :disabled="restoreBusy" @click="restoreInput.click()">{{ restoreBusy ? 'Wczytuję…' : 'Wybierz plik kopii' }}</button>
            <button class="skip press" @click="restoring = false; restoreErr = ''">Wróć</button>
          </template>
          <template v-else-if="step?.kind === 'multi'"><button class="go press" @click="sendMulti">{{ multi.length ? step.done : step.none }}</button></template>
          <template v-else-if="step?.kind === 'text' || step?.kind === 'number'">
            <button class="go press" :disabled="!text.trim()" @click="sendText">Dalej</button>
            <button class="skip press" @click="answer(null, step.skip)">{{ step.skip }}</button>
            <button v-if="step.id === 'nick'" class="restore-link press" @click="restoring = true">Mam kopię z innego telefonu</button>
          </template>
          <button v-else-if="step?.kind === 'plates'" class="go press" @click="answer(true, 'Talerze')">Dalej</button>
          <button v-else-if="step?.kind === 'start'" class="go start press" @click="finish">Zaczynamy</button>
        </div>
        <input ref="restoreInput" type="file" accept=".json,.inchup,application/json,application/octet-stream" hidden @change="restoreFile" />
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { acceptTerms } from '../terms'
import { ref, computed, watch, onMounted } from 'vue'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { arrowUndo, downloadOutline, lockClosedOutline } from 'ionicons/icons'
import { lang, setLang, LANGS } from '../i18n'
import { setNick, setPref, setInfo, setFocus, FOCUS, flushAccount } from '../account'
import { setWeight, flushWeights } from '../weight'
import { iso } from '../store'
import PlatesPick from './settings/PlatesPick.vue'
import { savePlan } from '../customPlan'
import { PROGRAMS, PARTS, suggest, buildDays, planData } from '../programs'
import { fromU, wu } from '../units'
import { parseKg } from '../weightQuick'
import { importBackup, importedText, importError } from '../dataTools'
import { ask } from '../dialog'
import { LIMITS } from '../sanitize'

const router = useIonRouter()
// answers by step id; `done` = the order they were given in (for "Cofnij")
const A = ref(/** @type {Record<string, any>} */ ({})), done = ref(/** @type {string[]} */ ([])), labels = ref(/** @type {Record<string, any>} */ ({}))
const FEATS = [
  { v: 'weightOn', t: 'Waga i sylwetka', s: 'waga, kalorie, obwody, zdjęcia' }, { v: 'coach', t: 'Podpowiedzi ciężaru', s: 'kiedy dołożyć' },
  { v: 'restTimer', t: 'Minutnik przerwy', s: 'po każdej serii' }, { v: 'warmup', t: 'Rozgrzewka', s: 'serie przy sztandze' },
  { v: 'deload', t: 'Lżejszy tydzień', s: 'co kilka tygodni' }, { v: 'plates', t: 'Talerze na stronę', s: 'co założyć na gryf' },
  { v: 'rir', t: 'Zapas powtórzeń', s: 'dokładniejsze rady' }, { v: 'setTypes', t: 'Rodzaje serii', s: 'rozgrzewkowa, drop set, do upadku' }]
const FEATS_ON = ['weightOn', 'coach', 'restTimer', 'warmup', 'deload']
const LEVELS = [{ v: 1, t: 'Zaczynam', s: 'do pół roku' }, { v: 2, t: 'Trochę już trenuję', s: 'pół roku – 2 lata' }, { v: 3, t: 'Długo', s: 'ponad 2 lata' }]
const BACK = [{ v: 'none', t: 'Nie, trenuję teraz' }, { v: 'short', t: 'Tak, krótka przerwa', s: 'do 2 miesięcy' }, { v: 'long', t: 'Tak, długa przerwa', s: 'ponad 2 miesiące' }]
const goalOf = f => (f === 'strength' ? 'strength' : f === 'fit' ? 'fit' : 'muscle')
const nick = () => A.value.nick || ''
const dotsN = computed(() => active.value.length)
const sug = () => suggest({ days: A.value.days, level: A.value.level, back: A.value.back, time: A.value.time, goal: goalOf(A.value.goal), parts: A.value.parts || [] })
const planCard = () => { const s = sug(); return { program: s.program, why: s.why, days: buildDays(s.program, s.opts).days } }

// the conversation: each step = what the app says + how you answer; `when` skips steps that don't apply
/** @typedef {{ v: any, t: string, s?: string }} Opt */
/** @type {{ id: string, say: () => any[], hint?: string | (() => string), kind: string, options?: () => Opt[], when?: () => boolean, cards?: boolean, done?: string, none?: string, pre?: string[], ph?: string, skip?: string }[]} */
const STEPS = [
  { id: 'lang', say: () => ['Cześć! Hi!', 'Wybierz język'], hint: 'Choose your language', kind: 'pick', options: () => Object.entries(LANGS).map(([v, l]) => ({ v, t: l.name })) },
  { id: 'nick', say: () => ['Twój nick albo imię?'], hint: 'Tak będę się do Ciebie zwracać. Jestem Inch Up – zapamiętam Twoje ciężary i powiem, kiedy dołożyć.', kind: 'text', ph: 'np. sorrger albo Kuba', skip: 'Pomiń' },
  { id: 'sex', say: () => [nick() ? 'Miło mi, ' + nick() + '!' : 'Jasne, bez imion.', 'Sylwetka w apce: męska czy damska?'], hint: 'Do mapy mięśni i podsumowań.', kind: 'pick', options: () => [{ v: 'm', t: 'Męska' }, { v: 'f', t: 'Damska' }, { v: '', t: 'Wszystko jedno' }] },
  { id: 'goal', say: () => ['Po co przychodzisz na siłownię?'], hint: 'Wybierz jedno – dopasuję podpowiedzi.', kind: 'pick', options: () => FOCUS.map(f => ({ v: f.v, t: f.t, s: f.s })) },
  { id: 'units', say: () => ['W czym liczysz ciężar?'], kind: 'pick', options: () => [{ v: 'kg', t: 'Kilogramy' }, { v: 'lb', t: 'Funty' }] },
  { id: 'feats', say: () => ['Co mam dla Ciebie robić?'], hint: 'Zaznacz, resztę schowam – włączysz ją później w Ustawieniach.', kind: 'multi', options: () => FEATS, done: 'Gotowe', none: 'Nic z tego', pre: FEATS_ON },
  { id: 'plates', when: () => A.value.feats?.includes('plates'), say: () => ['Jakie talerze są na Twojej siłowni?'], hint: 'Policzę z nich, co założyć na stronę.', kind: 'plates' },
  { id: 'weight', when: () => A.value.feats?.includes('weightOn'), say: () => ['Ile dziś ważysz?'], hint: () => 'W ' + wu() + '. Jedna liczba na start – potem sam policzę tempo.', kind: 'number', ph: 'np. 82,5', skip: 'Wpiszę później' },
  { id: 'how', say: () => ['Teraz najważniejsze: plan.'], hint: 'Jak chcesz zacząć?', kind: 'pick', cards: true, options: () => [
    { v: 'suggest', t: 'Dobierz plan za mnie', s: 'kilka szybkich pytań' }, { v: 'list', t: 'Wybiorę gotowy', s: 'FBW, Góra/Dół, PPL, 5×5…' }, { v: 'own', t: 'Ułożę własny', s: 'swoje treningi i ćwiczenia' }] },
  { id: 'days', when: () => A.value.how === 'suggest', say: () => ['Ile dni w tygodniu realnie dasz radę?'], kind: 'pick', options: () => [2, 3, 4, 5, 6].map(v => ({ v, t: String(v) })) },
  { id: 'level', when: () => A.value.how === 'suggest', say: () => ['Jak długo już trenujesz?'], kind: 'pick', options: () => LEVELS },
  { id: 'back', when: () => A.value.how === 'suggest', say: () => ['Wracasz po przerwie?'], kind: 'pick', options: () => BACK },
  { id: 'time', when: () => A.value.how === 'suggest', say: () => ['Ile masz czasu na jeden trening?'], kind: 'pick', options: () => [45, 60, 75, 90].map(v => ({ v, t: v === 90 ? '90+ min' : v + ' min' })) },
  { id: 'parts', when: () => A.value.how === 'suggest', say: () => ['Na czym Ci najbardziej zależy?'], hint: 'Te partie dostaną więcej serii. Możesz wybrać kilka.', kind: 'multi', options: () => PARTS.map(p => ({ v: p.k, t: p.t })), done: 'Gotowe', none: 'Wszystkie po równo', pre: [] },
  { id: 'result', when: () => A.value.how === 'suggest', say: () => [{ card: 'plan' }, 'Mam coś dla Ciebie. Pasuje?'], kind: 'pick', options: () => [{ v: 'take', t: 'Biorę ten plan' }, { v: 'list', t: 'Pokaż inne' }] },
  { id: 'pick', when: () => A.value.how === 'list' || A.value.result === 'list', say: () => ['Wybierz plan'], hint: 'Każdy da się później zmienić.', kind: 'programs' },
  { id: 'end', say: () => [nick() ? 'Gotowe, ' + nick() + '!' : 'Gotowe!'], hint: () => endText(), kind: 'start' }]

function chosen() {
  if (A.value.how === 'own') return null
  if (A.value.pick) return { program: PROGRAMS.find(p => p.id === A.value.pick), opts: {} }
  if (A.value.result === 'take') { const s = sug(); return { program: s.program, opts: s.opts } }
  return null
}
function endText() {
  const c = chosen()
  if (c) return 'Twój plan: ' + c.program.name + '. Na każdym treningu podpowiem, ile dźwignąć. Wszystko zmienisz później.'
  return 'Za chwilę otworzę edytor planu – zacznij od planu podstawowego i zmień, co chcesz.'
}

const active = computed(() => STEPS.filter(s => !s.when || s.when()))
const step = computed(() => active.value.find(s => !(s.id in A.value)))
const canUndo = computed(() => done.value.length > 1)
// what the app says: earlier lines = a small note above the sticker, the last line = the question
const said = computed(() => step.value ? step.value.say() : [])
const intro = computed(() => said.value.slice(0, -1).filter(m => typeof m === 'string'))
const question = computed(() => { const l = said.value[said.value.length - 1]; return typeof l === 'string' ? l : null })
const hasCard = computed(() => said.value.some(m => typeof m === 'object'))
const card = computed(() => (hasCard.value ? planCard() : null))
// answers so far, as small stickers at the bottom (lists become one sticker each)
const given = computed(() => done.value.filter(id => id !== 'lang' && A.value[id] != null && labels.value[id] != null).flatMap(id => (Array.isArray(labels.value[id]) ? labels.value[id] : [labels.value[id]])).slice(-6))
const text = ref(''), multi = ref([]), openPlan = ref(false), picked = ref(null)
watch(() => step.value?.id, () => { multi.value = [...(step.value?.pre || [])]; text.value = ''; picked.value = null; openPlan.value = false }, { immediate: true })
// a tap on a single choice: it lights up, then the next question comes
function tap(o) { if (picked.value != null) return; picked.value = o.v; setTimeout(() => answer(o.v, o.t), 260) }
function answer(v, label) {
  const id = step.value.id
  if (id === 'lang') {
    if (v !== lang) { try { sessionStorage.setItem('welLang', '1') } catch {} setLang(v, true); return }
    setLang(v, false)
  }
  if (id === 'units') setPref('units', v)
  A.value = { ...A.value, [id]: v }; labels.value = { ...labels.value, [id]: label }; done.value = [...done.value, id]
}
function flip(v) { multi.value = multi.value.includes(v) ? multi.value.filter(x => x !== v) : [...multi.value, v] }
function sendMulti() {
  const opts = step.value.options()
  const n = multi.value.length
  // many features would flood "Twoje odpowiedzi": they show as a count
  const label = !n ? step.value.none : step.value.id === 'feats' ? n + (n === 1 ? ' funkcja' : n <= 4 ? ' funkcje' : ' funkcji') : opts.filter(o => multi.value.includes(o.v)).map(o => o.t)
  answer([...multi.value], label)
}
function sendText() {
  const s = text.value.trim(); if (!s) return
  if (step.value.kind === 'number') { const w = parseKg(s); if (w == null) return; answer(w, s + ' ' + wu()); return }
  answer(s, s)
}
// the keypad's "Gotowe" sends a valid weight right away
function onNumBlur() { setTimeout(() => { if (step.value?.kind === 'number' && parseKg(text.value.trim()) != null) sendText() }, 80) }
function undo() {
  const last = done.value[done.value.length - 1]; if (!last || last === 'lang') return
  const a = { ...A.value }; delete a[last]
  // answers of steps that no longer apply go too (e.g. the interview after switching to "gotowy")
  done.value = done.value.slice(0, -1); A.value = a
  for (const id of [...done.value]) if (!active.value.some(s => s.id === id)) { delete A.value[id]; done.value = done.value.filter(x => x !== id) }
}

async function finish() {
  const a = A.value, f = a.feats || []
  if (a.nick) setNick(a.nick)
  if (a.sex) setInfo('sex', a.sex)
  if (a.goal) setFocus(a.goal)
  // "Waga i sylwetka" = the whole body part of the app: weight, calories, circumferences, progress photos
  for (const k of ['weightOn', 'kcalOn', 'measuresOn', 'photosOn']) setPref(k, f.includes('weightOn'))
  setPref('coach', f.includes('coach') ? 'set' : 'off'); setPref('live', f.includes('coach'))
  for (const k of ['rir', 'warmup', 'plates', 'restTimer', 'deload', 'setTypes']) setPref(k, f.includes(k))
  if (a.weight != null && f.includes('weightOn')) setWeight(iso(new Date()), fromU(a.weight))
  try { localStorage.setItem('onboarded', '1'); sessionStorage.removeItem('welLang') } catch {}
  acceptTerms()
  const c = chosen()
  // the streak counts the days a week they said (interview) or the program is made for; = all trainings → "cały plan" (0)
  if (c) { const per = a.days || c.program.per || 0; setPref('streakWeek', per && per !== c.program.plan.length ? per : 0) }
  // a ready program becomes the phone's own plan (saving reloads the app into it): everything above goes to disk first
  if (c) { await Promise.all([flushAccount(), flushWeights()]); await savePlan(planData(c.program, c.opts, [], a.days || c.program.per), '#/tabs/home'); return }
  router.navigate(a.how === 'own' ? '/plans' : '/tabs/home', 'root', 'replace')
}

// moving from another phone: the backup file instead of the questions. Merges into this (empty) phone, so the file's
// plan and settings win (dataTools.importBackup, fresh phone); then straight to Start
const restoring = ref(false), restoreBusy = ref(false), restoreErr = ref(''), restoreInput = ref(null)
async function askPass() {
  const r = await ask({ icon: lockClosedOutline, title: 'Hasło do kopii', message: 'Wpisz hasło, którym zabezpieczono ten plik.', input: { type: 'password', value: '' },
    buttons: [{ text: 'Dalej', role: 'ok', kind: 'primary' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  return r.role === 'ok' ? String(r.value || '') : null
}
async function restoreFile(e) {
  const file = e.target.files?.[0]; e.target.value = ''
  if (!file) return
  restoreErr.value = ''
  if (file.size > LIMITS.file) { restoreErr.value = 'Plik jest za duży'; return }
  restoreBusy.value = true
  try {
    const r = await importBackup(await file.text(), askPass)
    try { localStorage.setItem('onboarded', '1'); sessionStorage.removeItem('welLang') } catch {}
    acceptTerms()
    await Promise.all([flushAccount(), flushWeights()])
    await ask({ icon: downloadOutline, title: 'Kopia wczytana', message: importedText(r), buttons: [{ text: 'Zaczynamy', role: 'ok', kind: 'primary' }] })
    // a plan from the file takes effect after a reload (like savePlan): no hash navigation right before it
    if (r.reload) { history.replaceState(history.state, '', '#/tabs/home'); setTimeout(() => location.reload(), 300); return }
    router.navigate('/tabs/home', 'root', 'replace')
  } catch (err) { if (err?.message !== 'cancel') restoreErr.value = importError(err) }
  finally { restoreBusy.value = false }
}

// back from the language reload: the language is answered already
onMounted(() => {
  let back = false; try { back = !!sessionStorage.getItem('welLang') } catch {}
  if (back) { A.value = { lang }; labels.value = { lang: LANGS[lang]?.name }; done.value = ['lang'] }
})
</script>

<style scoped>
.wel-c { --background: #0b0b0e; }
.w { min-height: 100%; display: flex; flex-direction: column; padding: calc(env(safe-area-inset-top) + 14px) 20px calc(env(safe-area-inset-bottom) + 18px); }
.w-top { display: flex; align-items: center; gap: 12px; min-height: 34px; }
.segs { flex: 1; display: flex; gap: 5px; }
.segs i { flex: 1; height: 6px; border-radius: 3px; background: #26262c; transition: background .3s; }
.segs i.on { background: var(--accent); }
.undo { display: inline-flex; align-items: center; gap: 4px; border: 0; background: none; color: #9a9aa2; font: inherit; font-size: 14px; font-weight: 700; padding: 6px 2px; }

.stage { flex: 1; display: flex; flex-direction: column; padding-top: 26px; animation: in .38s cubic-bezier(.2, .9, .3, 1.2) both; }
@keyframes in { from { opacity: 0; transform: translateY(18px) rotate(1deg); } to { opacity: 1; transform: none; } }
.note { align-self: flex-start; margin: 0 0 12px 6px; padding: 7px 13px; border-radius: 14px; font-size: 15px; font-weight: 700; color: #d8d8de; background: #1d1d22; transform: rotate(1.5deg); }
.q { align-self: flex-start; max-width: 330px; background: #fff; color: #111; border-radius: 28px 28px 28px 8px; padding: 22px 24px;
  font-size: 29px; font-weight: 900; letter-spacing: -.8px; line-height: 1.1; transform: rotate(-2deg); box-shadow: 6px 6px 0 var(--accent); margin: 4px 0 34px; }
.q small { display: block; font-size: 15px; font-weight: 600; color: #666; letter-spacing: 0; line-height: 1.35; margin-top: 8px; }

.st { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; padding: 0 4px; }
.opt { border: 2px solid #2d2d34; background: #1d1d22; color: #fff; border-radius: 999px; padding: 12px 20px; font: inherit; display: flex; flex-direction: column; align-items: center; gap: 1px;
  transition: transform .15s, background .15s, box-shadow .15s; }
.opt b { font-size: 18px; font-weight: 800; letter-spacing: -.2px; }
.opt small { font-size: 12px; font-weight: 600; color: #8e8e93; }
.st .opt:nth-child(6n+1) { transform: rotate(-4deg); } .st .opt:nth-child(6n+2) { transform: rotate(3deg); } .st .opt:nth-child(6n+3) { transform: rotate(-2deg); }
.st .opt:nth-child(6n+4) { transform: rotate(4deg); } .st .opt:nth-child(6n+5) { transform: rotate(-3deg); } .st .opt:nth-child(6n) { transform: rotate(2deg); }
.st .opt.on { background: var(--accent); border-color: var(--accent); color: var(--on-accent, #fff); box-shadow: 4px 4px 0 #fff; transform: rotate(0) scale(1.06); }
.st .opt.on small { color: color-mix(in srgb, var(--on-accent, #fff) 82%, transparent); }
.st.wide { flex-direction: column; align-items: stretch; gap: 14px; }
.st.wide .opt { border-radius: 22px; padding: 16px 20px; align-items: flex-start; }
.st.wide .opt b { font-size: 20px; }
.st.wide .opt:nth-child(odd) { transform: rotate(-1.2deg); } .st.wide .opt:nth-child(even) { transform: rotate(1.2deg); }
.st.wide .opt.on { transform: none; }

.inp input { width: 100%; font: inherit; font-size: 26px; font-weight: 800; letter-spacing: -.4px; padding: 18px 22px; border-radius: 22px; border: 2px solid #2d2d34; background: #1d1d22; color: #fff; transform: rotate(1deg); }
.inp input:focus { outline: none; border-color: var(--accent); box-shadow: 4px 4px 0 var(--accent); }
.inp input::placeholder { color: #55555c; }
.plates { background: #16161a; border: 2px solid #26262c; border-radius: 22px; padding: 14px; transform: rotate(-.6deg); }

/* the suggested plan */
.plan-card { background: #fff; color: #111; border-radius: 24px; padding: 18px 20px; transform: rotate(1.2deg); box-shadow: -6px 6px 0 var(--accent); margin: -10px 4px 28px; }
.pc-k { font-size: 12px; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; color: #8a8a90; }
.pc-name { display: block; font-size: 27px; font-weight: 900; letter-spacing: -.7px; margin-top: 2px; }
.pc-days { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 6px; }
.pc-days span { font-size: 13px; font-weight: 800; padding: 5px 10px; border-radius: 999px; background: #111; color: #fff; }
.pc-why { margin: 6px 0 2px; padding-left: 18px; font-size: 15px; line-height: 1.4; color: #444; }
.pc-why li { margin: 3px 0; }
.pc-more { border: 0; background: none; padding: 6px 0 0; color: var(--accent); font: inherit; font-size: 15px; font-weight: 800; }
.pc-ex { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; font-size: 13px; }
.pc-ex b { display: block; font-size: 14px; }
.pc-ex span { display: block; color: #555; }
.pc-ex em { font-style: normal; color: #111; font-weight: 700; white-space: nowrap; }

.progs { display: flex; flex-direction: column; gap: 12px; }
.prog { border: 2px solid #2d2d34; border-radius: 22px; padding: 14px 16px; background: #1d1d22; color: #fff; font: inherit; text-align: left; display: flex; flex-direction: column; gap: 4px; transition: transform .15s; }
.prog:nth-child(odd) { transform: rotate(-.8deg); } .prog:nth-child(even) { transform: rotate(.8deg); }
.prog.on { border-color: var(--accent); box-shadow: 4px 4px 0 var(--accent); transform: none; }
.pg-top { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.pg-top b { font-size: 17px; font-weight: 800; }
.pg-top span { font-size: 13px; font-weight: 800; color: var(--accent); white-space: nowrap; }
.prog small { font-size: 13px; color: #8e8e93; line-height: 1.35; }
.legal { margin: 0 6px; font-size: 13px; line-height: 1.45; color: #8e8e93; }
.legal a { color: var(--accent); }

.w-foot { display: flex; flex-direction: column; gap: 12px; padding-top: 26px; }
.given { display: flex; flex-direction: column; align-items: flex-end; gap: 7px; }
.g-k { font-size: 12px; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; color: #6c6c73; }
.given div { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
.given b { font-size: 13px; font-weight: 700; padding: 6px 11px; border-radius: 999px; background: #1d1d22; color: #ddd; }
.go { height: 58px; border: 0; border-radius: 999px; background: var(--accent); color: var(--on-accent, #fff); font: inherit; font-size: 18px; font-weight: 800; letter-spacing: -.2px; }
.go:disabled { opacity: .35; }
.go.start { box-shadow: 5px 5px 0 #fff; }
.skip { align-self: center; border: 0; background: none; color: #8e8e93; font: inherit; font-size: 15px; font-weight: 700; padding: 2px 8px; }
.restore-link { align-self: center; border: 0; background: none; color: var(--accent); font: inherit; font-size: 15px; font-weight: 700; padding: 6px 8px; }
.r-err { margin: 14px 6px 0; font-size: 14px; font-weight: 700; color: #ff453a; }
</style>
