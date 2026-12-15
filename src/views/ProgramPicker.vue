<!-- Choosing a training plan: "Dobierz za mnie" (short interview → a ready program + why) or "Gotowe plany"
     (the list). v-model = { program, opts } of the current pick; the parent applies it (first start, Plany). -->
<template>
  <div class="pp">
    <div v-if="!hideTabs" class="pp-tabs">
      <button class="press" :class="{ on: tab === 'suggest' }" @click="tab = 'suggest'">Dobierz za mnie</button>
      <button class="press" :class="{ on: tab === 'list' }" @click="tab = 'list'">Gotowe plany</button>
    </div>

    <template v-if="tab === 'suggest'">
      <div class="pp-q">Ile dni w tygodniu możesz trenować?</div>
      <div class="pp-chips">
        <button v-for="n in [2, 3, 4, 5, 6]" :key="n" class="press num" :class="{ on: a.days === n }" @click="a.days = n">{{ n }}</button>
      </div>
      <div class="pp-q">Jak długo trenujesz?</div>
      <div class="pp-seg">
        <button v-for="l in LEVELS" :key="l.v" class="press" :class="{ on: a.level === l.v }" @click="a.level = l.v"><b>{{ l.t }}</b><small>{{ l.s }}</small></button>
      </div>
      <div class="pp-q">Wracasz po przerwie?</div>
      <div class="pp-seg">
        <button v-for="b in BACK" :key="b.v" class="press" :class="{ on: a.back === b.v }" @click="a.back = b.v"><b>{{ b.t }}</b><small>{{ b.s }}</small></button>
      </div>
      <div class="pp-q">Ile masz czasu na trening?</div>
      <div class="pp-chips">
        <button v-for="m in [45, 60, 75, 90]" :key="m" class="press num" :class="{ on: a.time === m }" @click="a.time = m">{{ m === 90 ? '90+' : m }}<small>min</small></button>
      </div>
      <div class="pp-q">Co jest dla Ciebie najważniejsze?</div>
      <div class="pp-seg">
        <button v-for="g in GOALS" :key="g.v" class="press" :class="{ on: a.goal === g.v }" @click="a.goal = g.v"><b>{{ g.t }}</b><small>{{ g.s }}</small></button>
      </div>
      <div class="pp-q">Na których partiach zależy Ci najbardziej? <small>(opcjonalnie)</small></div>
      <div class="pp-parts">
        <button v-for="p in PARTS" :key="p.k" class="press" :class="{ on: a.parts.includes(p.k) }" @click="flip(p.k)">{{ p.t }}</button>
      </div>

      <div class="pp-card pp-res">
        <span class="pp-eyebrow">Proponuję</span>
        <b class="pp-name">{{ sug.program.name }}</b>
        <span class="pp-meta"><template v-for="(d, i) in preview" :key="d.name">{{ i ? ' · ' : '' }}<span>{{ d.name }}</span></template></span>
        <ul class="pp-why"><li v-for="w in sug.why" :key="w">{{ w }}</li></ul>
        <button class="pp-more press" @click="open = open === 'sug' ? '' : 'sug'">{{ open === 'sug' ? 'Schowaj ćwiczenia' : 'Pokaż ćwiczenia' }}</button>
        <div v-if="open === 'sug'" class="pp-days">
          <div v-for="d in preview" :key="d.name" class="pp-day"><b>{{ d.name }}</b><span v-for="e in d.ex" :key="e[0]">{{ e[0] }} <em class="num">{{ e[1] }}</em></span></div>
        </div>
      </div>
    </template>

    <template v-else>
      <button v-for="p in list" :key="p.id" class="pp-card pp-item press" :class="{ on: pickedId === p.id }" @click="choose(p)">
        <div class="pp-top"><b class="pp-name">{{ p.name }}</b><span class="pp-days-n num">{{ daysText(p) }}</span></div>
        <span class="pp-meta"><span>{{ LEVELS.find(l => l.v === p.level)?.t }}</span><template v-for="g in p.goal" :key="g"> · <span>{{ GOALS.find(x => x.v === g)?.t }}</span></template></span>
        <p class="pp-d">{{ p.d }}</p>
        <div v-if="pickedId === p.id && p.plan" class="pp-days">
          <div v-for="d in daysOf(p)" :key="d.name" class="pp-day"><b>{{ d.name }}</b><span v-for="e in d.ex" :key="e[0]">{{ e[0] }} <em class="num">{{ e[1] }}</em></span></div>
        </div>
      </button>
    </template>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from 'vue'
import { PROGRAMS, BASIC, PARTS, suggest, buildDays } from '../programs'

const props = defineProps({ modelValue: Object, start: { type: String, default: 'suggest' }, hideTabs: Boolean, basic: Boolean, goal: String })
const emit = defineEmits(['update:modelValue'])
const LEVELS = [{ v: 1, t: 'Początkujący', s: 'do pół roku' }, { v: 2, t: 'Średni', s: 'pół roku – 2 lata' }, { v: 3, t: 'Zaawansowany', s: 'ponad 2 lata' }]
const BACK = [{ v: 'none', t: 'Nie', s: 'trenuję teraz' }, { v: 'short', t: 'Krótkiej', s: 'do 2 miesięcy' }, { v: 'long', t: 'Długiej', s: 'ponad 2 miesiące' }]
const GOALS = [{ v: 'muscle', t: 'Mięśnie', s: 'sylwetka' }, { v: 'strength', t: 'Siła', s: 'większe ciężary' }, { v: 'fit', t: 'Forma', s: 'zdrowie, kondycja' }]
const tab = ref(props.start)
watch(() => props.start, v => { tab.value = v })
const goalOf = f => (f === 'strength' ? 'strength' : f === 'fit' ? 'fit' : 'muscle')
const a = reactive({ days: 3, level: 1, back: 'none', time: 60, goal: goalOf(props.goal), parts: [] })
const flip = k => { a.parts = a.parts.includes(k) ? a.parts.filter(x => x !== k) : [...a.parts, k] }
const sug = computed(() => suggest(a))
const preview = computed(() => buildDays(sug.value.program, sug.value.opts).days)
const open = ref('')
const list = computed(() => (props.basic ? [...PROGRAMS, BASIC] : PROGRAMS))
const pickedId = ref(null)
const daysText = p => (p.days.length > 1 ? p.days.join(' lub ') : p.days[0]) + ' dni'
const daysOf = p => buildDays(p, {}).days
function choose(p) { pickedId.value = pickedId.value === p.id ? null : p.id }
// the current pick goes up: the suggestion on its tab, the tapped program on the list
watch([tab, sug, pickedId], () => {
  if (tab.value === 'suggest') emit('update:modelValue', { program: sug.value.program, opts: sug.value.opts, days: a.days })
  else { const p = list.value.find(x => x.id === pickedId.value); emit('update:modelValue', p ? { program: p, opts: {} } : null) }
}, { immediate: true })
</script>

<style scoped>
.pp { display: flex; flex-direction: column; gap: 10px; }
.pp-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 3px; padding: 3px; border-radius: 12px; background: var(--app-field); }
.pp-tabs button { border: 0; padding: 10px 4px; border-radius: 9px; font: inherit; font-size: 15px; font-weight: 600; background: none; color: var(--ion-text-color); }
.pp-tabs button.on { background: var(--app-card); color: var(--accent); box-shadow: 0 1px 4px rgba(0,0,0,.12); }
.pp-q { font-size: 14px; font-weight: 600; color: var(--app-muted); margin-top: 6px; }
.pp-q small { font-weight: 400; }
.pp-chips { display: flex; gap: 6px; }
.pp-chips button small { font-size: 11px; font-weight: 500; margin-left: 2px; color: inherit; opacity: .7; }
.pp-chips button { flex: 1; min-height: 46px; border: 0; border-radius: 12px; background: var(--app-card); color: var(--ion-text-color); font: inherit; font-size: 18px; font-weight: 700; }
.pp-chips button.on, .pp-parts button.on { background: var(--accent); color: var(--on-accent, #fff); }
.pp-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.pp-seg button { border: 2px solid transparent; border-radius: 12px; padding: 9px 4px; background: var(--app-card); color: var(--ion-text-color); font: inherit; display: flex; flex-direction: column; align-items: center; gap: 1px; }
.pp-seg button b { font-size: 14.5px; }
.pp-seg button small { font-size: 11px; color: var(--app-muted); }
.pp-seg button.on { border-color: var(--accent); color: var(--accent); }
.pp-parts { display: flex; flex-wrap: wrap; gap: 6px; }
.pp-parts button { border: 0; border-radius: 999px; padding: 8px 14px; background: var(--app-card); color: var(--ion-text-color); font: inherit; font-size: 14.5px; font-weight: 600; }
.pp-card { display: flex; flex-direction: column; gap: 3px; padding: 14px; border-radius: 16px; background: var(--app-card); border: 2px solid transparent; text-align: left; color: inherit; font: inherit; width: 100%; }
.pp-res { margin-top: 8px; border-color: color-mix(in srgb, var(--accent) 45%, transparent); }
.pp-item.on { border-color: var(--accent); }
.pp-eyebrow { font-size: 12px; font-weight: 700; color: var(--accent); text-transform: uppercase; letter-spacing: .4px; }
.pp-top { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.pp-name { font-size: 18px; font-weight: 700; }
.pp-days-n { font-size: 13px; font-weight: 700; color: var(--accent); white-space: nowrap; }
.pp-meta { font-size: 13px; color: var(--app-muted); }
.pp-d { margin: 4px 0 0; font-size: 14px; line-height: 1.35; color: var(--app-muted); }
.pp-why { margin: 6px 0 2px; padding-left: 18px; font-size: 14px; line-height: 1.4; }
.pp-more { align-self: flex-start; border: 0; background: none; padding: 4px 0; color: var(--accent); font: inherit; font-size: 14px; font-weight: 600; }
.pp-days { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
.pp-day { display: flex; flex-direction: column; gap: 2px; font-size: 13.5px; }
.pp-day b { font-size: 14px; }
.pp-day span { color: var(--app-muted); }
.pp-day em { font-style: normal; color: var(--ion-text-color); white-space: nowrap; }
</style>
