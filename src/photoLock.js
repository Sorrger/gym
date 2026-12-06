// Progress-photo lock: Face ID / Touch ID / phone code through WebAuthn (a passkey made only for this).
// It is a privacy gate on this phone, not encryption: photos stay in IndexedDB as before, the app just
// blurs them until the owner proves it is them. Per phone (photos never leave it), so localStorage, not prefs.
import { reactive } from 'vue'

const KEY = 'photoLock'
const AWAY = 60e3 // back after more than a minute in the background → locked again (camera/gallery pickers take less)
let saved = null
try { saved = localStorage.getItem(KEY) } catch {}
export const lock = reactive({ on: !!saved, open: false, busy: false, err: '' })
export const locked = () => lock.on && !lock.open

const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const rnd = n => crypto.getRandomValues(new Uint8Array(n))
// authenticatorData flags: bit 2 = the user was verified (face, finger or code), not just present
export const uvOk = authData => !!(new Uint8Array(authData)[32] & 4)

export async function lockAvailable() {
  try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) } catch { return false }
}

async function run(fn, quiet = false) {
  if (lock.busy) return false
  lock.busy = true; lock.err = ''
  try { return await fn() } catch (e) {
    if (quiet) return false
    lock.err = e?.name === 'NotAllowedError' ? 'Anulowano albo nie rozpoznano. Spróbuj jeszcze raz.' : 'Ten telefon nie pozwolił na blokadę.'
    return false
  } finally { lock.busy = false }
}

export const enableLock = () => run(async () => {
  const c = /** @type {any} */ (await navigator.credentials.create({ publicKey: {
    rp: { name: 'Inch Up' }, challenge: rnd(32),
    user: { id: rnd(16), name: 'Inch Up – zdjęcia', displayName: 'Inch Up – zdjęcia' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
    timeout: 60e3
  } }))
  if (!c) return false
  try { localStorage.setItem(KEY, b64(c.rawId)) } catch {}
  lock.on = true; lock.open = false // locked straight away, so the switch visibly does something
  return true
})

// quiet: tried by itself when the photos page opens (the tap that opened it still counts as a gesture on iPhone);
// if the phone refuses, no error – the Odblokuj button stays
export const unlock = (quiet = false) => run(async () => {
  const id = localStorage.getItem(KEY); if (!id) { lock.on = false; return true }
  const a = /** @type {any} */ (await navigator.credentials.get({ publicKey: {
    challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60e3
  } }))
  if (!a || !uvOk(a.response.authenticatorData)) { if (!quiet) lock.err = 'Nie potwierdzono, że to Ty.'; return false }
  lock.open = true
  return true
}, quiet)

// turning it off needs the face/finger/code too, otherwise anyone holding the phone could switch it off
export async function disableLock() {
  if (!lock.open && !(await unlock())) return false
  try { localStorage.removeItem(KEY) } catch {}
  lock.on = false
  return true
}

let away = 0
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (document.hidden) away = Date.now()
  else if (away && Date.now() - away > AWAY) lock.open = false
})

// last resort when the passkey is gone (deleted in Hasła): the caller deletes every photo first
export function forgetLock() {
  try { localStorage.removeItem(KEY) } catch {}
  lock.on = false; lock.open = false; lock.err = ''
}
