import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import { useVillage } from '../store/useVillage'
import { EnvironmentLighting } from './EnvironmentLighting'
import { Sky } from './Sky'
import { Terrain } from './Terrain'
import { Forest } from './Forest'
import { VillageBuildings } from './VillageBuildings'
import { VillageFairyLights } from './FairyLights'
import { ChristmasTree } from './ChristmasTree'
import { TreeMagic } from './TreeMagic'
import { SnowParticles, Spindrift } from './SnowParticles'
import { Secrets } from './Secrets'
import { ChimneySmoke } from './ChimneySmoke'
import { CameraController, INTRO_POSE } from './CameraController'
import { InteractiveLocations } from './InteractiveBuilding'
import { Skaters } from './Skaters'
import { EXPERIENCES } from '../locations/registry'

function Effects() {
  const quality = useVillage((s) => s.quality)
  if (quality === 'low') return null
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur luminanceThreshold={1.0} luminanceSmoothing={0.2} intensity={0.85} radius={0.7} />
      <Vignette eskil={false} offset={0.22} darkness={0.62} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

export function VillageScene() {
  const quality = useVillage((s) => s.quality)
  const setQuality = useVillage((s) => s.setQuality)
  const high = quality === 'high'
  // while an interior covers the screen, stop rendering the village to save the GPU
  const paused = useVillage((s) => s.inside && !!s.focused && EXPERIENCES[s.focused]?.mode === 'overlay')

  return (
    <Canvas
      className="cv-canvas"
      frameloop={paused ? 'never' : 'always'}
      shadows={high ? { type: THREE.PCFSoftShadowMap } : false}
      dpr={high ? [1, 1.75] : [0.8, 1.25]}
      gl={{ antialias: !high, powerPreference: 'high-performance', toneMapping: high ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping }}
      camera={{ fov: 45, near: 0.3, far: 1200, position: INTRO_POSE.pos.toArray() }}
      onPointerMissed={() => useVillage.getState().setHovered(null)}
    >
      <color attach="background" args={['#0b1422']} />
      <PerformanceMonitor onDecline={() => setQuality('low')} flipflops={2} />
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <EnvironmentLighting />
        <Sky />
        <Terrain />
        <Forest />
        <VillageBuildings />
        <VillageFairyLights />
        <ChristmasTree />
        <TreeMagic />
        <ChimneySmoke />
        <Skaters />
        <SnowParticles />
        <Spindrift />
        <Secrets />
        <InteractiveLocations />
        <CameraController />
        <Effects />
      </Suspense>
    </Canvas>
  )
}
