// Everything of this person in one file, and "delete everything" – used by Kopia (settings) and Profil.
import { trashOutline } from 'ionicons/icons'
import { state, iso } from './store'
import { wstate } from './weight'
import { measuresData } from './measures'
import { planData } from './customPlan'
import { accountData } from './account'
import { cloud } from './cloud'
import { ask } from './dialog'

// one JSON file with everything: workouts, weights, measurements, own plan, account + settings
// → 'shared' | 'downloaded' | 'cancel'; remembers the day for the "last backup" hint
export async function exportAll() {
  const json = JSON.stringify({ app: 'silownia', v: 2, exported: new Date().toISOString(), sessions: state.sessions, deleted: state.deleted, weights: wstate.entries, measures: measuresData(), plan: await planData(), profile: accountData() }, null, 1)
  const name = 'silownia-' + iso(new Date()) + '.json'
  const mark = () => { try { localStorage.setItem('lastBackup', iso(new Date())) } catch {} }
  try {
    const f = new File([json], name, { type: 'application/json' })
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); mark(); return 'shared' }
  } catch (e) { if (e?.name === 'AbortError') return 'cancel' }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.download = name; document.body.appendChild(a); a.click(); a.remove()
  mark(); return 'downloaded'
}

// everything off this phone; offers a backup file first, then asks once more → 'backup' | 'cancel' (else the app restarts)
export async function askWipe() {
  const { role } = await ask({ icon: trashOutline, color: '#ff3b30', title: 'Usunąć wszystkie dane?',
    message: 'Z tego telefonu znikną treningi, pomiary wagi, Twój plan i ustawienia. Zapisz najpierw kopię, jeśli chcesz je kiedyś wczytać.' + (cloud.token ? ' Kopia na GitHubie zostanie – apka tylko się od niej odłączy.' : ''),
    buttons: [{ text: 'Zapisz kopię do pliku', role: 'backup', kind: 'primary' }, { text: 'Usuń bez kopii', role: 'go', kind: 'danger' }, { text: 'Anuluj', role: 'cancel' }] })
  if (role === 'backup') { await exportAll(); return 'backup' }
  if (role !== 'go') return 'cancel'
  const { role: sure } = await ask({ icon: trashOutline, color: '#ff3b30', title: 'Na pewno?', message: 'Tego nie da się cofnąć.',
    buttons: [{ text: 'Usuń wszystko', role: 'go', kind: 'danger' }, { text: 'Anuluj', role: 'cancel' }] })
  if (sure !== 'go') return 'cancel'
  const { wipeAll } = await import('./wipe')
  await wipeAll()
  location.replace(location.pathname + '#/welcome')
  setTimeout(() => location.reload(), 50)
  return 'wiped'
}
