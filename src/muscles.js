import { PLAN, groupsOf } from './plan.js'

// Which muscles each exercise works: [main, helping]. Region ids match BodyMap.vue.
// front: neck, upperchest, chest (mid / lower), shoulders (front delts), sidedelts, biceps, brachialis, brachiorad,
//        forearms (flexors), abs, obliques, hipflex, abductors (TFL), quads, adductors, shins (tibialis), calves (inner head)
// back:  neck (extensors), traps, reardelts, rotator (infraspinatus / teres), upperback, lats, triceps, forearmext,
//        lowerback, abductors (glute medius), glutes, hamstrings, calves (gastrocnemius), soleus
export const MUSCLES = {
  'Wyciskanie sztangi na ławce płaskiej': [['chest'], ['upperchest', 'shoulders', 'triceps']],
  'Wyciskanie hantli na ławce skośnej': [['upperchest', 'chest'], ['shoulders', 'triceps']],
  'Rozpiętki na bramie z dołu do góry': [['upperchest'], ['chest', 'shoulders']],
  // not in the plan any more – kept so old workouts still count
  'Rozpiętki na bramie': [['chest'], ['shoulders']],
  'Unoszenie hantli bokiem': [['sidedelts'], ['shoulders', 'traps', 'reardelts']],
  'Unoszenie ramienia bokiem na wyciągu': [['sidedelts'], ['shoulders', 'traps']],
  'Wyciskanie francuskie leżąc': [['triceps'], []],
  'Prostowanie ramion na wyciągu nad głową': [['triceps'], []],

  'Nauka podciągania': [['lats'], ['biceps', 'brachialis', 'upperback', 'forearms']],
  'Wiosłowanie hantlem jednorącz z podparciem': [['lats', 'upperback'], ['biceps', 'brachialis', 'reardelts']],
  'Wiosłowanie na wyciągu dolnym szerokim chwytem': [['upperback', 'lats'], ['reardelts', 'traps', 'biceps', 'brachialis']],
  // not in the plan any more – kept so old workouts still count
  'Wiosłowanie sztangą T (T-bar)': [['upperback', 'lats'], ['biceps', 'brachialis', 'brachiorad', 'reardelts', 'lowerback']],
  'Face pull na wyciągu': [['reardelts', 'upperback'], ['rotator', 'traps']],
  'Uginanie ramion z hantlami na ławce skośnej': [['biceps'], ['brachialis', 'brachiorad']],

  'Martwy ciąg rumuński': [['hamstrings', 'glutes'], ['lowerback', 'forearms']],
  'Przysiad Zerchera': [['quads', 'glutes'], ['abs', 'upperback', 'lowerback', 'biceps']],
  'Prostowanie nóg na maszynie': [['quads'], []],
  'Uginanie nóg siedząc na maszynie': [['hamstrings'], ['calves']],
  'Wspięcia na palce stojąc': [['calves'], ['soleus']],
  'Uginanie ramion z hantlami chwytem młotkowym': [['biceps', 'brachialis', 'brachiorad'], []],
  'Wspięcia na palce siedząc': [['soleus'], ['calves']],

  'Podciąganie nachwytem (wspomagane)': [['lats'], ['biceps', 'brachialis', 'upperback']],
  'Wyciskanie sztangi siedząc z oparciem': [['shoulders'], ['sidedelts', 'triceps', 'traps']],
  'Seal row – wiosłowanie leżąc na ławce': [['upperback', 'lats'], ['reardelts', 'biceps', 'brachialis']],
  'Wyciskanie na skosie na Smithie': [['upperchest', 'chest'], ['shoulders', 'triceps']],
  'Ściąganie drążka szerokim chwytem': [['lats'], ['biceps', 'brachialis', 'upperback']],
  'Rozpiętki na maszynie (butterfly)': [['chest'], []],
  'Odwrotne rozpiętki na maszynie (reverse butterfly)': [['reardelts'], ['upperback']],
  // not in the plan any more – kept so old workouts still count
  'Triceps + biceps na wyciągu': [['triceps', 'biceps'], ['brachialis', 'forearms']],

  'Unoszenie nóg w podporze na poręczach': [['abs'], ['hipflex', 'obliques']],
  'Allahy – spięcia brzucha na wyciągu': [['abs'], ['obliques']],
  'Pallof press na wyciągu': [['obliques', 'abs'], []]
}

export const MUSCLE_NAMES = { upperchest: 'Górna klatka', chest: 'Klatka', shoulders: 'Przód barków', sidedelts: 'Boki barków', reardelts: 'Tył barków', biceps: 'Biceps', brachialis: 'Mięsień ramienny', triceps: 'Triceps', brachiorad: 'Ramienno-promieniowy',
  forearms: 'Zginacze przedramion', forearmext: 'Prostowniki przedramion', rotator: 'Stożek rotatorów',
  lats: 'Najszersze grzbietu', upperback: 'Górne plecy', traps: 'Kaptury', lowerback: 'Dolne plecy', abs: 'Brzuch', obliques: 'Skośne brzucha',
  quads: 'Czworogłowe uda', hamstrings: 'Dwugłowe uda', glutes: 'Pośladki', adductors: 'Przywodziciele', calves: 'Łydki', soleus: 'Płaszczkowate', shins: 'Piszczelowe',
  abductors: 'Odwodziciele', hipflex: 'Zginacze bioder', neck: 'Szyja' }

export function musclesOf(name) {
  const [main = [], help = []] = MUSCLES[name] || []
  return { main, help }
}

/** what a day mostly trains: muscles ranked by sets (main = 1, helping = ½), those with at least half of the
 *  top one, at most n. Works for any plan (own plans + own exercises fill MUSCLES too). */
const CORE = new Set(['abs', 'obliques'])
// the headline names the muscle, not its part: upper chest counts as chest, brachialis as biceps…
const PARENT = { upperchest: 'chest', sidedelts: 'shoulders', brachialis: 'biceps', brachiorad: 'forearms', forearmext: 'forearms', soleus: 'calves', rotator: 'reardelts' }
export function dayFocus(day, n = 3) {
  const w = {}
  for (const ex of PLAN[day]?.ex || []) {
    const sets = groupsOf(ex).reduce((a, g) => a + (g.sets || 0), 0) || 3, m = musclesOf(ex[0])
    // one exercise counts a muscle once, by its strongest part (calves main + soleus helping = calves × 1)
    const k = {}
    m.main.forEach(x => { k[PARENT[x] || x] = 1 }); m.help.forEach(x => { const p = PARENT[x] || x; k[p] = Math.max(k[p] || 0, 0.5) })
    for (const [x, f] of Object.entries(k)) w[x] = (w[x] || 0) + sets * f * (CORE.has(x) ? 0.5 : 1) // core finishers don't headline the day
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
