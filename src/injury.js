// Injury areas and severity of a marked break (prefs.pauses: { why: 'injury', sev, area }) – shared by the comeback
// ramp (comeback.js) and the history filter (offday.js). Areas map to the muscles whose exercises load them.
import { musclesOf } from './muscles'

export const AREAS = [
  { k: 'neck', t: 'Szyja', m: ['neck', 'traps'] },
  { k: 'shoulder', t: 'Bark', m: ['shoulders', 'sidedelts', 'reardelts', 'rotator', 'chest', 'upperchest'] },
  { k: 'arm', t: 'Łokieć / nadgarstek', m: ['biceps', 'brachialis', 'triceps', 'forearms', 'forearmext', 'brachiorad'] },
  { k: 'chest', t: 'Klatka', m: ['chest', 'upperchest'] },
  { k: 'back', t: 'Plecy', m: ['lats', 'upperback', 'traps'] },
  { k: 'lowback', t: 'Dół pleców', m: ['lowerback', 'glutes', 'hamstrings'] },
  { k: 'hip', t: 'Biodro / pachwina', m: ['glutes', 'abductors', 'adductors', 'hipflex', 'hamstrings'] },
  { k: 'knee', t: 'Kolano', m: ['quads', 'adductors'] },
  { k: 'calf', t: 'Łydka / kostka', m: ['calves', 'soleus', 'shins'] }
]
export const SEVERITY = [
  { k: 'light', t: 'Lekka', d: 'Boli, ale siła jest normalna' },
  { k: 'mid', t: 'Średnia', d: 'Wyraźnie słabsza siła, obrzęk lub siniak' },
  { k: 'hard', t: 'Poważna', d: 'Zerwanie, operacja albo nie da się ruszyć' }
]

/** does this injury touch the exercise? no area picked = the whole body */
export function hits(p, name) {
  if (p?.why !== 'injury') return false
  if (!p.area?.length) return true
  const { main, help } = musclesOf(name)
  const ms = new Set([...main, ...help])
  return AREAS.some(a => p.area.includes(a.k) && a.m.some(m => ms.has(m)))
}
