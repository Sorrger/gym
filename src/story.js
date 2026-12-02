// Story picture of a report (1080 × 1920, the Instagram story size): one self-contained SVG with fixed colours,
// turned into a PNG on a canvas so it can go to the share sheet (Instagram → Relacja, Zapisz obraz…).
// Instagram covers the top ~250 px and the bottom ~300 px with its own buttons, so nothing important sits there.
import { shapesFor } from './views/bodyShapes'
import { isFemale } from './account'
import { callouts, FRONT_X, BACK_X, TOP } from './views/reportFigure'
import { t, LOC } from './i18n'
import { fmtTon } from './stats'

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
    for (const d of BASE) out.push(`<path d="${d}" fill="${c.base}"/>`)
    for (const r of v.regions) {
      const x = R.muscles[r.m]
      const op = x ? (0.4 + 0.6 * Math.min(1, Math.abs(x.pct) / 12)).toFixed(2) : 1
      out.push(`<path d="${r.d}" fill="${x ? toneC(x.pct) : c.mus}" fill-opacity="${x ? op : 1}"/>`)
    }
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
  const nums = [[R.workouts, t(R.workouts === 1 ? 'trening' : 'treningi')], [R.sets, t('serie')], [fmtTon(R.vol), t('objętość')], [R.records.length, t('rekordy')]]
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

  // trained muscles: main in the accent, helping faded (340 × 232 units)
  const main = new Set(D.main), help = new Set(D.help)
  out.push(`<g transform="translate(115 575) scale(2.5)">`)
  const { BASE, VIEWS } = shapesFor(isFemale())
  VIEWS.forEach((v, vi) => {
    out.push(`<g transform="translate(${vi ? BACK_X : FRONT_X} ${TOP})">`)
    for (const d of BASE) out.push(`<path d="${d}" fill="${c.base}"/>`)
    for (const r of v.regions) {
      const on = main.has(r.m), hp = help.has(r.m)
      out.push(`<path d="${r.d}" fill="${on || hp ? c.hi : c.mus}" fill-opacity="${on ? 1 : hp ? 0.42 : 1}"/>`)
    }
    for (const d of v.hair || []) out.push(`<path d="${d}" fill="${c.text}" fill-opacity=".35"/>`)
    out.push(`<text x="50" y="222" font-size="9" font-weight="700" fill="${c.muted}" text-anchor="middle">${esc(t(v.name))}</text></g>`)
  })
  out.push('</g>')

  // numbers
  const nums = [[D.minutes ? D.minutes + ' min' : '–', t('czas')], [D.sets, t('serie')], [D.vol ? fmtTon(D.vol) : '–', t('objętość')], [D.records, t('rekordy')]]
  const ny = 1240, cw = (W - 160) / 4
  out.push(`<rect x="60" y="${ny - 70}" width="${W - 120}" height="170" rx="44" fill="${c.card}"/>`)
  nums.forEach(([v, l], i) => {
    const x = 80 + cw * i + cw / 2
    out.push(`<text x="${x}" y="${ny + 10}" font-size="54" font-weight="800" fill="${c.text}" text-anchor="middle">${esc(v)}</text>`)
    out.push(`<text x="${x}" y="${ny + 58}" font-size="30" font-weight="600" fill="${c.muted}" text-anchor="middle">${esc(l)}</text>`)
  })
  let y = 1385
  if (D.hr || D.kcal) {
    const hr = [D.hr ? t('śr. tętno') + ' ' + D.hr + ' bpm' : '', D.kcal ? D.kcal + ' kcal' : ''].filter(Boolean).join('  ·  ')
    out.push(`<text x="${W / 2}" y="${y - 30}" font-size="32" font-weight="600" fill="${c.muted}" text-anchor="middle">${esc(hr)}</text>`)
    y += 25
  }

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
