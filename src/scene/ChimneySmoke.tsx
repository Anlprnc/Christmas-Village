import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildVillage } from './architecture/village'
import { useVillage } from '../store/useVillage'
import { env } from './env'

const PER = 26
const SMOKE = new THREE.Color('#c8ccd6')
const LIFE = 7

const vertex = /* glsl */ `
  attribute vec3 aOrigin;
  attribute float aOffset;
  attribute float aSeed;
  uniform float uTime;
  uniform float uPixel;
  uniform float uLife;
  varying float vA;
  void main() {
    float age = mod(uTime + aOffset * uLife, uLife) / uLife;
    vec3 p = aOrigin;
    p.y += age * 4.2;
    p.x += age * age * 2.4 + sin(age * 5.0 + aSeed * 6.0) * 0.25 * age;
    p.z += sin(age * 3.0 + aSeed * 9.0) * 0.35 * age;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = (0.9 + age * 3.4) * uPixel / -mv.z;
    vA = smoothstep(0.0, 0.12, age) * (1.0 - smoothstep(0.45, 1.0, age));
    gl_Position = projectionMatrix * mv;
  }
`

const fragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vA;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, r);
    a = a * a * vA * uOpacity;
    if (a < 0.005) discard;
    gl_FragColor = vec4(uColor, a);
  }
`

/** Soft smoke plumes rising from every chimney the builder registered. */
export function ChimneySmoke() {
  const geo = useMemo(() => {
    const emitters = buildVillage().smoke
    const n = emitters.length * PER
    const origin = new Float32Array(n * 3)
    const offset = new Float32Array(n)
    const seed = new Float32Array(n)
    const pos = new Float32Array(n * 3)
    emitters.forEach((e, ei) => {
      for (let i = 0; i < PER; i++) {
        const k = ei * PER + i
        origin.set([e.x, e.y, e.z], k * 3)
        pos.set([e.x, e.y, e.z], k * 3)
        offset[k] = i / PER + Math.random() * 0.03
        seed[k] = Math.random()
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aOrigin', new THREE.BufferAttribute(origin, 3))
    g.setAttribute('aOffset', new THREE.BufferAttribute(offset, 1))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixel: { value: 600 },
      uLife: { value: LIFE },
      uColor: { value: new THREE.Color() },
      uOpacity: { value: 0.3 },
    }),
    [],
  )
  const t = useRef(0)
  useFrame((state, dt) => {
    t.current += Math.min(dt, 0.1) * (useVillage.getState().reducedMotion ? 0.4 : 1)
    uniforms.uTime.value = t.current
    const cam = state.camera as THREE.PerspectiveCamera
    uniforms.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
    // smoke picks up the colour of the sky, slightly lighter
    uniforms.uColor.value.copy(env.horizon).lerp(SMOKE, 0.55)
    uniforms.uOpacity.value = 0.13 + env.stars * 0.05
  })

  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} />
    </points>
  )
}
