import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { env, PRESETS } from './env'
import { useVillage } from '../store/useVillage'
import { buildVillage } from './architecture/village'
import { damp } from '../utils/random'
import { radialTexture } from './textures'

const tmp = new THREE.Color()

/**
 * Drives the whole atmosphere: interpolates between the morning / sunset / night
 * presets every frame and writes the results into the shared `env` object, the
 * scene fog, the lights and the renderer exposure.
 */
export function EnvironmentLighting() {
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  const quality = useVillage((s) => s.quality)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const sun = useRef<THREE.DirectionalLight>(null!)
  const fill = useRef<THREE.DirectionalLight>(null!)

  const fog = useMemo(() => new THREE.FogExp2(PRESETS.night.fog, PRESETS.night.fogDensity), [])
  scene.fog = fog

  const live = useRef({ hemiIntensity: PRESETS.night.hemiIntensity, celestialIntensity: PRESETS.night.celestialIntensity, exposure: 1, fogDensity: PRESETS.night.fogDensity })
  const hemiSky = useMemo(() => new THREE.Color(PRESETS.night.hemiSky), [])
  const hemiGround = useMemo(() => new THREE.Color(PRESETS.night.hemiGround), [])
  const target = useMemo(() => new THREE.Vector3(), [])
  const gustSeed = useMemo(() => Math.random() * 100, [])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const { time, focused } = useVillage.getState()
    const p = PRESETS[time]
    const k = damp(1.1, dt)

    env.skyTop.lerp(tmp.set(p.skyTop), k)
    env.skyMid.lerp(tmp.set(p.skyMid), k)
    env.horizon.lerp(tmp.set(p.horizon), k)
    env.fog.lerp(tmp.set(p.fog), k)
    env.celestialColor.lerp(tmp.set(p.celestialColor), k)
    env.celestialDir.lerp(target.set(...p.celestialDir).normalize(), k).normalize()
    env.discSize += (p.discSize - env.discSize) * k
    env.discGlow += (p.discGlow - env.discGlow) * k
    env.windows += (p.windows - env.windows) * k
    env.lamps += (p.lamps - env.lamps) * k
    env.stars += (p.stars - env.stars) * k
    env.treeMoment += ((focused === 'tree' ? 1 : 0) - env.treeMoment) * damp(1.6, dt)
    const t = state.clock.elapsedTime
    env.wind = 0.3 + 0.25 * Math.sin(t * 0.11 + gustSeed) * Math.sin(t * 0.037 + gustSeed * 2) + 0.15 * Math.max(0, Math.sin(t * 0.23))

    const l = live.current
    l.hemiIntensity += (p.hemiIntensity - l.hemiIntensity) * k
    l.celestialIntensity += (p.celestialIntensity - l.celestialIntensity) * k
    l.exposure += (p.exposure - l.exposure) * k
    l.fogDensity += (p.fogDensity - l.fogDensity) * k

    const dim = 1 - env.treeMoment * 0.55
    fog.color.copy(env.fog).multiplyScalar(1 - env.treeMoment * 0.3)
    fog.density = l.fogDensity
    hemiSky.lerp(tmp.set(p.hemiSky), k)
    hemiGround.lerp(tmp.set(p.hemiGround), k)
    hemi.current.color.copy(hemiSky)
    hemi.current.groundColor.copy(hemiGround)
    hemi.current.intensity = l.hemiIntensity * dim
    sun.current.color.copy(env.celestialColor)
    sun.current.intensity = l.celestialIntensity * dim
    sun.current.position.copy(env.celestialDir).multiplyScalar(80)
    fill.current.intensity = (0.25 + env.lamps * 0.1) * dim
    gl.toneMappingExposure = l.exposure
  })

  const shadowSize = quality === 'high' ? 2048 : 1024
  return (
    <>
      <hemisphereLight ref={hemi} args={[PRESETS.night.hemiSky, PRESETS.night.hemiGround, 0.5]} />
      <directionalLight
        ref={sun}
        castShadow={quality === 'high'}
        position={[-30, 40, -50]}
        intensity={1}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-48}
        shadow-camera-right={48}
        shadow-camera-top={48}
        shadow-camera-bottom={-48}
        shadow-camera-near={10}
        shadow-camera-far={200}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      {/* cool rim light from the opposite side so silhouettes read at night */}
      <directionalLight ref={fill} position={[40, 25, 50]} color="#6f86b8" intensity={0.3} />
      <StreetLights />
    </>
  )
}

/**
 * Real point lights only for the lamps nearest the square (they are expensive);
 * every other lamp gets a soft additive light-pool decal on the snow instead.
 */
function StreetLights() {
  const quality = useVillage((s) => s.quality)
  const sources = useMemo(() => buildVillage().lights, [])
  const { real, pools } = useMemo(() => {
    const lamps = sources.filter((s) => s.k >= 1)
    const sorted = [...lamps].sort((a, b) => a.p.length() - b.p.length())
    const nReal = quality === 'high' ? 8 : 3
    return { real: sorted.slice(0, nReal), pools: sources }
  }, [sources, quality])

  const lightRefs = useRef<(THREE.PointLight | null)[]>([])
  const poolMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: radialTexture(),
        color: '#ffbe7a',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    [],
  )
  const poolRef = useRef<THREE.InstancedMesh>(null!)
  const poolGeo = useMemo(() => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), [])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    pools.forEach((s, i) => {
      const size = 5 + s.k * 6
      m.makeScale(size, 1, size).setPosition(s.p.x, 0.06, s.p.z)
      poolRef.current.setMatrixAt(i, m)
    })
    poolRef.current.instanceMatrix.needsUpdate = true
  }, [pools])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const reduce = useVillage.getState().reducedMotion
    real.forEach((_, i) => {
      const l = lightRefs.current[i]
      if (!l) return
      const flicker = reduce ? 1 : 1 + Math.sin(t * 9 + i * 3.1) * 0.03 + Math.sin(t * 23 + i) * 0.02
      l.intensity = env.lamps * 18 * flicker * (1 - env.treeMoment * 0.5)
    })
    poolMat.opacity = Math.min(1, env.lamps * 0.5) * (1 - env.treeMoment * 0.5)
  })

  return (
    <>
      {real.map((s, i) => (
        <pointLight
          key={i}
          ref={(el) => {
            lightRefs.current[i] = el
          }}
          position={s.p}
          color="#ffbb73"
          distance={16}
          decay={1.7}
          intensity={18}
        />
      ))}
      <instancedMesh ref={poolRef} args={[poolGeo, poolMat, pools.length]} frustumCulled={false} raycast={() => null} />
    </>
  )
}
