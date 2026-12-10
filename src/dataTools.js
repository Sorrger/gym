import { saveFile } from './files'
// Everything of this person in one file, and "delete everything" – used by Kopia (settings) and Profil.
import { trashOutline } from 'ionicons/icons'
import { state, iso } from './store'
import { wstate } from './weight'
import { measuresData } from './measures'
import { maxtestsData } from './maxtest'
import { planData } from './customPlan'
import { accountData } from './account'
import { cloud } from './cloud'
import { ask } from './dialog'

// one JSON file with everything: workouts, weights, measurements, own plan, account + settings
// → 'shared' | 'downloaded' | 'cancel'; remembers the day for the "last backup" hint
const allData = async () => ({ app: 'silownia', v: 2, exported: new Date().toISOString(), sessions: state.sessions, deleted: state.deleted, weights: wstate.entries, measures: measuresData(), maxtests: maxtestsData(), plan: await planData(), profile: accountData() })
export async function exportAll() {
  const json = JSON.stringify(await allData(), null, 1)
  const name = 'silownia-' + iso(new Date()) + '.json'
  const mark = () => { try { localStorage.setItem('lastBackup', iso(new Date())) } catch {} }
  const r = await saveFile(json, name, 'application/json')
  if (r !== 'cancel') mark()
  return r
}

// the same + body photos, locked with the user's password (vault.js) → 'shared' | 'downloaded' | 'cancel'
export async function exportLocked(pass) {
  const [{ lock, packPhotos }, ph] = await Promise.all([import('./vault'), import('./photos')])
  if (!ph.pstate.loaded) await ph.initPhotos()
  const photos = await packPhotos(JSON.parse(JSON.stringify(ph.pstate.days)), ph.photoBlob)
  const text = await lock({ ...(await allData()), photos }, pass)
  const r = await saveFile(text, 'inch-up-kopia-' + iso(new Date()) + '.inchup', 'application/octet-stream')
  if (r !== 'cancel') { try { localStorage.setItem('lastBackup', iso(new Date())) } catch {} }
  return r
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
