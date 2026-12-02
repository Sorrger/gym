<!-- one settings row with an iOS switch for a true/false preference (optional coloured icon in front) -->
<template>
  <button class="row press sw-row" role="switch" :aria-checked="!!prefs[k]" @click="setPref(k, !prefs[k])">
    <span v-if="i" class="sq" :style="{ '--c': c }"><ion-icon :icon="i" /></span>
    <div class="grow"><b>{{ t }}</b><span v-if="d">{{ d }}</span></div>
    <span class="sw-t" :class="{ on: prefs[k] }"><i></i></span>
  </button>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'
import { prefs } from '../../prefs'
import { setPref } from '../../account'
defineProps({ k: String, t: String, d: String, i: [String, Object], c: String })
</script>
