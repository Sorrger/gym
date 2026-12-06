// Start → "Na skróty": the tiles the user can pick and order (prefs.shortcuts = ids in order)
import { cameraOutline, addCircleOutline, scaleOutline, pauseCircleOutline, resizeOutline, createOutline, calendarOutline, statsChartOutline,
  trophyOutline, barbellOutline, optionsOutline, colorPaletteOutline, cloudUploadOutline, bodyOutline, playCircleOutline } from 'ionicons/icons'
import { prefs } from './prefs'

/** @type {{ id: string, t: string, i: string, c: string, when?: () => boolean }[]} */
export const SHORTCUTS = [
  { id: 'add', t: 'Dodaj zrobiony trening', i: addCircleOutline, c: '#34c759' },
  { id: 'weight', t: 'Zapisz wagę', i: scaleOutline, c: '#30b0c7', when: () => prefs.weightOn },
  { id: 'pause', t: 'Przerwa / kontuzja', i: pauseCircleOutline, c: '#0a84ff' },
  { id: 'measures', t: 'Obwody', i: resizeOutline, c: '#5ac8fa', when: () => prefs.measuresOn },
  { id: 'photos', t: 'Zdjęcia sylwetki', i: cameraOutline, c: '#af52de', when: () => prefs.photosOn },
  { id: 'trainings', t: 'Wszystkie treningi', i: playCircleOutline, c: '#ff2d55' },
  { id: 'plan', t: 'Edytuj plan', i: createOutline, c: '#ff9500' },
  { id: 'history', t: 'Historia', i: calendarOutline, c: '#5856d6' },
  { id: 'report', t: 'Raport miesiąca', i: statsChartOutline, c: '#af52de' },
  { id: 'records', t: 'Rekordy', i: trophyOutline, c: '#ffcc00' },
  { id: 'body', t: 'Waga i ciało', i: bodyOutline, c: '#30b0c7', when: () => prefs.weightOn || prefs.measuresOn },
  { id: 'gear', t: 'Mój sprzęt', i: barbellOutline, c: '#8e8e93' },
  { id: 'training', t: 'Ustawienia treningu', i: optionsOutline, c: '#ff9500' },
  { id: 'look', t: 'Wygląd', i: colorPaletteOutline, c: '#ff2d55' },
  { id: 'backup', t: 'Kopia zapasowa', i: cloudUploadOutline, c: '#34c759' }
]
export const DEFAULT_SHORTCUTS = ['add', 'weight', 'pause', 'measures']

const byId = Object.fromEntries(SHORTCUTS.map(s => [s.id, s]))
const usable = s => s && (!s.when || s.when())

/** the tiles to show, in the user's order (unknown ids and switched-off features left out) */
export function chosenShortcuts() {
  const ids = Array.isArray(prefs.shortcuts) ? prefs.shortcuts : DEFAULT_SHORTCUTS
  return ids.map(id => byId[id]).filter(usable)
}
/** everything that can be added right now, chosen ones first in their order */
export function allShortcuts() {
  const on = chosenShortcuts()
  return [...on.map(s => ({ ...s, on: true })), ...SHORTCUTS.filter(s => usable(s) && !on.includes(s)).map(s => ({ ...s, on: false }))]
}
