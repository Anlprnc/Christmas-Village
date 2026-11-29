import { Suspense, useEffect, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { useVillage } from '../../store/useVillage'
import { LabelLayer } from '../../scene/labels'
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

/**
 * A self-contained 3D room. The camera stays seated and the visitor looks around
 * by dragging — no walking through walls, no getting lost.
 */
export function InteriorCanvas({ view, background, children }: { view: InteriorView; background: string; children: ReactNode }) {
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
    <LabelLayer scope="interior" />
    </>
  )
}
