<template>
  <ion-app><ion-router-outlet /><AppDialog /><NumPad /></ion-app>
</template>
<script setup>
import { IonApp, IonRouterOutlet } from '@ionic/vue'
import AppDialog from './views/AppDialog.vue'
import NumPad from './views/NumPad.vue'
</script>
