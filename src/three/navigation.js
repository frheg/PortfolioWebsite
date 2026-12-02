// Waypoint + teleport (pause menu → camera, pointers, fade). Module-level pub/sub, three-free (main bundle).
// target (placeDirectory.js): { key, name, cat, arrive, radius, resolve() → world km {x,y,z} | null, ... }.
// Teleport: screen fades to black, camera jumps once dark (takeTeleport), fades back in.
import { AU_KM, LY_KM } from './galaxyFrame'

let waypoint = null
const waypointListeners = new Set()

export function getWaypoint() {
  return waypoint
}

export function setWaypoint(target) {
  waypoint = target
  waypointListeners.forEach((l) => l())
}

export function clearWaypoint() {
  setWaypoint(null)
}

export function subscribeWaypoint(listener) {
  waypointListeners.add(listener)
  return () => waypointListeners.delete(listener)
}

const OUT_MS = 260
const IN_MS = 750
let teleport = null // { target, t0, tJump }

export function requestTeleport(target) {
  teleport = { target, t0: performance.now(), tJump: null }
}

/** Camera: the target once the screen is dark (else null). Hands it out once. */
export function takeTeleport(now = performance.now()) {
  if (!teleport || teleport.tJump !== null || now - teleport.t0 < OUT_MS) return null
  teleport.tJump = now
  return teleport.target
}

const smooth = (t) => t * t * (3 - 2 * t)

/** Fade overlay alpha 0..1. */
export function teleportOverlay(now = performance.now()) {
  if (!teleport) return 0
  if (teleport.tJump === null) return smooth(Math.min(1, (now - teleport.t0) / OUT_MS))
  const u = (now - teleport.tJump) / IN_MS
  if (u >= 1) {
    teleport = null
    return 0
  }
  return 1 - smooth(u)
}

const NB = [0, 1, 2].map((d) => new Intl.NumberFormat('nb-NO', { maximumFractionDigits: d }))
const nb = (n, d = 0) => NB[d].format(n)

/** Distance for HUD text: m / km / AU / ly / Mly. */
export function formatDistance(km) {
  if (km < 1) return `${nb(km * 1000)} m`
  if (km < 100) return `${nb(km, 1)} km`
  if (km < 1e7) return `${nb(km)} km`
  if (km < 2000 * AU_KM) return `${nb(km / AU_KM, km < 10 * AU_KM ? 2 : 0)} AU`
  if (km < 1e6 * LY_KM) return `${nb(km / LY_KM, km < 100 * LY_KM ? 1 : 0)} ly`
  return `${nb(km / LY_KM / 1e6, 2)} Mly`
}
