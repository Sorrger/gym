// Local error log (no external service): the last 20 app errors are kept on the phone (localStorage `errs`)
// and listed in Settings ("Błędy apki"), so a bug can be copied and reported. Nothing is sent anywhere.
const KEY = 'errs'
export const readErrors = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
export const clearErrors = () => { try { localStorage.removeItem(KEY) } catch {} }
export function log(msg) {
  msg = String(msg || '').slice(0, 300)
  if (!msg || /ionPageElement|ResizeObserver loop/.test(msg)) return // known harmless Ionic/browser noise
  const l = readErrors()
  l.unshift({ t: Date.now(), msg, at: location.hash })
  try { localStorage.setItem(KEY, JSON.stringify(l.slice(0, 20))) } catch {}
}
export function initErrors() {
  window.addEventListener('error', e => log(e.message || e.error))
  window.addEventListener('unhandledrejection', e => log(e.reason?.message || e.reason))
}
export const VERSION = typeof __BUILD__ !== 'undefined' ? __BUILD__ : 'dev'

/** a bug report for an e-mail (no server): what the user wrote, app version, device and the local error list – no
 *  workouts, body or health data. mailto links get cut on some phones past ~2000 characters, so the list is trimmed. */
export function bugReport(text, { errors = readErrors(), version = VERSION, ua = navigator.userAgent, lang = '', standalone = false, screen = '' } = {}) {
  const dev = String(ua).replace(/\s*\(KHTML[^)]*\)/, '').replace(/Mozilla\/5\.0\s*/, '').slice(0, 160)
  const lines = [
    String(text || '').trim().slice(0, 800) || '(bez opisu)',
    '',
    '— dane techniczne —',
    'Wersja: ' + version,
    'Urządzenie: ' + dev,
    'Ekran: ' + screen + ' · język: ' + lang + (standalone ? ' · z ekranu początkowego' : ''),
    'Błędy (' + errors.length + '):',
    ...errors.slice(0, 8).map(e => new Date(e.t).toISOString().slice(0, 16) + ' ' + (e.at || '') + ' ' + String(e.msg).slice(0, 140))
  ]
  let body = lines.join('\n')
  if (body.length > 1800) body = body.slice(0, 1800) + '\n…'
  return { subject: 'Inch Up – zgłoszenie (' + version + ')', body }
}
