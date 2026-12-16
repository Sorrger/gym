<template>
  <ion-page>
    <div class="mini-bar" :class="{ on: scrolled }"><button class="mb-back press" @click="goBack" aria-label="Wróć"><ion-icon :icon="chevronBack" /></button><span>Zdjęcia sylwetki</span></div>
    <ion-content ref="content" :fullscreen="true" :scroll-events="true" @ionScroll="onScroll">
      <header class="big-head sub-page">
        <button class="back press" @click="goBack"><ion-icon :icon="chevronBack" /> Postępy</button>
        <h1 class="t-large">Zdjęcia sylwetki</h1>
        <p v-if="!isLocked" class="sub"><ion-icon :icon="lockClosedOutline" /> Tylko na tym telefonie – w kopii tylko tej z hasłem</p>
      </header>
      <div class="page">
        <!-- hidden file pickers, one per pose (on iPhone: camera or photo library) -->
        <input v-for="p in POSES" :key="p.id" :ref="el => (pickers[p.id] = el)" class="picker" :data-pose="p.id" type="file" accept="image/*" @change="picked(p.id, $event)" />

        <!-- add / edit one day -->
        <!-- locked: nothing decoded or shown until Face ID / Touch ID / the phone code -->
        <div v-if="isLocked" class="card locked">
          <div v-if="!lock.pin" class="lk-blur" aria-hidden="true"><i></i><i></i><i></i></div>
          <span class="lk-ico" :class="{ top: lock.pin }"><ion-icon :icon="lockClosedOutline" /></span>
          <PinPad v-if="lock.pin" title="Zdjęcia są zablokowane" :sub="lock.bio ? 'Wpisz PIN albo użyj twarzy / odcisku' : 'Wpisz PIN'" :err="lock.err" :bio="lock.bio" :bio-busy="lock.busy" @done="checkPin" @bio="unlockBio()" />
          <template v-else>
            <b>Zdjęcia są zablokowane</b>
            <p>Odblokuj twarzą albo odciskiem, potem ustaw PIN.</p>
            <button class="btn block primary-btn press lk-go" :disabled="lock.busy" @click="unlockBio()">Odblokuj</button>
            <p v-if="lock.err" class="lk-err">{{ lock.err }}</p>
          </template>
          <button class="lk-reset press" @click="resetLock">Nie pamiętasz PIN-u? Usuń blokadę razem ze zdjęciami</button>
        </div>
        <div v-else-if="form" class="card editor">
          <div class="ed-top">
            <b>{{ form.from ? 'Zdjęcia z ' + fmtDate(form.from) : 'Nowe zdjęcia' }}</b>
            <input class="ed-date" type="date" v-model="form.date" :max="today" aria-label="Data zdjęć" />
          </div>
          <div class="slots">
            <!-- a photo opens full screen; "Zmień" replaces it; an empty slot takes a photo -->
            <div v-for="p in POSES" :key="p.id" class="slot" :class="'slot-' + p.id">
              <button class="slot-main press" @click="slotTap(p.id)">
                <img v-if="slotUrl(p.id)" :src="slotUrl(p.id)" :alt="p.name" />
                <span v-else class="slot-add"><ion-icon :icon="cameraOutline" /></span>
                <small>{{ p.name }}</small>
              </button>
              <button v-if="slotUrl(p.id)" class="slot-chg press" @click="pick(p.id)">Zmień</button>
            </div>
          </div>
          <p v-if="busy" class="ed-note">Zapisuję…</p>
          <p v-else class="ed-note">Puste pole: zrób zdjęcie albo wybierz z galerii. Zdjęcie dotknij, żeby je obejrzeć – „Zmień” podmienia.</p>
          <div class="ed-btns">
            <button class="btn block primary-btn press" @click="done">Gotowe</button>
            <button v-if="form.from" class="btn block danger-btn press" @click="removeDay">Usuń zdjęcia z tego dnia</button>
          </div>
        </div>

        <template v-else>
          <div class="btns"><button class="btn block primary-btn press add-btn" @click="open()"><ion-icon :icon="add" /> Dodaj zdjęcia</button></div>

          <div v-if="!photoDays.length" class="card empty">
            <b>Jak robić zdjęcia, żeby dało się porównać</b>
            <ul><li>to samo miejsce i światło,</li><li>rano, przed jedzeniem,</li><li>ta sama odległość i postawa: przód, bok, tył,</li><li>co 2–4 tygodnie.</li></ul>
          </div>

          <!-- before / after -->
          <div v-if="photoDays.length >= 2" class="card cmp">
            <div class="seg3"><button v-for="p in POSES" :key="p.id" class="press" :class="{ on: pose === p.id }" @click="pose = p.id">{{ p.name }}</button></div>
            <div class="pair">
              <div v-for="(d, k) in [A, B]" :key="k" class="side">
                <select class="when" :value="d.date" @change="pickDate(k, $event)" :aria-label="k ? 'Po' : 'Przed'">
                  <option v-for="x in photoDays" :key="x.date" :value="x.date">{{ fmtShort(x.date) }}</option>
                </select>
                <button v-if="d[pose] && urlOf(d[pose])" class="shot press" @click="view = { id: d[pose], date: d.date, pose }"><img :src="urlOf(d[pose])" :alt="poseName(pose) + ' ' + fmtShort(d.date)" /></button>
                <div v-else class="shot none">brak zdjęcia</div>
                <small class="ctx num">{{ ctxText(d.date) }}</small>
              </div>
            </div>
            <p v-if="diffText" class="diff num">{{ diffText }}</p>
          </div>

          <!-- all days -->
          <div v-if="photoDays.length" class="card days">
            <button v-for="d in [...photoDays].reverse()" :key="d.date" class="day press" @click="open(d)">
              <span class="d-date"><b class="num">{{ fmtShort(d.date) }}</b><small>{{ ago(d.date) }}</small></span>
              <span class="thumbs"><span v-for="p in POSES" :key="p.id" class="th"><img v-if="d[p.id] && urlOf(d[p.id])" :src="urlOf(d[p.id])" :alt="p.name" /></span></span>
              <ion-icon :icon="chevronForward" class="chev" />
            </button>
          </div>
          <div class="ios-group lk-row"><LockRow /></div>
          <p v-if="photoDays.length" class="foot">Usunięcie apki z ekranu głównego kasuje też zdjęcia. Ważne zapisz w Zdjęciach: otwórz zdjęcie → „Zapisz w Zdjęciach”.</p>
        </template>
      </div>
    </ion-content>

    <!-- one photo full screen -->
    <div v-if="view" class="full" @click.self="view = null">
      <img :src="urlOf(view.id)" :alt="poseName(view.pose)" />
      <div class="full-bar">
        <span class="num">{{ poseName(view.pose) }} · {{ fmtDate(view.date) }}</span>
        <button class="press ic" @click="saveOut" aria-label="Zapisz w Zdjęciach"><ion-icon :icon="downloadOutline" /></button>
        <button class="press ic" @click="view = null" aria-label="Zamknij"><ion-icon :icon="close" /></button>
      </div>
    </div>
  </ion-page>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch, watchEffect } from 'vue'
import { lock, locked, unlockBio, checkPin, forgetLock, relock } from '../photoLock'
import PinPad from './PinPad.vue'
import LockRow from './LockRow.vue'
import { IonPage, IonContent, IonIcon, useIonRouter, onIonViewWillLeave } from '@ionic/vue'
import { chevronBack, chevronForward, add, cameraOutline, lockClosedOutline, close, downloadOutline } from 'ionicons/icons'
import { useScrolled } from '../useScrolled'
import { iso, fmtDate, fmtShort, ago } from '../store'
import { ask } from '../dialog'
import { POSES, photoDays, pstate, shrink, addPhoto, delPhotoDay, movePhotoDay, photoUrl, photoBlob, nearest } from '../photos'
import { weights } from '../weight'
import { measures } from '../measures'
import { toU, wu } from '../units'
import { saveFile } from '../files'

const ionRouter = useIonRouter()
const goBack = () => (ionRouter.canGoBack() ? ionRouter.back() : ionRouter.navigate('/tabs/progress', 'back', 'replace'))
const { scrolled, onScroll } = useScrolled()
const content = ref(null)
const today = iso(new Date())
const poseName = id => POSES.find(p => p.id === id)?.name || ''

// object URLs of every photo shown
const isLocked = computed(() => locked())
onIonViewWillLeave(() => { view.value = null; relock() })
onMounted(() => { if (isLocked.value && lock.bio) unlockBio(true) })
// locked again (back after a while in the background) → close the full-screen photo and drop decoded images
watch(isLocked, v => { if (v) { view.value = null; form.value = null; for (const k in urls) { URL.revokeObjectURL(urls[k]); delete urls[k] } } })
async function resetLock() {
  const r = await ask({ icon: 'trash', color: 'var(--app-bad)', title: 'Usunąć blokadę i zdjęcia?', message: 'Bez PIN-u ani twarzy nie pokażę zdjęć. Mogę usunąć blokadę tylko razem ze wszystkimi zdjęciami sylwetki z tego telefonu.', buttons: [{ text: 'Usuń zdjęcia i blokadę', role: 'ok', kind: 'danger' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role !== 'ok') return
  for (const d of [...photoDays.value]) await delPhotoDay(d.date)
  forgetLock()
}
const urls = reactive({})
const urlOf = id => urls[id]
watchEffect(() => { if (isLocked.value) return; for (const d of photoDays.value) for (const p of POSES) if (d[p.id] && !urls[d[p.id]]) photoUrl(d[p.id]).then(u => { if (u) urls[d[p.id]] = u }) })

// editor
const form = ref(null), busy = ref(false), pickers = {}
function open(d) { form.value = { date: d?.date || today, from: d?.date || null }; content.value?.$el?.scrollToTop?.(200) }
const slotUrl = pose => { const id = pstate.days[form.value?.from || form.value?.date]?.[pose]; return id ? urlOf(id) : null }
function slotTap(pose) { const date = form.value?.from || form.value?.date, id = pstate.days[date]?.[pose]; if (id) view.value = { id, date, pose }; else pick(pose) }
function pick(pose) { const el = pickers[pose]; if (el) { el.value = ''; el.click() } }
async function picked(pose, e) {
  const f = /** @type {HTMLInputElement} */ (e.target).files?.[0]; if (!f || !form.value) return
  busy.value = true
  try {
    const date = form.value.date > today ? today : form.value.date
    if (form.value.from && form.value.from !== date) await movePhotoDay(form.value.from, date)
    await addPhoto(date, pose, await shrink(f))
    form.value = { date, from: date }
  } finally { busy.value = false }
}
async function done() {
  const f = form.value
  if (f.from && f.date !== f.from && f.date <= today) await movePhotoDay(f.from, f.date)
  form.value = null
}
async function removeDay() {
  const d = form.value.from
  const r = await ask({ title: 'Usunąć zdjęcia z ' + fmtDate(d) + '?', message: 'Znikną z tego telefonu na zawsze.', buttons: [{ text: 'Usuń', role: 'del', kind: 'danger' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (r.role !== 'del') return
  await delPhotoDay(d); form.value = null
}

// before / after
const pose = ref('front'), aDate = ref(null), bDate = ref(null)
const A = computed(() => photoDays.value.find(d => d.date === aDate.value) || photoDays.value[0] || {})
const B = computed(() => photoDays.value.find(d => d.date === bDate.value) || photoDays.value.at(-1) || {})
const r1 = v => String(Math.round(v * 10) / 10).replace('.', ',')
const near = date => ({ w: nearest(weights.value, date, 3), m: nearest(measures.value.filter(x => x.v.waist), date, 7) })
function ctxText(date) {
  const { w, m } = near(date), out = []
  if (w) out.push(r1(toU(w.kg)) + ' ' + wu())
  if (m) out.push('talia ' + r1(m.v.waist) + ' cm')
  return out.join(' · ')
}
const diffText = computed(() => {
  const a = A.value.date, b = B.value.date; if (!a || !b || a === b) return ''
  const x = near(a), y = near(b), out = []
  const wk = Math.round((Date.parse(b) - Date.parse(a)) / 6048e5)
  if (x.w && y.w) out.push(sign(toU(y.w.kg) - toU(x.w.kg)) + ' ' + wu())
  if (x.m && y.m) out.push('talia ' + sign(y.m.v.waist - x.m.v.waist) + ' cm')
  return (out.length ? out.join(' · ') + ' · ' : '') + (wk ? Math.abs(wk) + ' tyg.' : 'ten sam tydzień')
})
function pickDate(k, e) { const v = /** @type {HTMLSelectElement} */ (e.target).value; if (k) bDate.value = v; else aDate.value = v }
const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + r1(Math.abs(v))

async function saveOut() {
  const b = await photoBlob(view.value.id); if (!b) return
  await saveFile(b, `sylwetka-${view.value.date}-${view.value.pose}.jpg`, b.type || 'image/jpeg')
}
const view = ref(null)
</script>

<style scoped>
.locked { position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 18px 18px 14px; }
.lk-blur { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; width: 100%; margin-bottom: 16px; filter: blur(10px); opacity: .7; }
.lk-blur i { aspect-ratio: 4 / 3; border-radius: 12px; background: linear-gradient(160deg, color-mix(in srgb, var(--accent) 35%, var(--app-field)), var(--app-field)); }
.lk-ico { width: 46px; height: 46px; margin-top: -60px; margin-bottom: 14px; border-radius: 50%; display: grid; place-items: center; background: var(--app-card); box-shadow: var(--app-shadow); color: var(--accent); font-size: 22px; position: relative; }
.lk-ico.top { margin: 0 0 4px; width: 34px; height: 34px; font-size: 18px; box-shadow: none; background: color-mix(in srgb, var(--accent) 14%, transparent); }
.locked b { font-size: 18px; }
.locked p { margin: 4px 0 14px; font-size: 14px; color: var(--app-muted); }
.lk-go { width: 100%; }
.locked .lk-err { margin: 10px 0 0; color: var(--app-bad); }
.lk-reset { margin-top: 14px; border: 0; background: none; font: inherit; font-size: 13px; color: var(--app-muted); text-decoration: underline; }
.lk-row { margin: 12px 16px 0; }
.back { display: inline-flex; align-items: center; gap: 2px; margin: 0 0 10px 10px; padding: 6px 8px; border: 0; background: none; font: inherit; font-size: 17px; color: var(--accent); }
.back ion-icon { font-size: 22px; }
.mb-back { position: absolute; left: 8px; bottom: 4px; width: 36px; height: 36px; border: 0; background: none; color: var(--accent); font-size: 24px; display: grid; place-items: center; pointer-events: auto; }
.mini-bar { pointer-events: none; }
.mini-bar.on .mb-back { pointer-events: auto; }
.page { padding-bottom: 24px; }
.sub { display: flex; align-items: center; gap: 6px; }
.picker { display: none; }
.btns { margin: 4px 16px 14px; }
.btns .btn ion-icon { font-size: 20px; margin-right: 4px; }
.card { margin: 0 16px 14px; }
.empty { padding: 16px; font-size: 15px; line-height: 1.5; }
.empty ul { margin: 6px 0 0; padding-left: 18px; color: var(--app-muted); }
.editor { padding: 14px; }
.ed-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; }
.danger-btn { background: color-mix(in srgb, var(--app-bad) 14%, transparent); color: var(--app-bad); } /* delete ≠ the main button */
.ed-date { border: 0; border-radius: 10px; padding: 7px 10px; font: inherit; background: var(--app-field); color: inherit; }
.slots { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.slot { position: relative; aspect-ratio: 3 / 4; border: 0; border-radius: var(--r-btn); overflow: hidden; padding: 0; background: var(--app-field); color: var(--app-muted); }
.slot img { width: 100%; height: 100%; object-fit: cover; display: block; }
.slot-main { position: absolute; inset: 0; border: 0; padding: 0; background: none; color: inherit; font: inherit; }
.slot-chg { position: absolute; top: 6px; right: 6px; border: 0; border-radius: 999px; padding: 5px 10px; font: inherit; font-size: 12px; font-weight: 700; background: rgba(0, 0, 0, .55); color: #fff; }
.slot-add { position: absolute; inset: 0; display: grid; place-items: center; font-size: 30px; }
.slot small { position: absolute; left: 0; right: 0; bottom: 0; padding: 5px; font-size: 13px; font-weight: 700; color: #fff; background: linear-gradient(transparent, rgba(0, 0, 0, .55)); }
.ed-note { margin: 10px 2px; font-size: 13px; color: var(--app-muted); }
.ed-btns { display: flex; flex-direction: column; gap: 8px; }
.cmp { padding: 12px; }
.seg3 { display: grid; grid-template-columns: repeat(3, 1fr); margin-bottom: 12px; } /* look: theme.css "segmented control" */
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.side { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.when { border: 0; border-radius: 10px; padding: 7px 8px; font: inherit; font-size: 14px; font-weight: 700; background: var(--app-field); color: inherit; }
.shot { aspect-ratio: 3 / 4; border: 0; border-radius: var(--r-btn); overflow: hidden; padding: 0; background: var(--app-field); }
.shot img { width: 100%; height: 100%; object-fit: cover; display: block; }
.shot.none { display: grid; place-items: center; font-size: 13px; color: var(--app-muted); }
.ctx { font-size: 13px; color: var(--app-muted); min-height: 16px; }
.diff { margin: 10px 2px 0; font-size: 14px; font-weight: 700; text-align: center; }
.days { padding: 4px 0; }
.day { display: flex; align-items: center; gap: 12px; width: 100%; border: 0; background: none; color: inherit; padding: 10px 14px; text-align: left; }
.day + .day { border-top: 1px solid var(--app-line); }
.d-date { display: flex; flex-direction: column; min-width: 64px; }
.d-date small { font-size: 12px; color: var(--app-muted); }
.thumbs { flex: 1; display: flex; gap: 6px; }
.th { width: 42px; height: 56px; border-radius: 8px; overflow: hidden; background: var(--app-field); }
.th img { width: 100%; height: 100%; object-fit: cover; display: block; }
.chev { color: var(--app-muted); }
.foot { margin: 0 24px; font-size: 13px; color: var(--app-muted); line-height: 1.4; }
.full { position: fixed; inset: 0; z-index: 30; background: rgba(0, 0, 0, .92); display: flex; flex-direction: column; justify-content: center; padding: env(safe-area-inset-top) 0 env(safe-area-inset-bottom); }
.full img { max-width: 100%; max-height: calc(100% - 70px); object-fit: contain; margin: 0 auto; }
.full-bar { display: flex; align-items: center; gap: 8px; padding: 12px 14px; color: #fff; }
.full-bar span { flex: 1; font-size: 15px; }
.full-bar .ic { width: 44px; height: 44px; padding: 0; border-radius: 50%; display: grid; place-items: center; font-size: 22px; }
.full-bar button { border: 0; border-radius: 10px; padding: 8px 12px; font: inherit; font-size: 14px; font-weight: 600; background: rgba(255, 255, 255, .16); color: #fff; display: flex; align-items: center; }
</style>
