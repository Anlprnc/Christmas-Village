import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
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
import { Villagers } from './Villagers'
import { LabelProjector } from './LabelProjector'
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

/** Compile every shader while the title screen is up, so the fly-in starts without a hitch. */
function SceneReady() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    let cancelled = false
    const done = () => !cancelled && useVillage.getState().setSceneReady(true)
    // compileAsync uses KHR_parallel_shader_compile where available
    const c = (gl as THREE.WebGLRenderer & { compileAsync?: (s: THREE.Object3D, c: THREE.Camera) => Promise<unknown> }).compileAsync
    if (c) c.call(gl, scene, camera).then(done, done)
    else {
      gl.compile(scene, camera)
      done()
    }
    return () => {
      cancelled = true
    }
  }, [gl, scene, camera])
  return null
}

/** Behind the title screen the village only needs a slow, gentle frame rate. */
function IntroTicker() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    const id = window.setInterval(() => invalidate(), 1000 / 12)
    return () => window.clearInterval(id)
  }, [invalidate])
  return null
}

/**
 * Shadows are re-rendered every other frame: the sun moves slowly and only a
 * handful of small things (skaters, the fox) move, so nobody can tell.
 */
function ShadowThrottle() {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.shadowMap.autoUpdate = false
    gl.shadowMap.needsUpdate = true
    return () => {
      gl.shadowMap.autoUpdate = true
    }
  }, [gl])
  const n = useRef(0)
  useFrame(({ gl }) => {
    if (n.current++ % 2 === 0) gl.shadowMap.needsUpdate = true
  })
  return null
}

export function VillageScene() {
  const quality = useVillage((s) => s.quality)
  const setQuality = useVillage((s) => s.setQuality)
  const high = quality === 'high'
  // while an interior covers the screen, stop rendering the village to save the GPU
  const paused = useVillage((s) => s.inside && !!s.focused && EXPERIENCES[s.focused]?.mode === 'overlay')
  const intro = useVillage((s) => s.phase === 'intro')
  const exploring = useVillage((s) => s.phase === 'explore')

  return (
    <Canvas
      className="cv-canvas"
      role="img"
      aria-label="A snowy European village at night: a giant Christmas tree in a cobbled square, surrounded by a café, post office, toy workshop, gift shop, cinema, chapel, Christmas market and a frozen lake."
      frameloop={paused ? 'never' : intro ? 'demand' : 'always'}
      shadows={high ? { type: THREE.PCFSoftShadowMap } : false}
      dpr={high ? [1, 1.75] : [0.8, 1.25]}
      gl={{ antialias: !high, powerPreference: 'high-performance', toneMapping: high ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping }}
      camera={{ fov: 45, near: 0.3, far: 1200, position: INTRO_POSE.pos.toArray() }}
      onPointerMissed={() => useVillage.getState().setHovered(null)}
    >
      <color attach="background" args={['#0b1422']} />
      {/* only judge performance while the loop runs freely, or the slow title-screen ticker would read as a struggling GPU */}
      {exploring && !paused && <PerformanceMonitor onDecline={() => setQuality('low')} flipflops={2} />}
      {intro && <IntroTicker />}
      {high && <ShadowThrottle />}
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
        <Villagers />
        <SnowParticles />
        <Spindrift />
        <Secrets />
        <InteractiveLocations />
        <CameraController />
        <Effects />
        <SceneReady />
        <LabelProjector scope="village" />
      </Suspense>
    </Canvas>
  )
}
