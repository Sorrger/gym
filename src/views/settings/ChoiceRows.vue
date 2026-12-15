<!-- a list of options, one row each, the chosen one ticked (iOS-style radio list) -->
<template>
  <button v-for="o in opts" :key="o.v" class="row press choice" :class="[cls, { on: modelValue === o.v }]" role="radio" :aria-checked="modelValue === o.v"
    @click="emit('pick', o.v)">
    <div class="grow"><b>{{ o.t }}</b><span v-if="o.s">{{ o.s }}</span></div>
    <ion-icon class="tick" :icon="checkmark" />
  </button>
</template>

<script setup>
import { IonIcon } from '@ionic/vue'
import { checkmark } from 'ionicons/icons'
// typed list: newer vue-tsc reads a plain Array prop as unknown[] (o.v / o.t / o.s errors)
defineProps({ opts: { type: /** @type {import('vue').PropType<{ v: any, t: string, s?: string }[]>} */ (Array), required: true }, modelValue: String, cls: String })
const emit = defineEmits(['pick'])
</script>

<style scoped>
.tick { font-size: 22px; color: var(--accent); flex: none; visibility: hidden; }
.choice.on .tick { visibility: visible; }
.choice.on b { color: var(--accent); }
</style>
