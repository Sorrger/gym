<template>
  <div>
    <h3 class="grp-h first">Język · Language</h3>
    <div class="ios-group" data-no-tr>
      <ChoiceRows :opts="langOpts" :model-value="lang" cls="lang-opt" @pick="setLang" />
    </div>
    <p class="section-foot">Po zmianie apka przeładuje się na sekundę.</p>
    <h3 class="grp-h">Jednostki ciężaru</h3>
    <div class="ios-group units">
      <ChoiceRows :opts="UNIT_OPTS" :model-value="prefs.units" cls="unit-opt" @pick="u => setPref('units', u)" />
    </div>
    <p class="section-foot">Treningi zawsze zapisują się w kg – zmiana tylko przelicza to, co widzisz. Krok ciężaru w lb: 5 lb, talerze i gryf w funtach.</p>
  </div>
</template>

<script setup>
import { lang, setLang, LANGS } from '../../i18n'
import { prefs } from '../../prefs'
import { setPref } from '../../account'
import ChoiceRows from './ChoiceRows.vue'
const langOpts = Object.entries(LANGS).map(([v, l]) => ({ v, t: l.name }))
const UNIT_OPTS = [{ v: 'kg', t: 'Kilogramy (kg)' }, { v: 'lb', t: 'Funty (lb)' }]
</script>
