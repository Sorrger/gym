import { saveFile } from './files'
// Everything of this person in one file, loading it back, and "delete everything". The file is the ONLY copy outside
// the phone (no accounts, no cloud) – used by Kopia zapasowa (settings), Start's reminder and the welcome screen.
import { trashOutline } from 'ionicons/icons'
import { state, iso, mergeSessions } from './store'
import { isWorkout } from './metrics'
import { wstate, importWeights } from './weight'
import { measuresData, importMeasures } from './measures'
import { maxtestsData, importMaxtests } from './maxtest'
import { planData, importPlan } from './customPlan'
import { accountData, importAccount } from './account'
import { markBackup, lastBackup } from './backupAge'
import { cnt } from './plural'
import { ask } from './dialog'

// one JSON file with everything: workouts, weights, measurements, max tests, own plan, profile + settings
// → 'shared' | 'downloaded' | 'cancel'; remembers the day for the "last backup" hint
const allData = async () => ({ app: 'silownia', v: 2, exported: new Date().toISOString(), sessions: state.sessions, deleted: state.deleted, weights: wstate.entries, measures: measuresData(), maxtests: maxtestsData(), plan: await planData(), profile: accountData() })
export async function exportAll() {
  const json = JSON.stringify(await allData(), null, 1)
  const r = await saveFile(json, 'inch-up-kopia-' + iso(new Date()) + '.json', 'application/json')
  if (r !== 'cancel') markBackup()
  return r
}

// the same + body photos, locked with the user's password (vault.js) → 'shared' | 'downloaded' | 'cancel'
export async function exportLocked(pass) {
  const [{ lock, packPhotos }, ph] = await Promise.all([import('./vault'), import('./photos')])
  if (!ph.pstate.loaded) await ph.initPhotos()
  const photos = await packPhotos(JSON.parse(JSON.stringify(ph.pstate.days)), ph.photoBlob)
  const text = await lock({ ...(await allData()), photos }, pass)
  const r = await saveFile(text, 'inch-up-kopia-' + iso(new Date()) + '.inchup', 'application/octet-stream')
  if (r !== 'cancel') markBackup()
  return r
}

/** a backup file's text → what was added. Merges, never deletes: workouts by id (newer edit wins, deletions stay
 *  deleted), weigh-ins / measurements / max tests per entry. On a phone with no workouts yet the file's plan and
 *  settings win (a new phone), otherwise only when newer. `askPass` → the password of a locked file, or null.
 *  Throws Error('cancel' | 'password' | 'format'). */
export async function importBackup(text, askPass) {
  let d, photos = 0
  try { d = JSON.parse(text) } catch { throw new Error('format') }
  const V = await import('./vault')
  if (V.isVault(d)) {
    const pass = await askPass()
    if (pass == null) throw new Error('cancel')
    d = await V.unlock(d, pass)
    if (d?.photos) { const { importPhotos, initPhotos, pstate } = await import('./photos'); if (!pstate.loaded) await initPhotos(); photos = await importPhotos(d.photos, V.blobFrom) }
  }
  if (!d?.sessions || typeof d.sessions !== 'object') throw new Error('format')
  const fresh = !Object.values(state.sessions).some(isWorkout)
  // "Wczytano N treningów" counts workouts the way every screen does (an empty started one is not a training)
  const was = new Map(Object.values(state.sessions).map(s => [s.id, s.updated]))
  mergeSessions(d.sessions, d.deleted)
  const n = Object.values(state.sessions).filter(s => isWorkout(s) && (!was.has(s.id) || was.get(s.id) !== s.updated)).length
  const w = d.weights ? importWeights(d.weights) : 0
  const mz = d.measures ? importMeasures(d.measures) : 0
  if (d.maxtests) importMaxtests(d.maxtests)
  if (d.profile) importAccount(d.profile, fresh)
  // a full backup always has `plan` (null = the basic plan); an old workouts-only file has none – keep this phone's
  const reload = 'plan' in d ? await importPlan(d.plan, fresh) : false
  // a new phone holds exactly what the file holds: that file is its last copy (no "no backup yet" right after restoring)
  const made = String(d.exported || '').slice(0, 10)
  if (fresh && n && /^\d{4}-\d\d-\d\d$/.test(made) && made <= iso(new Date()) && !lastBackup()) markBackup(made)
  return { n, w, mz, photos, reload }
}
/** "Wczytano 12 treningów i 3 pomiary wagi" */
export const importedText = r => 'Wczytano ' + cnt(r.n, 'trening', 'treningi', 'treningów') + (r.w ? ' i ' + cnt(r.w, 'pomiar', 'pomiary', 'pomiarów') + ' wagi' : '') + (r.mz ? ' i ' + cnt(r.mz, 'pomiar', 'pomiary', 'pomiarów') + ' obwodów' : '') + (r.photos ? ' i ' + cnt(r.photos, 'zdjęcie', 'zdjęcia', 'zdjęć') : '')
/** the message for a failed import */
export const importError = e => (e?.message === 'password' ? 'Złe hasło albo uszkodzony plik' : 'To nie jest plik kopii z tej aplikacji')

// everything off this phone; offers a backup file first, then asks once more → 'backup' | 'cancel' (else the app restarts)
export async function askWipe() {
  // photos are only in the password backup: say so before they go for good
  const ph = await import('./photos')
  if (!ph.pstate.loaded) await ph.initPhotos().catch(() => {})
  const photos = Object.values(ph.pstate.days || {}).some(d => d && (d.front || d.side || d.back))
  const { role } = await ask({ icon: trashOutline, color: '#ff3b30', title: 'Usunąć wszystkie dane?',
    message: 'Z tego telefonu znikną treningi, plan, ustawienia, waga, obwody' + (photos ? ', testy maksów i zdjęcia' : ' i testy maksów') + '. Zapisz najpierw kopię, jeśli chcesz je kiedyś wczytać.' +
      (photos ? ' Zdjęcia są tylko w „Kopii z hasłem” (Ustawienia → Kopia zapasowa) – zwykły plik ich nie zawiera.' : ''),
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
