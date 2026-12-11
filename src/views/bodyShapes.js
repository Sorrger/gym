// Body figure shapes (front + back, 100 × 210 units each), shared by BodyMap, the report figure and the share pictures.
// Anatomical muscle shapes (Dec 11 2026, replaced the ellipses): the left half is drawn as points, the right is its
// mirror. Muscles leave small gaps between each other, so they read as separate muscles on any background.
// The female body is the same drawing reshaped by height (narrower shoulders and waist, wider hips) + hair.

// a path from points: ['M', x, y], ['Q', cx, cy, x, y], ['L', x, y]; f = mirror to the right side
/** @param {any[]} pts @param {boolean} f @param {(x: number, y: number) => number} [tx] */
const P = (pts, f, tx = (x, y) => x) => pts.map(([c, ...n]) => c + n.map((v, i) => (i % 2 === 0 ? +tx(f ? 100 - v : v, n[i + 1]).toFixed(2) : v)).join(' ')).join('') + 'Z'
// silhouette, left half from the top of the head to the crotch; the right half is mirrored back up
/** @type {any[]} */
const SIL_L = [['M', 50, 3], ['Q', 41, 3, 41.5, 14], ['Q', 42, 22, 45, 25], ['L', 45, 29], ['Q', 40, 31, 33, 33], ['Q', 24, 35, 22.5, 44], ['Q', 21, 52, 21.5, 60], ['Q', 20, 68, 20.5, 74], ['Q', 16, 86, 16, 100], ['Q', 15.5, 106, 16.5, 110], ['Q', 15, 117, 18.5, 119.5], ['Q', 22.5, 119, 22.5, 112], ['Q', 23, 108, 24, 105], ['Q', 28, 94, 29, 83], ['Q', 30, 75, 30.5, 70], ['Q', 32, 62, 33, 58], ['Q', 34, 72, 35, 84], ['Q', 33, 94, 33.5, 104], ['Q', 30.5, 120, 31.5, 138], ['Q', 33, 150, 35.5, 158], ['Q', 34, 170, 36, 184], ['Q', 37, 196, 37.5, 201], ['Q', 33, 205, 36, 208], ['L', 46, 208], ['Q', 47, 203, 45.5, 199], ['Q', 46.5, 186, 46.5, 175], ['Q', 47, 166, 46, 158], ['Q', 48, 140, 48.5, 124], ['L', 50, 112]]
function silhouette(tx) {
  const L = SIL_L, xy = (x, y) => +tx(x, y).toFixed(2) + ' ' + y
  let d = 'M' + xy(L[0][1], L[0][2])
  for (const [c, ...n] of L.slice(1)) d += c + (c === 'Q' ? xy(n[0], n[1]) + ' ' + xy(n[2], n[3]) : xy(n[0], n[1]))
  for (let i = L.length - 1; i >= 1; i--) {
    const [c, ...n] = L[i], prev = L[i - 1].slice(-2)
    d += c + (c === 'Q' ? xy(100 - n[0], n[1]) + ' ' : '') + xy(100 - prev[0], prev[1])
  }
  return d + 'Z'
}

// [muscle, 2 = both sides | 1 = one shape across the middle, points]
const FRONT_PTS = [
  ['traps', 2, [['M', 45, 29], ['Q', 40, 31, 34, 33.2], ['L', 42, 33.5], ['Q', 45, 32, 46.5, 30]]],
  ['shoulders', 2, [['M', 33.5, 33.8], ['Q', 25, 35, 23.3, 44], ['Q', 22.6, 50, 24.2, 54.5], ['Q', 27.5, 47, 32, 44.5], ['Q', 35, 40, 38, 36], ['Q', 36, 34.2, 33.5, 33.8]]],
  ['chest', 2, [['M', 49.3, 36], ['L', 39.3, 35.6], ['Q', 34.5, 40, 32.6, 46], ['Q', 32.5, 52.5, 37, 55], ['Q', 43, 57.3, 49.3, 54.5]]],
  ['biceps', 2, [['M', 25, 55.5], ['Q', 22.4, 60, 22.6, 66.5], ['Q', 23.2, 72, 25.6, 74.5], ['Q', 29.2, 71, 29.8, 63], ['Q', 29.6, 56.5, 28.6, 51.5], ['Q', 26.3, 52.5, 25, 55.5]]],
  ['forearms', 2, [['M', 21.6, 76.5], ['Q', 18.2, 84, 17.3, 95], ['Q', 17, 102, 17.8, 107.5], ['L', 22, 107.5], ['Q', 26, 97, 27.6, 86], ['Q', 28.3, 79, 26.6, 76], ['Q', 24, 75, 21.6, 76.5]]],
  ['obliques', 2, [['M', 34.6, 58.5], ['Q', 33.8, 66, 34.8, 74], ['Q', 35.6, 84, 38.6, 93], ['L', 42.2, 95], ['L', 42.2, 58.5], ['Q', 38, 57.6, 34.6, 58.5]]],
  ['abs', 2, [['M', 43.4, 58.4], ['L', 49.3, 58.4], ['L', 49.3, 65.6], ['L', 43.4, 66.2]]],
  ['abs', 2, [['M', 43.4, 67.4], ['L', 49.3, 67], ['L', 49.3, 74.2], ['L', 43.4, 74.8]]],
  ['abs', 2, [['M', 43.4, 76], ['L', 49.3, 75.6], ['L', 49.3, 83], ['L', 43.4, 83.4]]],
  ['abs', 2, [['M', 43.4, 84.6], ['L', 49.3, 84.3], ['L', 49.3, 99], ['Q', 45, 96, 43.4, 92]]],
  ['quads', 2, [['M', 36.2, 104], ['Q', 32.6, 115, 32.8, 129], ['Q', 33.4, 142, 37, 151], ['L', 39.2, 150.5], ['Q', 38.4, 131, 40, 113], ['Q', 39.4, 107, 36.2, 104]]],
  ['quads', 2, [['M', 41.2, 106], ['Q', 39.4, 120, 39.8, 135], ['Q', 40.6, 146, 42.8, 151], ['Q', 45.4, 141, 45.4, 126], ['Q', 45, 113, 41.2, 106]]],
  ['quads', 2, [['M', 45.8, 134], ['Q', 44, 143, 43.8, 151.5], ['Q', 46.2, 155, 48, 151], ['Q', 48.4, 141, 45.8, 134]]],
  ['adductors', 2, [['M', 42.6, 103], ['Q', 46.6, 106, 49.2, 111], ['L', 48.4, 128], ['Q', 47, 130, 46.4, 126], ['Q', 46, 112, 42.6, 103]]],
  ['shins', 2, [['M', 37, 161], ['Q', 35.4, 173, 37, 186], ['L', 39.8, 197], ['Q', 41.6, 182, 41.2, 166], ['Q', 39.8, 160, 37, 161]]],
  ['calves', 2, [['M', 43.2, 161], ['Q', 46.4, 168, 46.2, 179], ['Q', 45.4, 188, 43.6, 192], ['Q', 41.8, 178, 42.2, 166]]]
]
const BACK_PTS = [
  ['traps', 1, [['M', 50, 25], ['L', 45.4, 29.4], ['Q', 40, 31.5, 34.5, 33.5], ['Q', 41, 37, 44.5, 44], ['L', 50, 64], ['L', 55.5, 44], ['Q', 59, 37, 65.5, 33.5], ['Q', 60, 31.5, 54.6, 29.4]]],
  ['reardelts', 2, [['M', 33.5, 34], ['Q', 25, 35, 23.3, 44], ['Q', 22.6, 50, 24.2, 54.5], ['Q', 28, 48, 33, 46], ['Q', 38, 44.5, 40.5, 42], ['Q', 37.5, 36.4, 33.5, 34]]],
  ['upperback', 2, [['M', 40.6, 42.4], ['Q', 36, 45, 33.6, 47.6], ['Q', 36, 52.4, 41, 53.2], ['Q', 45.6, 54.6, 48.2, 58], ['L', 45.2, 47.4]]],
  ['lats', 2, [['M', 33.8, 48.6], ['Q', 32.8, 57, 34.4, 66], ['Q', 36.4, 78, 42.4, 88], ['L', 47, 85], ['Q', 46.6, 70, 48.4, 59.6], ['Q', 44, 54, 39.6, 53.4], ['Q', 36, 52.4, 33.8, 48.6]]],
  ['triceps', 2, [['M', 24.6, 55.6], ['Q', 22.2, 61, 22.6, 68], ['Q', 23.4, 73, 26, 75], ['Q', 29.4, 70, 29.8, 62], ['Q', 29.4, 56, 28.4, 52.6], ['Q', 26, 53, 24.6, 55.6]]],
  ['forearms', 2, [['M', 21.6, 76.5], ['Q', 18.2, 84, 17.3, 95], ['Q', 17, 102, 17.8, 107.5], ['L', 22, 107.5], ['Q', 26, 97, 27.6, 86], ['Q', 28.3, 79, 26.6, 76], ['Q', 24, 75, 21.6, 76.5]]],
  ['lowerback', 2, [['M', 49.2, 65], ['Q', 46, 74, 46.2, 86], ['Q', 45, 90, 43.8, 93], ['Q', 46.6, 97.5, 49.2, 99]]],
  ['glutes', 2, [['M', 49.3, 101], ['Q', 41, 98, 35.4, 104], ['Q', 32.4, 112, 34.4, 120], ['Q', 41, 125.5, 49.3, 121.5]]],
  ['hamstrings', 2, [['M', 34.6, 123], ['Q', 32.6, 136, 35.4, 151], ['L', 39.4, 156], ['Q', 40.4, 138, 40.8, 125.5], ['Q', 37.4, 125, 34.6, 123]]],
  ['hamstrings', 2, [['M', 42, 125.8], ['Q', 41.4, 140, 41.6, 156], ['L', 45.4, 152], ['Q', 47.8, 138, 48, 125], ['Q', 45, 126.2, 42, 125.8]]],
  ['calves', 2, [['M', 38, 160], ['Q', 34.2, 168, 35.8, 180], ['Q', 38.4, 186, 40.6, 182], ['Q', 41.2, 170, 40.6, 160.5]]],
  ['calves', 2, [['M', 42, 160.5], ['Q', 47.2, 165, 46.8, 176], ['Q', 45.4, 185, 42.6, 186.5], ['Q', 41.4, 172, 42, 160.5]]]
]
const build = (list, tx) => list.flatMap(([m, n, pts]) => (n === 2 ? [{ m, d: P(pts, false, tx) }, { m, d: P(pts, true, tx) }] : [{ m, d: P(pts, false, tx) }]))

// female: x squeezed or widened around the middle line, by height (head, shoulders, waist, hips, legs)
const FEM_K = [[0, 0.94], [27, 0.94], [34, 0.86], [60, 0.86], [80, 0.8], [92, 0.84], [108, 1.04], [125, 1.02], [160, 0.98], [210, 0.96]]
export function femK(y) {
  for (let i = 1; i < FEM_K.length; i++) if (y <= FEM_K[i][0]) { const [y0, k0] = FEM_K[i - 1], [y1, k1] = FEM_K[i]; return k0 + (k1 - k0) * (y - y0) / (y1 - y0) }
  return FEM_K.at(-1)[1]
}
export const femX = (x, y) => 50 + (x - 50) * femK(y)
const same = (x, y) => x

export const BASE = [silhouette(same)]
export const FRONT = build(FRONT_PTS, same)
export const BACK = build(BACK_PTS, same)
export const VIEWS = [{ id: 'f', name: 'Przód', regions: FRONT }, { id: 'b', name: 'Tył', regions: BACK }]

export const BASE_F = [silhouette(femX)]
const HAIR_FRONT = ['M40 17Q38 3 50 3.5Q62 3 60 17Q59 9 50 8.5Q41 9 40 17Z M40.5 13Q37 24 39 34L42 33Q40 24 41.5 17Z M59.5 13Q63 24 61 34L58 33Q60 24 58.5 17Z']
const HAIR_BACK = ['M40 15Q39 3 50 3.5Q61 3 60 15Q61 24 58 33Q50 37 42 33Q39 24 40 15Z']
export const FRONT_F = build(FRONT_PTS, femX)
export const BACK_F = build(BACK_PTS, femX)
const VIEWS_F = [{ id: 'f', name: 'Przód', regions: FRONT_F, hair: HAIR_FRONT }, { id: 'b', name: 'Tył', regions: BACK_F, hair: HAIR_BACK }]
/** shapes of the figure for the chosen body: { BASE, VIEWS } (VIEWS[i].hair = hair paths, female only) */
export const shapesFor = fem => (fem ? { BASE: BASE_F, VIEWS: VIEWS_F } : { BASE, VIEWS })

// thin lines between muscles are cut out of the figure with a mask, so they show whatever is behind it (card, hero
// colour, story gradient) – translucent fills can't be separated by a stroke in a fixed colour
export const GAP = 0.8
let uid = 0
export const maskId = () => 'figgap' + ++uid
/** SVG <mask> body cutting a GAP-wide line along every muscle edge of one view */
export const gapMask = (id, regions) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="230"><rect x="-10" y="-10" width="120" height="230" fill="#fff"/>${regions.map(r => `<path d="${r.d}" fill="none" stroke="#000" stroke-width="${GAP}" stroke-linejoin="round"/>`).join('')}</mask>`
