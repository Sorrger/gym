<!-- end-of-workout screen: counts, records of this workout, every exercise with its best set -->
<template>
  <div class="done-screen">
    <div class="done-hero">
      <div class="done-badge"><ion-icon :icon="trophy" /></div>
      <h1>{{ c.n ? 'Trening zrobiony!' : 'Nic nie odhaczone' }}</h1>
      <p>{{ plan.name }} · {{ niceDate }}</p>
      <div class="done-stats">
        <div><b class="num">{{ c.n }}<small>/{{ c.t }}</small></b><span>serii</span></div>
        <div><b class="num">{{ exDone }}<small>/{{ plan.ex.length + (s.extra?.length || 0) }}</small></b><span>ćwiczeń</span></div>
        <div><b class="num">{{ prs.length }}</b><span>{{ prs.length === 1 ? 'rekord' : prs.length % 10 >= 2 && prs.length % 10 <= 4 && (prs.length % 100 < 10 || prs.length % 100 >= 20) ? 'rekordy' : 'rekordów' }}</span></div>
      </div>
    </div>
    <div v-if="prs.length && prefs.recordsOn" class="rec-card">
      <div class="rec-head"><Ico name="trophy" /> {{ prs.length === 1 ? 'Nowy rekord' : 'Nowe rekordy' }}</div>
      <div v-for="r in prs" :key="r.key" class="rec-row">
        <span class="rn">{{ r.name }}<template v-if="r.label"> · {{ r.label }}</template></span>
        <span class="rv num"><b>{{ recVal(r) }}</b><small>{{ recWas(r) }}</small></span>
      </div>
    </div>
    <!-- personal badges this workout reached -->
    <div v-if="newB.length" class="nb-card">
      <div class="nb-head">{{ newB.length === 1 ? 'Nowa odznaka' : 'Nowe odznaki' }}</div>
      <div v-for="e in newB" :key="e.id" class="nb-row"><BadgeIco :ico="e.ico" :c="e.c" :tier="e.tier" :step="e.lbl" size="lg" fresh /><span><b>{{ e.title }}</b><small>{{ e.name }}</small></span></div>
    </div>
    <div class="done-list">
      <div class="done-row" v-for="r in rows" :key="r.key" :class="{ skip: !r.done }">
        <span class="dn">{{ r.name }}<template v-if="r.label"> · {{ r.label }}</template></span>
        <span class="dw num">
          <span v-if="r.pr" class="pr">{{ r.rec.kind === 'r' ? 'REKORD POWT.' : 'REKORD' }}</span>
          {{ !r.done ? 'pominięte' : r.max == null ? 'zrobione' : fmtVal(r.max, r.unit) }}
        </span>
      </div>
    </div>
    <EasyRow v-if="c.n" :s="s" class="sum-easy" />
    <button v-if="c.n && kindOf(s) === 'live'" class="share-btn press" @click="story = true"><ion-icon :icon="imageOutline" /> Obrazek na story</button>
    <StorySheet :open="story" :workout="story ? workoutData(s) : null" @close="story = false" />
    <div class="done-foot">
      <button class="save-btn" @click="emit('save')">{{ c.n ? 'Zapisz trening' : 'Wyjdź bez zapisu' }}</button>
      <button class="back-btn" @click="emit('back')">Wróć do treningu</button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import EasyRow from '../EasyRow.vue'
import StorySheet from '../StorySheet.vue'
import { workoutData } from '../../workoutShare'
import { IonIcon } from '@ionic/vue'
import { trophy, imageOutline } from 'ionicons/icons'
import Ico from '../Ico.vue'
import { LOC } from '../../i18n'
import { entriesOf, fmtVal } from '../../plan'
import { counts } from '../../store'
import { sessionRecords, recVal, recWas } from './records'
import { prefs } from '../../prefs'
import BadgeIco from '../BadgeIco.vue'
import { newWith } from '../../badges'
import { kindOf } from '../../origin'

const props = defineProps({ s: { type: Object, required: true }, plan: { type: Object, required: true } })
const emit = defineEmits(['save', 'back'])
const c = computed(() => counts(props.s))
const niceDate = computed(() => new Date(props.s.date + 'T12:00:00').toLocaleDateString(LOC(), { day: 'numeric', month: 'long' }))
const rows = computed(() => sessionRecords(props.s, entriesOf(props.s.day, props.s)))
const prs = computed(() => rows.value.filter(r => r.pr))
const story = ref(false)
// badge steps this workout reached (the history with it vs without it)
const newB = computed(() => (c.value.n ? newWith(props.s.id) : []))
const exDone = computed(() => new Set(rows.value.filter(r => r.done).map(r => r.ex)).size)
</script>

<style scoped>
.share-btn { display: flex; align-items: center; justify-content: center; gap: 8px; margin: 4px auto 14px; padding: 10px 18px; border: 0; border-radius: 999px; background: var(--app-field); color: var(--ion-text-color); font: inherit; font-size: 15px; font-weight: 600; }
.share-btn ion-icon { font-size: 19px; }
/* the whole screen scrolls (many records / badges); the save button stays pinned at the bottom */
.done-screen { position: absolute; inset: 0; z-index: 100; display: flex; flex-direction: column; color: #fff; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
  background: linear-gradient(170deg, color-mix(in srgb, var(--c) 72%, #fff) 0%, var(--c) 42%, color-mix(in srgb, var(--c) 60%, #000) 100%); }
.done-hero { flex: none; text-align: center; padding: calc(env(safe-area-inset-top, 0px) + 32px) 20px 6px; }
.done-badge { width: 80px; height: 80px; margin: 0 auto 14px; border-radius: 50%; background: rgba(255,255,255,.2);
  display: grid; place-items: center; font-size: 40px; color: #ffd257; animation: pop .45s ease-out; box-shadow: 0 0 0 10px rgba(255,255,255,.08); }
@keyframes pop { 0% { transform: scale(.4); opacity: 0; } 70% { transform: scale(1.1); } 100% { transform: scale(1); opacity: 1; } }
.done-hero h1 { margin: 0; font-size: 30px; font-weight: 700; color: #fff; }
.done-hero p { margin: 4px 0 20px; opacity: .85; font-size: 17px; }
.done-stats { display: grid; grid-template-columns: repeat(3, 1fr); background: rgba(255,255,255,.14); border-radius: var(--r-md); padding: 12px 0; }
.done-stats div + div { border-left: 0.5px solid rgba(255,255,255,.25); }
.done-stats b { display: block; font-size: 26px; font-weight: 700; }
.done-stats small { font-size: 15px; opacity: .7; font-weight: 500; }
.done-stats span { font-size: 13px; opacity: .85; }
.done-list { flex: none; margin: 14px 16px 0; background: rgba(0,0,0,.12);
  border-radius: var(--r-md); padding: 2px 14px; align-self: stretch; }
.done-row { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-top: 0.5px solid rgba(255,255,255,.16); font-size: 15px; }
.done-row:first-child { border-top: 0; }
.done-row.skip { color: rgba(255,255,255,.5); }
.dn { min-width: 0; }
.dw { flex: none; font-weight: 600; display: flex; align-items: center; gap: 6px; }
.pr { font-size: 10px; font-weight: 700; letter-spacing: .5px; background: #ffd257; color: #3b2a00; border-radius: 6px; padding: 2px 6px; }
.nb-card { flex: none; margin: 12px 16px 0; border-radius: var(--r-md); padding: 12px 14px; background: var(--app-card); box-shadow: var(--app-shadow); }
.nb-head { font-size: 13px; font-weight: 700; color: var(--app-muted); text-transform: uppercase; letter-spacing: .4px; margin-bottom: 10px; }
.nb-row { display: flex; align-items: center; gap: 12px; padding: 6px 0 10px; }
.nb-row span { display: flex; flex-direction: column; }
.nb-row b { font-size: 15px; }
.nb-row small { font-size: 13px; color: var(--app-muted); }
.rec-card { flex: none; margin: 14px 16px 0; border-radius: var(--r-md); padding: 12px 14px 6px; color: #3b2a00;
  background: linear-gradient(135deg, #ffe58a, #ffc93c); box-shadow: 0 8px 24px rgba(0,0,0,.18); animation: pop .5s ease-out .15s both; }
.rec-head { display: flex; align-items: center; gap: 7px; font-weight: 800; font-size: 16px; margin-bottom: 4px; }
.rec-head .ico { font-size: 20px; }
.rec-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 7px 0; border-top: 0.5px solid rgba(59,42,0,.15); font-size: 15px; }
.rec-row:first-of-type { border-top: 0; }
.rn { min-width: 0; font-weight: 600; }
.rv { flex: none; text-align: right; display: flex; flex-direction: column; }
.rv b { font-size: 17px; }
.rv small { font-size: 12px; opacity: .7; }
.back-btn { height: 44px; border: 0; background: none; color: rgba(255,255,255,.9); font-size: 17px; }
.done-foot { flex: none; margin-top: auto; position: sticky; bottom: 0; z-index: 2; padding: 14px 16px calc(12px + env(safe-area-inset-bottom, 0px)); display: grid; gap: 4px;
  background: linear-gradient(to bottom, transparent, color-mix(in srgb, var(--c) 60%, #000) 30%); }
.save-btn { height: 54px; border: 0; border-radius: 16px; background: #fff; color: var(--c-ink, var(--c)); box-shadow: 0 8px 24px rgba(0,0,0,.18);
  font-size: 17px; font-weight: 600; }
.save-btn:active { transform: scale(.98); }
@media (prefers-reduced-motion: reduce) { .done-badge, .rec-card { animation: none; } }
</style>
