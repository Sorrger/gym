// A backup file locked with the user's own password (like Signal's backups): everything of this phone INCLUDING
// health data and body photos, which the plain backup file leaves out. The user keeps the file wherever they want (Files,
// iCloud, a computer) and loads it on a new phone. Without the password nobody can read it – not us, not Apple /
// Google, not whoever finds the file; a forgotten password can't be recovered.
// Format: { app: 'inchup-vault', v: 1, kdf: 'PBKDF2-SHA256', iter, salt, iv, gz, data } (base64), AES-GCM 256.
export const VAULT = 'inchup-vault'
export const MIN_PASS = 8
const ITER = 600000 // OWASP 2023 recommendation for PBKDF2-SHA256

const enc = new TextEncoder(), dec = new TextDecoder()
const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s) }
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0))
const gzipOk = () => typeof CompressionStream !== 'undefined'
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()) }

async function key(pass, salt, iter) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}
export const isVault = o => !!o && typeof o === 'object' && o.app === VAULT

/** any JSON-able object → the locked file's text */
export async function lock(obj, pass, iter = ITER) {
  if (String(pass || '').length < MIN_PASS) throw new Error('short')
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
  let bytes = enc.encode(JSON.stringify(obj))
  const gz = gzipOk()
  if (gz) bytes = await pipe(bytes, new CompressionStream('gzip'))
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pass, salt, iter), bytes)
  return JSON.stringify({ app: VAULT, v: 1, kdf: 'PBKDF2-SHA256', iter, salt: b64(salt), iv: b64(iv), gz, data: b64(data) })
}
/** the parsed locked file + password → the object; throws Error('password') for a wrong password / damaged file */
export async function unlock(file, pass) {
  if (!isVault(file) || file.v !== 1) throw new Error('format')
  const iter = Number(file.iter)
  if (!(iter >= 100000 && iter <= 5000000)) throw new Error('format')
  let bytes
  try { bytes = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(file.iv) }, await key(pass, unb64(file.salt), iter), unb64(file.data))) } catch { throw new Error('password') }
  if (file.gz) bytes = await pipe(bytes, new DecompressionStream('gzip'))
  return JSON.parse(dec.decode(bytes))
}

/** photos for the file: { days: index, blobs: { id: base64 jpeg } } */
export async function packPhotos(days, blobOf) {
  const blobs = {}
  for (const d of Object.values(days || {})) for (const [k, id] of Object.entries(d)) if (k !== 't' && id && !blobs[id]) {
    const b = await blobOf(id)
    if (b) blobs[id] = b64(await b.arrayBuffer())
  }
  return { days, blobs }
}
export const blobFrom = s => new Blob([unb64(s)], { type: 'image/jpeg' })
