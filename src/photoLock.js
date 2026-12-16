// Progress-photo lock: a 4-digit PIN (every phone) + optionally face / fingerprint (WebAuthn passkey made only for this;
// on iPhone Apple shows its "Use Passkey" sheet first – a web app can't skip it). Unlock with either one.
// It is a privacy gate on this phone, not encryption: photos stay in IndexedDB as before, the app just
// blurs them until the owner proves it is them. Per phone (photos never leave it), so localStorage, not prefs.
// Stored: { pin: { salt, hash } (PBKDF2), id?: passkey id }. An old value (only a passkey id, first version) still works.
import { reactive } from 'vue'

const KEY = 'photoLock'
const AWAY = 60e3 // back after more than a minute in the background → locked again (camera/gallery pickers take less)
export const PIN_LEN = 4
const WAIT = [0, 0, 0, 0, 0, 30e3, 60e3, 300e3] // after the 5th wrong PIN: wait 30 s, then 1 min, then 5 min

function read() {
  let v = null
  try { v = localStorage.getItem(KEY) } catch {}
  if (!v) return null
  try { const o = JSON.parse(v); if (o && typeof o === 'object') return o } catch {}
  return { id: v }
}
function write(o) { try { o ? localStorage.setItem(KEY, JSON.stringify(o)) : localStorage.removeItem(KEY) } catch {} }

const saved = read()
// wrong PINs in a row + locked out until: kept across reloads, or a reload would reset the wait
const TRY = 'photoLockTry'
let tries = { wrong: 0, until: 0 }
try { tries = { ...tries, ...JSON.parse(localStorage.getItem(TRY) || '{}') } } catch {}
const keepTries = () => { try { lock.wrong || lock.until ? localStorage.setItem(TRY, JSON.stringify({ wrong: lock.wrong, until: lock.until })) : localStorage.removeItem(TRY) } catch {} }
export const lock = reactive({
  on: !!saved, bio: !!saved?.id, pin: !!saved?.pin, open: false, busy: false, err: '',
  wrong: +tries.wrong || 0, until: +tries.until || 0,
  sheet: '' // '' | 'new' (set a PIN) | 'off' (prove it's you, then turn off)
})
export const locked = () => lock.on && !lock.open

const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const rnd = n => crypto.getRandomValues(new Uint8Array(n))
// authenticatorData flags: bit 2 = the user was verified (face, finger or code), not just present
export const uvOk = authData => !!(new Uint8Array(authData)[32] & 4)
export const pinOk = s => new RegExp('^\\d{' + PIN_LEN + '}$').test(s)

export async function hashPin(pin, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' }, k, 256))
}

export async function bioAvailable() {
  try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()) } catch { return false }
}

async function run(fn, quiet = false) {
  if (lock.busy) return false
  lock.busy = true; lock.err = ''
  try { return await fn() } catch (e) {
    if (!quiet) lock.err = e?.name === 'NotAllowedError' ? 'Anulowano albo nie rozpoznano. Wpisz PIN.' : 'Ten telefon nie pozwolił na odblokowanie twarzą.'
    return false
  } finally { lock.busy = false }
}

async function makePasskey() {
  const c = /** @type {any} */ (await navigator.credentials.create({ publicKey: {
    rp: { name: 'Inch Up' }, challenge: rnd(32),
    user: { id: rnd(16), name: 'Inch Up – zdjęcia', displayName: 'Inch Up – zdjęcia' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
    timeout: 60e3
  } }))
  return c ? b64(c.rawId) : null
}

// turn on: PIN always, face/finger if asked (a refused passkey still leaves the PIN lock on)
export async function enableLock(pin, withBio) {
  if (!pinOk(pin)) return false
  const salt = rnd(16)
  const o = { pin: { salt: b64(salt), hash: await hashPin(pin, salt) } }
  if (withBio) await run(async () => { const id = await makePasskey(); if (id) o.id = id })
  write(o)
  Object.assign(lock, { on: true, pin: true, bio: !!o.id, open: false, wrong: 0, until: 0, sheet: '' }); keepTries()
  return true
}

// add / remove face-fingerprint later (only while unlocked)
export async function setBio(on) {
  const o = read(); if (!o || !lock.open) return false
  if (!on) { delete o.id; write(o); lock.bio = false; return true }
  return run(async () => { const id = await makePasskey(); if (!id) return false; o.id = id; write(o); lock.bio = true; return true })
}

export async function checkPin(pin) {
  const o = read(); if (!o?.pin) return false
  if (lock.until - Date.now() > WAIT.at(-1)) lock.until = Date.now() + WAIT.at(-1)
  if (Date.now() < lock.until) { lock.err = 'Za dużo prób – poczekaj chwilę.'; return false }
  lock.err = ''
  const ok = (await hashPin(pin, unb64(o.pin.salt))) === o.pin.hash
  if (ok) Object.assign(lock, { open: true, wrong: 0, until: 0, err: '' })
  else {
    lock.wrong++
    const w = WAIT[Math.min(lock.wrong, WAIT.length - 1)]
    lock.until = w ? Date.now() + w : 0
    lock.err = w ? `Za dużo prób – spróbuj za ${w < 60e3 ? w / 1e3 + ' s' : w / 60e3 + ' min'}.` : 'Zły PIN.'
  }
  keepTries()
  return ok
}

// quiet: tried by itself when the photos page opens (the tap that opened it still counts as a gesture on iPhone);
// if the phone refuses, no error – the PIN pad is right there
export const unlockBio = (quiet = false) => run(async () => {
  const id = read()?.id; if (!id) return false
  const a = /** @type {any} */ (await navigator.credentials.get({ publicKey: {
    challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60e3
  } }))
  if (!a || !uvOk(a.response.authenticatorData)) { if (!quiet) lock.err = 'Nie potwierdzono, że to Ty. Wpisz PIN.'; return false }
  Object.assign(lock, { open: true, wrong: 0, until: 0 }); keepTries()
  return true
}, quiet)

export function disableLock() { write(null); Object.assign(lock, { on: false, bio: false, pin: false, open: false, err: '', sheet: '', wrong: 0, until: 0 }); keepTries() }
// last resort (PIN forgotten, passkey gone): the caller deletes every photo first
export const forgetLock = disableLock

/** leaving the photos screen locks them again (a PIN / face only opens them while you look at them) */
export function relock() { if (lock.on) lock.open = false }

let away = 0
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (document.hidden) away = Date.now()
  else if (away && Date.now() - away > AWAY) lock.open = false
})
