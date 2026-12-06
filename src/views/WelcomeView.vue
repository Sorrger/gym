<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="wel">
        <div class="dots" aria-hidden="true"><i v-for="k in 5" :key="k" :class="{ on: step >= k - 1 }"></i></div>

        <!-- 1: language -->
        <section v-if="step === 0" class="st" data-no-tr>
          <img class="logo" src="/icon-192.png" alt="" />
          <h1>Inch Up</h1>
          <p class="lead">Wybierz język · Choose your language</p>
          <button v-for="(l, k) in LANGS" :key="k" class="big press" :class="{ on: cur === k }" @click="pick(k)"><span class="flag">{{ k.toUpperCase() }}</span><b>{{ l.name }}</b></button>
        </section>

        <!-- 2: what interests you (features you don't want stay off) -->
        <section v-else-if="step === 1" class="st">
          <h1>Co Cię interesuje?</h1>
          <p class="lead">Zaznacz, czego chcesz używać. Resztę schowam – zmienisz to później w Ustawieniach.</p>
          <div class="fld"><span>Jednostki ciężaru</span>
            <div class="seg3 units"><button v-for="u in ['kg', 'lb']" :key="u" class="press" :class="{ on: prefs.units === u }" @click="setPref('units', u)">{{ u }}</button></div>
          </div>
          <div class="ints">
            <template v-for="f in FEATS" :key="f.k">
              <button class="int press" role="switch" :aria-checked="want[f.k]" @click="want[f.k] = !want[f.k]">
                <div class="grow"><b>{{ f.t }}</b><span>{{ f.d }}</span></div>
                <span class="sw-t" :class="{ on: want[f.k] }"><i></i></span>
              </button>
              <div v-if="f.k === 'plates' && want.plates" class="int-sub"><PlatesPick /></div>
            </template>
          </div>
        </section>

        <!-- 3: account -->
        <section v-else-if="step === 2" class="st">
          <h1>Twoje konto</h1>
          <p class="lead">Dane zostają na tym telefonie. Logowanie i kopia w chmurze – wkrótce.</p>
          <label class="fld"><span>Nick</span><input v-model="nick" maxlength="24" placeholder="np. Kuba" autocomplete="nickname" /></label>
          <div class="fld"><span>Płeć (sylwetka w apce, opcjonalnie)</span>
            <div class="seg3 units"><button v-for="o in SEXES" :key="o.v" class="press" :class="{ on: sex === o.v }" @click="sex = sex === o.v ? '' : o.v">{{ o.t }}</button></div>
          </div>
          <div class="fld"><span>Twój cel</span>
            <div class="seg3"><button v-for="g in FOCUS" :key="g.v" class="press" :class="{ on: goal === g.v }" @click="goal = g.v">{{ g.t }}</button></div>
          </div>
          <template v-if="want.weightOn">
          <label class="fld"><span>Waga dziś ({{ wu() }}, opcjonalnie)</span><input v-model="kg" v-num:decimal="0.1" placeholder="np. 82,5" /></label>
          </template>
          <div class="or"><span>albo</span></div>
          <button class="soc press" @click="soon('Google')"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285f4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34a853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#fbbc05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z"/><path fill="#ea4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 5.9 12 5.9z"/></svg>Kontynuuj z Google<small>wkrótce</small></button>
          <button class="soc press" @click="soon('Apple')"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.5 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9a4.9 4.9 0 0 0-4.1 2.5c-1.8 3.1-.5 7.6 1.3 10.1.8 1.2 1.8 2.6 3.1 2.5 1.3 0 1.7-.8 3.3-.8s2 .8 3.3.8c1.4 0 2.2-1.2 3-2.4a10 10 0 0 0 1.4-2.8 4.3 4.3 0 0 1-2.7-4.2zM13.9 5.2c.7-.8 1.2-2 1-3.2-1 .1-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3.1 1.1.1 2.2-.6 2.9-1.4z"/></svg>Kontynuuj z Apple<small>wkrótce</small></button>
        </section>

        <!-- 4: the training plan: picked for me (short interview), a ready one, or my own -->
        <section v-else-if="step === 3" class="st">
          <h1>Twój plan</h1>
          <p class="lead">Jak chcesz zacząć?</p>
          <div class="how3">
            <button v-for="o in HOW" :key="o.v" class="big how press" :class="['how-' + o.v, { on: how === o.v }]" @click="how = o.v">
              <span class="flag">{{ o.i }}</span><div class="grow"><b>{{ o.t }}</b><small>{{ o.s }}</small></div>
            </button>
          </div>
          <ProgramPicker v-if="how === 'suggest' || how === 'list'" v-model="choice" :start="how" hide-tabs basic :goal="goal" class="wel-pp" />
          <p v-else-if="how === 'own'" class="own-note">Zaczniesz od planu podstawowego ({{ planNames }}) i od razu przejdziesz do edycji – zmienisz nazwy, ćwiczenia, serie i dni.</p>
          <p class="later">Plan zmienisz później w każdej chwili: Trening → Edytuj plan.</p>
        </section>

        <!-- 5: ready -->
        <section v-else class="st">
          <h1>{{ nick ? 'Gotowe, ' + nick + '!' : 'Gotowe!' }}</h1>
          <p class="lead">{{ readyText }}</p>
          <div class="tips">
            <p><b>Podpowiedzi</b> – apka sama mówi, kiedy dodać ciężar.</p>
            <p><b>Ustawienia</b> – Profil → Ustawienia: zasady progresji, lżejszy tydzień, motyw, język.</p>
            <p><b>Bez internetu</b> – wszystko działa na siłowni bez zasięgu.</p>
          </div>
          <p class="legal-note">Apka nie zastępuje lekarza ani trenera – przy bólu przerwij ćwiczenie. Zaczynając, akceptujesz
            <a href="#/legal/terms">Regulamin</a> i <a href="#/legal/privacy">Politykę prywatności</a>.</p>
        </section>

        <div class="foot">
          <button v-if="step > 0" class="back press" @click="step--">Wstecz</button>
          <button class="next press" @click="next">{{ step === 4 ? 'Zaczynamy' : 'Dalej' }}</button>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { IonPage, IonContent, useIonRouter } from '@ionic/vue'
import { lang, setLang, LANGS } from '../i18n'
import { setNick, setPref, setInfo, setFocus, SEXES, FOCUS } from '../account'
import { setWeight } from '../weight'
import { iso } from '../store'
import { PLAN } from '../plan'
import PlatesPick from './settings/PlatesPick.vue'
import ProgramPicker from './ProgramPicker.vue'
import { savePlan } from '../customPlan'
import { planData, buildDays } from '../programs'
import { ask } from '../dialog'
import { prefs } from '../prefs'
import { wu, fromU } from '../units'
import { parseKg } from '../weightQuick'

const router = useIonRouter()
const step = ref((() => { try { return +sessionStorage.getItem('welStep') || 0 } catch { return 0 } })())
const cur = ref(lang)
const nick = ref(''), goal = ref('fat'), kg = ref(''), sex = ref('')
// interview: new users choose the features; what they don't want is switched off (Ustawienia can bring it back)
const FEATS = [
  { k: 'weightOn', t: 'Waga i sylwetka', d: 'Zapisywanie wagi, tempo, cel' },
  { k: 'coach', t: 'Podpowiedzi trenera', d: 'Ile dźwignąć dziś, kiedy dodać ciężar' },
  { k: 'restTimer', t: 'Minutnik przerwy', d: 'Odlicza przerwę po każdej serii' },
  { k: 'warmup', t: 'Rozgrzewka', d: 'Serie rozgrzewkowe przy sztandze' },
  { k: 'plates', t: 'Talerze na stronę', d: 'Przy sztandze: co założyć na każdą stronę gryfu' },
  { k: 'rir', t: 'Zapas powtórzeń', d: 'Ile zostało do upadku – dla dokładniejszych podpowiedzi' },
  { k: 'deload', t: 'Lżejszy tydzień', d: 'Co kilka tygodni lżej, żeby odpocząć' },
  { k: 'setTypes', t: 'Rodzaje serii', d: 'Rozgrzewkowa, drop set, do upadku' }]
const want = reactive({ weightOn: true, coach: true, restTimer: true, warmup: true, plates: false, rir: false, deload: true, setTypes: false })
const planNames = computed(() => PLAN.filter(p => !p.hidden).map(p => p.name).join(', '))
const HOW = [{ v: 'suggest', i: '✦', t: 'Dobierz plan za mnie', s: 'kilka pytań: dni, doświadczenie, przerwa, cel' },
  { v: 'list', i: '☰', t: 'Wybiorę gotowy plan', s: 'FBW, Góra/Dół, PPL, 5×5…' },
  { v: 'own', i: '✎', t: 'Stworzę własny', s: 'swoje treningi i ćwiczenia' }]
const how = ref('suggest'), choice = ref(null)
const ready = computed(() => (how.value === 'own' ? null : choice.value?.program?.plan ? choice.value : null))
const readyText = computed(() => ready.value
  ? 'Twój plan: ' + ready.value.program.name + ' – ' + buildDays(ready.value.program, ready.value.opts).days.map(d => d.name).join(', ') + '. Apka podpowie, który trening dziś i ile dźwignąć.'
  : how.value === 'own' ? 'Za chwilę otworzę edycję planu – ułóż go po swojemu.' : 'Na start masz plan podstawowy: ' + planNames.value + '. Zmienisz go w Trening → Edytuj plan – ćwiczenia, dni, ile chcesz treningów.')

// another language than the page has now → reload into it (texts are translated while the page is built), go on at step 2
function pick(l) {
  cur.value = l
  if (l !== lang) { try { sessionStorage.setItem('welStep', '1') } catch {} setLang(l, true); return }
  setLang(l, false); step.value = 1
}
function soon(p) { ask({ title: 'Logowanie przez ' + p, message: 'Będzie wkrótce. Na razie załóż konto lokalne – dane przeniesiesz później jednym dotknięciem.', buttons: [{ text: 'OK', role: 'ok', kind: 'primary' }] }) }
function next() {
  if (step.value === 0) { pick(cur.value); return }
  if (step.value === 1) {
    setPref('weightOn', want.weightOn); setPref('coach', want.coach ? 'set' : 'off'); setPref('live', want.coach)
    for (const k of ['rir', 'warmup', 'plates', 'restTimer', 'deload', 'setTypes']) setPref(k, want[k])
    step.value = 2; return
  }
  if (step.value === 2) {
    if (nick.value.trim()) setNick(nick.value)
    if (sex.value) setInfo('sex', sex.value)
    if (goal.value) setFocus(goal.value)
    if (want.weightOn) {
      const w = parseKg(kg.value)
      if (w != null) setWeight(iso(new Date()), fromU(w))
    }
    step.value = 3; return
  }
  if (step.value === 3) { step.value = 4; return }
  try { localStorage.setItem('onboarded', '1'); sessionStorage.removeItem('welStep') } catch {}
  // a ready program becomes the phone's own plan (saving reloads the app into it)
  if (ready.value) { savePlan(planData(ready.value.program, ready.value.opts, []), '#/tabs/home'); return }
  router.navigate(how.value === 'own' ? '/plans' : '/tabs/home', 'root', 'replace')
}
</script>

<style scoped>
.wel { min-height: 100%; display: flex; flex-direction: column; padding: calc(env(safe-area-inset-top) + 18px) 22px calc(env(safe-area-inset-bottom) + 18px); }
.dots { display: flex; gap: 6px; justify-content: center; margin-bottom: 18px; }
.dots i { width: 22px; height: 5px; border-radius: 3px; background: var(--app-field); }
.dots i.on { background: var(--accent); }
.st { flex: 1; display: flex; flex-direction: column; }
.logo { width: 92px; height: 92px; border-radius: 22px; margin: 28px auto 10px; box-shadow: 0 10px 30px rgba(var(--accent-rgb), .35); }
h1 { font-size: 32px; font-weight: 800; letter-spacing: -.5px; margin: 8px 0 6px; text-align: center; }
.lead { text-align: center; color: var(--app-muted); font-size: 16px; line-height: 1.4; margin: 0 0 22px; }
.big { display: flex; align-items: center; gap: 14px; padding: 18px; margin-bottom: 12px; border: 2px solid transparent; border-radius: 18px; background: var(--app-card); font: inherit; font-size: 19px; color: inherit; text-align: left; }
.big.on { border-color: var(--accent); }
.flag { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; font-size: 15px; font-weight: 800; color: #fff; background: linear-gradient(145deg, var(--accent-2, var(--accent)), var(--accent)); }
.fld { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.fld > span { font-size: 14px; color: var(--app-muted); font-weight: 600; }
.fld input { font: inherit; font-size: 17px; padding: 13px 14px; border-radius: 12px; border: 0; background: var(--app-card); color: var(--ion-text-color); }
.legal-note { margin-top: 18px; font-size: 13px; line-height: 1.4; color: var(--app-muted); }
.legal-note a { color: var(--accent); }
.seg3.units { grid-template-columns: repeat(2, 1fr); }
.seg3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 3px; border-radius: 12px; background: var(--app-field); }
.seg3 button { border: 0; padding: 10px 4px; border-radius: 9px; font: inherit; font-size: 15px; font-weight: 600; background: none; color: var(--ion-text-color); }
.seg3 button.on { background: var(--app-card); color: var(--accent); box-shadow: 0 1px 4px rgba(0,0,0,.12); }
.or { display: flex; align-items: center; gap: 10px; margin: 6px 0 12px; color: var(--app-muted); font-size: 13px; }
.or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--app-line); }
.soc { display: flex; align-items: center; gap: 10px; padding: 13px 16px; margin-bottom: 10px; border: 0; border-radius: 14px; background: var(--app-card); font: inherit; font-size: 16px; font-weight: 600; color: inherit; }
.soc svg { width: 20px; height: 20px; }
.soc small { margin-left: auto; font-size: 12px; color: var(--app-muted); background: var(--app-field); padding: 3px 8px; border-radius: 999px; font-weight: 600; }
.tips p { background: var(--app-card); border-radius: 14px; padding: 13px 15px; margin: 0 0 10px; font-size: 15px; line-height: 1.4; color: var(--app-muted); }
.tips b { color: var(--ion-text-color); }
.foot { display: flex; gap: 10px; margin-top: 16px; }
.foot button { flex: 1; padding: 16px; border: 0; border-radius: 16px; font: inherit; font-size: 17px; font-weight: 700; }
.next { background: var(--accent); color: #fff; flex: 2 !important; }
.back { background: var(--app-card); color: var(--accent); }
.ints { display: flex; flex-direction: column; background: var(--app-card); border-radius: 16px; overflow: hidden; }
.int { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 0; background: none; font: inherit; color: inherit; text-align: left; }
.int + .int, .int-sub + .int { border-top: 0.5px solid var(--app-line); }
.int .grow { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.int b { font-size: 16px; font-weight: 600; }
.int span { font-size: 13px; color: var(--app-muted); }
.sw-t { width: 51px; height: 31px; border-radius: 999px; background: var(--app-field); position: relative; flex: none; transition: background .2s; }
.sw-t i { position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 6px rgba(0,0,0,.2); transition: transform .2s; }
.sw-t.on { background: #34c759; }
.sw-t.on i { transform: translateX(20px); }
.int-sub { padding: 4px 14px 14px; }
.how3 { display: flex; flex-direction: column; }
.how { padding: 13px 14px; margin-bottom: 8px; font-size: 16px; }
.how .flag { width: 38px; height: 38px; font-size: 18px; border-radius: 11px; }
.how .grow { display: flex; flex-direction: column; }
.how small { font-size: 13px; color: var(--app-muted); font-weight: 400; }
.wel-pp { margin-top: 6px; }
.own-note, .later { font-size: 14px; line-height: 1.4; color: var(--app-muted); margin: 6px 2px; }
.later { margin-top: 14px; text-align: center; }
</style>
