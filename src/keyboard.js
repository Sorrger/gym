// The phone keyboard (text fields: notes, search, names). iOS slides the whole page up when a field near the
// bottom gets focus, so the top bar of the workout (name, timer, "Zakończ") left the screen and sometimes stayed
// off after the keyboard closed. Here the page is held in place and the keyboard height goes to --kb-h, so
// dialogs sit above the keys instead (like the own number keypad does with --np-h).

const TEXT = /^(text|search|email|url|tel|password)$/
/** a field that opens the system keyboard (not our keypad, not a checkbox / date) */
export function typesText(el) {
  if (!el || el.dataset?.numpad != null || el.inputMode === 'none') return false
  if (el.isContentEditable || el.tagName === 'TEXTAREA') return true
  return el.tagName === 'INPUT' && TEXT.test(el.type || 'text')
}
/** keyboard height from the window and the visible part of it (0 when it is down or too small to be one) */
export const kbHeight = (winH, visH) => { const h = Math.round(winH - visH); return h > 80 ? h : 0 }

/** how far to scroll so a field (its box) sits between the top bar and the keyboard: > 0 down, < 0 up, 0 fine.
 *  visH = visible height above the keyboard, top = height of the page's top bar */
export function scrollNeeded(rect, visH, top = 60, gap = 16) {
  if (rect.bottom > visH - gap) return Math.round(rect.bottom - (visH - gap))
  if (rect.top < top + gap) return Math.round(rect.top - (top + gap))
  return 0
}
// the page is held in place, so a field low on the page would end up under the keyboard: scroll the page's own
// scroller (ion-content) until the field is above the keys (Ionic only does this for its own ion-input)
function reveal(win, el, visH) {
  const sc = el.closest?.('ion-content')?.shadowRoot?.querySelector('.inner-scroll') || el.closest?.('.dlg, .scroll, [data-scroll]')
  if (!sc) return
  const d = scrollNeeded(el.getBoundingClientRect(), visH)
  if (d) sc.scrollBy({ top: d, behavior: 'smooth' })
}

export function installKeyboard(win = window) {
  const vv = win.visualViewport, doc = win.document
  if (!vv) return
  let last = -1
  const update = () => {
    const on = typesText(doc.activeElement)
    const h = on ? kbHeight(win.innerHeight, vv.height) : 0
    // the page itself never scrolls (Ionic scrolls inside ion-content): undo iOS's push-up
    if (on && (win.scrollY || doc.documentElement.scrollTop)) win.scrollTo(0, 0)
    if (h === last) return
    last = h
    doc.documentElement.style.setProperty('--kb-h', h + 'px')
    doc.body.classList.toggle('kb-open', h > 0)
    if (h > 0) setTimeout(() => reveal(win, doc.activeElement, vv.height), 60)
  }
  vv.addEventListener('resize', update)
  vv.addEventListener('scroll', update)
  doc.addEventListener('focusin', () => setTimeout(update, 50))
  // keyboard closed: iOS sometimes leaves the page pushed up (header gone) – put it back
  doc.addEventListener('focusout', () => setTimeout(() => { update(); if (win.scrollY) win.scrollTo(0, 0) }, 100))
}
