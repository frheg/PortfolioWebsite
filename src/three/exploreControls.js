const movement = {
  forward: false,
  backward: false,
  yawLeft: false,
  yawRight: false,
  pitchUp: false,
  pitchDown: false,
  boost: false,
  precision: false, // Shift: × PRECISION
}

// Throttle: fraction of the local speed limit (fine control near small things). Steps ~log-spaced.
export const THROTTLE_STEPS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.35, 0.5, 0.75, 1]
export const PRECISION = 0.1
let throttleIndex = THROTTLE_STEPS.length - 1

const listeners = new Set()

function emit() {
  listeners.forEach((listener) => listener())
}

const look = {
  dx: 0,
  dy: 0,
}

export function setExploreMove(direction, active) {
  if (direction in movement && movement[direction] !== active) {
    movement[direction] = active
    emit()
  }
}

export function getExploreMovement() {
  return movement
}

export function getThrottle() {
  return THROTTLE_STEPS[throttleIndex]
}

/** dir: +1 faster, −1 slower. */
export function stepThrottle(dir) {
  const next = Math.min(THROTTLE_STEPS.length - 1, Math.max(0, throttleIndex + dir))
  if (next === throttleIndex) return
  throttleIndex = next
  emit()
}

/** Speed limit multiplier: throttle × precision (Shift). */
export function getSpeedScale() {
  return THROTTLE_STEPS[throttleIndex] * (movement.precision ? PRECISION : 1)
}

export function getExploreBoostSnapshot() {
  return movement.boost && movement.forward && !movement.backward
}

export function subscribeExploreInput(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function addExploreLook(dx, dy) {
  look.dx += dx
  look.dy += dy
}

export function consumeExploreLook() {
  const delta = { dx: look.dx, dy: look.dy }
  look.dx = 0
  look.dy = 0
  return delta
}

export function resetExploreInput() {
  let changed = false

  Object.keys(movement).forEach((key) => {
    if (movement[key]) {
      movement[key] = false
      changed = true
    }
  })

  look.dx = 0
  look.dy = 0

  if (changed) emit()
}
