// Accessibility helpers (VoiceOver / TalkBack):
// - icons next to words are decoration: every <ion-icon> without its own aria-label gets aria-hidden, so the reader
//   says "Zobacz i zacznij, przycisk" instead of "obraz, Zobacz i zacznij"; icon-only buttons carry aria-label
// - text size follows the phone's setting (iOS: Settings → Display → Text Size; read through the system body font)
//   or the user's choice in Wygląd, by scaling the whole interface (layouts are in px)
export function hideDecorIcons(root = document) {
  for (const el of root.querySelectorAll('ion-icon:not([aria-label]):not([aria-hidden])')) el.setAttribute('aria-hidden', 'true')
}
export function installA11y(doc = document) {
  hideDecorIcons(doc)
  let queued = false
  new MutationObserver(() => {
    if (queued) return
    queued = true
    requestAnimationFrame(() => { queued = false; hideDecorIcons(doc) })
  }).observe(doc.body, { childList: true, subtree: true })
}

/** the phone's text size as a factor of the default (17 px body text on iOS); 1 where it can't be read */
export function systemTextScale(doc = document) {
  try {
    const p = doc.createElement('span')
    p.style.cssText = 'font: -apple-system-body; position: absolute; visibility: hidden'
    doc.body.appendChild(p)
    const px = parseFloat(getComputedStyle(p).fontSize); p.remove()
    return px > 0 && Math.abs(px - 16) > 0.5 ? px / 17 : 1
  } catch { return 1 }
}
/** choice 'auto' (follow the phone) | 'normal' | 'large' | 'xl' → the interface scale, kept between 1 and 1.3
 *  (smaller than normal would make tap targets too small; past 1.3 the layouts stop fitting a phone) */
export function textScale(choice, sys = 1) {
  const s = choice === 'large' ? 1.12 : choice === 'xl' ? 1.24 : choice === 'normal' ? 1 : sys
  return Math.round(Math.min(1.3, Math.max(1, s)) * 100) / 100
}
export function applyTextScale(choice, doc = document) {
  const s = textScale(choice, choice === 'auto' || !choice ? systemTextScale(doc) : 1)
  doc.documentElement.style.zoom = s === 1 ? '' : String(s)
  return s
}
