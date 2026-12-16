import { PLAN, groupsOf } from './plan.js'

// Which muscles each exercise works: [main, helping]. Region ids match BodyMap.vue.
// front: neck, chest, shoulders (front delts), sidedelts, biceps, forearms, abs, obliques, abductors (TFL), quads, adductors,
//        shins (tibialis), calves (inner head)
// back:  neck (extensors), traps, reardelts, upperback, lats, triceps, lowerback, abductors (glute medius), glutes,
//        hamstrings, calves
export const MUSCLES = {
  'Wyciskanie sztangi na ławce płaskiej': [['chest'], ['shoulders', 'triceps']],
  'Wyciskanie hantli na ławce skośnej': [['chest'], ['shoulders', 'triceps']],
  'Rozpiętki na bramie z dołu do góry': [['chest'], ['shoulders']],
  // not in the plan any more – kept so old workouts still count
  'Rozpiętki na bramie': [['chest'], ['shoulders']],
  'Unoszenie hantli bokiem': [['sidedelts'], ['shoulders', 'traps', 'reardelts']],
  'Unoszenie ramienia bokiem na wyciągu': [['sidedelts'], ['shoulders', 'traps']],
  'Wyciskanie francuskie leżąc': [['triceps'], []],
  'Prostowanie ramion na wyciągu nad głową': [['triceps'], []],

  'Nauka podciągania': [['lats'], ['biceps', 'upperback', 'forearms']],
  'Wiosłowanie hantlem jednorącz z podparciem': [['lats', 'upperback'], ['biceps', 'reardelts']],
  'Wiosłowanie na wyciągu dolnym szerokim chwytem': [['upperback', 'lats'], ['reardelts', 'traps', 'biceps']],
  // not in the plan any more – kept so old workouts still count
  'Wiosłowanie sztangą T (T-bar)': [['upperback', 'lats'], ['biceps', 'reardelts', 'lowerback']],
  'Face pull na wyciągu': [['reardelts', 'upperback'], ['traps']],
  'Uginanie ramion z hantlami na ławce skośnej': [['biceps'], ['forearms']],

  'Martwy ciąg rumuński': [['hamstrings', 'glutes'], ['lowerback', 'forearms']],
  'Przysiad Zerchera': [['quads', 'glutes'], ['abs', 'upperback', 'lowerback', 'biceps']],
  'Prostowanie nóg na maszynie': [['quads'], []],
  'Uginanie nóg siedząc na maszynie': [['hamstrings'], ['calves']],
  'Wspięcia na palce stojąc': [['calves'], []],
  'Uginanie ramion z hantlami chwytem młotkowym': [['biceps', 'forearms'], []],
  'Wspięcia na palce siedząc': [['calves'], []],

  'Podciąganie nachwytem (wspomagane)': [['lats'], ['biceps', 'upperback']],
  'Wyciskanie sztangi siedząc z oparciem': [['shoulders'], ['sidedelts', 'triceps', 'traps']],
  'Seal row – wiosłowanie leżąc na ławce': [['upperback', 'lats'], ['reardelts', 'biceps']],
  'Wyciskanie na skosie na Smithie': [['chest'], ['shoulders', 'triceps']],
  'Ściąganie drążka szerokim chwytem': [['lats'], ['biceps', 'upperback']],
  'Rozpiętki na maszynie (butterfly)': [['chest'], []],
  'Odwrotne rozpiętki na maszynie (reverse butterfly)': [['reardelts'], ['upperback']],
  // not in the plan any more – kept so old workouts still count
  'Triceps + biceps na wyciągu': [['triceps', 'biceps'], ['forearms']],

  'Unoszenie nóg w podporze na poręczach': [['abs'], ['obliques']],
  'Allahy – spięcia brzucha na wyciągu': [['abs'], ['obliques']],
  'Pallof press na wyciągu': [['obliques', 'abs'], []]
}

export const MUSCLE_NAMES = { chest: 'Klatka', shoulders: 'Przód barków', sidedelts: 'Boki barków', reardelts: 'Tył barków', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Przedramiona',
  lats: 'Najszersze grzbietu', upperback: 'Górne plecy', traps: 'Kaptury', lowerback: 'Dolne plecy', abs: 'Brzuch', obliques: 'Skośne brzucha',
  quads: 'Czworogłowe uda', hamstrings: 'Dwugłowe uda', glutes: 'Pośladki', adductors: 'Przywodziciele', calves: 'Łydki', shins: 'Piszczelowe',
  abductors: 'Odwodziciele', neck: 'Szyja' }

export function musclesOf(name) {
  const [main = [], help = []] = MUSCLES[name] || []
  return { main, help }
}

/** what a day mostly trains: muscles ranked by sets (main = 1, helping = ½), those with at least half of the
 *  top one, at most n. Works for any plan (own plans + own exercises fill MUSCLES too). */
const CORE = new Set(['abs', 'obliques'])
export function dayFocus(day, n = 3) {
  const w = {}
  for (const ex of PLAN[day]?.ex || []) {
    const sets = groupsOf(ex).reduce((a, g) => a + (g.sets || 0), 0) || 3, m = musclesOf(ex[0])
    const add = (x, k) => (w[x] = (w[x] || 0) + sets * k * (CORE.has(x) ? 0.5 : 1)) // core finishers don't headline the day
    m.main.forEach(x => add(x, 1)); m.help.forEach(x => add(x, 0.5))
  }
  const top = Object.entries(w).sort((a, b) => b[1] - a[1])
  if (!top.length) return []
  return top.filter(([, v]) => v >= top[0][1] / 2).slice(0, n).map(([k]) => k)
}

// whole training day: a muscle is "main" if any exercise trains it as main
export function dayMuscles(day) {
  const main = new Set(), help = new Set()
  for (const ex of PLAN[day].ex) { const m = musclesOf(ex[0]); m.main.forEach(x => main.add(x)); m.help.forEach(x => help.add(x)) }
  main.forEach(x => help.delete(x))
  return { main: [...main], help: [...help] }
}
