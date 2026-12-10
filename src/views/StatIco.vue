<template>
  <!-- small tinted tile with a one-colour glyph (Start number tiles); `bare` = glyph only -->
  <i class="st-ico" :class="[{ bare, big }, 'lv' + lvl]" :style="{ '--c': col }" aria-hidden="true">
    <svg ref="svg" :viewBox="vb">
      <template v-if="name === 'flame'">
        <!-- 0: no streak – outline only -->
        <path v-if="lvl === 0" d="M12.1 3c.7 2.9 4.6 4.8 4.6 9.1a4.7 4.7 0 0 1-9.4 0c0-2 .9-3.4 2-4.3.2 1.5.9 2.4 1.9 2.7-.4-2.7-.1-5.3.9-7.5z"
          fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
        <!-- frozen during a break -->
        <g v-else-if="lvl === -1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">
          <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
          <path d="m9.6 4.4 2.4 2 2.4-2M9.6 19.6l2.4-2 2.4 2M4.6 10.6l3.2-.8-.9-3.1M19.4 13.4l-3.2.8.9 3.1M6.9 17.3l.9-3.1-3.2-.8M17.1 6.7l-.9 3.1 3.2.8" />
        </g>
        <template v-else>
          <!-- side tongue from level 3 -->
          <path v-if="lvl >= 3" fill="currentColor" opacity=".55" d="M17.6 7.4c1.6 1.6 2.9 3.6 2.9 6.2a5 5 0 0 1-3.2 4.7c1-1.4 1.3-3 .9-4.7-.3-1.3-.9-2.2-1.3-3.4.2-1 .4-1.9.7-2.8z" />
          <path fill="currentColor" :d="lvl === 1
            ? 'M12.1 4.5c.6 2.5 4 4.2 4 7.9a4.1 4.1 0 0 1-8.2 0c0-1.7.8-3 1.8-3.8.2 1.3.8 2.1 1.7 2.4-.4-2.4-.1-4.6.7-6.5z'
            : 'M12.2 1.8c.9 3.6 5.6 5.9 5.6 11.1a5.8 5.8 0 0 1-11.6 0c0-2.4 1.1-4.1 2.5-5.2.2 1.8 1.1 2.9 2.3 3.3-.5-3.3-.1-6.5 1.2-9.2z'" />
          <!-- bright core from level 2 -->
          <path v-if="lvl >= 2" fill="var(--core)" d="M12 13.2c1 1.4 2.6 2.3 2.6 4.2a2.6 2.6 0 0 1-5.2 0c0-1.6 1-2.7 2.6-4.2z" />
          <!-- sparkles at the top level -->
          <g v-if="lvl >= 5" fill="currentColor">
            <path d="M4.5 3.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />
            <path d="M20 1.6l.45 1.15 1.15.45-1.15.45L20 4.8l-.45-1.15-1.15-.45 1.15-.45z" />
          </g>
        </template>
      </template>
      <template v-else-if="name === 'scale'">
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.9" />
        <path d="M7.6 10.6a4.4 4.4 0 0 1 8.8 0z" fill="currentColor" />
        <path d="M12 10.4 13.9 7.9" stroke="var(--tile)" stroke-width="1.5" stroke-linecap="round" />
      </template>
      <template v-else-if="name === 'trophy'">
        <path d="M7 5.5H4.6c-.4 0-.7.3-.6.7.3 2.4 1.6 3.9 3.6 4.4M17 5.5h2.4c.4 0 .7.3.6.7-.3 2.4-1.6 3.9-3.6 4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
        <path fill="currentColor" d="M7 3.2h10v5a5 5 0 0 1-10 0z" />
        <path fill="currentColor" d="M10.9 13h2.2v3.6h-2.2zM8 17h8a1 1 0 0 1 1 1v2.4H7V18a1 1 0 0 1 1-1z" />
      </template>
      <template v-else-if="name === 'dumbbell'">
        <g fill="currentColor">
          <rect x="2.4" y="8.6" width="2.6" height="6.8" rx="1.1" /><rect x="19" y="8.6" width="2.6" height="6.8" rx="1.1" />
          <rect x="5.4" y="6.2" width="3.2" height="11.6" rx="1.3" /><rect x="15.4" y="6.2" width="3.2" height="11.6" rx="1.3" />
          <rect x="8.4" y="10.9" width="7.2" height="2.2" rx="1" />
        </g>
      </template>
    </svg>
  </i>
</template>

<script setup>
import { computed, ref, watch, nextTick, onMounted } from 'vue'
import { flameLevel } from '../flame'
const props = defineProps({ name: String, streak: { type: Number, default: 0 }, paused: Boolean, bare: Boolean, big: Boolean })
const lvl = computed(() => props.name !== 'flame' ? 9 : props.paused ? -1 : flameLevel(props.streak).lv)
const COL = { scale: '#30b0c7', trophy: '#f5a300', dumbbell: 'var(--accent)' }
const col = computed(() => props.name === 'flame' ? (props.paused ? '#5ac8fa' : flameLevel(props.streak).c) : COL[props.name] || 'var(--accent)')
// centre every glyph in its tile by its real outline (paths are drawn on a 24 grid, not all centred);
// a minimum box keeps small glyphs (the first spark) smaller than big ones
const svg = ref(null), vb = ref('0 0 24 24')
async function fit() {
  await nextTick()
  try {
    const b = svg.value?.getBBox(); if (!b || !b.width) return
    const side = Math.max(b.width, b.height, 17) * 1.22
    vb.value = `${(b.x + b.width / 2 - side / 2).toFixed(2)} ${(b.y + b.height / 2 - side / 2).toFixed(2)} ${side.toFixed(2)} ${side.toFixed(2)}`
  } catch { /* not rendered yet */ }
}
onMounted(fit)
watch(() => [props.name, lvl.value], () => { vb.value = '0 0 24 24'; fit() })
</script>

<style scoped>
i.st-ico { font-style: normal; }
.st-ico { --tile: color-mix(in srgb, var(--c) 15%, var(--app-card)); --core: #ffd60a;
  width: 24px; height: 24px; border-radius: 7px; display: inline-grid; place-items: center; flex: none;
  color: var(--c-ink, var(--c)); background: var(--tile); vertical-align: -7px; }
.st-ico svg { width: 16px; height: 16px; display: block; overflow: visible; }
.st-ico.big { width: 28px; height: 28px; border-radius: 9px; vertical-align: -8px; }
.st-ico.big svg { width: 19px; height: 19px; }
.st-ico.bare { width: auto; height: auto; background: none; vertical-align: -2px; --tile: var(--app-card); }
.st-ico.bare svg { width: 1.05em; height: 1.05em; }
.st-ico.lv4 { --core: #dff3ff; }
.st-ico.lv5 { --core: #ffd6f5; }
.st-ico.lv0 { color: var(--app-muted); }
</style>
