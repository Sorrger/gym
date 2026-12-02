// iOS "swipe from the left edge = back" must not fire while a finger drags a slider or swipes between exercises:
// a touch that starts on a slider, a field, a sideways-scrolling list or inside [data-noswipe] switches the back gesture off until the finger lifts.
const SEL = 'input[type="range"], [data-noswipe]'
let off = []
function start(e) {
  if (!(e.target instanceof Element) || !(e.target.closest(SEL) || ownsSwipe(e.target, null))) return
  off = [...document.querySelectorAll('ion-router-outlet')].filter(o => o.swipeGesture !== false)
  for (const o of off) o.swipeGesture = false
}
function end() { for (const o of off) o.swipeGesture = true; off = [] }
export function installNoSwipe() {
  document.addEventListener('touchstart', start, { capture: true, passive: true })
  document.addEventListener('touchend', end, true)
  document.addEventListener('touchcancel', end, true)
}
/** a horizontal swipe that starts here belongs to the element (slider, horizontal list), not to the page */
export function ownsSwipe(el, stop) {
  for (let n = el instanceof Element ? el : null; n && n !== stop; n = n.parentElement) {
    if (n.matches('input, textarea, select, [data-ownswipe]')) return true
    const ox = getComputedStyle(n).overflowX
    if ((ox === 'auto' || ox === 'scroll') && n.scrollWidth > n.clientWidth + 2) return true
  }
  return false
}
