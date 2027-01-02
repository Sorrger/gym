// Ready core sets, added to any workout (the "+" catalogue) or started on their own (Trening tab).
// Chosen to be easy on the lower back: bracing and holds with the spine still – no loaded bending or twisting, no leg
// raises (they pull on the lumbar spine through the hip flexors). Research: NOTES.md "Core sets".
import { byId, compose } from './catalog'
import { addExtra } from './sessionEdit'

// [catalogue id, choice, sets, range, per side]
/** @type {{ id: string, name: string, time: string, where: string, d: string, ex: [string, Record<string, string>, number, number[], boolean?][] }[]} */
export const CORE_SETS = [
  { id: 'after', name: 'Core po treningu', time: '8–10 min', where: 'na siłowni',
    d: 'Krótki dodatek po każdym treningu. Potrzebny wyciąg i mata.',
    ex: [['pallof', { eq: 'cb', pos: 'stand' }, 3, [10, 12], true], ['curl-up', {}, 3, [6, 10]], ['plank', { eq: 'bw', v: 'rkc' }, 2, [10, 20]]] },
  { id: 'grow', name: 'Brzuch – rozbudowa', time: '12–15 min', where: 'na siłowni',
    d: '2 razy w tygodniu, zamiast zestawu „Core po treningu”. Potrzebna piłka, talerz i wyciąg. Zacznij od krótkiego zakresu i 5 kg, zostaw 2–3 powtórzenia w zapasie.',
    ex: [['ab-wheel', { eq: 'bw', v: 'ball' }, 3, [6, 10]], ['crunch', { eq: 'pl', pos: 'lying' }, 3, [8, 12]], ['pallof', { eq: 'cb', pos: 'stand' }, 2, [10, 12], true]] },
  { id: 'home', name: 'Core w domu – mocniejszy', time: '15–20 min', where: 'bez sprzętu',
    d: 'Pełny zestaw bez ciężaru, wystarczy mata. Najlepiej w dzień bez treningu albo kilka godzin po nim.',
    ex: [['curl-up', {}, 3, [8, 12]], ['dead-bug', { eq: 'bw' }, 3, [6, 10], true], ['plank', { eq: 'bw', v: 'rkc' }, 3, [10, 25]],
      ['plank', { eq: 'bw', v: 'sideknee' }, 3, [15, 30], true], ['bird-dog', { eq: 'bw' }, 2, [6, 10], true]] }
]
/** the exercises of a set, ready for addExtra */
export const coreItems = id => (CORE_SETS.find(x => x.id === id)?.ex || []).map(([b, sel, sets, range, side]) => {
  const c = compose(byId[b], sel)
  return { name: c.name, nameEn: c.nameEn, unit: c.unit, main: c.main, help: c.help, sets, range, side: !!side }
})
/** adds the whole set; exercises already in the workout are skipped. Returns how many were added */
export function addCoreSet(s, id) {
  return coreItems(id).filter(x => addExtra(s, x)).length
}
