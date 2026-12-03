// Own number keypad for numeric fields (weight, kcal, cm, reps…) instead of the phone keyboard.
// A field opts in with the v-num directive: v-num:decimal="0.1" (step for the −/+ keys, optional) or v-num:int.
// The field keeps working with a real keyboard (desktop, tests); on the phone inputmode="none" keeps the
// system keyboard away and NumPad.vue edits the value and sends 'input' events, so v-model works as usual.
import { reactive, watch } from 'vue'
import { prefs } from './prefs'
import { LOC } from './i18n'

export const pad = reactive({ el: /** @type {HTMLInputElement|null} */ (null), mode: 'decimal', step: 0, fresh: true, hasNext: false })

const on = () => prefs.numpadOn !== false

/** @param {HTMLInputElement} el */
function setup(el, mode, step) {
  el.dataset.numpad = mode
  if (step) el.dataset.step = String(step); else delete el.dataset.step
  el.setAttribute('inputmode', on() ? 'none' : mode === 'int' ? 'numeric' : 'decimal')
  el.setAttribute('autocomplete', 'off')
}

export const vNum = {
  mounted(el, b) { if (b.arg) setup(el, b.arg, b.value) },
  updated(el, b) { if (b.arg) setup(el, b.arg, b.value); else if (el.dataset.numpad) { delete el.dataset.numpad; el.setAttribute('inputmode', 'text') } }
}

/** numeric fields in the same screen / dialog, in page order, that can be seen */
function siblings(el) {
  const root = el.closest('.dlg, ion-modal, .ion-page') || document.body
  return /** @type {HTMLInputElement[]} */ ([...root.querySelectorAll('input[data-numpad]')]).filter(x => !x.disabled && x.offsetParent)
}

function open(el) {
  pad.el = el
  pad.mode = el.dataset.numpad || 'decimal'
  pad.step = Number(el.dataset.step) || 0
  pad.fresh = true
  const list = siblings(el)
  pad.hasNext = list.indexOf(el) >= 0 && list.indexOf(el) < list.length - 1
  try { el.select() } catch { /* some types can't select */ }
  document.body.classList.add('np-open')
  // a field taken off the screen (form closed, dialog gone) doesn't always send a blur
  clearInterval(watchGone)
  watchGone = window.setInterval(() => { if (!pad.el || !pad.el.isConnected || !pad.el.offsetParent) closePad() }, 300)
  // keep the field above the keypad
  setTimeout(() => { if (pad.el === el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, 240)
}

let watchGone = 0
export function closePad() {
  clearInterval(watchGone)
  const el = pad.el
  pad.el = null
  document.body.classList.remove('np-open')
  if (el && document.activeElement === el) el.blur()
}

/** @param {string} v */
function write(v) {
  const el = pad.el; if (!el) return
  el.value = v
  el.dispatchEvent(new Event('input', { bubbles: true }))
  try { el.setSelectionRange(v.length, v.length) } catch { /* ignore */ }
}

const SEP = () => (0.5).toLocaleString(LOC()).includes(',') ? ',' : '.'

/** @param {string} k  digit, 'sep' or 'del' */
export function press(k) {
  const el = pad.el; if (!el) return
  let v = pad.fresh ? '' : el.value
  if (k === 'del') v = pad.fresh ? '' : v.slice(0, -1)
  else if (k === 'sep') {
    if (pad.mode === 'int' || /[.,]/.test(v)) return
    v = (v || '0') + SEP()
  } else {
    const dec = v.match(/[.,](\d*)$/)
    if (dec && dec[1].length >= 2) return // two decimals are enough everywhere
    if (v === '0') v = ''
    v += k
  }
  const max = el.maxLength > 0 ? el.maxLength : 7
  if (v.length > max) return
  pad.fresh = false
  write(v)
}

/** −/+ by the field's step */
export function nudge(dir) {
  const el = pad.el; if (!el || !pad.step) return
  const cur = parseFloat((el.value || el.placeholder || '0').replace(',', '.'))
  const n = Math.max(0, Math.round(((isNaN(cur) ? 0 : cur) + dir * pad.step) * 100) / 100)
  const dp = String(pad.step).split('.')[1]?.length || 0
  pad.fresh = false
  write(n.toFixed(dp).replace('.', pad.mode === 'int' ? '' : SEP()))
}

export function next() {
  const el = pad.el; if (!el) return
  const list = siblings(el), i = list.indexOf(el)
  if (i >= 0 && list[i + 1]) list[i + 1].focus()
  else closePad()
}

export function installNumpad() {
  // switching the keypad off/on in Funkcje updates fields that are already on screen
  watch(() => prefs.numpadOn, () => {
    if (!on()) closePad()
    document.querySelectorAll('input[data-numpad]').forEach(el => setup(/** @type {HTMLInputElement} */ (el), /** @type {HTMLInputElement} */ (el).dataset.numpad, /** @type {HTMLInputElement} */ (el).dataset.step))
  })
  document.addEventListener('focusin', e => {
    const el = /** @type {HTMLElement} */ (e.target)
    if (on() && el instanceof HTMLInputElement && el.dataset.numpad) open(el)
    else if (pad.el) closePad()
  })
  // A tap elsewhere blurs the field on touch-down. Closing the keypad right then would shift the layout
  // (dialogs and screens give back the room) and the tap's click would land on something else – so the
  // keypad goes away only after the finger lifts and the click has happened.
  let down = false
  document.addEventListener('pointerdown', () => { down = true }, true)
  const up = () => { down = false; setTimeout(() => { if (pad.el && document.activeElement !== pad.el) closePad() }, 0) }
  document.addEventListener('pointerup', up, true)
  document.addEventListener('pointercancel', up, true)
  document.addEventListener('focusout', e => {
    if (e.target !== pad.el || down) return
    setTimeout(() => { if (pad.el && document.activeElement !== pad.el) closePad() }, 0)
  })
}
