// Geometry of the report figure (front + back body, 340 × 232 units): body parts with a callout, their values and
// label positions pushed apart. Shared by the on-screen figure (ReportBody.vue) and the story picture (story.js).
import { femX } from './bodyShapes'

export const FIG_W = 340, FIG_H = 232, FRONT_X = 68, BACK_X = 172, TOP = 8

export const PARTS = [
  { t: 'Barki', m: ['shoulders', 'sidedelts'], v: 0, p: [27, 45] },
  { t: 'Klatka', m: ['chest', 'upperchest'], v: 0, p: [40, 51] },
  { t: 'Biceps', m: ['biceps', 'brachialis'], v: 0, p: [22, 64] },
  { t: 'Brzuch', m: ['abs', 'obliques'], v: 0, p: [45, 82] },
  { t: 'Przód ud', m: ['quads'], v: 0, p: [40, 140] },
  { t: 'Łydki', m: ['calves', 'soleus', 'shins'], v: 0, p: [41, 184] },
  { t: 'Tył barków', m: ['reardelts', 'rotator'], v: 1, p: [73, 45] },
  { t: 'Plecy', m: ['lats', 'upperback', 'traps'], v: 1, p: [63, 62] },
  { t: 'Triceps', m: ['triceps'], v: 1, p: [74, 64] },
  { t: 'Dolne plecy', m: ['lowerback'], v: 1, p: [53, 86] },
  { t: 'Pośladki', m: ['glutes', 'abductors'], v: 1, p: [59, 112] },
  { t: 'Tył ud', m: ['hamstrings'], v: 1, p: [60, 146] }
]

/** weighted average % of the muscles of one body part (null = no data) */
export function partVal(muscles, ms) {
  let sum = 0, n = 0
  for (const m of ms) { const x = muscles[m]; if (x) { sum += x.pct * x.n; n += x.n } }
  return n ? Math.round(sum / n * 10) / 10 : null
}
export const tone = v => (v == null ? '' : v > 0.5 ? 'up' : v < -0.5 ? 'down' : 'flat')

/** callouts: front parts on the left edge, back parts on the right, never closer than 30 units */
// the female figure is the same drawing reshaped by height (bodyShapes femX): the points move with it
export function callouts(muscles, fem = false) {
  const out = []
  for (const side of [0, 1]) {
    const list = PARTS.filter(c => c.v === side).map(c => ({ ...c, val: partVal(muscles, c.m) })).filter(c => c.val != null)
      .map(c => { const p = fem ? [femX(c.p[0], c.p[1]), c.p[1]] : c.p; return { ...c, px: p[0] + (side ? BACK_X : FRONT_X), py: p[1] + TOP, ty: 0 } })
      .sort((a, b) => a.py - b.py)
    let y = -Infinity
    for (const c of list) { c.ty = Math.max(c.py, y + 30); y = c.ty }
    const over = list.length ? list.at(-1).ty - 218 : 0
    if (over > 0) for (const c of list) c.ty -= over
    for (let i = 1; i < list.length; i++) list[i].ty = Math.max(list[i].ty, list[i - 1].ty + 30)
    for (const c of list) {
      const tx = side ? FIG_W - 2 : 2, ex = side ? 282 : 58
      out.push({ t: c.t, val: c.val, tone: tone(c.val), px: c.px, py: c.py, tx, ty: c.ty, side, ex, anchor: side ? 'end' : 'start',
        line: `M${c.px} ${c.py}L${ex} ${c.ty}L${side ? ex + 6 : ex - 6} ${c.ty}` })
    }
  }
  return out
}
