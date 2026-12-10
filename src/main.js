import './nobounce'
import { createApp, watch } from 'vue'
import { IonicVue } from '@ionic/vue'
import { pageAnim } from './pageAnim'
import { createRouter, createWebHashHistory } from '@ionic/vue-router'
import App from './App.vue'
import Tabs from './views/Tabs.vue'
import { load, state, ui } from './store'
import { initCloud } from './cloud'
import { initWeights } from './weight'
import { initBadges } from './badges'
import { initMeasures } from './measures'
import { initMaxtests } from './maxtest'
import { initPhotos } from './photos'
import { initAccount, account, setPref } from './account'
import { prefs } from './prefs'
import { initI18n, addPhrases, lang, loadLang } from './i18n'
import { initErrors, log as logError } from './errors'
initErrors()
import { initUpdater } from './updater'
import { initPlan } from './customPlan'
import { enableStatsCache } from './stats'
import { applyLook, adoptLook, onLookSaved, look, lookIsDefault } from './theme'
applyLook() // before anything is drawn, so there is no flash of the wrong colours

import '@ionic/vue/css/core.css'
import '@ionic/vue/css/normalize.css'
import '@ionic/vue/css/structure.css'
import '@ionic/vue/css/typography.css'
import '@ionic/vue/css/padding.css'
import '@ionic/vue/css/flex-utils.css'
import '@ionic/vue/css/display.css'
import '@ionic/vue/css/palettes/dark.class.css'
import { vNum, installNumpad } from './numpad'
import { dropStrava } from './legacyCleanup'
import { installNoSwipe } from './noswipe'
import { installKeyboard } from './keyboard'
import { installA11y, applyTextScale } from './a11y'
import { installWake, unhidePages } from './wake'
import './theme.css'

const toBody = () => { ui.ptab = 'body'; ui.btab = 'weight'; return '/tabs/progress' }
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/tabs/home' },
    { path: '/progress/:day', component: () => import('./views/PlanProgressView.vue') },
    { path: '/exercise/:day/:i', component: () => import('./views/ExerciseView.vue') },
    { path: '/workout/:id', component: () => import('./views/WorkoutView.vue') },
    { path: '/plan/:day/edit', component: () => import('./views/PlanEditView.vue') },
    { path: '/plan/:day', component: () => import('./views/PlanView.vue') },
    { path: '/maxtest', component: () => import('./views/MaxTestView.vue') },
    { path: '/plans', component: () => import('./views/PlansView.vue') },
    { path: '/plans/ready', component: () => import('./views/ReadyPlansView.vue') },
    // body weight lives in Postępy → Ciało; measurements inside the Postępy tab, so the tab bar stays
    { path: '/weight', redirect: toBody },
    { path: '/measures', redirect: '/tabs/progress/measures' },
    { path: '/photos', redirect: '/tabs/progress/photos' },
    { path: '/report', redirect: '/tabs/progress/report' },
    { path: '/legal/:doc', component: () => import('./views/LegalView.vue') },
    { path: '/settings', component: () => import('./views/SettingsView.vue') },
    { path: '/settings/:sec', component: () => import('./views/SettingsView.vue') },
    { path: '/profile/edit', component: () => import('./views/EditProfileView.vue') },
    { path: '/welcome', component: () => import('./views/WelcomeView.vue') },
    { path: '/session/:id', component: () => import('./views/SessionView.vue') },
    { path: '/tabs/', component: Tabs, children: [
      { path: '', redirect: '/tabs/home' },
      { path: 'home', component: () => import('./views/HomeView.vue') },
      { path: 'train', component: () => import('./views/TrainView.vue') },
      { path: 'progress', component: () => import('./views/ProgressView.vue') },
      { path: 'progress/weight', redirect: toBody },
      { path: 'progress/measures', component: () => import('./views/MeasuresView.vue') },
      { path: 'progress/photos', component: () => import('./views/PhotosView.vue') },
      { path: 'progress/records', component: () => import('./views/RecordsView.vue') },
      { path: 'progress/report', component: () => import('./views/ReportView.vue') },
      { path: 'progress/report/:kind/:key', component: () => import('./views/ReportView.vue') },
      { path: 'history', component: () => import('./views/HistoryView.vue') },
      { path: 'weight', redirect: toBody },
      { path: 'profile', component: () => import('./views/ProfileView.vue') },
      { path: 'profile/badges', component: () => import('./views/BadgesView.vue') },
      { path: 'settings', redirect: '/settings' },
      { path: 'plans', redirect: '/plans' },
      { path: ':rest(.*)', redirect: '/tabs/home' }
    ] },
    { path: '/:rest(.*)*', redirect: '/tabs/home' }
  ]
})

// after an update the old page may ask for files that no longer exist: reload once into the new version
router.onError(err => {
  if (/dynamically imported module|Importing a module script failed|Failed to fetch/i.test(String(err?.message || err))) {
    let last = 0
    try { last = +sessionStorage.getItem('reloadedAt') || 0 } catch {}
    if (Date.now() - last > 10000) {
      try { sessionStorage.setItem('reloadedAt', String(Date.now())) } catch {}
      location.reload()
    }
  }
})

initUpdater()

// first start on a phone with nothing in it: language + account first (an existing user never sees it)
const needsWelcome = () => { try { if (localStorage.getItem('onboarded')) return false } catch { return false }
  return !Object.keys(state.sessions).length && !account.nick }
// safety net: a page must never stay invisible after navigation (black screen on the phone)
router.afterEach(() => setTimeout(() => unhidePages(), 900))
router.beforeEach(to => {
  if (to.path !== '/welcome' && !to.path.startsWith('/legal/') && needsWelcome()) return '/welcome'
  if (to.path === '/welcome' && !needsWelcome()) return '/tabs/home'
})

enableStatsCache()
const langReady = loadLang().catch(() => {}) // English dictionary only on English phones
initPlan().then(load).then(() => initAccount().catch(() => {})).then(() => langReady).then(() => {
  // Wygląd in the account: take the saved one, or move this phone's own look into the account once
  onLookSaved(l => setPref('look', l))
  if (prefs.look) adoptLook(prefs.look)
  else if (!lookIsDefault()) setPref('look', JSON.parse(JSON.stringify(look)))
  watch(() => prefs.look, l => adoptLook(l), { deep: true })
  initCloud()
  initWeights()
  initBadges()
  initMeasures()
  initMaxtests()
  initPhotos()
  dropStrava()
  const app = createApp(App).use(IonicVue, { mode: 'ios', navAnimation: pageAnim }).use(router).directive('num', vNum)
  router.isReady().then(() => {
    // errors inside Vue (render, watchers, handlers) never reach window.onerror – keep them in the local error log
    app.config.errorHandler = (e, _vm, info) => { console.error(e); logError((e && /** @type {any} */ (e).message || e) + ' [' + info + ']') }
    app.mount('#app')
    installNoSwipe()
    setTimeout(() => import('./terms').then(m => m.askTermsIfChanged(router)), 2500)
    installKeyboard()
    installA11y(); applyTextScale(prefs.textSize)
    installWake()
    document.getElementById('boot')?.classList.add('gone')
    setTimeout(() => document.getElementById('boot')?.remove(), 400)
    installNumpad()
    window.__appReady = true // public/rescue.js: the app is on screen
    initI18n()
    // exercise catalogue names in English (only needed when the app is not in Polish)
    if (lang !== 'pl') import('./catalog').then(c => addPhrases(c.catalogEN(), n => { const r = c.byName(n); return r ? c.compose(r.base, r.sel).nameEn : undefined })).catch(() => {})
    // warm up every screen in the background, so the first visit of a tab or page doesn't wait for its code
    const warm = () => router.getRoutes().forEach(r => { const c = r.components?.default; if (typeof c === 'function') /** @type {any} */ (c)().catch(() => {}) })
    ;(window.requestIdleCallback || (f => setTimeout(f, 1200)))(warm, { timeout: 2500 })
  })
})
