import { useEffect, useRef } from 'react'
// 3D bg orchestrator. Per frame: sim → camera (moves origin) → sync anchors → galaxy update → render pipeline (useGalaxy).
import { useThree } from '../three/useThree'
import { useLights } from '../three/useLights'
import { useSolarSystem } from '../three/useSolarSystem'
import { useGalaxy } from '../three/useGalaxy'
import { useScrollCamera } from '../three/useScrollCamera'
import { origin, syncAnchors } from '../three/floatingOrigin'
import { frameTick } from '../three/frameGovernor'
import { useRoutePath } from '../context/RouteContext'
import PlanetLabels from './PlanetLabels'
import { spaceConfig } from '../three/spaceConfig'

const idleCfg = spaceConfig.renderer.idle

export default function BackgroundCanvas() {
  const canvasRef = useRef(null)
  const routePath = useRoutePath()

  const { sceneRef, cameraRef, rendererRef } = useThree(canvasRef)
  useLights(sceneRef)
  const solarSystem = useSolarSystem(sceneRef, routePath === '/explore', rendererRef)
  const galaxy = useGalaxy(sceneRef, rendererRef)
  const scrollCam = useScrollCamera(cameraRef, routePath)

  // Refs so the loop never re-creates.
  const scrollCamRef = useRef(scrollCam)
  scrollCamRef.current = scrollCam
  const solarSystemRef = useRef(solarSystem)
  solarSystemRef.current = solarSystem
  const galaxyRef = useRef(galaxy)
  galaxyRef.current = galaxy
  const exploreRef = useRef(false)
  exploreRef.current = routePath === '/explore'

  // Dev only: console/test handle → jump cam anywhere (explore, paused): __space.origin.set(...)
  useEffect(() => {
    if (!import.meta.env.DEV) return undefined
    window.__space = { origin, cameraRef, sceneRef, rendererRef }
    return () => {
      delete window.__space
    }
  }, [cameraRef, sceneRef, rendererRef])

  useEffect(() => {
    let animationId
    let lastTime = performance.now()
    // Idle cap (scroll pages): no scroll + camera barely turning for a while → render at idle fps (fans, battery).
    let lastScrollMs = 0
    let stillS = 0
    let prevQ = null
    const onScroll = () => {
      lastScrollMs = performance.now()
      stillS = 0
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    const animate = () => {
      animationId = requestAnimationFrame(animate)
      const now = performance.now()
      const idle = !exploreRef.current && stillS > idleCfg.afterS && now - lastScrollMs > idleCfg.afterS * 1000
      if (idle && now - lastTime < 1000 / idleCfg.fps - 3) return
      const rawDt = (now - lastTime) / 1000
      const deltaSeconds = Math.min(rawDt, 0.05)
      lastTime = now

      const scene = sceneRef.current
      const camera = cameraRef.current
      const renderer = rendererRef.current
      if (!scene || !camera || !renderer) return
      frameTick(rawDt, renderer, idle) // upload queue + dynamic resolution (idle-capped frames aren't a perf signal)

      solarSystemRef.current.update?.(deltaSeconds, camera)
      scrollCamRef.current.update?.(deltaSeconds)
      syncAnchors()
      camera.updateMatrixWorld()
      galaxyRef.current.update?.(deltaSeconds, camera, renderer, exploreRef.current)

      galaxyRef.current.render?.(renderer, scene, camera, deltaSeconds)

      // Turn rate (rad/s) → still?
      if (prevQ) {
        const turn = prevQ.angleTo(camera.quaternion) / Math.max(rawDt, 1e-3)
        stillS = turn < idleCfg.maxTurnRadS ? stillS + rawDt : 0
        prevQ.copy(camera.quaternion)
      } else {
        prevQ = camera.quaternion.clone()
      }
    }
    animate()
    return () => {
      cancelAnimationFrame(animationId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [sceneRef, cameraRef, rendererRef]) // stable deps only

  return (
    <>
      <canvas id="bg" ref={canvasRef} className="fixed top-0 left-0 w-full h-full -z-10" />
      <PlanetLabels
        cameraRef={cameraRef}
        rendererRef={rendererRef}
        isExplore={routePath === '/explore'}
      />
    </>
  )
}
