// Explore information level, cycled with C (pause menu: same choice). Session-only, module-level pub/sub.
// 1 Alt: everything · 2 Mindre: no constellations, no place names · 3 Ren visning: scene only (no labels, pointers, HUD).
// Three-free → main bundle (pause menu, HUD gate) can import it.
export const INFO_LEVELS = [
  { id: 1, label: 'Alt' },
  { id: 2, label: 'Mindre' },
  { id: 3, label: 'Ren' },
]
export const INFO_LEVEL_NAMES = { 1: 'Alt', 2: 'Mindre', 3: 'Ren visning' }

let level = 1
const listeners = new Set()

export function getInfoLevel() {
  return level
}

export function setInfoLevel(next) {
  if (!INFO_LEVEL_NAMES[next] || next === level) return
  level = next
  listeners.forEach((l) => l())
}

export function cycleInfoLevel() {
  setInfoLevel((level % INFO_LEVELS.length) + 1)
}

export function subscribeInfoLevel(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
