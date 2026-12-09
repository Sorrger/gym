// Progress photos (front / side / back per day). They stay ON THIS PHONE: never in the GitHub backup, the plain
// file export or our cloud; only in the password-locked backup the user saves (vault.js). IndexedDB: index `photos` =
// { 'YYYY-MM-DD': { front?, side?, back?: id, t } } and one Blob per photo under `ph:<id>` (the index stays small).
import { reactive, computed } from 'vue'
import { get, set, del } from './db'

export const POSES = [
  { id: 'front', name: 'Przód' },
  { id: 'side', name: 'Bok' },
  { id: 'back', name: 'Tył' }]
export const MAX_SIDE = 1440 // px, longest side after shrinking (a phone photo is ~5 MB, this ~250 kB)

export const pstate = reactive({ days: {}, loaded: false })
/** days with at least one photo, oldest first: [{ date, front?, side?, back? }] */
export const photoDays = computed(() => Object.entries(pstate.days)
  .filter(([, d]) => d && POSES.some(p => d[p.id]))
  .map(([date, d]) => ({ date, ...d })).sort((a, b) => a.date.localeCompare(b.date)))

export async function initPhotos() {
  try { pstate.days = (await get('photos')) || {} } catch { pstate.days = {} }
  pstate.loaded = true
}
const saveIndex = () => set('photos', JSON.parse(JSON.stringify(pstate.days)))
const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)

/** a smaller JPEG of a picked image (keeps the orientation the phone shows); falls back to the file itself */
export async function shrink(file, max = MAX_SIDE) {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const c = document.createElement('canvas')
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
    bmp.close?.()
    const out = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.82))
    return out || file
  } catch { return file }
}

/** save a photo for a day and pose (replaces the old one) */
export async function addPhoto(date, pose, blob) {
  const id = newId()
  await set('ph:' + id, blob)
  const day = { ...(pstate.days[date] || {}) }
  const old = day[pose]
  day[pose] = id; day.t = Date.now()
  pstate.days[date] = day
  await saveIndex()
  if (old) { await del('ph:' + old); forgetUrl(old) }
  return id
}
export async function delPhoto(date, pose) {
  const day = pstate.days[date]; if (!day?.[pose]) return
  const id = day[pose]
  const rest = { ...day }; delete rest[pose]
  if (POSES.some(p => rest[p.id])) pstate.days[date] = { ...rest, t: Date.now() }; else delete pstate.days[date]
  await saveIndex(); await del('ph:' + id); forgetUrl(id)
}
export async function delPhotoDay(date) {
  for (const p of POSES) if (pstate.days[date]?.[p.id]) await delPhoto(date, p.id)
}
/** move a day's photos to another date (keeps photos already on the target date for other poses) */
export async function movePhotoDay(from, to) {
  if (from === to || !pstate.days[from]) return
  const src = pstate.days[from], dst = { ...(pstate.days[to] || {}) }
  for (const p of POSES) if (src[p.id]) { if (dst[p.id]) { await del('ph:' + dst[p.id]); forgetUrl(dst[p.id]) } dst[p.id] = src[p.id] }
  dst.t = Date.now(); pstate.days[to] = dst; delete pstate.days[from]
  await saveIndex()
}

// object URLs, made once per photo
const urls = new Map()
function forgetUrl(id) { const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id) } }
export async function photoUrl(id) {
  if (!id) return null
  if (urls.has(id)) return urls.get(id)
  const b = await get('ph:' + id)
  if (!b) return null
  const u = URL.createObjectURL(b)
  urls.set(id, u)
  return u
}
export async function photoBlob(id) { return id ? get('ph:' + id) : null }

/** the entry of a dated list nearest to `date` within `maxDays` (for weight / waist next to a photo), or null */
export function nearest(list, date, maxDays = 3) {
  const t = Date.parse(date + 'T12:00')
  let best = null, bd = Infinity
  for (const e of list || []) { const d = Math.abs(Date.parse(e.date + 'T12:00') - t) / 864e5; if (d <= maxDays && d < bd) { best = e; bd = d } }
  return best
}

/** photos from a password-locked backup (vault.js): adds days / poses this phone doesn't have yet, never replaces
 *  one → how many photos were added */
export async function importPhotos(pack, blobFrom) {
  if (!pack || typeof pack !== 'object' || !pack.days || !pack.blobs) return 0
  const ok = new Set(POSES.map(p => p.id)), ID = /^[a-z0-9-]{1,40}$/
  let n = 0
  for (const [date, d] of Object.entries(pack.days).slice(0, 5000)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !d || typeof d !== 'object') continue
    const day = { ...(pstate.days[date] || {}) }
    let added = false
    for (const [pose, id] of Object.entries(d)) {
      if (!ok.has(pose) || day[pose] || typeof id !== 'string' || !ID.test(id) || typeof pack.blobs[id] !== 'string') continue
      await set('ph:' + id, blobFrom(pack.blobs[id]))
      day[pose] = id; added = true; n++
    }
    if (added) { day.t = Date.now(); pstate.days[date] = day }
  }
  if (n) await saveIndex()
  return n
}
