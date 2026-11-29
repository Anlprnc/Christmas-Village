import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useVillage } from '../store/useVillage'
import { env } from './env'

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSpeed;
  attribute float aPhase;
  uniform float uTime;
  uniform float uHeight;
  uniform vec3 uBox;
  uniform vec3 uCenter;
  uniform float uPixel;
  uniform float uWind;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    float fall = uTime * aSpeed;
    p.y = mod(p.y - fall, uHeight);
    // flutter & drift with the wind
    p.x += sin(uTime * 0.6 + aPhase * 6.2831) * (0.4 + uWind) + uTime * 0.22;
    p.z += cos(uTime * 0.45 + aPhase * 12.0) * 0.5;
    // wrap the volume around the camera target so snow is always everywhere
    vec3 rel = p - uCenter;
    rel.x = mod(rel.x + uBox.x * 0.5, uBox.x) - uBox.x * 0.5;
    rel.z = mod(rel.z + uBox.z * 0.5, uBox.z) - uBox.z * 0.5;
    p = vec3(uCenter.x + rel.x, p.y, uCenter.z + rel.z);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float dist = -mv.z;
    gl_PointSize = aSize * uPixel / dist;
    // fade very near flakes (no giant blobs) and those near the ground
    vAlpha = smoothstep(0.6, 3.0, dist) * smoothstep(0.0, 1.5, p.y) * (1.0 - smoothstep(60.0, 90.0, dist));
    gl_Position = projectionMatrix * mv;
  }
`

const fragment = /* glsl */ `
  uniform vec3 uTint;
  varying float vAlpha;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.1, r) * vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uTint, a * 0.9);
  }
`

/**
 * Snow falls in a box that follows the orbit target. Each flake's motion is
 * computed entirely in the vertex shader — no per-frame CPU work.
 */
export function SnowParticles() {
  const quality = useVillage((s) => s.quality)
  const reduced = useVillage((s) => s.reducedMotion)
  const count = quality === 'high' ? 9000 : 3000
  const box = useMemo(() => new THREE.Vector3(90, 40, 90), [])

  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const speed = new Float32Array(count)
    const phase = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * box.x
      pos[i * 3 + 1] = Math.random() * box.y
      pos[i * 3 + 2] = (Math.random() - 0.5) * box.z
      // three sizes of flake: fine powder, regular, and the occasional big fluffy one
      const k = Math.random()
      size[i] = k < 0.6 ? 0.05 + Math.random() * 0.04 : k < 0.93 ? 0.1 + Math.random() * 0.06 : 0.18 + Math.random() * 0.1
      speed[i] = 0.7 + Math.random() * 0.9 + size[i] * 2
      phase[i] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    return g
  }, [count, box])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uHeight: { value: box.y },
      uBox: { value: box },
      uCenter: { value: new THREE.Vector3() },
      uPixel: { value: 600 },
      uWind: { value: 0.3 },
      uTint: { value: new THREE.Color('#eef2fb') },
    }),
    [box],
  )
  const time = useRef(0)

  useFrame((state, dt) => {
    time.current += Math.min(dt, 0.1) * (reduced ? 0.35 : 1)
    uniforms.uTime.value = time.current
    uniforms.uCenter.value.set(state.camera.position.x, 0, state.camera.position.z)
    const cam = state.camera as THREE.PerspectiveCamera
    uniforms.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
    uniforms.uWind.value = env.wind * 0.6
    uniforms.uTint.value.set('#eef2fb').lerp(env.horizon, 0.12)
  })

  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  )
}

const driftVertex = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform vec3 uCenter;
  uniform float uPixel;
  uniform float uGust;
  varying float vA;
  void main() {
    vec3 p = position;
    // snow lifted off the drifts and blown low across the ground
    float speed = 6.0 + aSeed * 6.0;
    p.x = mod(p.x + uTime * speed - uCenter.x + 40.0, 80.0) - 40.0 + uCenter.x;
    p.z = mod(p.z - uCenter.z + 40.0, 80.0) - 40.0 + uCenter.z + sin(uTime * 2.0 + aSeed * 30.0) * 0.4;
    p.y = 0.05 + abs(sin(uTime * (1.5 + aSeed) + aSeed * 20.0)) * (0.2 + aSeed * 0.6);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (0.05 + aSeed * 0.05) * uPixel / -mv.z;
    vA = uGust * (0.35 + aSeed * 0.5) * (1.0 - smoothstep(25.0, 45.0, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`
const driftFragment = /* glsl */ `
  varying float vA;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    // stretched along the wind
    float r = length(vec2(d.x * 0.5, d.y * 1.6));
    float a = smoothstep(0.5, 0.0, r) * vA;
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.93, 0.95, 1.0), a);
  }
`

/** Spindrift: during gusts, fine snow streams low over the ground. */
export function Spindrift() {
  const quality = useVillage((s) => s.quality)
  const count = quality === 'high' ? 1400 : 500
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos.set([(Math.random() - 0.5) * 80, 0, (Math.random() - 0.5) * 80], i * 3)
      seed[i] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [count])
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uPixel: { value: 600 }, uGust: { value: 0 } }), [])
  useFrame((state) => {
    const reduce = useVillage.getState().reducedMotion
    uniforms.uTime.value = state.clock.elapsedTime
    uniforms.uCenter.value.set(state.camera.position.x, 0, state.camera.position.z)
    const cam = state.camera as THREE.PerspectiveCamera
    uniforms.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
    uniforms.uGust.value = reduce ? 0 : THREE.MathUtils.smoothstep(env.wind, 0.32, 0.6)
  })
  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial vertexShader={driftVertex} fragmentShader={driftFragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  )
}
