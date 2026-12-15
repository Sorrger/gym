// Body-weight chart (Chart.js), shared by the card on the Waga page and the full-screen analysis sheet.
// x = real day numbers (gaps show as gaps), y = weight in the shown unit.
import { Chart, LineController, LineElement, PointElement, LinearScale, Filler, Tooltip } from 'chart.js'
import { LOC, t } from '../../i18n'
import { iso, fmtKg, fmtShort } from '../../store'
import { wu } from '../../units'

Chart.register(LineController, LineElement, PointElement, LinearScale, Filler, Tooltip)
export const dnum = s => Math.round(new Date(s + 'T12:00').getTime() / 864e5)
export const dstr = n => fmtShort(iso(new Date(n * 864e5))) // read back in local time = that same date
const sign = v => { const r = Math.round(v * 10) / 10; return (r > 0 ? '+' : r < 0 ? '−' : '±') + fmtKg(Math.abs(r)) }
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim()

// vertical lines where the logged intake changes ("2700 kcal") + a label on the goal line
const marks = {
  id: 'wmarks',
  afterDatasetsDraw(ch, _a, o) {
    const { ctx, chartArea: A, scales: { x, y } } = ch
    ctx.save(); ctx.font = '600 10.5px -apple-system, system-ui, sans-serif'; ctx.textBaseline = 'top'
    for (const s of o.steps || []) {
      const px = x.getPixelForValue(s.x)
      if (px < A.left - 1 || px > A.right + 1) continue
      ctx.strokeStyle = o.muted + '88'; ctx.setLineDash([2, 3]); ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(px, A.top); ctx.lineTo(px, A.bottom); ctx.stroke()
      ctx.setLineDash([]); ctx.fillStyle = o.muted
      const txt = s.kcal + ' kcal', w = ctx.measureText(txt).width
      ctx.fillText(txt, Math.min(px + 3, A.right - w - 2), A.top + 2)
    }
    if (o.goal != null) {
      const py = y.getPixelForValue(o.goal)
      if (py >= A.top && py <= A.bottom) {
        ctx.fillStyle = o.ok; ctx.textBaseline = 'bottom'
        const txt = t('Cel') + ' ' + fmtKg(o.goal) + ' ' + wu(), w = ctx.measureText(txt).width
        ctx.fillText(txt, A.right - w - 2, py - 2)
      }
    }
    ctx.restore()
  }
}

// o = { pts: smoothed weigh-ins shown, all: whole smoothed list, P: paceToday() or null, goal: goal in the unit or null,
//       from/to: day numbers of the view (null = fit the data), show: { dots, avg, proj, goal, kcal }, steps: [{ x, kcal }],
//       big: full-screen sizes, still: no animation, fitGoal: stretch the y axis to the goal }
export function weightChart(canvas, o) {
  const c = css('--accent') || '#7346f5', muted = css('--app-muted') || '#8a8a8e', line = css('--app-line') || 'rgba(0,0,0,.1)', okC = css('--app-ok') || '#34c759'
  const S = { dots: true, avg: true, proj: true, goal: true, kcal: false, ...(o.show || {}) }
  const pts = o.pts, all = o.all || pts, pr = S.proj ? o.P : null
  const g = canvas.getContext('2d').createLinearGradient(0, 0, 0, o.big ? 480 : 280)
  g.addColorStop(0, c + '40'); g.addColorStop(1, c + '00')
  const byX = new Map(pts.map((p, k) => [dnum(p.date), { p, prev: k ? pts[k - 1] : null }]))
  // the 7-day average breaks over 8+ days without weighing and on days with only water weigh-ins (held)
  const avg = []
  pts.forEach((p, k) => { if (k && dnum(p.date) - dnum(pts[k - 1].date) > 7) avg.push({ x: dnum(p.date) - 1, y: null }); avg.push({ x: dnum(p.date), y: p.held ? null : +p.avg.toFixed(2) }) })
  const x0 = dnum(all.at(-1).date), x1 = pts.length ? dnum(pts[0].date) : x0
  const ahead = pr ? 28 : 0, proj = []
  if (pr) for (let d = Math.max(Math.ceil(pr.from), x1 - x0); d <= ahead + pr.ago; d += 1) proj.push({ x: x0 + d, y: pr.level0 + pr.kg / 7 * d, lo: pr.level0 + (d > 0 ? pr.lo : pr.kg) / 7 * d, hi: pr.level0 + (d > 0 ? pr.hi : pr.kg) / 7 * d })
  let xmin = o.from ?? x1 - (pts.length === 1 ? 3 : 0), xmax = o.to ?? x0 + (ahead ? ahead + pr.ago : pts.length === 1 ? 3 : 0)
  if (xmax - xmin < 3) { xmin -= 2; xmax += 2 }
  const inView = v => v.x >= xmin - 1 && v.x <= xmax + 1
  const ys = [...pts.filter(p => inView({ x: dnum(p.date) })).map(p => p.kg), ...proj.filter(inView).flatMap(q => [q.lo, q.hi])]
  if (!ys.length) ys.push(...pts.map(p => p.kg))
  let lo = Math.min(...ys), hi = Math.max(...ys)
  // goal line: pulled into view only when asked (full history) or when it is close – else it would squash the curve
  const goal = S.goal && o.goal ? o.goal : null
  if (goal != null && (o.fitGoal || (goal >= lo - 1.5 && goal <= hi + 1.5))) { lo = Math.min(lo, goal); hi = Math.max(hi, goal) }
  const showGoal = goal != null && goal >= lo && goal <= hi
  const step = hi - lo < 3 ? 0.5 : hi - lo < 8 ? 1 : hi - lo < 20 ? 2 : 5
  const span = xmax - xmin, every = span <= 21 ? (o.big ? 3 : 7) : span <= 45 ? 7 : span <= 120 ? 14 : span <= 240 ? 28 : 56
  const big = !!o.big
  /** @type {any} */
  const cfg = {
    type: 'line',
    data: {
      datasets: [
        { label: 'band-lo', data: proj.map(q => ({ x: q.x, y: q.hi })), borderWidth: 0, pointRadius: 0, pointHitRadius: 0, fill: false },
        { label: 'band', data: proj.map(q => ({ x: q.x, y: q.lo })), borderWidth: 0, pointRadius: 0, pointHitRadius: 0, backgroundColor: c + '22', fill: '-1' },
        { label: 'Prognoza', data: proj.map(q => ({ x: q.x, y: q.y })), borderColor: c, borderDash: [5, 5], borderWidth: 2, pointRadius: 0, pointHitRadius: 0, fill: false },
        { label: 'Cel', data: showGoal ? [{ x: xmin, y: goal }, { x: xmax, y: goal }] : [], borderColor: okC + 'cc', borderDash: [2, 4], borderWidth: 1.5, pointRadius: 0, pointHitRadius: 0, fill: false },
        { label: 'Średnia 7 dni', data: S.avg ? avg : [], borderColor: c, backgroundColor: g, fill: true, tension: 0.25, cubicInterpolationMode: 'monotone', borderWidth: big ? 3.5 : 3, pointRadius: 0, pointHitRadius: 0, spanGaps: false },
        { label: 'Pomiar', data: S.dots ? pts.map(p => ({ x: dnum(p.date), y: p.kg })) : [], showLine: false,
          pointRadius: pts.map((p, k) => (k === pts.length - 1 ? (big ? 6 : 5) : big ? 4 : 3.5)),
          pointBackgroundColor: pts.map(p => (p.water || p.odd ? 'rgba(0,0,0,0)' : muted)), pointBorderColor: pts.map(p => (p.odd ? '#ff3b30' : muted)), pointBorderWidth: pts.map(p => (p.water || p.odd ? 1.5 : 0)), pointHoverRadius: 7, pointHitRadius: big ? 16 : 12 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false, animation: o.still ? false : { duration: 350 }, layout: { padding: { right: 10, top: S.kcal && o.steps?.length ? 16 : 6 } },
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      plugins: {
        legend: { display: false },
        wmarks: { steps: S.kcal ? o.steps || [] : [], goal: showGoal ? goal : null, muted, ok: okC },
        tooltip: { displayColors: false, filter: x => x.dataset.label === 'Pomiar' || x.dataset.label === 'Prognoza', yAlign: 'bottom',
          titleFont: { size: big ? 14 : 12 }, bodyFont: { size: big ? 14 : 12 },
          callbacks: {
            title: x => { const n = x[0].parsed.x; return dstr(n) + ' · ' + new Date(n * 864e5).toLocaleDateString(LOC(), { weekday: 'short' }) },
            label: x => {
              const n = x.parsed.x, q = byX.get(n), U = ' ' + wu()
              if (x.dataset.label === 'Prognoza') { const r = proj.find(z => z.x === n); return n > x0 && r ? [t('Prognoza') + ': ' + fmtKg(x.parsed.y.toFixed(1)) + U, t('Zakres') + ': ' + fmtKg(r.lo.toFixed(1)) + '–' + fmtKg(r.hi.toFixed(1)) + U] : [] }
              if (!q) return []
              const out = [t('Pomiar') + ': ' + fmtKg(q.p.kg.toFixed(1)) + U + (q.p.water ? ' (' + t('woda') + ')' : q.p.odd ? ' (' + t('odstaje – nie liczę') + ')' : ''), t('Średnia 7 dni') + ': ' + fmtKg(q.p.avg.toFixed(1)) + U]
              if (q.prev) out.push(t('Od poprzedniego') + ': ' + sign(q.p.kg - q.prev.kg) + U)
              return out
            }
          } }
      },
      scales: {
        x: { type: 'linear', min: xmin, max: xmax, grid: { color: line, drawTicks: false }, border: { display: false },
          afterBuildTicks: ax => { const tk = [], mon = n => n - ((new Date(n * 864e5).getDay() + 6) % 7); for (let n = every < 7 ? Math.ceil(xmin) : mon(Math.ceil(xmin)); n <= xmax; n += every) if (n >= xmin) tk.push({ value: n }); ax.ticks = tk },
          ticks: { color: muted, maxRotation: 0, autoSkip: true, padding: 6, font: { size: big ? 12 : 11 }, callback: v => dstr(v) } },
        y: { min: Math.floor((lo - step * 0.2) / step) * step, max: Math.ceil((hi + step * 0.2) / step) * step, grid: { color: line }, border: { display: false },
          ticks: { color: muted, stepSize: step, font: { size: big ? 12 : 11 }, callback: v => (Math.abs(+v / step - Math.round(+v / step)) < 1e-6 ? fmtKg(v) : '') } }
      }
    },
    plugins: [marks]
  }
  return new Chart(canvas, cfg)
}
