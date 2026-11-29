import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import gsap from 'gsap'
import { useVillage } from '../store/useVillage'
import { LOCATION_MAP, locationRotation } from '../data/locations'
import { clamp } from '../utils/random'

// Camera moves follow wall-clock time: on a struggling device (or a throttled
// background tab) a transition still completes on schedule instead of stalling.
gsap.ticker.lagSmoothing(0)

export const INTRO_POSE = { pos: new THREE.Vector3(96, 74, 128), target: new THREE.Vector3(0, 2, 0) }
const MID_POSE = { pos: new THREE.Vector3(46, 40, 72), target: new THREE.Vector3(0, 3, 0) }
export const EXPLORE_POSE = { pos: new THREE.Vector3(17, 14.5, 33), target: new THREE.Vector3(0, 4.5, 0) }

const LIMITS = {
  explore: { min: 14, max: 70 },
}

type Pose = { pos: THREE.Vector3; target: THREE.Vector3 }

/** Portrait screens see a narrow slice of the world: step the camera back to compensate. */
function portraitFactor(aspect: number) {
  return aspect >= 1 ? 1 : clamp(0.85 / aspect, 1, 1.75)
}

function scaled(p: Pose, k: number): Pose {
  const pos = p.target.clone().add(p.pos.clone().sub(p.target).multiplyScalar(k))
  // look down over the rooftops rather than through them
  pos.y += (k - 1) * 14
  return { pos, target: p.target.clone() }
}

/**
 * Owns the camera: the cinematic intro, free orbit exploration, and smooth
 * transitions to and from each location.
 */
export function CameraController() {
  const camera = useThree((s) => s.camera)
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))
  const controls = useRef<OrbitControlsImpl>(null!)
  const phase = useVillage((s) => s.phase)
  const focused = useVillage((s) => s.focused)
  const skipToken = useVillage((s) => s.skipToken)
  const tween = useRef<gsap.core.Timeline | null>(null)
  const saved = useRef<Pose | null>(null)
  const transitioning = useRef(false)

  // keep the orbit range sensible on tall screens
  useEffect(() => {
    if (controls.current && !useVillage.getState().focused) controls.current.maxDistance = LIMITS.explore.max * Math.min(portraitFactor(aspect), 1.3)
  }, [aspect])

  // initial aerial pose
  useEffect(() => {
    camera.position.copy(INTRO_POSE.pos)
    if (controls.current) {
      controls.current.target.copy(INTRO_POSE.target)
      controls.current.enabled = false
    }
    camera.lookAt(INTRO_POSE.target)
  }, [camera])

  const animateTo = (stops: { pose: Pose; duration: number; ease: string }[], onDone?: () => void) => {
    tween.current?.kill()
    const c = controls.current
    const proxy = {
      px: camera.position.x, py: camera.position.y, pz: camera.position.z,
      tx: c.target.x, ty: c.target.y, tz: c.target.z,
    }
    transitioning.current = true
    c.enabled = false
    const tl = gsap.timeline({
      onUpdate: () => {
        camera.position.set(proxy.px, proxy.py, proxy.pz)
        c.target.set(proxy.tx, proxy.ty, proxy.tz)
        camera.lookAt(c.target)
      },
      onComplete: () => {
        transitioning.current = false
        c.enabled = true
        onDone?.()
      },
    })
    for (const s of stops) {
      tl.to(proxy, {
        px: s.pose.pos.x, py: s.pose.pos.y, pz: s.pose.pos.z,
        tx: s.pose.target.x, ty: s.pose.target.y, tz: s.pose.target.z,
        duration: s.duration,
        ease: s.ease,
      })
    }
    tween.current = tl
    return tl
  }

  // keyboard: arrows look around and zoom, so the village works without a mouse
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useVillage.getState()
      const c = controls.current
      if (!c || s.phase !== 'explore' || s.inside || transitioning.current) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [role="dialog"], [role="radiogroup"], [role="slider"]') || el.tagName === 'INPUT') return
      const step = s.reducedMotion ? 0.08 : 0.14
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        c.setAzimuthalAngle(c.getAzimuthalAngle() + (e.key === 'ArrowLeft' ? step : -step))
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const offset = camera.position.clone().sub(c.target)
        const len = clamp(offset.length() * (e.key === 'ArrowUp' ? 0.9 : 1.1), c.minDistance, c.maxDistance)
        camera.position.copy(c.target).add(offset.setLength(len))
      } else return
      e.preventDefault()
      c.update()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [camera])

  // fly-in after "Enter the village"
  useEffect(() => {
    if (phase !== 'flyin') return
    const { reducedMotion, setPhase } = useVillage.getState()
    const explore = scaled(EXPLORE_POSE, portraitFactor(aspect))
    const stops = reducedMotion
      ? [{ pose: explore, duration: 1.2, ease: 'power2.inOut' }]
      : [
          { pose: MID_POSE, duration: 4.2, ease: 'sine.inOut' },
          { pose: explore, duration: 5.2, ease: 'power2.inOut' },
        ]
    animateTo(stops, () => setPhase('explore'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  // skip the intro flight
  useEffect(() => {
    if (skipToken && tween.current && useVillage.getState().phase === 'flyin') tween.current.progress(1)
  }, [skipToken])

  // focus / unfocus locations
  useEffect(() => {
    if (phase !== 'explore') return
    const { reducedMotion, setArrived } = useVillage.getState()
    const c = controls.current
    if (focused) {
      if (!saved.current) saved.current = { pos: camera.position.clone(), target: c.target.clone() }
      const l = LOCATION_MAP[focused]
      const p = new THREE.Vector3(...l.position)
      let dir: THREE.Vector3
      if (focused === 'tree') {
        dir = new THREE.Vector3(camera.position.x, 0, camera.position.z).normalize()
      } else {
        const ry = locationRotation(l) + 0.22
        dir = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry))
      }
      // on tall screens the arrival card covers the lower half: aim low so the building sits above it
      const target = p.clone().add(new THREE.Vector3(0, l.view.lookHeight - (aspect < 1 ? 3.2 : 0), 0))
      const k = portraitFactor(aspect)
      const pos = p.clone().addScaledVector(dir, l.view.distance * k).add(new THREE.Vector3(0, l.view.lookHeight + l.view.height * k, 0))
      c.minDistance = 4
      c.maxDistance = l.view.distance * 1.5 * k
      const slow = focused === 'tree' ? 3.2 : 2.2
      animateTo([{ pose: { pos, target }, duration: reducedMotion ? 0.8 : slow, ease: 'power3.inOut' }], () => setArrived(true))
    } else if (saved.current) {
      const back = saved.current
      saved.current = null
      animateTo([{ pose: back, duration: reducedMotion ? 0.8 : 2.0, ease: 'power3.inOut' }], () => {
        c.minDistance = LIMITS.explore.min
        c.maxDistance = LIMITS.explore.max * Math.min(portraitFactor(aspect), 1.3)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focused, phase])

  useFrame((state) => {
    const c = controls.current
    if (!c) return
    const { phase: ph, focused: f, reducedMotion } = useVillage.getState()
    if (ph === 'intro') {
      // a slow aerial drift behind the title screen
      const a = state.clock.elapsedTime * (reducedMotion ? 0 : 0.02)
      const r = Math.hypot(INTRO_POSE.pos.x, INTRO_POSE.pos.z)
      camera.position.set(Math.sin(a + 0.64) * r, INTRO_POSE.pos.y, Math.cos(a + 0.64) * r)
      camera.lookAt(INTRO_POSE.target)
      c.target.copy(INTRO_POSE.target)
      return
    }
    if (transitioning.current) return
    // a slow, unattended orbit while the visitor rests by the lake
    const st = useVillage.getState()
    c.autoRotate = f === 'lake' && st.inside && !reducedMotion
    c.autoRotateSpeed = -0.22
    // keep the camera above roofs while orbiting the village, and never under the snow
    const dist = camera.position.distanceTo(c.target)
    const minY = f ? 1.2 : 7.5
    const maxPolar = Math.acos(clamp((minY - c.target.y) / Math.max(dist, 0.001), -1, 1))
    c.maxPolarAngle = Math.min(maxPolar, 1.42)
    c.minPolarAngle = 0.18
  })

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      enablePan={false}
      rotateSpeed={0.45}
      zoomSpeed={0.7}
      minDistance={LIMITS.explore.min}
      maxDistance={LIMITS.explore.max}
    />
  )
}
