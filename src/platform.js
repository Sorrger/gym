// Where the app runs: the home-screen web app (GitHub Pages) or a store build wrapped with Capacitor.
// The store build updates through the store, so the service worker / update screen stay off there.
export const isNative = () => !!(/** @type {any} */ (window).Capacitor?.isNativePlatform?.())
export const isStandalone = () => !!(/** @type {any} */ (navigator).standalone || window.matchMedia?.('(display-mode: standalone)').matches)
