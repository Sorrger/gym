<template>
  <div>
    <!-- live preview: drawn with the app's own colour variables, so every change shows here at once -->
    <div class="pv-wrap">
      <div class="pv" aria-hidden="true">
        <div class="pv-banner"><span class="pv-pill">Dziś</span><b class="num">Push</b><small>7 ćwiczeń · ok. 60 min</small></div>
        <div class="pv-row">
          <div class="pv-card pv-stat"><small>Seria</small><b class="num">6</b><small>tyg.</small></div>
          <div class="pv-card pv-stat"><small>Waga</small><b class="num">82,4</b><small class="pv-acc">−0,4/tydz.</small></div>
        </div>
        <div class="pv-card pv-list">
          <span class="pv-li"><i class="pv-ico"></i><span>Wyciskanie</span><i class="pv-sw on"></i></span>
          <span class="pv-li"><i class="pv-ico"></i><span>Wiosłowanie</span><i class="pv-sw"></i></span>
        </div>
        <span class="pv-btn">Rozpocznij trening</span>
        <div class="pv-tabs"><i></i><i></i><i class="mid"></i><i></i><i></i></div>
      </div>
    </div>

    <!-- the one look everyone starts with: classic skin, Inch Up violet, light/dark like the phone -->
    <button class="card def-look press" :class="{ on: isDef }" @click="!isDef && resetLook()">
      <span class="dl-ico"><ion-icon :icon="isDef ? checkmarkCircle : sparklesOutline" /></span>
      <span class="dl-t"><b>Domyślny wygląd Inch Up</b><small>{{ isDef ? 'Używasz go – taki dostaje każdy na start' : 'Klasyczny, fioletowy, jasny lub ciemny jak telefon – dotknij, żeby wrócić' }}</small></span>
    </button>

    <h3 class="grp-h">Motyw</h3>
    <div class="skins">
      <button v-for="sk in SKINS" :key="sk.id" class="skn press" :class="{ on: (look.skin || 'classic') === sk.id }" @click="applySkin(sk)">
        <span class="sk-mock" :class="'sk-' + sk.id" :style="skMock()"><i class="s-card"><i class="s-dot"></i><i class="s-line"></i></i><i class="s-card short"><i class="s-line"></i></i><i class="s-btn"></i></span>
        <b>{{ sk.name }}<em v-if="sk.id === DEFAULT_LOOK.skin" class="def-tag">domyślny</em></b><small>{{ sk.sub }}</small>
      </button>
    </div>
    <p class="skin-foot">Kolor wybierasz niżej – pasuje do każdego motywu.</p>

    <h3 class="grp-h">Gotowe kolory</h3>
    <div class="themes">
      <button v-for="th in THEMES" :key="th.id" class="th press" :class="{ on: themeOn(th) }" @click="applyTheme(th)">
        <span class="th-mock" :style="thMock(th)"><i class="a"></i><i class="c"></i></span>
        <b>{{ th.name }}</b><em v-if="th.style === DEFAULT_LOOK.style && th.accent === DEFAULT_LOOK.accent" class="def-tag">domyślny</em>
      </button>
    </div>

    <div class="card look">
      <span class="lbl">Tryb</span>
      <div class="seg3">
        <button v-for="m in MODES" :key="m.v" class="press" :class="{ on: look.mode === m.v }" @click="setLook('mode', m.v)">{{ m.t }}</button>
      </div>

      <span class="lbl">Tło</span>
      <div class="styles">
        <button v-for="st in STYLES" :key="st.id" class="st press" :class="{ on: look.style === st.id }" @click="setLook('style', st.id)">
          <span class="mock" :style="mock(st.id)"><i class="m-card"><i class="m-dot"></i><i class="m-line"></i></i><i class="m-card short"><i class="m-line"></i></i></span>
          <b>{{ st.name }}</b><small>{{ st.sub }}</small>
        </button>
      </div>

      <span class="lbl">Kolor akcentu</span>
      <div class="sw">
        <button v-for="a in ACCENTS" :key="a.id" class="press" :class="{ on: look.accent === a.id }" @click="setLook('accent', a.id)" :aria-label="a.name">
          <i :style="{ background: dark ? a.dark : a.light }"></i><small>{{ a.name }}</small>
        </button>
        <label class="own press" :class="{ on: look.accent === 'custom' }">
          <i :style="{ background: look.accent === 'custom' ? 'var(--accent)' : 'conic-gradient(#ff3b30, #ffcc00, #34c759, #0a84ff, #af52de, #ff3b30)' }"></i><small>Własny</small>
          <input type="color" :value="look.custom" @input="e => pickOwn(val(e), true)" @change="e => pickOwn(val(e))" aria-label="Własny kolor" />
        </label>
      </div>

      <span class="lbl tint-l">Kolor w tle <em>{{ tintTxt }}</em></span>
      <input class="tint" type="range" min="0" max="1" step="0.05" :value="tintNow" @input="e => setLook('tint', +val(e), true)" aria-label="Kolor w tle" />

      <span class="lbl">Karty</span>
      <div class="seg3">
        <button v-for="c in CARDS" :key="c.v" class="press" :class="{ on: cardsOf(look) === c.v }" @click="setLook('cards', c.v)">{{ c.t }}</button>
      </div>

      <span class="lbl">Zaokrąglenie</span>
      <div class="seg3">
        <button v-for="r in RADII" :key="r.v" class="press" :class="{ on: look.radius === r.v }" @click="setLook('radius', r.v)">{{ r.t }}</button>
      </div>

      <span class="lbl">Wielkość tekstu</span>
      <div class="seg3 last txt-size">
        <button v-for="z in TEXT_SIZES" :key="z.v" class="press" :class="{ on: (prefs.textSize || 'auto') === z.v }" @click="setTextSize(z.v)">{{ z.t }}</button>
      </div>
      <p class="ts-foot">„Jak telefon” bierze rozmiar z ustawień iPhone'a (Ekran i jasność → Wielkość tekstu).</p>
    </div>

    <p class="section-foot">Wygląd zapisuje się na Twoim koncie – wraca na nowym telefonie i z kopii.</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { prefs } from '../../prefs'
import { setPref } from '../../account'
import { applyTextScale } from '../../a11y'
import { IonIcon } from '@ionic/vue'
import { checkmarkCircle, sparklesOutline } from 'ionicons/icons'
import { look, setLook, setLooks, ACCENTS, STYLES, THEMES, SKINS, CARDS, RADII, surfaces, accentFor, styleOf, cardsOf, isDark, applyTheme, applySkin, themeOn, resetLook, lookIsDefault, DEFAULT_LOOK } from '../../theme'
const MODES = [{ v: 'system', t: 'Jak telefon' }, { v: 'light', t: 'Jasny' }, { v: 'dark', t: 'Ciemny' }]
const dark = computed(() => { void look.mode; return isDark() })
const isDef = computed(() => { void JSON.stringify(look); return lookIsDefault() })
const tintNow = computed(() => look.tint == null ? styleOf(look.style).tint : look.tint)
const tintTxt = computed(() => Math.round(tintNow.value * 100) + ' %')
// a small picture of a background style with the current accent and mode
function mock(id) {
  const l = { ...look, style: id, tint: null }, acc = accentFor(l, dark.value)
  const [bg, card] = surfaces(l, dark.value, acc)
  return { '--bg': bg, '--card': card, '--acc': acc, '--ln': dark.value ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.18)' }
}
// skin tiles use the current colours; the shapes come from the skin's class
function skMock() {
  const acc = accentFor(look, dark.value), [bg, card] = surfaces(look, dark.value, acc)
  return { '--bg': bg, '--card': card, '--acc': acc, '--ink': dark.value ? '#ffffff' : '#111111', '--ln': dark.value ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.18)' }
}
function thMock(th) {
  const d = th.mode === 'dark' || dark.value, l = { ...look, style: th.style, accent: th.accent, tint: null }
  const acc = accentFor(l, d), [bg, card] = surfaces(l, d, acc)
  return { '--bg': bg, '--card': card, '--acc': acc }
}
/** @param {Event} e */
const val = e => /** @type {HTMLInputElement} */ (e.target).value
function pickOwn(v, fast) {
  if (fast) { look.custom = v; if (look.accent !== 'custom') look.accent = 'custom'; setLook('custom', v, true) }
  else setLooks({ accent: 'custom', custom: v })
}
const TEXT_SIZES = [{ v: 'auto', t: 'Jak telefon' }, { v: 'normal', t: 'Normalny' }, { v: 'large', t: 'Większy' }, { v: 'xl', t: 'Największy' }]
function setTextSize(v) { setPref('textSize', v); applyTextScale(v) }
</script>

<style scoped>
.pv-wrap { position: sticky; top: calc(env(safe-area-inset-top) + 48px); z-index: 5; margin: 0 16px 6px; padding: 6px 0 10px; background: var(--app-bg); }
.pv { border-radius: 26px; padding: 12px 12px 0; background: var(--app-bg); overflow: hidden; box-shadow: 0 0 0 1px var(--app-line), 0 8px 24px rgba(0,0,0,.08); display: flex; flex-direction: column; gap: 8px; }
.pv-banner { border-radius: var(--r-lg); padding: 10px 12px; background: color-mix(in srgb, var(--accent) 16%, var(--app-card)); border: var(--app-card-border); box-shadow: var(--app-shadow); display: flex; flex-direction: column; }
.ion-palette-dark .pv-banner { background: color-mix(in srgb, var(--accent) 24%, var(--app-card)); }
.pv-pill { align-self: flex-start; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 99px; background: var(--accent); color: var(--on-accent, #fff); }
.pv-banner b { font-size: 24px; line-height: 1.15; margin-top: 3px; color: var(--accent); }
.pv-banner small { font-size: 11px; color: var(--app-muted); }
.pv-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.pv-card { background: var(--app-card); border-radius: var(--r-md); border: var(--app-card-border); box-shadow: var(--app-shadow); }
.pv-stat { padding: 8px 10px; display: flex; flex-direction: column; }
.pv-stat small { font-size: 10px; color: var(--app-muted); }
.pv-stat b { font-size: 18px; }
.pv-stat .pv-acc { color: var(--accent); font-weight: 600; }
.pv-list { display: flex; flex-direction: column; }
.pv-li { display: flex; align-items: center; gap: 8px; padding: 7px 10px; font-size: 12px; font-weight: 600; }
.pv-li + .pv-li { border-top: .5px solid var(--app-line); }
.pv-li span { flex: 1; }
.pv-ico { width: 18px; height: 18px; border-radius: 5px; background: color-mix(in srgb, var(--accent) 22%, transparent); }
.pv-sw { width: 28px; height: 17px; border-radius: 99px; background: var(--app-field); position: relative; }
.pv-sw::after { content: ''; position: absolute; top: 2px; left: 2px; width: 13px; height: 13px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.25); }
.pv-sw.on { background: var(--accent); }
.pv-sw.on::after { left: 13px; }
.pv-btn { display: block; text-align: center; padding: 9px; border-radius: var(--r-sm); background: var(--accent); color: var(--on-accent, #fff); font-size: 13px; font-weight: 700; }
.pv-tabs { margin: 0 -12px; padding: 8px 18px 10px; display: flex; justify-content: space-between; align-items: center; background: color-mix(in srgb, var(--app-card) 92%, transparent); border-top: .5px solid var(--app-line); }
.pv-tabs i { width: 16px; height: 16px; border-radius: 5px; background: var(--app-faint, #c7c7cc); opacity: .7; }
.pv-tabs i:first-child { background: var(--accent); opacity: 1; }
.pv-tabs i.mid { width: 30px; height: 30px; border-radius: 50%; background: var(--accent); opacity: 1; margin-top: -10px; }

.themes { display: flex; gap: 10px; overflow-x: auto; padding: 2px 16px 12px; scrollbar-width: none; }
.themes::-webkit-scrollbar { display: none; }
.th { flex: none; border: 0; background: none; font: inherit; color: var(--ion-text-color); display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 0; }
.th b { font-size: 12px; font-weight: 600; }
.th-mock { width: 66px; height: 66px; border-radius: 18px; background: var(--bg); position: relative; box-shadow: inset 0 0 0 .5px var(--app-line); }
.th.on .th-mock { box-shadow: 0 0 0 2px var(--app-bg), 0 0 0 4px var(--accent); }
.th-mock .c { position: absolute; left: 9px; right: 9px; bottom: 9px; height: 20px; border-radius: 7px; background: var(--card); }
.th-mock .a { position: absolute; left: 9px; top: 9px; width: 22px; height: 22px; border-radius: 50%; background: var(--acc); }

.skins { display: flex; gap: 10px; overflow-x: auto; padding: 2px 16px 10px; scrollbar-width: none; }
.skins::-webkit-scrollbar { display: none; }
.skn { flex: none; width: 128px; border: 0; border-radius: 16px; padding: 8px; background: var(--app-card); display: flex; flex-direction: column; align-items: flex-start; text-align: left; font: inherit; color: var(--ion-text-color); }
.skn.on { box-shadow: inset 0 0 0 2px var(--accent); }
.skn b { font-size: 14px; margin-top: 8px; }
.def-look { display: flex; align-items: center; gap: 12px; width: calc(100% - 32px); margin: 14px 16px 0; padding: 12px 14px; border: 0; font: inherit; text-align: left; color: var(--ion-text-color); }
.def-look.on { box-shadow: inset 0 0 0 2px var(--accent); }
.dl-ico { flex: none; width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; font-size: 20px; color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, transparent); }
.dl-t { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.dl-t b { font-size: 15px; }
.dl-t small { font-size: 13px; color: var(--app-muted); line-height: 1.3; }
.def-tag { display: inline-block; margin-left: 5px; padding: 1px 6px; border-radius: 999px; font-style: normal; font-size: 10px; font-weight: 700; vertical-align: 1px; color: var(--accent); background: color-mix(in srgb, var(--accent) 15%, transparent); }
.th .def-tag { margin: -3px 0 0; }
.skn small { font-size: 11px; color: var(--app-muted); line-height: 1.25; }
.skin-foot { margin: -2px 20px 10px; font-size: 13px; color: var(--app-muted); }
.sk-mock { width: 100%; height: 84px; border-radius: 10px; background: var(--bg); padding: 9px; display: flex; flex-direction: column; gap: 7px; overflow: hidden; position: relative; }
.s-card { display: flex; align-items: center; gap: 6px; height: 20px; border-radius: 7px; background: var(--card); padding: 0 7px; }
.s-card.short { width: 72%; }
.s-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--acc); flex: none; }
.s-line { height: 4px; flex: 1; border-radius: 2px; background: var(--ln); }
.s-btn { height: 12px; width: 55%; border-radius: 6px; background: var(--acc); margin-top: auto; }
.sk-sticker .s-card { border: 1.5px solid color-mix(in srgb, var(--ink) 20%, transparent); box-shadow: 2.5px 2.5px 0 var(--acc); border-radius: 9px; }
.sk-sticker .s-card:first-child { transform: rotate(-2deg); }
.sk-sticker .s-btn { border-radius: 99px; box-shadow: 2px 2px 0 var(--ink); }
.sk-neon { background: radial-gradient(120% 60% at 50% -10%, color-mix(in srgb, var(--acc) 40%, transparent), transparent 65%), #050508; }
.sk-neon .s-card { background: #111116; border: 1px solid color-mix(in srgb, var(--acc) 55%, transparent); box-shadow: 0 0 10px -2px color-mix(in srgb, var(--acc) 70%, transparent); }
.sk-neon .s-line { background: rgba(255,255,255,.22); }
.sk-neon .s-btn { box-shadow: 0 0 12px color-mix(in srgb, var(--acc) 80%, transparent); }
.sk-glass { background: radial-gradient(60% 50% at 15% 10%, color-mix(in srgb, var(--acc) 60%, transparent), transparent 70%), radial-gradient(50% 50% at 95% 90%, color-mix(in srgb, var(--acc) 40%, transparent), transparent 70%), var(--bg); }
.sk-glass .s-card { background: color-mix(in srgb, var(--card) 50%, transparent); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255,255,255,.45); }
.sk-retro .s-card { border: 1.5px solid var(--ink); box-shadow: 2px 2px 0 var(--ink); border-radius: 3px; }
.sk-retro .s-btn { border-radius: 3px; border: 1.5px solid var(--ink); }
.sk-soft { background: var(--bg); }
.sk-soft .s-card { background: var(--bg); box-shadow: 3px 3px 6px rgba(0,0,0,.18), -3px -3px 6px rgba(255,255,255,.7); border-radius: 9px; }
.ion-palette-dark .sk-soft .s-card { box-shadow: 3px 3px 6px rgba(0,0,0,.7), -2px -2px 5px rgba(255,255,255,.06); }
.sk-sport .s-card { border-left: 3px solid var(--acc); border-radius: 3px; }
.sk-sport .s-btn { transform: skewX(-10deg); border-radius: 3px; }
.sk-dots { background: radial-gradient(circle, var(--ln) 1px, transparent 1.4px) 0 0 / 7px 7px, var(--bg); }
.sk-dots .s-card { border: 1px dashed var(--ln); background: var(--card); }
.sk-dots .s-btn { border-radius: 99px; }
.styles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; }
.st { border: 0; border-radius: var(--r-btn); padding: 8px; background: var(--app-field); display: flex; flex-direction: column; align-items: flex-start; text-align: left; font: inherit; color: var(--ion-text-color); }
.st.on { box-shadow: inset 0 0 0 2px var(--accent); }
.st b { font-size: 14px; margin-top: 7px; }
.st small { font-size: 11px; color: var(--app-muted); }
.mock { width: 100%; height: 58px; border-radius: 9px; background: var(--bg); padding: 7px; display: flex; flex-direction: column; gap: 5px; box-shadow: inset 0 0 0 .5px var(--app-line); }
.m-card { display: flex; align-items: center; gap: 6px; height: 19px; border-radius: 6px; background: var(--card); padding: 0 6px; }
.m-card.short { width: 70%; }
.m-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--acc); flex: none; }
.m-line { height: 4px; flex: 1; border-radius: 2px; background: var(--ln); }

.sw { margin-bottom: 14px; }
.own { position: relative; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 2px 0; color: var(--app-muted); }
.own i { width: 34px; height: 34px; border-radius: 50%; display: block; box-shadow: 0 0 0 2px var(--app-card); }
.own.on i { box-shadow: 0 0 0 2px var(--app-card), 0 0 0 4px var(--ion-text-color); }
.own small { font-size: inherit; }
.own input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; border: 0; padding: 0; }
.tint-l { display: flex !important; justify-content: space-between; }
.tint-l em { font-style: normal; font-variant-numeric: tabular-nums; }
.tint { width: 100%; margin: 2px 0 16px; accent-color: var(--accent); }
.seg3.last { margin-bottom: 0; }
.txt-size { grid-template-columns: repeat(4, 1fr); }
.txt-size button { font-size: 13px; }
.ts-foot { margin: 8px 2px 0; font-size: 12px; color: var(--app-muted); }
</style>
