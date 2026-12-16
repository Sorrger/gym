// Look settings on this phone (Ustawienia → Wygląd): mode, ready themes, background style, accent (or own colour),
// how strongly the background takes the accent, card look and corner size. Kept in localStorage (per device).
import { reactive } from 'vue'

export const ACCENTS = [
  { id: 'violet', name: 'Fiolet', light: '#7346f5', dark: '#9d7dff' },
  { id: 'blue', name: 'Niebieski', light: '#0a7aff', dark: '#409cff' },
  { id: 'teal', name: 'Morski', light: '#0f8f96', dark: '#3cc8cf' },
  { id: 'mint', name: 'Miętowy', light: '#0f9f7a', dark: '#4ad6b0' },
  { id: 'green', name: 'Zielony', light: '#1f9d55', dark: '#34c759' },
  { id: 'yellow', name: 'Złoty', light: '#c98a00', dark: '#ffcc33' },
  { id: 'orange', name: 'Pomarańcz', light: '#ef7200', dark: '#ff9f0a' },
  { id: 'red', name: 'Czerwony', light: '#e5372e', dark: '#ff5a50' },
  { id: 'pink', name: 'Róż', light: '#e0306f', dark: '#ff5c97' },
  { id: 'indigo', name: 'Indygo', light: '#4b4fe0', dark: '#7d82ff' },
  { id: 'graphite', name: 'Grafitowy', light: '#4a4f5a', dark: '#b4bac6' }
]

// background styles: surfaces [background, card, card-2] for light / dark; `tint` = default share of the accent in them
export const STYLES = [
  { id: 'classic', name: 'Klasyczny', sub: 'jak iPhone', light: ['#f2f2f7', '#ffffff', '#f7f7fa'], dark: ['#000000', '#1c1c1e', '#242427'], tint: 0 },
  { id: 'tinted', name: 'Kolorowy', sub: 'tło w kolorze akcentu', light: ['#f2f2f7', '#ffffff', '#f7f7fa'], dark: ['#050506', '#18181b', '#202024'], tint: 0.55 },
  { id: 'graphite', name: 'Grafit', sub: 'szary, matowy', light: ['#dfe0e5', '#f5f5f7', '#eaeaee'], dark: ['#1b1c20', '#2a2b31', '#33343b'], tint: 0 },
  { id: 'contrast', name: 'Czerń', sub: 'AMOLED, mocny kontrast', light: ['#ffffff', '#f1f1f5', '#e7e7ed'], dark: ['#000000', '#101012', '#19191c'], tint: 0, cards: 'line' },
  { id: 'paper', name: 'Papier', sub: 'ciepły, kremowy', light: ['#f3eee4', '#fffcf6', '#f8f2e8'], dark: ['#17140f', '#24201a', '#2d2820'], tint: 0 },
  { id: 'night', name: 'Noc', sub: 'granatowy', light: ['#e8ecf5', '#f9fbff', '#eef2fa'], dark: ['#0a0f1d', '#141b2e', '#1b233a'], tint: 0 },
  { id: 'forest', name: 'Las', sub: 'zielonkawy', light: ['#e7efe9', '#fbfdfb', '#eef4ef'], dark: ['#0b130e', '#152019', '#1c2a21'], tint: 0 }
]

// skins = the design language (shapes, borders, shadows, type); the colours (style + accent) are picked on top.
// The look of each skin lives in theme.css under html[data-skin="…"].
export const SKINS = [
  { id: 'classic', name: 'Klasyczny', sub: 'czysty, jak iPhone' },
  { id: 'sticker', name: 'Naklejki', sub: 'grube ramki, twarde cienie', radius: 'l' },
  { id: 'neon', name: 'Neon', sub: 'ciemny, świecące krawędzie', mode: 'dark' },
  { id: 'glass', name: 'Szkło', sub: 'przezroczyste karty na kolorze' },
  { id: 'retro', name: 'Retro', sub: 'ostre rogi, tusz, maszynopis', radius: 's' },
  { id: 'soft', name: 'Miękki', sub: 'wypukłe karty, delikatne cienie', radius: 'l' },
  { id: 'sport', name: 'Sport', sub: 'pochylone litery, pasek koloru', radius: 's' },
  { id: 'dots', name: 'Kropki', sub: 'siatka kropek, kreski, mono' }
]
// ready colour sets = a style + an accent (+ card look); one tap sets them, everything stays adjustable below
export const THEMES = [
  { id: 'inchup', name: 'Inch Up', style: 'classic', accent: 'violet' },
  { id: 'ocean', name: 'Ocean', style: 'night', accent: 'blue' },
  { id: 'forest', name: 'Las', style: 'forest', accent: 'green' },
  { id: 'paper', name: 'Papier', style: 'paper', accent: 'orange' },
  { id: 'graphite', name: 'Grafit', style: 'graphite', accent: 'teal' },
  { id: 'amoled', name: 'AMOLED', style: 'contrast', accent: 'violet', mode: 'dark' },
  { id: 'candy', name: 'Malina', style: 'tinted', accent: 'pink' },
  { id: 'gold', name: 'Złoto', style: 'contrast', accent: 'yellow', mode: 'dark' }
]
export const CARDS = [{ v: 'flat', t: 'Płaskie' }, { v: 'line', t: 'Z ramką' }, { v: 'shadow', t: 'Z cieniem' }]
// r = [card, medium, small], b = buttons, c = fields / segmented controls / icon tiles (Standard = the original look)
export const RADII = [{ v: 's', t: 'Ostre', r: [12, 10, 8], b: 9, c: 6 }, { v: 'm', t: 'Standard', r: [22, 16, 12], b: 14, c: 10 }, { v: 'l', t: 'Okrągłe', r: [28, 22, 16], b: 20, c: 14 }]
export const DEFAULT_LOOK = { mode: 'system', accent: 'violet', style: 'classic', tint: null, cards: null, radius: 'm', custom: '#7346f5', skin: 'classic' }

const read = () => { try { return JSON.parse(localStorage.getItem('look') || '{}') } catch { return {} } }
export const look = reactive({ ...DEFAULT_LOOK, ...read() })
const mq = window.matchMedia?.('(prefers-color-scheme: dark)')

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const rgb = h => hex(h).join(', ')
// a + (b - a) * t per channel
export const mix = (a, b, t) => '#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * t).toString(16).padStart(2, '0')).join('')
const lum = h => { const [r, g, b] = hex(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
const isHex = h => typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h)

export const isDark = () => look.mode === 'dark' || (look.mode === 'system' && !!mq?.matches)
export const styleOf = id => STYLES.find(s => s.id === id) || STYLES[0]
/** the accent for a mode: own colour is lifted in dark / deepened in light when too faint to read */
export function accentFor(l, dark) {
  if (l.accent === 'custom' && isHex(l.custom)) {
    const c = l.custom.toLowerCase(), L = lum(c)
    if (dark) return L < 0.12 ? mix(c, '#ffffff', 0.35) : c
    return L > 0.5 ? mix(c, '#000000', 0.3) : c
  }
  const a = ACCENTS.find(x => x.id === l.accent) || ACCENTS[0]
  return dark ? a.dark : a.light
}
/** surface colours of a look: [background, card, card-2] */
export function surfaces(l, dark, accent = accentFor(l, dark)) {
  const st = styleOf(l.style), base = dark ? st.dark : st.light
  const t = l.tint == null ? st.tint : l.tint
  if (!t) return base
  // background takes much more of the accent than cards, so cards still stand out
  return dark ? [mix(base[0], accent, 0.16 * t), mix(base[1], accent, 0.22 * t), mix(base[2], accent, 0.26 * t)]
    : [mix(base[0], accent, 0.2 * t), mix(base[1], accent, 0.06 * t), mix(base[2], accent, 0.12 * t)]
}
export const cardsOf = l => l.cards || styleOf(l.style).cards || 'flat'

export function applyLook() {
  const dark = isDark()
  const el = document.documentElement, set = (k, v) => el.style.setProperty(k, v)
  el.classList.toggle('ion-palette-dark', dark)
  el.dataset.skin = SKINS.some(x => x.id === look.skin) ? look.skin : 'classic'
  el.style.colorScheme = dark ? 'dark' : 'light'
  const c = accentFor(look, dark)
  set('--accent', c); set('--accent-rgb', rgb(c)); set('--accent-2', mix(c, '#ffffff', 0.25))
  set('--ion-color-primary-shade', mix(c, '#000000', 0.12)); set('--ion-color-primary-tint', mix(c, '#ffffff', 0.12))
  // text on accent buttons: white, unless the accent is very light (gold in dark mode)
  set('--ion-color-primary-contrast', lum(c) > 0.55 ? '#000000' : '#ffffff'); set('--on-accent', lum(c) > 0.55 ? '#000000' : '#ffffff')
  const [bg, card, card2] = surfaces(look, dark, c)
  set('--app-bg', bg); set('--ion-background-color', bg); set('--ion-background-color-rgb', rgb(bg))
  set('--app-card', card); set('--ion-item-background', card); set('--app-card-2', card2)
  // separators lean towards the background's own hue (warm paper, blue night…)
  set('--app-line', dark ? `color-mix(in srgb, ${mix(bg, '#ffffff', 0.35)} 70%, transparent)` : `color-mix(in srgb, ${mix(bg, '#000000', 0.25)} 55%, transparent)`)
  const cards = cardsOf(look)
  set('--app-card-border', cards === 'line' ? `0.5px solid ${dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.12)'}` : '0px solid transparent')
  set('--app-shadow', cards === 'shadow' ? (dark ? '0 2px 10px rgba(0,0,0,.55)' : '0 1px 2px rgba(0,0,0,.05), 0 6px 18px rgba(0,0,0,.07)') : 'none')
  const R = RADII.find(x => x.v === look.radius) || RADII[1], r = R.r
  set('--r-lg', r[0] + 'px'); set('--r-md', r[1] + 'px'); set('--r-sm', r[2] + 'px'); set('--r-btn', R.b + 'px'); set('--r-ctl', R.c + 'px')
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', bg))
}

// the look lives on the phone (localStorage, read before the first paint) and in the account (prefs.look → backup /
// future database), so a new phone or a restore gets it back; main.js connects the two
let saver = null
/** @param {(l: object) => void} fn called with a copy after every change made here */
export const onLookSaved = fn => { saver = fn }
const keep = () => { try { localStorage.setItem('look', JSON.stringify(look)) } catch {} }
const save = () => { look.at = Date.now(); keep(); saver?.(JSON.parse(JSON.stringify(look))) }
/** a look from the account (sync, restore, another phone): taken only when it differs */
const cleanLook = l => Object.fromEntries(Object.entries(l).filter(([k, v]) => (k in DEFAULT_LOOK || k === 'at') && (v === null || ['string', 'number', 'boolean'].includes(typeof v)) && String(v).length < 40))
export function adoptLook(l0) {
  if (!l0 || typeof l0 !== 'object') return
  const l = cleanLook(l0)
  if (l.custom != null && !isHex(l.custom)) delete l.custom
  // this phone changed it later than the account copy (app closed before the account save landed) → phone wins
  if (look.at && (l.at || 0) < look.at) { if (Object.keys(l).some(k => k !== 'at' && l[k] !== look[k])) saver?.(JSON.parse(JSON.stringify(look))); return }
  const next = { ...DEFAULT_LOOK, ...l }
  if (Object.keys(next).every(k => next[k] === look[k])) return
  Object.assign(look, next); keep(); applyLook()
}
// colours cross-fade instead of jumping (View Transitions where the browser has them, else a short CSS fade)
let fadeT = 0
function smooth(fn) {
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { document.startViewTransition(fn); return }
  const el = document.documentElement
  el.classList.add('look-fade'); fn()
  clearTimeout(fadeT); fadeT = setTimeout(() => el.classList.remove('look-fade'), 350)
}
/** fast = no cross-fade (sliders, which change many times a second) */
export function setLook(k, v, fast) { look[k] = v; save(); fast ? applyLook() : smooth(applyLook) }
export function setLooks(obj) { Object.assign(look, obj); save(); smooth(applyLook) }
// a ready theme: style + accent (+ mode); resets the fine-tuning so the theme looks as designed
export function applyTheme(th) { setLooks({ style: th.style, accent: th.accent, tint: null, cards: null, ...(th.mode ? { mode: th.mode } : {}) }) }
export const themeOn = th => look.style === th.style && look.accent === th.accent && look.tint == null && look.cards == null && (!th.mode || look.mode === th.mode)
// a skin brings its own corners (and Neon its dark mode); colours stay as they are
export function applySkin(sk) { setLooks({ skin: sk.id, radius: sk.radius || 'm', ...(sk.mode ? { mode: sk.mode } : {}) }) }
export function resetLook() { setLooks({ ...DEFAULT_LOOK }) }
export const lookIsDefault = () => Object.keys(DEFAULT_LOOK).every(k => k === 'custom' || look[k] === DEFAULT_LOOK[k])
mq?.addEventListener?.('change', () => look.mode === 'system' && applyLook())
