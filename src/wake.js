// Coming back to the app (phone unlocked, app switched back to). On the iPhone home-screen app the screen could stay
// black for a few seconds until the app was switched away and back: WebKit didn't repaint the frozen layers, or a
// page transition interrupted by the lock left the page hidden. Here: one forced repaint + the hidden page shown again.

/** the top page of each outlet that an interrupted transition left invisible (main.js has the same net after navigation) */
export function unhidePages(doc = document) {
  let n = 0
  doc.querySelectorAll('ion-router-outlet > .ion-page.ion-page-invisible:not(.ion-page-hidden)').forEach(el => {
    if (el === el.parentElement?.lastElementChild) { el.classList.remove('ion-page-invisible'); n++ }
  })
  return n
}

export function installWake(win = window) {
  const doc = win.document
  let last = 0
  const nudge = () => {
    if (doc.hidden || Date.now() - last < 300) return
    last = Date.now()
    const r = doc.documentElement
    r.classList.add('wake') // body at opacity .999 for two frames = a new layer, iOS paints everything again
    void r.offsetHeight
    win.requestAnimationFrame(() => win.requestAnimationFrame(() => r.classList.remove('wake')))
    win.dispatchEvent(new Event('resize')) // Ionic re-measures (tab bar, sheets) after the lock
    unhidePages(doc)
    setTimeout(() => unhidePages(doc), 600)
  }
  doc.addEventListener('visibilitychange', nudge)
  win.addEventListener('pageshow', e => { if (/** @type {PageTransitionEvent} */ (e).persisted) nudge() })
  win.addEventListener('focus', nudge)
}
