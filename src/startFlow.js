// Starting a workout (from Start or the plan preview): asks what to do with a workout that is still open.
import { gw } from './account'
import { barbell } from 'ionicons/icons'
import { ask } from './dialog'
import { PLAN, COLORS, FREE, rangeOf, nSets, exOf } from './plan'
import { activeSession, startSession, finishSession, counts, sorted, addExtra, hasData } from './store'
import { pauseToAsk, answerPause, pauseLabel } from './pause'
import { injuryRamp, illRamp } from './comeback'

// first workout after a marked break (injury / illness / 5+ days): say what the app suggests and let the user choose.
// false = cancelled (don't start)
async function askComeback() {
  const p = pauseToAsk(sorted())
  if (!p) return true
  const r = p.why === 'injury' ? injuryRamp(p.sev) : p.why === 'ill' ? illRamp() : null
  const pct = r ? Math.round(r[0] * 100) : null, n = r ? Math.max(1, r.length - 1) : 0
  const word = n === 1 ? 'trening' : n >= 2 && n <= 4 ? 'treningi' : 'treningów'
  const message = p.why === 'injury'
    ? `Po kontuzji apka proponuje zacząć ćwiczenia na tę partię od ok. ${pct}% ciężaru i dojść do normy w ${n} ${word}. Reszta ciała normalnie.`
    : p.why === 'ill' ? `Po chorobie apka proponuje pierwszy trening ok. ${100 - pct}% lżej.`
      : `Po przerwie apka proponuje zacząć trochę lżej i dojść do normy w kilka treningów.`
  const { role } = await ask({ icon: barbell, color: '#0a84ff', title: 'Pierwszy trening po przerwie', message: pauseLabel(p) + '. ' + message,
    buttons: [{ text: 'Tak, zacznij lżej', role: 'light', kind: 'primary' }, { text: 'Nie, normalne ciężary', role: 'normal', kind: 'soft' }, { text: 'Anuluj', role: 'cancel', kind: 'plain' }] })
  if (role === 'light') answerPause(p, true)
  else if (role === 'normal') answerPause(p, false)
  else return false
  return true
}

export async function startPlan(day, router, setup = null) {
  const open = id => router.push('/workout/' + id)
  const a = activeSession()
  if (a && a.day === day) { open(a.id); return } // same plan: just continue it
  if (a) {
    const c = counts(a)
    const { role } = await ask({ icon: barbell, color: COLORS[PLAN[a.day].key],
      title: `Trwa trening ${PLAN[a.day].name}`,
      message: c.n
        ? `Masz odhaczone ${c.n}/${c.t} serii. Na pewno zakończyć go (zostanie zapisany) i zacząć ${PLAN[day].name}?`
        : `Nic jeszcze nie ${gw('odhaczyłeś', 'odhaczyłaś')}. Na pewno porzucić go i zacząć ${PLAN[day].name}?`,
      buttons: [
        { text: 'Wróć do ' + PLAN[a.day].name, role: 'continue', kind: 'primary' },
        { text: c.n ? 'Zakończ i zacznij ' + PLAN[day].name : 'Porzuć i zacznij ' + PLAN[day].name, role: 'confirm', kind: 'soft' },
        { text: 'Anuluj', role: 'cancel' }
      ] })
    if (role === 'continue') { open(a.id); return }
    if (role !== 'confirm') return
    finishSession(a.id)
  }
  if (!(await askComeback())) return
  const s = startSession(day)
  setup?.(s)
  open(s.id)
}

// a workout without a plan: empty, or the same exercises as the last one like that; exercises are added on the go
export async function startFree(router) {
  const a = activeSession()
  if (a && a.day === FREE) { router.push('/workout/' + a.id); return }
  const last = sorted().find(o => o.day === FREE && hasData(o) && o.extra?.length)
  // always a window first (what this workout is, then start) – a tap never starts it straight away
  const about = 'Bez planu: dodajesz ćwiczenia na bieżąco, a ciężary i podpowiedzi biorą się z historii każdego ćwiczenia.'
  let copy = false
  if (last) {
    const names = last.extra.map(e => e[0])
    const { role } = await ask({ icon: barbell, color: COLORS.free, title: 'Trening własny',
      message: `${about} Ostatnio: ${names.slice(0, 4).join(', ')}${names.length > 4 ? ` i jeszcze ${names.length - 4}` : ''}.`,
      buttons: [{ text: 'Te same ćwiczenia co ostatnio', role: 'copy', kind: 'primary' }, { text: 'Pusty – dodam na bieżąco', role: 'empty', kind: 'soft' }, { text: 'Anuluj', role: 'cancel' }] })
    if (role !== 'copy' && role !== 'empty') return
    copy = role === 'copy'
  } else {
    const { role } = await ask({ icon: barbell, color: COLORS.free, title: 'Trening własny', message: about,
      buttons: [{ text: 'Zacznij trening', role: 'go', kind: 'primary' }, { text: 'Anuluj', role: 'cancel' }] })
    if (role !== 'go') return
  }
  await startPlan(FREE, router, s => {
    if (!copy) return
    for (const e of last.extra) {
      const r = rangeOf(e[1])
      addExtra(s, { name: e[0], unit: e[3], range: r ? [r.lo, r.hi] : null, main: e[4]?.m || [], help: e[4]?.h || [], sets: nSets(e[1]), side: /\/ stronę/.test(e[1]) })
    }
  })
}

// a ready core set (coreSets.js): goes into the workout that is open, else starts a workout of its own
export async function startCoreSet(id, router) {
  const { addCoreSet } = await import('./coreSets')
  const a = activeSession()
  if (!a) { await startPlan(FREE, router, s => addCoreSet(s, id)); return }
  const at = exOf(a.day, a).length
  if (addCoreSet(a, id)) a.cur = at
  router.push('/workout/' + a.id)
}
