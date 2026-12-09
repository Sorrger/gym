<!-- small still picture of an exercise for lists (one frame of its animation); drawn only once the row scrolls into
     view, so a list of 120+ exercises stays light. `mod` = the lazily loaded anim/scenes module (null = not yet). -->
<template>
  <span ref="el" class="exthumb" aria-hidden="true">
    <ExerciseAnim v-if="scene" :scene="scene" still />
  </span>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import ExerciseAnim from './ExerciseAnim.vue'

const props = defineProps({ id: { type: String, required: true }, sel: { type: Object, default: () => ({}) }, mod: { type: Object, default: null } })
const el = ref(null), seen = ref(false)
let io = null
onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') { seen.value = true; return }
  io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { seen.value = true; io?.disconnect(); io = null } }, { rootMargin: '200px' })
  if (el.value) io.observe(el.value)
})
onBeforeUnmount(() => io?.disconnect())
const scene = computed(() => {
  if (!seen.value || !props.mod) return null
  try { return props.mod.sceneFor(props.id, props.sel) } catch { return null }
})
</script>

<style scoped>
.exthumb { flex: none; display: block; width: 62px; height: 46px; border-radius: 10px; overflow: hidden; background: color-mix(in srgb, var(--ion-text-color) 6%, var(--app-bg)); }
.exthumb :deep(.xa) { width: 100%; height: 100%; border-radius: 0; }
.exthumb :deep(text) { display: none; }
</style>
