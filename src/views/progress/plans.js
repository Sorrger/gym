// visible trainings with their progress summary – shared by the Postępy tabs
import { LOC } from '../../i18n'
import { computed } from 'vue'
import { PLAN } from '../../plan'
import { state } from '../../store'
import { planSummary } from '../../stats'

export const usePlans = () => computed(() => { void state.sessions; return PLAN.map((p, i) => ({ ...p, i, s: planSummary(i) })).filter(p => !p.hidden) })
// a % change: one decimal below 10 (+4,3 %), whole numbers above (+23 %), locale decimal sign
export const signed = v => (v == null ? '–' : (v > 0 ? '+' : v < 0 ? '−' : '±') + new Intl.NumberFormat(LOC(), { maximumFractionDigits: Math.abs(v) < 10 ? 1 : 0 }).format(Math.abs(v)) + '%')
