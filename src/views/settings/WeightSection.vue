<template>
  <div>
    <h3 class="grp-h first">Waga ciała</h3>
    <div class="ios-group toggles icons">
      <SwitchRow k="weightOn" t="Śledzenie wagi" d="Kafelek na Starcie, ekran Waga, cel sylwetki" :i="scaleOutline" c="#30b0c7" />
    </div>
    <p v-if="prefs.weightOn" class="section-foot">Cel (redukcja, utrzymanie, masa) i wagę docelową ustawiasz na ekranie Waga: Postępy → Ciało.</p>
  </div>
</template>

<script setup>
import { prefs } from '../../prefs'
import SwitchRow from './SwitchRow.vue'
import { scaleOutline } from 'ionicons/icons'
</script>
