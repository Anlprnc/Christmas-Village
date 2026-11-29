import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { env } from './env'
import { useVillage } from '../store/useVillage'
import { buildVillage } from './architecture/village'

export interface Bulb {
  p: THREE.Vector3
  c: THREE.Color
  mode: number
  phase: number
}

const vertex = /* glsl */ `
  attribute vec3 color;
  attribute float mode;
  attribute float phase;
  uniform float uTime;
  uniform float uSize;
  uniform float uMotion;
  uniform float uPixel;
  uniform vec4 uRipple;
  uniform vec2 uWave;
  varying vec3 vColor;
  varying float vI;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    // twinkle: two detuned sines; chase: a travelling wave of light
    float tw = 0.72 + 0.28 * sin(uTime * (1.3 + phase * 2.1) * uMotion + phase * 40.0)
                     * sin(uTime * 0.7 * uMotion + phase * 17.0);
    float ch = 0.3 + 0.7 * smoothstep(0.55, 1.0, sin((phase * 12.0 - uTime * 2.2 * uMotion) * 3.14159));
    vI = mix(tw, ch, mode);
    // lamplighter ripple: a ring of light running outward across the square
    float rt = uTime - uRipple.z;
    float rd = distance(position.xz, uRipple.xy);
    float rip = uRipple.w * exp(-pow(rd - rt * 13.0, 2.0) / 9.0) * (1.0 - smoothstep(2.0, 6.0, rt)) * step(0.0, rt);
    // a wave of light cascading down the tree
    float wv = uWave.y * exp(-pow(position.y - uWave.x, 2.0) * 0.5);
    vI *= 1.0 + rip * 2.8 + wv * 2.2;
    vColor = color;
    gl_PointSize = uSize * uPixel * (0.8 + vI * 0.4) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`

const fragment = /* glsl */ `
  uniform float uBoost;
  varying vec3 vColor;
  varying float vI;
  void main() {
    vec2 d = gl_PointCoord - 0.5;
    float r = length(d);
    float core = smoothstep(0.16, 0.0, r);
    float halo = smoothstep(0.5, 0.0, r);
    float a = core + halo * halo * 0.55;
    if (a < 0.01) discard;
    vec3 col = vColor * (core * 2.6 + halo * 0.9) * vI * uBoost;
    gl_FragColor = vec4(col, a);
  }
`

export function FairyLights({
  bulbs,
  size = 0.4,
  boost = () => 0.5 + env.lamps * 1.1,
  ripple = false,
  wave,
}: {
  bulbs: Bulb[]
  size?: number
  boost?: () => number
  /** respond to the lamplighter ripple */
  ripple?: boolean
  /** [height, strength] of a light wave travelling through the bulbs */
  wave?: () => [number, number]
}) {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(bulbs.length * 3)
    const col = new Float32Array(bulbs.length * 3)
    const mode = new Float32Array(bulbs.length)
    const phase = new Float32Array(bulbs.length)
    bulbs.forEach((b, i) => {
      pos.set([b.p.x, b.p.y, b.p.z], i * 3)
      col.set([b.c.r, b.c.g, b.c.b], i * 3)
      mode[i] = b.mode
      phase[i] = b.phase
    })
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.setAttribute('mode', new THREE.BufferAttribute(mode, 1))
    g.setAttribute('phase', new THREE.BufferAttribute(phase, 1))
    g.computeBoundingSphere()
    return g
  }, [bulbs])

  const mat = useRef<THREE.ShaderMaterial>(null!)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: size },
      uBoost: { value: 1 },
      uMotion: { value: 1 },
      uPixel: { value: 1 },
      uRipple: { value: new THREE.Vector4(0, 0, -100, 0) },
      uWave: { value: new THREE.Vector2(0, 0) },
    }),
    [size],
  )

  useFrame((state) => {
    const u = mat.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uBoost.value = boost()
    u.uMotion.value = useVillage.getState().reducedMotion ? 0.25 : 1
    if (ripple) u.uRipple.value.copy(env.ripple)
    if (wave) u.uWave.value.set(...wave())
    // world-size points: pixels = size * (viewportHeight / 2) / (z * tan(fov / 2))
    const cam = state.camera as THREE.PerspectiveCamera
    u.uPixel.value = (state.gl.getPixelRatio() * state.size.height * 0.5) / Math.tan(((cam.fov ?? 45) * Math.PI) / 360)
  })

  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </points>
  )
}

/** All the garlands registered by the village builder. */
export function VillageFairyLights() {
  const bulbs = useMemo(() => buildVillage().fairy, [])
  return <FairyLights bulbs={bulbs} size={0.42} ripple boost={() => (0.55 + env.lamps * 1.0) * (1 - env.treeMoment * 0.4)} />
}
