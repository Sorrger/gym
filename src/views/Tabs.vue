<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="home" href="/tabs/home" @click="again('home')">
          <span class="t-pill"><ion-icon :icon="is('home') ? home : homeOutline" /></span><ion-label>Start</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="progress" href="/tabs/progress" @click="again('progress')">
          <span class="t-pill"><ion-icon :icon="is('progress') ? statsChart : statsChartOutline" /></span><ion-label>Postępy</ion-label>
        </ion-tab-button>
        <!-- middle: all trainings (start one, edit the plan) -->
        <ion-tab-button tab="train" href="/tabs/train" @click="again('train')" class="center" aria-label="Trening">
          <span class="c-ico"><ion-icon :icon="barbell" /></span><ion-label>Trening</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="history" href="/tabs/history" @click="again('history')">
          <span class="t-pill"><ion-icon :icon="is('history') ? calendar : calendarOutline" /></span><ion-label>Historia</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="profile" href="/tabs/profile" @click="again('profile')">
          <span class="t-pill"><ion-icon :icon="is('profile') ? personCircle : personCircleOutline" /></span><ion-label>Profil</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>
<script setup>
import { IonPage, IonTabs, IonRouterOutlet, IonTabBar, IonTabButton, IonIcon, IonLabel } from '@ionic/vue'
import { barbell, home, homeOutline, statsChart, statsChartOutline, calendar, calendarOutline, personCircle, personCircleOutline } from 'ionicons/icons'
import { useRoute } from 'vue-router'
const route = useRoute()
const is = t => route.path.includes('/' + t)
// each tab keeps its own scroll (iOS convention, like App Store / Instagram); tapping the tab you are already on
// takes it back to the top
function again(t) {
  if (route.path !== '/tabs/' + t) return
  const c = /** @type {any} */ ([...document.querySelectorAll('ion-tabs .ion-page:not(.ion-page-hidden) ion-content')].pop())
  c?.scrollToTop?.(300)
}
</script>
<style scoped>
/* floating capsule tab bar: frosted, rounded, lifted off the bottom edge; the page scrolls under it */
ion-tabs { contain: none; }
ion-tab-bar { position: absolute; left: 12px; right: 12px; bottom: calc(max(env(safe-area-inset-bottom), 10px) - 4px); height: 64px;
  padding: 0 6px; border-radius: 32px; overflow: visible !important; contain: none !important;
  --background: color-mix(in srgb, var(--app-card) 78%, transparent); --border: 0;
  border: .5px solid color-mix(in srgb, var(--app-line) 80%, transparent);
  box-shadow: 0 10px 30px rgba(0, 0, 0, .12), 0 2px 6px rgba(0, 0, 0, .06);
  -webkit-backdrop-filter: saturate(180%) blur(24px); backdrop-filter: saturate(180%) blur(24px); }
.ion-palette-dark ion-tab-bar { box-shadow: 0 10px 30px rgba(0, 0, 0, .5); --background: color-mix(in srgb, var(--app-card-2, var(--app-card)) 80%, transparent); }
ion-tab-button { --color: var(--app-muted); --color-selected: var(--accent); --padding-top: 0; --padding-bottom: 0; background: transparent; }
ion-tab-button ion-label { font-size: 10.5px; font-weight: 600; margin: 2px 0 0; letter-spacing: .1px; }
/* active tab: tinted pill behind the icon */
.t-pill { width: 52px; height: 30px; border-radius: 15px; display: grid; place-items: center; transition: background .2s, transform .2s; }
.t-pill ion-icon { font-size: 22px; margin: 0; }
.tab-selected .t-pill { background: color-mix(in srgb, var(--accent) 16%, transparent); }
ion-tab-button:active .t-pill { transform: scale(.9); }
/* centre Trening: round accent button inside the capsule */
.center::part(native) { overflow: visible; }
.center { overflow: visible; --color: var(--accent); --color-selected: var(--accent); }
.center .c-ico { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; margin-top: -2px;
  background: var(--accent); color: var(--on-accent, #fff); box-shadow: 0 6px 16px color-mix(in srgb, var(--accent) 40%, transparent); transition: transform .15s; }
.center .c-ico ion-icon { font-size: 24px; color: var(--on-accent, #fff); margin: 0; }
.center.tab-selected .c-ico { box-shadow: 0 0 0 3px var(--app-card), 0 0 0 5px color-mix(in srgb, var(--accent) 45%, transparent); }
.center:active .c-ico { transform: scale(.92); }
.center ion-label { display: none; }
/* pages inside the tabs scroll under the floating bar */
:global(ion-tabs ion-content) { --padding-bottom: calc(86px + env(safe-area-inset-bottom)); }
</style>
