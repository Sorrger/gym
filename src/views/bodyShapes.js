// Body figure shapes (front + back, 100 × 210 units each), shared by BodyMap, the report figure and the share pictures.
// Anatomical muscle shapes (Dec 11 2026, replaced the ellipses): the left half is drawn as points, the right is its
// mirror. Muscles leave small gaps between each other, so they read as separate muscles on any background.
// The female body is the same drawing reshaped by height (narrower shoulders and waist, wider hips) + hair.

// a path from points: ['M', x, y], ['Q', cx, cy, x, y], ['L', x, y]; f = mirror to the right side
/** @param {any[]} pts @param {boolean} f @param {(x: number, y: number) => number} [tx] */
const P = (pts, f, tx = (x, y) => x) => pts.map(([c, ...n]) => c + n.map((v, i) => (i % 2 === 0 ? +tx(f ? 100 - v : v, n[i + 1]).toFixed(2) : v)).join(' ')).join('') + 'Z'
// silhouette, left half from the top of the head to the crotch; the right half is mirrored back up
/** @type {any[]} */
const SIL_L = [['M', 50, 3], ['Q', 41.2, 3, 41.5, 13.5], ['Q', 40, 14, 40.4, 17], ['Q', 41, 19.6, 42.2, 19.4], ['Q', 43, 23, 44.8, 25], ['L', 45, 29.4], ['Q', 40, 31, 33.4, 33], ['Q', 24, 34.6, 22.4, 44], ['Q', 21.2, 51, 21.8, 58], ['Q', 20.6, 66, 21, 73.4], ['Q', 17.6, 82, 17, 92], ['Q', 16.6, 100, 17.4, 105.6], ['Q', 14.6, 110, 16, 116.4], ['Q', 18.6, 121.6, 21.6, 118.6], ['Q', 23.4, 115, 23.2, 110], ['Q', 23.4, 107, 24, 105], ['Q', 28, 94, 29, 83], ['Q', 30, 75, 30.5, 70], ['Q', 32, 62, 33, 58], ['Q', 34, 72, 35, 84], ['Q', 33, 94, 33.5, 104], ['Q', 30.2, 118, 31.4, 134], ['Q', 32.8, 148, 35.4, 157], ['Q', 33.2, 166, 34.4, 178], ['Q', 36, 190, 37.6, 199], ['Q', 33.6, 202.6, 34.6, 206.6], ['Q', 35.6, 208.6, 39, 208.4], ['L', 45.4, 208.2], ['Q', 46.6, 204, 45.6, 199], ['Q', 46.9, 188, 46.8, 175], ['Q', 46.9, 164, 46.2, 157], ['Q', 48, 140, 48.5, 124], ['L', 50, 112]]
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
  ['neck', 2, [['M', 45.4, 22.4], ['Q', 46.4, 27.8, 48.8, 32.2], ['L', 49.5, 31.4], ['Q', 47.6, 26.4, 46.7, 21.8]]], // sternocleidomastoid
  // deltoid: front head (shoulders) inside, side head (sidedelts) outside – split where the old head line ran
  ['sidedelts', 2, [['M', 31.4, 34], ['Q', 25, 35, 23.3, 44], ['Q', 22.6, 50, 24.2, 54.5], ['Q', 25.3, 52.2, 26.2, 49.6], ['Q', 27.6, 41.4, 31.4, 34]]],
  ['shoulders', 2, [['M', 33.5, 33.8], ['Q', 29.4, 41.4, 27.6, 48.6], ['Q', 29.6, 46, 32, 44.5], ['Q', 35, 40, 38, 36], ['Q', 36, 34.2, 33.5, 33.8]]],
  // chest: upper (clavicular) head and the mid / lower (sternal) part, split where the old head line ran
  ['upperchest', 2, [['M', 49.3, 36], ['L', 39.3, 35.6], ['Q', 36.2, 38.2, 34.9, 40.4], ['Q', 42, 42.6, 49.3, 43.6]]],
  ['chest', 2, [['M', 49.3, 45.2], ['Q', 41.6, 44.4, 34.3, 41.8], ['Q', 33, 43.8, 32.6, 46], ['Q', 32.5, 52.5, 37, 55], ['Q', 43, 57.3, 49.3, 54.5]]],
  // upper arm: biceps in front, brachialis showing on the outer side of its lower half
  ['biceps', 2, [['M', 26.6, 54.6], ['Q', 25.4, 60, 25.6, 66], ['Q', 25.9, 71.4, 26.9, 74.2], ['Q', 29.2, 71, 29.8, 63], ['Q', 29.6, 56.5, 28.6, 51.5], ['Q', 26.6, 52.4, 25.6, 55]]],
  ['brachialis', 2, [['M', 24.6, 56.4], ['Q', 22.2, 61.6, 22.5, 67.4], ['Q', 23, 72.4, 25.8, 74.9], ['Q', 24.9, 70.6, 24.8, 65.6], ['Q', 24.7, 60.4, 24.6, 56.4]]],
  // forearm, front: brachioradialis on the thumb side, the wrist / finger flexors inside
  ['brachiorad', 2, [['M', 21.6, 76.5], ['Q', 18.2, 84, 17.3, 95], ['Q', 17.1, 98.6, 17.4, 101.2], ['Q', 19.4, 98.6, 20.1, 95.6], ['Q', 22, 86.6, 24, 77.8], ['Q', 22.8, 76.4, 21.6, 76.5]]],
  ['forearms', 2, [['M', 25.2, 77.4], ['Q', 23.2, 87.6, 21.1, 97.6], ['Q', 19.6, 102, 18.4, 107.5], ['L', 22, 107.5], ['Q', 26, 97, 27.6, 86], ['Q', 28.3, 79, 26.6, 76], ['Q', 25.8, 76.4, 25.2, 77.4]]],
  ['obliques', 2, [['M', 34.6, 58.5], ['Q', 33.8, 66, 34.8, 74], ['Q', 35.6, 84, 38.6, 93], ['L', 42.2, 95], ['L', 42.2, 58.5], ['Q', 38, 57.6, 34.6, 58.5]]],
  ['abs', 2, [['M', 43.4, 58.4], ['L', 49.3, 58.4], ['L', 49.3, 65.6], ['L', 43.4, 66.2]]],
  ['abs', 2, [['M', 43.4, 67.4], ['L', 49.3, 67], ['L', 49.3, 74.2], ['L', 43.4, 74.8]]],
  ['abs', 2, [['M', 43.4, 76], ['L', 49.3, 75.6], ['L', 49.3, 83], ['L', 43.4, 83.4]]],
  ['abs', 2, [['M', 43.4, 84.6], ['L', 49.3, 84.3], ['L', 49.3, 99], ['Q', 45, 96, 43.4, 92]]],
  ['quads', 2, [['M', 36.2, 104], ['Q', 32.6, 115, 32.8, 129], ['Q', 33.4, 142, 37, 151], ['L', 39.2, 150.5], ['Q', 38.4, 131, 40, 113], ['Q', 39.4, 107, 36.2, 104]]],
  ['quads', 2, [['M', 41.2, 106], ['Q', 39.4, 120, 39.8, 135], ['Q', 40.6, 146, 42.8, 151], ['Q', 45.4, 141, 45.4, 126], ['Q', 45, 113, 41.2, 106]]],
  ['quads', 2, [['M', 45.8, 134], ['Q', 44, 143, 43.8, 151.5], ['Q', 46.2, 155, 48, 151], ['Q', 48.4, 141, 45.8, 134]]],
  ['abductors', 2, [['M', 35.4, 96.6], ['Q', 33.4, 99.6, 33.6, 103.6], ['L', 35.8, 103.2], ['Q', 36.6, 99.6, 35.4, 96.6]]], // tensor fasciae latae
  ['hipflex', 2, [['M', 38.4, 96.2], ['Q', 40.8, 98.4, 42.4, 101.8], ['L', 40.8, 104.2], ['Q', 38.6, 101.4, 37.2, 97.8]]], // iliopsoas / upper rectus femoris
  ['adductors', 2, [['M', 42.6, 103], ['Q', 46.6, 106, 49.2, 111], ['L', 48.4, 128], ['Q', 47, 130, 46.4, 126], ['Q', 46, 112, 42.6, 103]]],
  ['shins', 2, [['M', 37, 161], ['Q', 35.4, 173, 37, 186], ['L', 39.8, 197], ['Q', 41.6, 182, 41.2, 166], ['Q', 39.8, 160, 37, 161]]],
  ['calves', 2, [['M', 43.2, 161], ['Q', 46.4, 168, 46.2, 179], ['Q', 45.4, 188, 43.6, 192], ['Q', 41.8, 178, 42.2, 166]]]
]
const BACK_PTS = [
  ['neck', 2, [['M', 46.2, 20.6], ['Q', 45.6, 23.6, 45.8, 27.2], ['L', 49.2, 24], ['L', 49.2, 20.6]]], // neck extensors (splenius)
  ['traps', 1, [['M', 50, 25], ['L', 45.4, 29.4], ['Q', 40, 31.5, 34.5, 33.5], ['Q', 41, 37, 44.5, 44], ['L', 50, 64], ['L', 55.5, 44], ['Q', 59, 37, 65.5, 33.5], ['Q', 60, 31.5, 54.6, 29.4]]],
  ['reardelts', 2, [['M', 33.5, 34], ['Q', 25, 35, 23.3, 44], ['Q', 22.6, 50, 24.2, 54.5], ['Q', 28, 48, 33, 46], ['Q', 38, 44.5, 40.5, 42], ['Q', 37.5, 36.4, 33.5, 34]]],
  // shoulder blade: infraspinatus / teres (rotator cuff) on the outer part, rhomboids + middle traps (upperback) inside
  ['rotator', 2, [['M', 40.4, 42.8], ['Q', 36.2, 45, 33.8, 47.6], ['Q', 36.6, 50.2, 40, 50.6], ['Q', 41.4, 46.6, 40.4, 42.8]]],
  ['upperback', 2, [['M', 41.8, 43.2], ['Q', 43, 47.4, 41.4, 51.8], ['Q', 37.6, 52, 34.6, 50.2], ['Q', 37, 52.8, 41, 53.4], ['Q', 45.6, 54.6, 48.2, 58], ['L', 45.2, 47.4]]],
  ['lats', 2, [['M', 33.8, 48.6], ['Q', 32.8, 57, 34.4, 66], ['Q', 36.4, 78, 42.4, 88], ['L', 47, 85], ['Q', 46.6, 70, 48.4, 59.6], ['Q', 44, 54, 39.6, 53.4], ['Q', 36, 52.4, 33.8, 48.6]]],
  ['triceps', 2, [['M', 24.6, 55.6], ['Q', 22.2, 61, 22.6, 68], ['Q', 23.4, 73, 26, 75], ['Q', 29.4, 70, 29.8, 62], ['Q', 29.4, 56, 28.4, 52.6], ['Q', 26, 53, 24.6, 55.6]]],
  ['forearmext', 2, [['M', 21.6, 76.5], ['Q', 18.2, 84, 17.3, 95], ['Q', 17, 102, 17.8, 107.5], ['L', 22, 107.5], ['Q', 26, 97, 27.6, 86], ['Q', 28.3, 79, 26.6, 76], ['Q', 24, 75, 21.6, 76.5]]], // wrist / finger extensors
  ['lowerback', 2, [['M', 49.2, 65], ['Q', 46, 74, 46.2, 86], ['Q', 45, 90, 43.8, 93], ['Q', 46.6, 97.5, 49.2, 99]]],
  ['abductors', 2, [['M', 46, 99.6], ['Q', 39.6, 98.8, 35.4, 103.6], ['Q', 34.6, 105.4, 34.4, 107.4], ['Q', 40.4, 104.4, 46.6, 104.8], ['Q', 46.8, 102, 46, 99.6]]], // gluteus medius
  ['glutes', 2, [['M', 49.3, 104.4], ['Q', 47.6, 105.6, 47.4, 106], ['Q', 41, 105.6, 35, 109.2], ['Q', 33.2, 114, 34.4, 120], ['Q', 41, 125.5, 49.3, 121.5]]],
  ['hamstrings', 2, [['M', 34.6, 123], ['Q', 32.6, 136, 35.4, 151], ['L', 39.4, 156], ['Q', 40.4, 138, 40.8, 125.5], ['Q', 37.4, 125, 34.6, 123]]],
  ['hamstrings', 2, [['M', 42, 125.8], ['Q', 41.4, 140, 41.6, 156], ['L', 45.4, 152], ['Q', 47.8, 138, 48, 125], ['Q', 45, 126.2, 42, 125.8]]],
  ['calves', 2, [['M', 38, 160], ['Q', 34.2, 168, 35.8, 180], ['Q', 38.4, 186, 40.6, 182], ['Q', 41.2, 170, 40.6, 160.5]]],
  ['calves', 2, [['M', 42, 160.5], ['Q', 47.2, 165, 46.8, 176], ['Q', 45.4, 185, 42.6, 186.5], ['Q', 41.4, 172, 42, 160.5]]],
  // soleus: below and beside the two calf heads, down to the Achilles tendon
  ['soleus', 2, [['M', 35.6, 182.4], ['Q', 36.6, 189, 39, 194.6], ['L', 40.8, 194.8], ['Q', 40.2, 189.6, 39.4, 186.8], ['Q', 37, 185.6, 35.6, 182.4]]],
  ['soleus', 2, [['M', 46.4, 180.4], ['Q', 46, 188, 42.8, 194.6], ['L', 41.6, 194.6], ['Q', 41.8, 190.8, 42.8, 188.2], ['Q', 45.2, 185.6, 46.4, 180.4]]]
]
// separation INSIDE muscles (heads, fibre groups) as open lines, left half, mirrored like the muscles: cut thinner
// than the gaps between muscles, so a muscle still reads as one – the anatomy-chart look ("separacja mięśniowa")
const DETAIL_FRONT = [
  [['M', 28.2, 56.5], ['Q', 27.4, 63.5, 27.8, 71]], // biceps: two heads
  [['M', 38, 140], ['Q', 40.8, 146, 43.4, 147.6]] // knee: teardrop of the inner quad
]
const DETAIL_BACK = [
  [['M', 31, 35.4], ['Q', 28, 41, 26.6, 49.5]], // shoulder: rear / side head
  [['M', 27, 57], ['Q', 26.2, 64.5, 26.6, 72]], // triceps: long / lateral head
  [['M', 36.4, 55], ['Q', 38.6, 68, 43.4, 80.5]], // lats: fibre line
  [['M', 47.6, 68], ['Q', 47, 79, 47.3, 90]] // lower back: erector column
]
const line = (pts, f, tx) => pts.map(([c, ...n]) => c + n.map((v, i) => (i % 2 === 0 ? +tx(f ? 100 - v : v, n[i + 1]).toFixed(2) : v)).join(' ')).join('')
const lines = (list, tx) => list.flatMap(pts => [line(pts, false, tx), line(pts, true, tx)])
const build = (list, tx) => list.flatMap(([m, n, pts]) => (n === 2 ? [{ m, d: P(pts, false, tx) }, { m, d: P(pts, true, tx) }] : [{ m, d: P(pts, false, tx) }]))

// female: x squeezed or widened around the middle line, by height (head, shoulders, waist, hips, legs)
const FEM_K = [[0, 0.94], [27, 0.94], [34, 0.86], [60, 0.86], [80, 0.8], [92, 0.84], [108, 1.04], [125, 1.02], [160, 0.98], [210, 0.96]]
export function femK(y) {
  for (let i = 1; i < FEM_K.length; i++) if (y <= FEM_K[i][0]) { const [y0, k0] = FEM_K[i - 1], [y1, k1] = FEM_K[i]; return k0 + (k1 - k0) * (y - y0) / (y1 - y0) }
  return FEM_K.at(-1)[1]
}
// a relaxed standing pose: the arms hang a little away from the body (a mannequin keeps them glued to the sides). Arm
// points are told from the torso / legs by how far they are from the middle line (hands end at y 122)
const ARM_D = y => (y > 100 ? 22 : 18.5)
const spread = (x, y) => (y > 48 && y < 122 && Math.abs(x - 50) > ARM_D(y) ? Math.sign(x - 50) * (y - 48) * 0.09 : 0)
export const femX = (x, y) => 50 + (x - 50) * femK(y) + spread(x, y)
// male: an athletic V – broader shoulders and upper back, narrower waist. Between the armpit and the hand the arms
// keep their own width and only move with the side of the torso (scaling them too would push the forearms into the waist)
const MALE_K = [[0, 1], [30, 1], [36, 1.06], [52, 1.05], [66, 0.99], [82, 0.93], [96, 0.96], [108, 1], [210, 1]]
const kAt = (K, y) => { for (let i = 1; i < K.length; i++) if (y <= K[i][0]) { const [y0, k0] = K[i - 1], [y1, k1] = K[i]; return k0 + (k1 - k0) * (y - y0) / (y1 - y0) } return K.at(-1)[1] }
const TORSO = 16 // half-width of the torso where the arms hang beside it (y 48–108)
export function maleX(x, y) {
  const k = kAt(MALE_K, y), d = x - 50, a = Math.abs(d)
  if (y < 48 || y > 108 || a <= TORSO) return 50 + d * k + spread(x, y)
  return 50 + Math.sign(d) * (a + TORSO * (k - 1)) + spread(x, y)
}
const same = maleX

export const BASE = [silhouette(same)]
export const FRONT = build(FRONT_PTS, same)
export const BACK = build(BACK_PTS, same)
export const VIEWS = [{ id: 'f', name: 'Przód', regions: FRONT, lines: lines(DETAIL_FRONT, same) }, { id: 'b', name: 'Tył', regions: BACK, lines: lines(DETAIL_BACK, same) }]

export const BASE_F = [silhouette(femX)]
// hair frames the face and falls to the shoulders (was a helmet with two strands)
const HAIR_FRONT = ['M50 2Q37 2 38.4 16Q38.2 28 35.8 36.4L41.2 35.2Q42.6 28 42.6 20Q43 11.2 50 10.4Q57 11.2 57.4 20Q57.4 28 58.8 35.2L64.2 36.4Q61.8 28 61.6 16Q63 2 50 2Z']
const HAIR_BACK = ['M50 2.4Q38 2.4 38.8 16Q38.4 27.4 36.6 36.2Q50 39.6 63.4 36.2Q61.6 27.4 61.2 16Q62 2.4 50 2.4Z']
// female chest: a rounder, lower edge (bust) – the rest of the front is the same drawing reshaped
const FRONT_PTS_F = FRONT_PTS.map(r => (r[0] === 'chest' ? ['chest', 2, [['M', 49.3, 45.2], ['Q', 41.6, 44.4, 34.2, 41.8], ['Q', 32.8, 44, 32.4, 46.5], ['Q', 31.6, 55, 37, 58], ['Q', 44, 60.6, 49.3, 56]]] : r))
export const FRONT_F = build(FRONT_PTS_F, femX)
export const BACK_F = build(BACK_PTS, femX)
const VIEWS_F = [{ id: 'f', name: 'Przód', regions: FRONT_F, hair: HAIR_FRONT, lines: lines(DETAIL_FRONT, femX) }, { id: 'b', name: 'Tył', regions: BACK_F, hair: HAIR_BACK, lines: lines(DETAIL_BACK, femX) }]
/** shapes of the figure for the chosen body: { BASE, VIEWS } (VIEWS[i].hair = hair paths, female only) */
export const shapesFor = fem => (fem ? { BASE: BASE_F, VIEWS: VIEWS_F } : { BASE, VIEWS })

// thin lines between muscles are cut out of the figure with a mask, so they show whatever is behind it (card, hero
// colour, story gradient) – translucent fills can't be separated by a stroke in a fixed colour
export const GAP = 0.65
let uid = 0
export const maskId = () => 'figgap' + ++uid
/** SVG <mask> body cutting a GAP-wide line along every muscle edge of one view */
export const gapMask = (id, regions, inner = []) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="120" height="230"><rect x="-10" y="-10" width="120" height="230" fill="#fff"/>${regions.map(r => `<path d="${r.d}" fill="none" stroke="#000" stroke-width="${GAP}" stroke-linejoin="round"/>`).join('')}${inner.map(d => `<path d="${d}" fill="none" stroke="#000" stroke-width="${GAP * 0.6}" stroke-linecap="round"/>`).join('')}</mask>`
