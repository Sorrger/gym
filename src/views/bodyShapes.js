// Body figure shapes (front + back, 100 × 210 units each), shared by BodyMap and the report figure.
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`
const rect = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`
const pair = (m, f) => [{ m, d: f(false) }, { m, d: f(true) }]   // left + mirrored right side
const X = (x, flip) => (flip ? 100 - x : x)

// plain silhouette (same for front and back), 100 × 210 units
export const BASE = [
  ell(50, 16, 10, 12), rect(44, 25, 12, 10, 3),
  'M30 38Q50 32 70 38L72 70Q70 96 66 104L34 104Q30 96 28 70Z',
  'M34 100L66 100Q71 114 65 122L35 122Q29 114 34 100Z',
  rect(16, 40, 13, 40, 6.5), rect(71, 40, 13, 40, 6.5),
  rect(13, 78, 12, 36, 6), rect(75, 78, 12, 36, 6),
  ell(18, 119, 5, 7), ell(82, 119, 5, 7),
  rect(32, 116, 17, 52, 8.5), rect(51, 116, 17, 52, 8.5),
  rect(34, 166, 14, 38, 7), rect(52, 166, 14, 38, 7),
  ell(41, 206, 7, 3.5), ell(59, 206, 7, 3.5)
]

export const FRONT = [
  ...pair('shoulders', f => ell(X(27, f), 45, 8, 7)),
  ...pair('chest', f => `M${X(49, f)} 42Q${X(38, f)} 39 ${X(32, f)} 48Q${X(35, f)} 60 ${X(49, f)} 60Z`),
  ...pair('biceps', f => ell(X(22.5, f), 62, 5, 11)),
  ...pair('forearms', f => ell(X(19, f), 94, 5, 13)),
  { m: 'abs', d: rect(43, 63, 14, 37, 4) },
  ...pair('obliques', f => `M${X(41, f)} 64Q${X(34, f)} 66 ${X(32, f)} 77Q${X(34, f)} 92 ${X(41, f)} 100Z`),
  ...pair('quads', f => ell(X(40.5, f), 141, 8, 23)),
  ...pair('adductors', f => ell(X(46, f), 132, 2.6, 12)),
  // from the front the lower leg shows the tibialis on the outside and the inner calf head on the inside
  ...pair('shins', f => ell(X(38.6, f), 183, 3.1, 14)),
  ...pair('calves', f => ell(X(43.6, f), 185, 2.6, 11))
]
export const BACK = [
  { m: 'traps', d: 'M50 29L37 42L50 50L63 42Z' },
  ...pair('reardelts', f => ell(X(27, f), 45, 8, 7)),
  { m: 'upperback', d: 'M40 47L50 53L60 47L58 64L50 69L42 64Z' },
  ...pair('lats', f => `M${X(38, f)} 50Q${X(30, f)} 58 ${X(31, f)} 76L${X(42, f)} 90L${X(41, f)} 67Z`),
  ...pair('triceps', f => ell(X(22.5, f), 62, 5, 11)),
  ...pair('forearms', f => ell(X(19, f), 94, 5, 13)),
  { m: 'lowerback', d: rect(44, 72, 12, 27, 4) },
  ...pair('glutes', f => ell(X(41.5, f), 112, 9, 10)),
  ...pair('hamstrings', f => ell(X(40.5, f), 146, 7.5, 20)),
  ...pair('calves', f => ell(X(41, f), 182, 6, 14))
]
export const VIEWS = [{ id: 'f', name: 'Przód', regions: FRONT }, { id: 'b', name: 'Tył', regions: BACK }]

// female figure: narrower shoulders and arms, waist, wider hips and glutes, long hair (drawn in its own colour)
export const BASE_F = [
  ell(50, 16, 9.5, 11.5), rect(45, 25, 10, 10, 3),
  'M34 38Q50 34 66 38Q68.5 50 66 57Q60 64 59.5 72Q63 89 73 104L27 104Q37 89 40.5 72Q40 64 34 57Q31.5 50 34 38Z',
  'M27 104L73 104Q80 116 69 126L31 126Q20 116 27 104Z',
  rect(21.5, 40, 11, 37, 5.5), rect(67.5, 40, 11, 37, 5.5),
  rect(18.5, 75, 10, 35, 5), rect(71.5, 75, 10, 35, 5),
  ell(23, 114, 4.3, 6.3), ell(77, 114, 4.3, 6.3),
  rect(30, 118, 19, 50, 9.5), rect(51, 118, 19, 50, 9.5),
  rect(34, 166, 13, 38, 6.5), rect(53, 166, 13, 38, 6.5),
  ell(40.5, 206, 6.2, 3.1), ell(59.5, 206, 6.2, 3.1)
]
const HAIR_FRONT = ['M40 17Q38 3 50 3.5Q62 3 60 17Q59 9 50 8.5Q41 9 40 17Z M40.5 13Q37 24 39 34L42 33Q40 24 41.5 17Z M59.5 13Q63 24 61 34L58 33Q60 24 58.5 17Z']
const HAIR_BACK = ['M40 15Q39 3 50 3.5Q61 3 60 15Q61 24 58 33Q50 37 42 33Q39 24 40 15Z']
export const FRONT_F = [
  ...pair('shoulders', f => ell(X(31, f), 45, 6, 5.5)),
  ...pair('chest', f => `M${X(49, f)} 44Q${X(40, f)} 40.5 ${X(36, f)} 48Q${X(35, f)} 59.5 ${X(43, f)} 60.5Q${X(48.5, f)} 60 ${X(49, f)} 55Z`),
  ...pair('biceps', f => ell(X(27, f), 59, 4, 9.5)),
  ...pair('forearms', f => ell(X(23.5, f), 91, 4.2, 12)),
  { m: 'abs', d: rect(45, 63, 10, 34, 4) },
  ...pair('obliques', f => `M${X(43.5, f)} 63Q${X(40.5, f)} 66 ${X(41.5, f)} 73Q${X(38.5, f)} 88 ${X(43.5, f)} 98Z`),
  ...pair('quads', f => ell(X(39.5, f), 143, 8.8, 22)),
  ...pair('adductors', f => ell(X(46.5, f), 134, 2.6, 12)),
  ...pair('shins', f => ell(X(38.2, f), 183, 3, 14)),
  ...pair('calves', f => ell(X(43, f), 185, 2.5, 11))
]
export const BACK_F = [
  { m: 'traps', d: 'M50 30L40 42L50 48L60 42Z' },
  ...pair('reardelts', f => ell(X(31, f), 45, 6, 5.5)),
  { m: 'upperback', d: 'M41.5 47L50 52L58.5 47L57 61L50 66L43 61Z' },
  ...pair('lats', f => `M${X(40, f)} 50Q${X(35, f)} 56 ${X(38, f)} 67L${X(43.5, f)} 82L${X(42.5, f)} 65Z`),
  ...pair('triceps', f => ell(X(27, f), 59, 4, 9.5)),
  ...pair('forearms', f => ell(X(23.5, f), 91, 4.2, 12)),
  { m: 'lowerback', d: rect(45, 70, 10, 26, 4) },
  ...pair('glutes', f => ell(X(39.5, f), 113, 12, 12)),
  ...pair('hamstrings', f => ell(X(39.5, f), 148, 8, 20)),
  ...pair('calves', f => ell(X(40.5, f), 182, 5.5, 14))
]
const VIEWS_F = [{ id: 'f', name: 'Przód', regions: FRONT_F, hair: HAIR_FRONT }, { id: 'b', name: 'Tył', regions: BACK_F, hair: HAIR_BACK }]
/** shapes of the figure for the chosen body: { BASE, VIEWS } (VIEWS[i].hair = hair paths, female only) */
export const shapesFor = fem => (fem ? { BASE: BASE_F, VIEWS: VIEWS_F } : { BASE, VIEWS })
