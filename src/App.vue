<template>
  <ion-app><ion-router-outlet /><AppDialog /><NumPad /><LockSheet /></ion-app>
</template>
<script setup>
import { IonApp, IonRouterOutlet } from '@ionic/vue'
import AppDialog from './views/AppDialog.vue'
import LockSheet from './views/LockSheet.vue'
import NumPad from './views/NumPad.vue'
</script>
