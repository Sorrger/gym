// Everything the app hands to the phone itself: files, pictures, text to share, vibration, keeping the screen on.
// The web app uses browser APIs; the store app (Capacitor) swaps in its plugins HERE only (Share, Filesystem,
// Haptics, KeepAwake) – no screen calls navigator.share / vibrate / wakeLock directly.
/** @param {BlobPart} data @param {string} name @param {string} type @returns {Promise<'shared'|'cancel'|'downloaded'>} */
export async function saveFile(data, name, type) {
  try {
    const f = new File([data], name, { type })
    if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return 'shared' }
  } catch (e) { if (e?.name === 'AbortError') return 'cancel' }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  return 'downloaded'
}

/** a download link for a blob (fallback when sharing files isn't possible) */
export function download(blob, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
export const canShareFiles = () => !!navigator.canShare
/** several files at once (pictures); falls back to downloads → 'shared' | 'cancel' | 'downloaded' */
export async function shareFiles(files) {
  if (navigator.canShare && (files.length === 1 || navigator.canShare({ files }))) {
    try { await navigator.share({ files }); return 'shared' } catch (e) { if (e?.name === 'AbortError') return 'cancel' }
  }
  files.forEach(f => download(f, f.name))
  return 'downloaded'
}
/** text to the share sheet, else to the clipboard → 'shared' | 'copied' | 'cancel' | 'failed' */
export async function shareText(text) {
  try {
    if (navigator.share) { await navigator.share({ text }); return 'shared' }
    await navigator.clipboard.writeText(text); return 'copied'
  } catch (e) { return e?.name === 'AbortError' ? 'cancel' : 'failed' }
}
/** short vibration pattern (no-op where unsupported, e.g. iPhone Safari) */
export function vibrate(p) { try { navigator.vibrate?.(p) } catch { /* not supported */ } }
/** keep the screen on; returns release() */
export async function keepAwake() {
  let lock = null
  try { lock = await navigator.wakeLock?.request('screen') } catch { /* not supported / not allowed */ }
  return () => { try { lock?.release() } catch { /* already released */ } }
}
/** open the mail app with a ready message (the store app may swap this for its own e-mail plugin) */
export function openMail(to, subject, body) {
  const url = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body)
  try { window.location.href = url } catch { /* no mail app */ }
  return url
}
