<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }" aria-hidden="true"><span>Profil</span></div>
    <ion-content :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head with-gear">
        <h1 class="t-large">Profil</h1>
        <button class="gear press" aria-label="Ustawienia" @click="router.push('/settings')">
          <ion-icon :icon="settingsOutline" /><span v-if="backupWarn" class="dot-warn"></span>
        </button>
      </header>
      <div class="page">

        <!-- who: read-only here; changes go through Edytuj profil (one form, later checked by the server) -->
        <section class="tab-banner me" :style="{ '--c': avColor }">
          <span class="avatar" :style="{ background: avColor }">
            <template v-if="account.nick">{{ initials(account.nick) }}</template><ion-icon v-else :icon="person" />
          </span>
          <b class="nick" :class="{ empty: !account.nick }">{{ account.nick || 'Bez nazwy' }}</b>
          <span v-if="account.username" class="handle">@{{ account.username }}</span>
          <span v-if="info.gym" class="gym"><ion-icon :icon="locationOutline" /> {{ info.gym }}</span>
          <span class="since">{{ since ? 'Trenujesz od ' + since : 'Pierwszy trening przed Tobą' }}</span>
          <button class="edit-btn press" @click="router.push('/profile/edit')">Edytuj profil</button>
        </section>

        <!-- the body at a glance: what the last 4 weeks trained (details: Postępy → Ciało) -->
        <template v-if="body">
          <h3 class="grp-h">Twoje ciało · 4 tygodnie</h3>
          <button class="card body-card press" @click="openBody">
            <div class="bc-map"><BodyMap :main="body.main" :help="body.help" :style="{ '--c': avColor }" /></div>
            <div class="bc-txt">
              <span v-if="body.top.length" class="bc-k">Najmocniej</span>
              <b v-if="body.top.length"><template v-for="(m, i) in body.top" :key="m">{{ i ? ', ' : '' }}<span>{{ m }}</span></template></b>
              <span v-if="body.low.length" class="bc-k">Mało</span>
              <b v-if="body.low.length" class="low"><template v-for="(m, i) in body.low" :key="m">{{ i ? ', ' : '' }}<span>{{ m }}</span></template></b>
              <span class="bc-more">Serie na partię <ion-icon :icon="chevronForward" /></span>
            </div>
          </button>
        </template>

        <template v-if="aboutRows.length">
          <h3 class="grp-h">O mnie</h3>
          <div class="ios-group about-me">
            <div v-for="r in aboutRows" :key="r.t" class="row info-row">
              <ion-icon :icon="r.i" class="ri" />
              <div class="grow"><b>{{ r.t }}</b></div>
              <span class="val">{{ r.v }}</span>
            </div>
          </div>
        </template>
        <button v-if="aboutRows.length < 2" class="card fill press" @click="router.push('/profile/edit')">
          <ion-icon :icon="sparklesOutline" class="fill-ico" />
          <div class="grow"><b>Uzupełnij profil</b><span>Doświadczenie, cel, siłownia, wzrost</span></div>
          <ion-icon :icon="chevronForward" class="chev" />
        </button>

        <h3 class="grp-h">Konto</h3>
        <button class="card acc-card press" @click="router.push('/settings/account')">
          <span class="acc-ico"><ion-icon :icon="cloudOutline" /></span>
          <div class="grow">
            <b>Konto lokalne</b>
            <span>Załóż konto, żeby mieć treningi na każdym telefonie.</span>
          </div>
          <span class="soon">Wkrótce</span>
        </button>
        <h3 class="grp-h">Aplikacja</h3>
        <div class="ios-group app-rows">
          <button class="row press set-row" @click="router.push('/settings')">
            <span class="sq" style="--c: #8e8e93"><ion-icon :icon="settingsOutline" /></span>
            <div class="grow"><b>Ustawienia</b><span>Wygląd, trening, język, kopia zapasowa</span></div>
            <span v-if="backupWarn" class="dot-warn"></span>
            <ion-icon :icon="chevronForward" class="chev" />
          </button>
        </div>
        <p class="section-foot">ID konta {{ shortId }}</p>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup>
import { useScrolled } from '../useScrolled'
import { computed } from 'vue'
import { IonPage, IonContent, IonIcon, useIonRouter } from '@ionic/vue'
import { chevronForward, settingsOutline, person, ribbonOutline, personOutline, flagOutline, locationOutline, resizeOutline, sparklesOutline, cloudOutline } from 'ionicons/icons'
import { LOC } from '../i18n'
import { doneSessions, ui, state } from '../store'
import BodyMap from './BodyMap.vue'
import { muscleWeek } from '../stats'
import { MUSCLE_NAMES } from '../muscles'
import { cloud } from '../cloud'
import { account, initials, LEVELS, FOCUS, SEXES, AVATAR_COLORS, focusNow } from '../account'

const { scrolled, onScroll } = useScrolled()
// sets a week per muscle over the last 4 weeks: lit like Postępy → Ciało (10+ main, 4–10 helping),
// plus the two most trained and up to two big parts that got little; hidden without a workout in that time
const BIG = ['chest', 'lats', 'upperback', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'abs']
const body = computed(() => {
  void state.sessions
  const recent = doneSessions().some(s => s.date >= new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10))
  if (!recent) return null
  const w = muscleWeek(28), k = Object.keys(w)
  const name = m => MUSCLE_NAMES[m]
  const top = k.filter(m => w[m] >= 4).sort((a, b) => w[b] - w[a]).slice(0, 2).map(name)
  const low = BIG.filter(m => (w[m] || 0) < 4).sort((a, b) => (w[a] || 0) - (w[b] || 0)).slice(0, 2).map(name)
  return { main: k.filter(m => w[m] >= 10), help: k.filter(m => w[m] >= 4 && w[m] < 10), top, low }
})
function openBody() { ui.ptab = 'body'; try { sessionStorage.setItem('ptab', 'body') } catch {} router.push('/tabs/progress') }
const router = useIonRouter()
const longDate = d => new Date(d).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' })
const since = computed(() => { const l = doneSessions(); return l.length ? longDate(l[l.length - 1].date) : '' })
const info = computed(() => account.info || {})
const avColor = computed(() => info.value.color || AVATAR_COLORS[0])
const shortId = computed(() => (account.uid || '').replace(/-/g, '').slice(0, 8).toUpperCase())
const backupWarn = computed(() => cloud.token && cloud.error && cloud.error !== 'Brak połączenia')
const aboutRows = computed(() => [
  { t: 'Płeć', i: personOutline, v: SEXES.find(x => x.v === info.value.sex)?.t },
  { t: 'Doświadczenie', i: ribbonOutline, v: LEVELS.find(l => l.v === info.value.level)?.t },
  { t: 'Cel treningowy', i: flagOutline, v: FOCUS.find(f => f.v === (info.value.focus || focusNow()))?.t },
  { t: 'Wzrost', i: resizeOutline, v: info.value.height ? info.value.height + ' cm' : '' }
].filter(r => r.v))
</script>

<style scoped>
.big-head.with-gear { position: relative; }
.big-head.with-gear::after { display: none; }
.gear { position: absolute; right: 16px; bottom: 10px; width: 40px; height: 40px; border-radius: 50%; border: 0; display: grid; place-items: center; font-size: 22px;
  background: var(--app-card); color: var(--ion-text-color); }
.gear .dot-warn { position: absolute; top: 4px; right: 4px; }
.grp-h { margin: 24px 20px 8px; font-size: 15px; font-weight: 600; letter-spacing: -.1px; color: var(--app-muted); }
.me { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 24px 16px 16px; }
.avatar { width: 88px; height: 88px; border-radius: 50%; display: grid; place-items: center; color: #fff; font-size: 32px; font-weight: 800; letter-spacing: .5px; font-family: var(--num-font); }
.avatar > ion-icon { font-size: 42px; }
.nick { margin-top: 12px; max-width: 100%; font-size: 26px; font-family: var(--num-font); font-weight: 800; letter-spacing: -.4px; line-height: 1.15; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nick.empty { color: var(--app-muted); }
.handle { margin-top: 2px; font-size: 15px; color: var(--app-muted); }
.gym { display: inline-flex; align-items: center; gap: 4px; margin-top: 6px; font-size: 14px; font-weight: 600; }
.gym ion-icon { color: var(--c); font-size: 15px; }
.since { margin-top: 8px; font-size: 13.5px; color: var(--app-muted); }
.nums { display: grid; grid-template-columns: repeat(3, 1fr); width: 100%; margin-top: 18px; }
.nums > div { display: flex; flex-direction: column; align-items: center; }
.nums > div + div { border-left: .5px solid color-mix(in srgb, var(--ion-text-color) 14%, transparent); }
.nums b { font-size: 22px; font-weight: 800; line-height: 1.1; }
.nums span { font-size: 12px; color: var(--app-muted); margin-top: 2px; }
.edit-btn { width: 100%; margin-top: 18px; padding: 11px; border: 0; border-radius: 12px; font: inherit; font-size: 15px; font-weight: 600;
  background: var(--app-card); color: var(--ion-text-color); }
.info-row { min-height: 48px; }
.app-rows { --inset: 58px; }
.set-row .grow b { display: block; font-size: 16px; font-weight: 500; }
.set-row .grow span { display: block; font-size: 13px; color: var(--app-muted); margin-top: 2px; }
.ri { font-size: 19px; color: var(--app-muted); flex: none; }
.info-row .grow b { font-size: 16px; font-weight: 400; }
.val { font-size: 16px; color: var(--app-muted); }
.fill, .acc-card { display: flex; align-items: center; gap: 12px; width: calc(100% - 32px); margin: 14px 16px 0; padding: 14px 16px; border: 0; text-align: left; font: inherit; color: var(--ion-text-color); }
.fill .grow, .acc-card .grow { flex: 1; min-width: 0; }
.fill b, .acc-card b { display: block; font-size: 16px; font-weight: 600; }
.fill span, .acc-card .grow span { display: block; font-size: 13px; color: var(--app-muted); margin-top: 2px; line-height: 1.3; }
.fill-ico { font-size: 24px; color: var(--accent); flex: none; }
.acc-card { margin-top: 0; }
.acc-ico { width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; font-size: 22px; flex: none; color: var(--accent); background: color-mix(in srgb, var(--accent) 14%, var(--app-card)); }
.soon { flex: none; font-size: 12px; font-weight: 600; color: var(--app-muted); background: var(--app-field); padding: 4px 9px; border-radius: 999px; }
.chev { color: var(--app-faint); font-size: 18px; flex: none; }
.dot-warn { width: 9px; height: 9px; border-radius: 50%; background: var(--app-bad); flex: none; }
.body-card { display: flex; align-items: center; gap: 14px; width: calc(100% - 32px); box-sizing: border-box; padding: 12px 14px; border: 0; text-align: left; font: inherit; color: inherit; }
.bc-map { flex: none; width: 150px; }
.bc-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.bc-k { font-size: 12px; font-weight: 600; color: var(--app-muted); text-transform: uppercase; letter-spacing: .3px; margin-top: 6px; }
.bc-k:first-child { margin-top: 0; }
.bc-txt b { font-size: 15.5px; font-weight: 700; line-height: 1.25; }
.bc-txt b.low { color: var(--app-muted); font-weight: 600; }
.bc-more { margin-top: 10px; font-size: 13.5px; font-weight: 600; color: var(--accent); display: inline-flex; align-items: center; gap: 2px; }
</style>
