// Story picture of a report (1080 × 1920, the Instagram story size): one self-contained SVG with fixed colours,
// turned into a PNG on a canvas so it can go to the share sheet (Instagram → Relacja, Zapisz obraz…).
// Instagram covers the top ~250 px and the bottom ~300 px with its own buttons, so nothing important sits there.
import { pl } from './plural'
import { shapesFor, gapMask } from './views/bodyShapes'
import { isFemale } from './account'
import { callouts, FRONT_X, BACK_X, TOP } from './views/reportFigure'
import { t, LOC } from './i18n'
import { iso } from './dates'
import { fmtTon } from './stats'
import { PLAN, COLORS, fmtVal } from './plan'

export const STORY_STYLES = [{ v: 'dark', t: 'Ciemny' }, { v: 'accent', t: 'Kolor' }, { v: 'light', t: 'Jasny' }]
const W = 1080, H = 1920
const FONT = "-apple-system, 'SF Pro Rounded', ui-rounded, system-ui, 'Segoe UI', Roboto, sans-serif"
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a, b, k) => '#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * k).toString(16).padStart(2, '0')).join('')
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

function palette(style, accent) {
  if (style === 'light') return { bg: [mix('#ffffff', accent, 0.08), mix('#ffffff', accent, 0.2)], text: '#111114', muted: 'rgba(17,17,20,.55)', line: 'rgba(17,17,20,.12)',
    base: 'rgba(17,17,20,.08)', mus: 'rgba(17,17,20,.12)', up: '#1f9d55', down: '#e5372e', flat: '#d98a00', hi: accent, card: 'rgba(255,255,255,.7)' }
  if (style === 'accent') return { bg: [mix(accent, '#ffffff', 0.1), mix(accent, '#000000', 0.45)], text: '#ffffff', muted: 'rgba(255,255,255,.72)', line: 'rgba(255,255,255,.25)',
    base: 'rgba(255,255,255,.14)', mus: 'rgba(255,255,255,.22)', up: '#9dffbe', down: '#ffc2bd', flat: '#ffe08a', hi: '#ffffff', card: 'rgba(0,0,0,.18)' }
  return { bg: ['#0c0c10', mix('#0c0c10', accent, 0.28)], text: '#ffffff', muted: 'rgba(255,255,255,.6)', line: 'rgba(255,255,255,.16)',
    base: 'rgba(255,255,255,.1)', mus: 'rgba(255,255,255,.17)', up: '#4ade80', down: '#ff6b62', flat: '#ffc247', hi: mix(accent, '#ffffff', 0.25), card: 'rgba(255,255,255,.06)' }
}

const LOGO = '<path d="M13 68 V79 Q13 83 17 83 H83 Q87 83 87 79 V38 H61 V53 H37 V68 Z" fill-opacity=".32"/><path d="M13 68 H37 M37 53 H61 M61 38 H87" stroke="STROKE" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/><rect x="16.00" y="57.48" width="2.45" height="7.04" rx="1.10"/><rect x="18.45" y="55.50" width="2.88" height="11.00" rx="1.30"/><rect x="20.83" y="59.80" width="8.34" height="2.40" rx="1.20"/><rect x="28.67" y="55.50" width="2.88" height="11.00" rx="1.30"/><rect x="31.55" y="57.48" width="2.45" height="7.04" rx="1.10"/><rect x="38.50" y="39.20" width="2.86" height="9.60" rx="1.29"/><rect x="41.36" y="36.50" width="3.36" height="15.00" rx="1.51"/><rect x="44.22" y="42.50" width="9.57" height="3.00" rx="1.50"/><rect x="53.28" y="36.50" width="3.36" height="15.00" rx="1.51"/><rect x="56.64" y="39.20" width="2.86" height="9.60" rx="1.29"/><rect x="62.00" y="20.10" width="3.26" height="12.80" rx="1.47"/><rect x="65.26" y="16.50" width="3.84" height="20.00" rx="1.73"/><rect x="68.60" y="24.50" width="10.79" height="4.00" rx="2.00"/><rect x="78.90" y="16.50" width="3.84" height="20.00" rx="1.73"/><rect x="82.74" y="20.10" width="3.26" height="12.80" rx="1.47"/>'

/** Story SVG of a report (report.js); title = shown period, e.g. "Listopad 2026". @param {any} R @param {{ title?: string, style?: string, accent?: string }} [o] */
export function storySvg(R, { title = '', style = 'dark', accent = '#7346f5' } = {}) {
  const c = palette(style, accent), nf = new Intl.NumberFormat(LOC(), { maximumFractionDigits: 1 })
  const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + nf.format(Math.abs(v)) + ' %'
  const toneC = v => (v > 0.5 ? c.up : v < -0.5 ? c.down : c.flat)
  const out = []
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${esc(FONT)}">`)
  out.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c.bg[0]}"/><stop offset="1" stop-color="${c.bg[1]}"/></linearGradient>`
    + `<radialGradient id="r" cx="0.85" cy="0.12" r="0.7"><stop offset="0" stop-color="${accent}" stop-opacity="${style === 'dark' ? 0.45 : 0.18}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>`)
  out.push(`<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#r)"/>`)

  // header: mark + name, period
  out.push(`<g transform="translate(80 270) scale(0.9)" fill="${c.hi}"><g transform="translate(-10 -18)">${LOGO.replace('STROKE', c.hi)}</g></g>`)
  out.push(`<text x="170" y="325" font-size="44" font-weight="800" fill="${c.text}">Inch Up</text>`)
  out.push(`<text x="${W - 80}" y="325" font-size="34" font-weight="700" fill="${c.muted}" text-anchor="end" letter-spacing="3">${esc(t(R.p.kind === 'y' ? 'RAPORT ROCZNY' : 'RAPORT MIESIĘCZNY'))}</text>`)
  out.push(`<text x="80" y="460" font-size="104" font-weight="900" fill="${c.text}" letter-spacing="-2">${esc(title)}</text>`)

  // headline: strength (or workouts when there is no strength yet)
  if (R.avg != null) {
    out.push(`<text x="80" y="650" font-size="190" font-weight="900" fill="${toneC(R.avg)}" letter-spacing="-6">${esc(pct(R.avg))}</text>`)
    out.push(`<text x="86" y="715" font-size="40" font-weight="600" fill="${c.muted}">${esc(t('siły średnio na ćwiczenie') + ' · ' + t('w górę') + ' ' + R.up + '/' + R.ex.length)}</text>`)
  } else {
    out.push(`<text x="80" y="650" font-size="190" font-weight="900" fill="${c.hi}" letter-spacing="-6">${R.workouts}</text>`)
    out.push(`<text x="86" y="715" font-size="40" font-weight="600" fill="${c.muted}">${esc(t('treningów'))}</text>`)
  }

  // figure (340 × 232 units → ×3)
  const fy = 740, calls = callouts(R.muscles, isFemale())
  out.push(`<g transform="translate(47 ${fy}) scale(2.9)">`)
  const { BASE, VIEWS } = shapesFor(isFemale())
  VIEWS.forEach((v, vi) => {
    out.push(`<g transform="translate(${vi ? BACK_X : FRONT_X} ${TOP})">`)
    out.push(`<defs>${gapMask('gr' + vi, v.regions, v.lines)}</defs><g mask="url(#gr${vi})">`)
    for (const d of BASE) out.push(`<path d="${d}" fill="${c.base}"/>`)
    for (const r of v.regions) {
      const x = R.muscles[r.m]
      const op = x ? (0.4 + 0.6 * Math.min(1, Math.abs(x.pct) / 12)).toFixed(2) : 1
      out.push(`<path d="${r.d}" fill="${x ? toneC(x.pct) : c.mus}" fill-opacity="${x ? op : 1}"/>`)
    }
    out.push('</g>')
    for (const d of v.hair || []) out.push(`<path d="${d}" fill="${c.text}" fill-opacity=".35"/>`)
    out.push(`<text x="50" y="222" font-size="9" font-weight="700" fill="${c.muted}" text-anchor="middle">${esc(t(v.name))}</text></g>`)
  })
  for (const k of calls) {
    out.push(`<path d="${k.line}" fill="none" stroke="${c.muted}" stroke-width=".7"/><circle cx="${k.px}" cy="${k.py}" r="2" fill="${c.text}"/>`)
    out.push(`<text x="${k.tx}" y="${k.ty - 4}" font-size="9.5" font-weight="600" fill="${c.muted}" text-anchor="${k.anchor}">${esc(t(k.t))}</text>`)
    out.push(`<text x="${k.tx}" y="${k.ty + 11}" font-size="14" font-weight="800" fill="${toneC(k.val)}" text-anchor="${k.anchor}">${esc(pct(k.val))}</text>`)
  }
  out.push('</g>')

  // numbers
  const nums = [[R.workouts, t(pl(R.workouts, 'trening', 'treningi', 'treningów'))], [R.sets, t(pl(R.sets, 'seria', 'serie', 'serii'))], [fmtTon(R.vol), t('podniesione')], [R.records.length, t(pl(R.records.length, 'rekord', 'rekordy', 'rekordów'))]]
  const ny = 1530, cw = (W - 160) / 4
  out.push(`<rect x="60" y="${ny - 70}" width="${W - 120}" height="170" rx="44" fill="${c.card}"/>`)
  nums.forEach(([v, l], i) => {
    const x = 80 + cw * i + cw / 2
    out.push(`<text x="${x}" y="${ny + 10}" font-size="58" font-weight="800" fill="${c.text}" text-anchor="middle">${esc(v)}</text>`)
    out.push(`<text x="${x}" y="${ny + 58}" font-size="30" font-weight="600" fill="${c.muted}" text-anchor="middle">${esc(l)}</text>`)
  })

  // best exercise
  const best = R.ex.find(e => e.pct > 0.5)
  if (best) {
    out.push(`<text x="80" y="1700" font-size="32" font-weight="700" fill="${c.muted}" letter-spacing="2">${esc(t('NAJWIĘKSZY POSTĘP'))}</text>`)
    out.push(`<text x="80" y="1752" font-size="42" font-weight="700" fill="${c.text}">${esc(cut(best.name, 34))}</text>`)
    out.push(`<text x="${W - 80}" y="1752" font-size="46" font-weight="900" fill="${c.up}" text-anchor="end">${esc(pct(best.pct))}</text>`)
  }
  out.push('</svg>')
  return out.join('')
}

/** SVG text → PNG blob (canvas) */
export function toPng(svg) {
  return new Promise((res, rej) => {
    const img = new Image()
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H
      cv.getContext('2d').drawImage(img, 0, 0, W, H)
      cv.toBlob(b => (b ? res(b) : rej(new Error('png'))), 'image/png')
    }
    img.onerror = () => rej(new Error('svg'))
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  })
}

/** Story SVG of one workout (workoutShare.js workoutData). @param {any} D @param {{ style?: string, accent?: string }} [o] */
export function workoutSvg(D, { style = 'dark', accent = '#7346f5' } = {}) {
  const c = palette(style, accent)
  const out = []
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${esc(FONT)}">`)
  out.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c.bg[0]}"/><stop offset="1" stop-color="${c.bg[1]}"/></linearGradient>`
    + `<radialGradient id="r" cx="0.85" cy="0.12" r="0.7"><stop offset="0" stop-color="${accent}" stop-opacity="${style === 'dark' ? 0.45 : 0.18}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>`)
  out.push(`<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#r)"/>`)
  out.push(`<g transform="translate(80 270) scale(0.9)" fill="${c.hi}"><g transform="translate(-10 -18)">${LOGO.replace('STROKE', c.hi)}</g></g>`)
  out.push(`<text x="170" y="325" font-size="44" font-weight="800" fill="${c.text}">Inch Up</text>`)
  out.push(`<text x="${W - 80}" y="325" font-size="34" font-weight="700" fill="${c.muted}" text-anchor="end" letter-spacing="3">${esc(t(D.deload ? 'TYDZIEŃ LŻEJSZY' : 'TRENING'))}</text>`)
  const big = D.name.length > 14 ? 92 : 120
  out.push(`<text x="80" y="470" font-size="${big}" font-weight="900" fill="${c.text}" letter-spacing="-2">${esc(cut(D.name, 20))}</text>`)
  const sub = D.dateText.charAt(0).toUpperCase() + D.dateText.slice(1)
  out.push(`<text x="84" y="535" font-size="40" font-weight="600" fill="${c.muted}">${esc(sub)}</text>`)
  if (D.live) out.push(liveMark(c))
  // a personal badge reached in this workout: a pill on the right of the date line
  if (D.badges?.length) {
    const b = cut(t(D.badges[0].name), 22), w = 90 + b.length * 19
    out.push(`<rect x="${W - 80 - w}" y="497" width="${w}" height="56" rx="28" fill="${c.flat}"/>`)
    out.push(`<text x="${W - 80 - w / 2}" y="535" font-size="30" font-weight="800" fill="${style === 'light' ? '#fff' : c.bg[1]}" text-anchor="middle">${esc('★ ' + b)}</text>`)
  }

  // trained muscles: main in the accent, helping faded (340 × 232 units)
  bodyFig(out, c, D, 575, 2.5)

  // numbers
  const nums = [[D.minutes ? D.minutes + ' min' : '–', t('czas')], [D.sets, t('serie')], [D.vol ? fmtTon(D.vol) : '–', t('podniesione')], [D.records, t('rekordy')]]
  const ny = 1240, cw = (W - 160) / 4
  out.push(`<rect x="60" y="${ny - 70}" width="${W - 120}" height="170" rx="44" fill="${c.card}"/>`)
  nums.forEach(([v, l], i) => {
    const x = 80 + cw * i + cw / 2
    out.push(`<text x="${x}" y="${ny + 10}" font-size="54" font-weight="800" fill="${c.text}" text-anchor="middle">${esc(v)}</text>`)
    out.push(`<text x="${x}" y="${ny + 58}" font-size="30" font-weight="600" fill="${c.muted}" text-anchor="middle">${esc(l)}</text>`)
  })
  let y = 1385

  // exercises with the best set (room until ~1620: Instagram covers the rest)
  const max = Math.min(D.ex.length, 4), more = D.ex.length - max
  for (let i = 0; i < max; i++) {
    const e = D.ex[i], ly = y + 20 + i * 50
    out.push(`<text x="80" y="${ly}" font-size="34" font-weight="600" fill="${c.text}">${esc(cut(e.name, e.best.length > 10 ? 30 : 34))}</text>`)
    out.push(`<text x="${W - 80}" y="${ly}" font-size="36" font-weight="800" fill="${e.pr ? c.flat : c.text}" text-anchor="end">${esc((e.pr ? '★ ' : '') + e.best)}</text>`)
  }
  if (more > 0) out.push(`<text x="80" y="${y + 20 + max * 50}" font-size="30" font-weight="600" fill="${c.muted}">${esc(t('i jeszcze') + ' ' + more)}</text>`)
  out.push('</svg>')
  return out.join('')
}

// trained muscles (front + back, 340 × 232 units): main in the accent, helping faded; centred, top at y
function bodyFig(out, c, D, y, k) {
  const main = new Set(D.main), help = new Set(D.help)
  out.push(`<g transform="translate(${(W - 340 * k) / 2} ${y}) scale(${k})">`)
  const { BASE, VIEWS } = shapesFor(isFemale())
  VIEWS.forEach((v, vi) => {
    out.push(`<g transform="translate(${vi ? BACK_X : FRONT_X} ${TOP})">`)
    const mk = 'gw' + Math.round(y) + vi
    out.push(`<defs>${gapMask(mk, v.regions, v.lines)}</defs><g mask="url(#${mk})">`)
    for (const d of BASE) out.push(`<path d="${d}" fill="${c.base}"/>`)
    for (const r of v.regions) {
      const on = main.has(r.m), hp = help.has(r.m)
      out.push(`<path d="${r.d}" fill="${on || hp ? c.hi : c.mus}" fill-opacity="${on ? 1 : hp ? 0.42 : 1}"/>`)
    }
    out.push('</g>')
    for (const d of v.hair || []) out.push(`<path d="${d}" fill="${c.text}" fill-opacity=".35"/>`)
    out.push(`<text x="50" y="222" font-size="9" font-weight="700" fill="${c.muted}" text-anchor="middle">${esc(t(v.name))}</text></g>`)
  })
  out.push('</g>')
}
// "logged live" mark under the eyebrow: only live workouts can be shared, the picture says so
const liveMark = c => `<circle cx="${W - 80 - t('zapisany na żywo').length * 15.5 - 22}" cy="${371}" r="9" fill="${c.flat}"/><text x="${W - 80}" y="381" font-size="28" font-weight="700" fill="${c.muted}" text-anchor="end">${esc(t('zapisany na żywo'))}</text>`
// title + date of a workout slide (list / records)
function workoutHead(D, style, accent, eyebrow) {
  const [out, c] = shell(style, accent, eyebrow)
  out.push(`<text x="80" y="470" font-size="${D.name.length > 14 ? 92 : 110}" font-weight="900" fill="${c.text}" letter-spacing="-2">${esc(cut(D.name, 20))}</text>`)
  const sub = D.dateText.charAt(0).toUpperCase() + D.dateText.slice(1)
  out.push(`<text x="84" y="535" font-size="40" font-weight="600" fill="${c.muted}">${esc(sub)}</text>`)
  if (D.live) out.push(liveMark(c))
  return [out, c]
}
/** every exercise of a workout with the body figure: the more exercises, the smaller the figure; past 12 the list
 *  goes into two columns (name over the best set), up to 26 exercises, the rest as "i jeszcze n" */
export function workoutListSvg(D, { style = 'dark', accent = '#7346f5' } = {}) {
  const [out, c] = workoutHead(D, style, accent, 'WSZYSTKIE ĆWICZENIA')
  const n = D.ex.length, two = n > 12
  const list = D.ex.slice(0, two ? 26 : 12), more = n - list.length, bottom = 1660 - (more ? 46 : 0)
  // the figure takes what the list leaves (rows ~70 px), between 1× and 2×
  const want = (two ? Math.ceil(list.length / 2) : list.length) * 70 + 40 + 120
  const k = Math.max(0.9, Math.min(2, (bottom - want - 570) / 240))
  bodyFig(out, c, D, 570, k)
  // time, sets, tonnage, records in one compact row under the figure
  const sy = 570 + 240 * k + 20, nums = [[D.minutes ? D.minutes + ' min' : '–', t('czas')], [D.sets, t('serie')], [D.vol ? fmtTon(D.vol) : '–', t('podniesione')], [D.records, t('rekordy')]]
  const cw4 = (W - 160) / 4
  out.push(`<rect x="60" y="${sy}" width="${W - 120}" height="96" rx="30" fill="${c.card}"/>`)
  nums.forEach(([v, l], i) => {
    const x = 80 + cw4 * i + cw4 / 2
    out.push(`<text x="${x}" y="${sy + 46}" font-size="38" font-weight="800" fill="${c.text}" text-anchor="middle">${esc(v)}</text>`)
    out.push(`<text x="${x}" y="${sy + 80}" font-size="22" font-weight="600" fill="${c.muted}" text-anchor="middle">${esc(l)}</text>`)
  })
  const top = sy + 96 + 46
  const txt = e => (e.n ? e.n + ' × ' : '') + e.best
  if (!two) {
    const rh = Math.min(84, (bottom - top - 20) / Math.max(1, list.length)), fs = Math.max(24, Math.min(38, rh * 0.5))
    out.push(`<rect x="60" y="${top - 18}" width="${W - 120}" height="${rh * list.length + 26}" rx="40" fill="${c.card}"/>`)
    list.forEach((e, i) => {
      const y = top + rh * (i + 0.6), right = txt(e)
      out.push(`<text x="100" y="${y}" font-size="${fs}" font-weight="600" fill="${c.text}">${esc(cut(e.name, Math.floor((W - 230 - right.length * fs * 0.6) / (fs * 0.53))))}</text>`)
      out.push(`<text x="${W - 100}" y="${y}" font-size="${fs * 1.04}" font-weight="800" fill="${e.pr ? c.flat : c.text}" text-anchor="end">${esc((e.pr ? '★ ' : '') + right)}</text>`)
    })
  } else {
    const rows = Math.ceil(list.length / 2), rh = Math.min(84, (bottom - top - 20) / rows), fs = Math.max(19, Math.min(28, rh * 0.36))
    const cw = (W - 120) / 2
    out.push(`<rect x="60" y="${top - 18}" width="${W - 120}" height="${rh * rows + 26}" rx="40" fill="${c.card}"/>`)
    list.forEach((e, i) => {
      const col = i < rows ? 0 : 1, row = col ? i - rows : i, x = 60 + col * cw + 36, y = top + rh * row
      out.push(`<text x="${x}" y="${y + fs * 1.05}" font-size="${fs}" font-weight="600" fill="${c.muted}">${esc(cut(e.name, Math.floor((cw - 60) / (fs * 0.53))))}</text>`)
      out.push(`<text x="${x}" y="${y + fs * 2.3}" font-size="${fs * 1.12}" font-weight="800" fill="${e.pr ? c.flat : c.text}">${esc((e.pr ? '★ ' : '') + txt(e))}</text>`)
    })
  }
  if (more > 0) out.push(`<text x="100" y="${bottom + 30}" font-size="30" font-weight="600" fill="${c.muted}">${esc(t('i jeszcze') + ' ' + more)}</text>`)
  out.push('</svg>')
  return out.join('')
}
/** the records of a workout: new value big, what it beat under it */
export function workoutRecordsSvg(D, { style = 'dark', accent = '#7346f5' } = {}) {
  const [out, c] = workoutHead(D, style, accent, 'REKORDY')
  const list = D.recs.slice(0, 10), top = 640, rh = Math.min(150, 980 / Math.max(1, list.length)), fs = Math.min(48, rh * 0.36)
  list.forEach((r, i) => {
    const y = top + rh * i
    out.push(`<rect x="60" y="${y}" width="${W - 120}" height="${rh - 16}" rx="${Math.min(36, rh / 3)}" fill="${c.card}"/>`)
    out.push(`<text x="100" y="${y + (rh - 16) / 2 + fs * 0.35}" font-size="${fs * 0.78}" font-weight="700" fill="${c.text}">${esc(cut(r.name, Math.floor((W - 240 - (r.now.length + 2) * fs * 0.6) / (fs * 0.78 * 0.53))))}</text>`)
    out.push(`<text x="${W - 100}" y="${y + (rh - 16) / 2 + (r.was ? 0 : fs * 0.35)}" font-size="${fs}" font-weight="900" fill="${c.flat}" text-anchor="end">${esc('★ ' + r.now)}</text>`)
    if (r.was) out.push(`<text x="${W - 100}" y="${y + (rh - 16) / 2 + fs * 0.95}" font-size="${fs * 0.6}" font-weight="600" fill="${c.muted}" text-anchor="end">${esc(t(r.was))}</text>`)
  })
  out.push('</svg>')
  return out.join('')
}
/** the slides of one workout: summary, every exercise, records (when any) */
export function workoutSlides(D, o = {}) {
  const out = [{ k: 'w', t: 'Trening', svg: workoutSvg(D, o) }]
  if (D.ex.length > 1) out.push({ k: 'all', t: 'Wszystkie ćwiczenia', svg: workoutListSvg(D, o) })
  if (D.recs?.length) out.push({ k: 'rec', t: 'Rekordy', svg: workoutRecordsSvg(D, o) })
  return out
}

// ---- Wrapped-style slides of a report: the user swipes through them and shares the one(s) they like

// background + header shared by every slide; returns [parts, colours]
/** @returns {[string[], any]} */
function shell(style, accent, eyebrow) {
  const c = palette(style, accent), out = []
  out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="${esc(FONT)}">`)
  out.push(`<defs><linearGradient id="g" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c.bg[0]}"/><stop offset="1" stop-color="${c.bg[1]}"/></linearGradient>`
    + `<radialGradient id="r" cx="0.85" cy="0.12" r="0.7"><stop offset="0" stop-color="${accent}" stop-opacity="${style === 'dark' ? 0.45 : 0.18}"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>`)
  out.push(`<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#r)"/>`)
  out.push(`<g transform="translate(80 270) scale(0.9)" fill="${c.hi}"><g transform="translate(-10 -18)">${LOGO.replace('STROKE', c.hi)}</g></g>`)
  out.push(`<text x="170" y="325" font-size="44" font-weight="800" fill="${c.text}">Inch Up</text>`)
  out.push(`<text x="${W - 80}" y="325" font-size="34" font-weight="700" fill="${c.muted}" text-anchor="end" letter-spacing="3">${esc(t(eyebrow))}</text>`)
  return [out, c]
}
const planColor = d => { const k = PLAN[d]?.key, v = COLORS[k]; return /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#8e8e93' }
const monthName = (y, m, /** @type {any} */ f = 'long') => new Date(y, m - 1, 1).toLocaleDateString(LOC(), { month: f })
const plural = pl

// legend under calendars: plan colour + name + count (2 per row)
function legend(out, c, plans, y) {
  plans.slice(0, 6).forEach((p, i) => {
    const x = 80 + (i % 2) * 470, yy = y + Math.floor(i / 2) * 58
    out.push(`<circle cx="${x + 16}" cy="${yy - 12}" r="16" fill="${planColor(p.day)}"/>`)
    out.push(`<text x="${x + 46}" y="${yy}" font-size="36" font-weight="700" fill="${c.text}">${esc(cut(p.name, 14))}</text>`)
    out.push(`<text x="${x + 430}" y="${yy}" font-size="36" font-weight="800" fill="${c.muted}" text-anchor="end">${p.n}×</text>`)
  })
}

// days → trainings done that day (first one gives the colour)
function dayMap(R) {
  const m = {}
  for (const s of R.list || []) (m[s.date] ||= []).push(s.day)
  return m
}

function countSlide(R, title, o) {
  const [out, c] = shell(o.style, o.accent, R.p.kind === 'y' ? 'TWÓJ ROK' : 'TWÓJ MIESIĄC')
  out.push(`<text x="80" y="460" font-size="64" font-weight="800" fill="${c.muted}">${esc(title)}</text>`)
  out.push(`<text x="70" y="720" font-size="300" font-weight="900" fill="${c.hi}" letter-spacing="-10">${R.workouts}</text>`)
  out.push(`<text x="84" y="800" font-size="56" font-weight="800" fill="${c.text}">${esc(t(plural(R.workouts, 'trening', 'treningi', 'treningów')))}</text>`)
  const lines = []
  const h = Math.round(R.mins / 60)
  if (R.mins) lines.push(h >= 2 ? 'ok. ' + h + ' ' + plural(h, 'godzina', 'godziny', 'godzin') + ' na siłowni' : R.mins + ' ' + plural(R.mins, 'minuta', 'minuty', 'minut') + ' na siłowni')
  // weeks of the period so far (a running year/month counts only the weeks until today)
  const end = Math.min(Date.now(), new Date(R.p.to + 'T12:00').getTime()), start = new Date(R.p.from + 'T12:00').getTime()
  const allWeeks = Math.max(R.weeks, Math.min(R.p.kind === 'y' ? 53 : 6, Math.ceil((end - start + 864e5) / (7 * 864e5))))
  if (R.weeks) lines.push('trening w ' + R.weeks + ' z ' + allWeeks + ' tygodni')
  if (R.plans[0]) lines.push('najczęściej: ' + R.plans[0].name + ' · ' + R.plans[0].n + '×')
  const wd = Array(7).fill(0)
  for (const s of R.list || []) wd[(new Date(s.date + 'T12:00').getDay() + 6) % 7]++
  const best = wd.indexOf(Math.max(...wd))
  const dayN = d => new Date(2026, 10, 30 + d).toLocaleDateString(LOC(), { weekday: 'long' })
  if (R.workouts > 1) lines.push('ulubiony dzień: ' + dayN(best))
  const diff = R.workouts - (R.prev?.workouts || 0)
  if (R.prev?.workouts && diff) lines.push((diff > 0 ? '+' : '−') + Math.abs(diff) + ' vs poprzedni okres')
  lines.slice(0, 5).forEach((l, i) => out.push(`<text x="84" y="${905 + i * 66}" font-size="42" font-weight="600" fill="${/vs poprzedni/.test(l) ? (diff > 0 ? c.up : c.down) : c.text}">${esc(t(l))}</text>`))

  // bars: months of the year, or weekdays of the month
  const vals = R.p.kind === 'y' && R.months ? R.months : wd
  const labels = R.p.kind === 'y' ? vals.map((_, i) => monthName(2026, i + 1, 'narrow')) : wd.map((_, i) => new Date(2026, 10, 30 + i).toLocaleDateString(LOC(), { weekday: 'short' }).replace('.', ''))
  const max = Math.max(1, ...vals), bx = 80, bw = W - 160, top = 1270, bh = 260, n = vals.length, gap = 18, w1 = (bw - gap * (n - 1)) / n
  vals.forEach((v, i) => {
    const hh = v ? Math.max(10, v / max * bh) : 6, x = bx + i * (w1 + gap)
    out.push(`<rect x="${x}" y="${top + bh - hh}" width="${w1}" height="${hh}" rx="${Math.min(14, w1 / 2)}" fill="${v === max && v ? c.hi : c.mus}"/>`)
    if (v) out.push(`<text x="${x + w1 / 2}" y="${top + bh - hh - 14}" font-size="28" font-weight="700" fill="${c.muted}" text-anchor="middle">${v}</text>`)
    out.push(`<text x="${x + w1 / 2}" y="${top + bh + 46}" font-size="30" font-weight="600" fill="${c.muted}" text-anchor="middle">${esc(labels[i])}</text>`)
  })
  out.push('</svg>')
  return out.join('')
}

function calSlide(R, title, o) {
  const [out, c] = shell(o.style, o.accent, R.p.kind === 'y' ? 'KALENDARZ ROKU' : 'KALENDARZ')
  out.push(`<text x="80" y="420" font-size="${R.p.kind === 'y' ? 80 : 92}" font-weight="900" fill="${c.text}" letter-spacing="-2">${esc(title)}</text>`)
  const days = dayMap(R), today = iso(new Date())
  const dot = (date, cx, cy, r, num) => {
    const d = days[date]
    if (d) {
      out.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${planColor(d[0])}"/>`)
      if (d.length > 1) out.push(`<circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="${planColor(d[1])}" stroke-width="4"/>`)
      if (num) out.push(`<text x="${cx}" y="${cy + 14}" font-size="40" font-weight="800" fill="#ffffff" text-anchor="middle">${num}</text>`)
    } else if (num) {
      out.push(`<text x="${cx}" y="${cy + 14}" font-size="40" font-weight="600" fill="${date > today ? c.line : c.muted}" text-anchor="middle">${num}</text>`)
    } else out.push(`<circle cx="${cx}" cy="${cy}" r="${Math.max(3, r * 0.28)}" fill="${date > today ? c.line : c.mus}"/>`)
  }
  const first = (y, m) => (new Date(y, m - 1, 1).getDay() + 6) % 7, len = (y, m) => new Date(y, m, 0).getDate()
  const ds = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0')
  if (R.p.kind === 'y') {
    const y = R.p.y, cell = 32, bw = 7 * cell, colW = (W - 160) / 3
    for (let m = 1; m <= 12; m++) {
      const col = (m - 1) % 3, row = Math.floor((m - 1) / 3)
      const x0 = 80 + col * colW + (colW - bw) / 2, y0 = 450 + row * 268
      const n = Object.keys(days).filter(d => d.startsWith(ds(y, m, 1).slice(0, 8))).length
      out.push(`<text x="${x0}" y="${y0 + 26}" font-size="30" font-weight="800" fill="${c.text}">${esc(monthName(y, m))}</text>`)
      if (n) out.push(`<text x="${x0 + bw}" y="${y0 + 26}" font-size="26" font-weight="700" fill="${c.muted}" text-anchor="end">${n}</text>`)
      const f = first(y, m)
      for (let d = 1; d <= len(y, m); d++) {
        const k = f + d - 1
        dot(ds(y, m, d), x0 + (k % 7) * cell + cell / 2, y0 + 58 + Math.floor(k / 7) * cell, 12)
      }
    }
    legend(out, c, R.plans, 1545)
  } else {
    const { y, m } = R.p, cell = (W - 160) / 7, f = first(y, m)
    for (let i = 0; i < 7; i++) {
      const wn = new Date(2026, 10, 30 + i).toLocaleDateString(LOC(), { weekday: 'short' })
      out.push(`<text x="${80 + i * cell + cell / 2}" y="540" font-size="30" font-weight="700" fill="${c.muted}" text-anchor="middle">${esc(wn)}</text>`)
    }
    for (let d = 1; d <= len(y, m); d++) {
      const k = f + d - 1
      dot(ds(y, m, d), 80 + (k % 7) * cell + cell / 2, 640 + Math.floor(k / 7) * 150, 56, d)
    }
    legend(out, c, R.plans, 1600 - Math.ceil(Math.min(6, R.plans.length) / 2) * 58 + 58)
  }
  out.push('</svg>')
  return out.join('')
}

function topSlide(R, title, o) {
  const [out, c] = shell(o.style, o.accent, 'NAJLEPSZE')
  const nf = new Intl.NumberFormat(LOC(), { maximumFractionDigits: 1 })
  out.push(`<text x="80" y="440" font-size="76" font-weight="900" fill="${c.text}" letter-spacing="-2">${esc(t('Największy postęp'))}</text>`)
  const top = R.ex.filter(e => e.pct > 0.5).slice().sort((a, b) => b.pct - a.pct).slice(0, 5)
  const max = Math.max(1, ...top.map(e => e.pct))
  let y = 540
  if (!top.length) { out.push(`<text x="80" y="${y + 30}" font-size="40" font-weight="600" fill="${c.muted}">${esc(t('Siła trzyma się równo – to też wynik.'))}</text>`); y += 90 }
  top.forEach((e, i) => {
    out.push(`<text x="80" y="${y + 40}" font-size="38" font-weight="900" fill="${c.muted}">${i + 1}</text>`)
    out.push(`<text x="130" y="${y + 40}" font-size="38" font-weight="700" fill="${c.text}">${esc(cut(e.name, 30))}</text>`)
    out.push(`<rect x="130" y="${y + 62}" width="${Math.max(20, (W - 430) * e.pct / max)}" height="22" rx="11" fill="${c.up}"/>`)
    out.push(`<text x="${W - 80}" y="${y + 84}" font-size="40" font-weight="900" fill="${c.up}" text-anchor="end">+${nf.format(e.pct)} %</text>`)
    y += 128
  })
  // records
  y += 40
  out.push(`<text x="80" y="${y + 40}" font-size="34" font-weight="800" fill="${c.muted}" letter-spacing="2">${esc(t('REKORDY'))}</text>`)
  out.push(`<text x="${W - 80}" y="${y + 40}" font-size="64" font-weight="900" fill="${c.hi}" text-anchor="end">${R.records.length}</text>`)
  y += 70
  const seen = new Set()
  R.records.filter(r => !seen.has(r.name) && seen.add(r.name)).slice(0, Math.max(0, Math.floor((1610 - y) / 66))).forEach(r => {
    y += 66
    const v = fmtVal(r.w, r.unit) + (r.unit === 'kg' && r.r ? ' × ' + r.r : '')
    out.push(`<text x="80" y="${y}" font-size="36" font-weight="600" fill="${c.text}">${esc('★ ' + cut(r.name, 28))}</text>`)
    out.push(`<text x="${W - 80}" y="${y}" font-size="36" font-weight="800" fill="${c.flat}" text-anchor="end">${esc(v)}</text>`)
  })
  out.push('</svg>')
  return out.join('')
}

function bodySlide(R, title, o) {
  const [out, c] = shell(o.style, o.accent, 'CIAŁO')
  const nf = new Intl.NumberFormat(LOC(), { maximumFractionDigits: 1 })
  const sg = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + nf.format(Math.abs(v))
  out.push(`<text x="80" y="440" font-size="76" font-weight="900" fill="${c.text}" letter-spacing="-2">${esc(title)}</text>`)
  let y = 560
  if (R.weight) {
    const w = R.weight
    out.push(`<text x="80" y="${y}" font-size="34" font-weight="800" fill="${c.muted}" letter-spacing="2">${esc(t('WAGA'))}</text>`)
    out.push(`<text x="70" y="${y + 200}" font-size="200" font-weight="900" fill="${c.hi}" letter-spacing="-6">${esc(sg(w.change))}</text>`)
    out.push(`<text x="84" y="${y + 270}" font-size="44" font-weight="600" fill="${c.muted}">${esc('kg · ' + nf.format(w.from) + ' → ' + nf.format(w.to) + ' kg')}</text>`)
    y += 380
  }
  if (R.measures?.length) {
    out.push(`<text x="80" y="${y}" font-size="34" font-weight="800" fill="${c.muted}" letter-spacing="2">${esc(t('OBWODY'))}</text>`)
    R.measures.slice(0, Math.floor((1610 - y) / 74)).forEach((m, i) => {
      const yy = y + 80 + i * 74, good = m.up === true ? m.change > 0 : m.up === false ? m.change < 0 : null
      out.push(`<text x="80" y="${yy}" font-size="42" font-weight="700" fill="${c.text}">${esc(t(m.name))}</text>`)
      out.push(`<text x="${W - 300}" y="${yy}" font-size="36" font-weight="600" fill="${c.muted}" text-anchor="end">${esc(nf.format(m.to) + ' cm')}</text>`)
      out.push(`<text x="${W - 80}" y="${yy}" font-size="42" font-weight="900" fill="${!m.change ? c.muted : good === null ? c.flat : good ? c.up : c.down}" text-anchor="end">${esc(sg(m.change))}</text>`)
    })
  }
  out.push('</svg>')
  return out.join('')
}

/** the slides of a report: [{ k, t, svg }] (body only with weight / circumferences) */
export function storySlides(R, { title = '', style = 'dark', accent = '#7346f5', body = true } = {}) {
  const o = { style, accent }
  const out = [
    { k: 'main', t: 'Siła', svg: storySvg(R, { title, style, accent }) },
    { k: 'count', t: 'Treningi', svg: countSlide(R, title, o) },
    { k: 'cal', t: 'Kalendarz', svg: calSlide(R, title, o) },
    { k: 'top', t: 'Najlepsze', svg: topSlide(R, title, o) }
  ]
  if (body && (R.weight || R.measures?.length)) out.push({ k: 'body', t: 'Ciało', svg: bodySlide(R, title, o) })
  return out
}
