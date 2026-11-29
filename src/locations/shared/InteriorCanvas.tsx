import { Suspense, useEffect, useRef, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { OrbitControls } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { useVillage } from '../../store/useVillage'
import { HotspotBar, LabelLayer, useFaceRequest } from '../../scene/labels'
import { useTouchUI } from '../../utils/useTouchUI'
import { LabelProjector } from '../../scene/LabelProjector'

export interface InteriorView {
  position: [number, number, number]
  target: [number, number, number]
  minDistance?: number
  maxDistance?: number
  /** half-range of horizontal look-around, radians */
  azimuth?: number
  minPolar?: number
  maxPolar?: number
  fov?: number
}

/** On tall screens, widen the lens so the room still reads, rather than stepping back through a wall. */
function ResponsiveFov({ base }: { base: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height))
  useEffect(() => {
    camera.fov = aspect >= 1 ? base : Math.min(base * (1 + (1 - aspect) * 0.75), 80)
    camera.updateProjectionMatrix()
  }, [aspect, base, camera])
  return null
}

/** Turn the seated camera towards a requested point (within the room's look-around range). */
function FaceRequests({ minAz, maxAz }: { minAz: number; maxAz: number }) {
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null
  const nonce = useFaceRequest((s) => s.nonce)
  const mountNonce = useRef(nonce)
  const want = useRef<number | null>(null)
  useEffect(() => {
    const p = useFaceRequest.getState().point
    if (nonce === mountNonce.current || !p || !controls) return
    const t = controls.target
    want.current = Math.min(maxAz, Math.max(minAz, Math.atan2(t.x - p[0], t.z - p[2])))
  }, [nonce, controls, minAz, maxAz])
  useFrame((_, dt) => {
    if (want.current === null || !controls) return
    const cur = controls.getAzimuthalAngle()
    const d = want.current - cur
    if (Math.abs(d) < 0.004) {
      want.current = null
      return
    }
    controls.setAzimuthalAngle(cur + d * Math.min(1, dt * 4))
  })
  return null
}

/**
 * A self-contained 3D room. The camera stays seated and the visitor looks around
 * by dragging — no walking through walls, no getting lost.
 */
export function InteriorCanvas({
  view,
  background,
  children,
  hotspotBar = true,
}: {
  view: InteriorView
  background: string
  children: ReactNode
  /** on touch devices, show a row of the room's hotspots (off where the page has its own buttons) */
  hotspotBar?: boolean
}) {
  const touch = useTouchUI()
  const quality = useVillage((s) => s.quality)
  const high = quality === 'high'
  const az = view.azimuth ?? 1.1
  // azimuth of the starting position around the target
  const start = Math.atan2(view.position[0] - view.target[0], view.position[2] - view.target[2])
  return (
    <>
    <Canvas
      className="!absolute inset-0"
      dpr={high ? [1, 1.75] : [0.8, 1.25]}
      gl={{ antialias: !high, toneMapping: high ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping }}
      camera={{ fov: view.fov ?? 50, near: 0.05, far: 80, position: view.position }}
      onCreated={({ gl }) => (gl.toneMappingExposure = 1.05)}
    >
      <color attach="background" args={[background]} />
      <ResponsiveFov base={view.fov ?? 50} />
      <LabelProjector scope="interior" />
      <FaceRequests minAz={start - az} maxAz={start + az} />
      <Suspense fallback={null}>{children}</Suspense>
      <OrbitControls
        makeDefault
        target={view.target}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.4}
        zoomSpeed={0.6}
        minDistance={view.minDistance ?? 1.2}
        maxDistance={view.maxDistance ?? 4.5}
        minAzimuthAngle={start - az}
        maxAzimuthAngle={start + az}
        minPolarAngle={view.minPolar ?? 1.0}
        maxPolarAngle={view.maxPolar ?? 1.75}
      />
      {high && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.25} intensity={0.9} radius={0.65} />
          <Vignette offset={0.25} darkness={0.7} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      )}
    </Canvas>
    <div className="cv-ui pointer-events-none absolute inset-0">
      <LabelLayer scope="interior" touch={touch} />
      {touch && hotspotBar && <HotspotBar />}
    </div>
    </>
  )
}
